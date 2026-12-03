import { storage } from "./storage";
import { SEC_BREAKDOWN } from "./compute";
import type { SabbathEntry, Report, Settings } from "../types";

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
  const settings = storage.get<Settings>(KEY_SETTINGS, {
    churchName: "Kanisa Mahalia", churchAddress: "", secAccount: "",
    autoSubmitDay: 10, closeDay: 5, treasurer: "Mweka Hazina",
    pastor: "Mchungaji", boardSecretary: "Katibu wa Baraza",
  });
  const entries = storage.get<SabbathEntry[]>(KEY_ENTRIES, []);
  const reports = storage.get<Report[]>(KEY_REPORTS, []);

  // Target month = previous calendar month
  const target = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const month = target.toISOString().slice(0, 7);
  const day = now.getDate();

  const monthEntries = entries.filter((e) => e.month === month);
  if (monthEntries.length === 0) {
    return { month, closed: false, submitted: false, overdue: false, message: `Hakuna data kwa ${month}` };
  }

  // FR-E2: Day 5 -> close month
  const closed = day >= settings.closeDay;

  // FR-E2: Day 10 -> auto-submit SEC report
  const existing = reports.find(
    (r) => r.type === "SEC_AMANA" && r.month === month
  );

  let submitted = existing?.submitted ?? false;

  if (!submitted && day >= settings.autoSubmitDay) {
    const breakdown = SEC_BREAKDOWN(monthEntries);
    const report: Report = {
      id: existing?.id ?? crypto.randomUUID(),
      type: "SEC_AMANA",
      month,
      generatedAt: new Date().toISOString(),
      submitted: true,
      submittedAt: new Date().toISOString(),
      payload: {
        churchName: settings.churchName,
        churchAddress: settings.churchAddress,
        secAccount: settings.secAccount,
        breakdown,
        total: breakdown.total,
      },
    };
    const next = existing
      ? reports.map((r) => (r.id === report.id ? report : r))
      : [...reports, report];
    storage.set(KEY_REPORTS, next);
    submitted = true;
  }

  const overdue = day > settings.autoSubmitDay && !submitted;

  return {
    month,
    closed,
    submitted,
    overdue,
    message: submitted
      ? `Taarifa ya SEC ya ${month} imewasilishwa kiotomatiki.`
      : overdue
        ? `TAARIFA YA SEC YA ${month} INACHELEWA!`
        : `Taarifa ya SEC ya ${month} itawasilishwa tarehe ${settings.autoSubmitDay}.`,
  };
}

/** React hook — runs on mount and every 60 seconds */
import { useEffect, useState } from "react";

export function useAutoSubmit() {
  const [state, setState] = useState<AutoResult | null>(null);
  useEffect(() => {
    const tick = () => {
      try { setState(runAutoSubmit()); } catch (e) { console.error(e); }
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return state;
}