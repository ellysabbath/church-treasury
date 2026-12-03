import { storage } from "./storage";
import { SEC_BREAKDOWN } from "./compute";
import type { SabbathEntry, Report, Settings } from "../types";
import { defaultSettings } from "./storage";
import { listChurches } from "./churches";

const KEY_ENTRIES = "entries";
const KEY_REPORTS = "reports";
const KEY_SETTINGS = "settings";

export type AutoResult = {
  month: string;
  closed: boolean;
  submitted: boolean;
  overdue: boolean;
  message: string;
};

export function runAutoSubmit(now = new Date()): AutoResult {
  const settings = storage.get<Settings>(KEY_SETTINGS, defaultSettings);
  const entries = storage.get<SabbathEntry[]>(KEY_ENTRIES, []);
  const reports = storage.get<Report[]>(KEY_REPORTS, []);
  const churches = listChurches();

  const target = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const month = target.toISOString().slice(0, 7);
  const day = now.getDate();

  const closed = day >= settings.closeDay;
  let submittedAny = false;
  let overdueAny = false;

  const nextReports = [...reports];

  for (const church of churches) {
    const monthEntries = entries.filter(
      (e) => e.month === month && e.churchId === church.id
    );
    if (monthEntries.length === 0) continue;

    const existing = nextReports.find(
      (r) => r.type === "SEC_AMANA" && r.month === month && r.churchId === church.id
    );

    if (!existing?.submitted && day >= settings.autoSubmitDay) {
      const breakdown = SEC_BREAKDOWN(monthEntries);
      const report: Report = {
        id: existing?.id ?? crypto.randomUUID(),
        churchId: church.id,
        type: "SEC_AMANA",
        month,
        generatedAt: new Date().toISOString(),
        submitted: true,
        submittedAt: new Date().toISOString(),
        payload: {
          churchName: church.name,
          churchCode: church.code,
          secAccount: church.secAccount,
          breakdown,
          total: breakdown.total,
        },
      };
      const idx = nextReports.findIndex((r) => r.id === report.id);
      if (idx === -1) nextReports.push(report);
      else nextReports[idx] = report;
      submittedAny = true;
    } else if (!existing?.submitted && day > settings.autoSubmitDay) {
      overdueAny = true;
    }
  }

  if (submittedAny) storage.set(KEY_REPORTS, nextReports);

  return {
    month,
    closed,
    submitted: submittedAny,
    overdue: overdueAny,
    message: overdueAny
      ? `TAARIFA YA SEC YA ${month} INACHELEWA!`
      : submittedAny
      ? `Taarifa za SEC za ${month} zimewasilishwa kiotomatiki.`
      : `Taarifa ya SEC ya ${month} itawasilishwa tarehe ${settings.autoSubmitDay}.`,
  };
}

import { useEffect, useState } from "react";

export function useAutoSubmit() {
  const [state, setState] = useState<AutoResult | null>(null);
  useEffect(() => {
    const tick = () => {
      try {
        setState(runAutoSubmit());
      } catch (e) {
        console.error(e);
      }
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return state;
}