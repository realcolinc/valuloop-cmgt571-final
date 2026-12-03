import { z } from "zod";

export const usernameSchema = z
  .string()
  .regex(/^[A-Za-z0-9_]{3,20}$/, "Use 3–20 letters, numbers or underscores.");
export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
export function validBirthday(value: string, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) return false;
  if (
    year < 1920 ||
    year > today.getUTCFullYear() ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month)
  )
    return false;
  let age = today.getUTCFullYear() - year;
  if (
    today.getUTCMonth() + 1 < month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() < day)
  )
    age--;
  return age >= 13;
}
export function normalizeEmail(email: string) {
  return email.replace(/\s/g, "").toLowerCase();
}
export function emailProvider(email: string) {
  const domain = normalizeEmail(email).split("@")[1] ?? "";
  if (["gmail.com", "googlemail.com", "usc.edu"].includes(domain)) return "google";
  if (["outlook.com", "hotmail.com", "live.com", "msn.com"].includes(domain)) return "outlook";
  return "ask";
}
export const registrationSchema = z.object({
  username: usernameSchema,
  birthday: z.string().refine((v) => validBirthday(v), "You must be 13 or older to use ValuLoop."),
  email: z.string().transform(normalizeEmail).pipe(z.string().email()),
});
