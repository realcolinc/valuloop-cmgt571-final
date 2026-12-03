import { describe, expect, it } from "bun:test";
import { daysInMonth, emailProvider, usernameSchema, validBirthday } from "./account-rules";
describe("account rules", () => {
  it("allows 3–20 alphanumeric/underscore username characters", () => {
    expect(usernameSchema.safeParse("Ga_").success).toBe(true);
    expect(usernameSchema.safeParse("a".repeat(20)).success).toBe(true);
    for (const name of ["ab", "a".repeat(21), "Gan Gan", "Gan!"])
      expect(usernameSchema.safeParse(name).success).toBe(false);
  });
  it("requires age 13 at the birthday boundary", () => {
    const today = new Date("2026-11-17T00:00:00Z");
    expect(validBirthday("2013-11-17", today)).toBe(true);
    expect(validBirthday("2013-11-18", today)).toBe(false);
    expect(validBirthday("1919-01-01", today)).toBe(false);
  });
  it("handles leap years and rejects nonexistent dates", () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
    expect(validBirthday("2012-02-30")).toBe(false);
  });
  it("routes every specified provider domain live and ignores spaces and case", () => {
    for (const domain of ["gmail.com", "googlemail.com", "usc.edu"])
      expect(emailProvider(`me@${domain}`)).toBe("google");
    for (const domain of ["outlook.com", "hotmail.com", "live.com", "msn.com"])
      expect(emailProvider(`me@${domain}`)).toBe("outlook");
    expect(emailProvider("me@company.com")).toBe("ask");
    expect(emailProvider(" Me @ OUTLOOK.COM ")).toBe("outlook");
    expect(emailProvider("Me@GMAIL.COM")).toBe("google");
  });
});
