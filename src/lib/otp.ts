import { storage } from "./storage";

const KEY_PENDING = "otp:pending";

export type PendingOtp = {
  phone: string;
  code: string;
  purpose: "register" | "reset";
  userData?: any; // for register
  expiresAt: number;
  attempts: number;
};

/** Generate a 6-digit OTP */
export function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/** Simulate sending OTP via SMS — shows in console + browser alert for demo */
export function simulateSendSms(phone: string, code: string, purpose: "register" | "reset") {
  const label = purpose === "register" ? "Kuthibitisha akaunti" : "Kubadilisha neno la siri";
  console.log(
    `%c[SMS DEMO] → ${phone} | ${label} | OTP: ${code}`,
    "background:#2563eb;color:#fff;padding:4px 8px;border-radius:4px;font-weight:bold"
  );
}

export function savePendingOtp(data: PendingOtp) {
  storage.set(KEY_PENDING, data);
}

export function getPendingOtp(): PendingOtp | null {
  return storage.get<PendingOtp | null>(KEY_PENDING, null);
}

export function clearPendingOtp() {
  storage.remove(KEY_PENDING);
}

export function isOtpExpired(p: PendingOtp) {
  return Date.now() > p.expiresAt;
}