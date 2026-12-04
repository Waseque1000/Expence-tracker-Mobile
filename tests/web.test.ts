import test from "node:test";
import assert from "node:assert/strict";
import { FirebaseError } from "firebase/app";
import {
  CURRENCY_SYMBOLS,
  formatMoney,
  formatCompact,
  toISODate,
  monthKey,
  initials,
} from "../src/lib/format.ts";
import { getAuthErrorMessage } from "../src/lib/auth-errors.ts";
import { app } from "../src/lib/firebase.ts";

test("web: formatMoney formats currencies correctly", () => {
  assert.equal(formatMoney(1500, "BDT"), "৳1,500");
  assert.equal(formatMoney(42.5, "USD"), "$42.50");
  assert.equal(formatMoney(-200, "EUR"), "€200");
  assert.equal(CURRENCY_SYMBOLS.INR, "₹");
});

test("web: formatCompact abbreviates thousands and millions", () => {
  assert.equal(formatCompact(950, "BDT"), "৳950");
  assert.equal(formatCompact(2500, "BDT"), "৳2.5k");
  assert.equal(formatCompact(1_500_000, "USD"), "$1.5M");
});

test("web: toISODate and monthKey format dates consistently", () => {
  const d = new Date(2026, 10, 30); // Nov 30, 2026
  assert.equal(toISODate(d), "2026-11-30");
  assert.equal(monthKey(d), "2026-11");
  assert.equal(monthKey("2026-04-15"), "2026-04");
});

test("web: initials handles empty and multi-word names", () => {
  assert.equal(initials(""), "");
  assert.equal(initials("Wasee Ahmed"), "WA");
  assert.equal(initials("john doe smith"), "JD");
});

test("web: getAuthErrorMessage maps Firebase auth errors", () => {
  const err = new FirebaseError("auth/invalid-credential", "Invalid");
  assert.equal(getAuthErrorMessage(err), "Invalid email or password.");
  assert.equal(
    getAuthErrorMessage(new Error("Custom error")),
    "Custom error"
  );
  assert.equal(
    getAuthErrorMessage(null),
    "Something went wrong. Please try again."
  );
});

test("web: firebase app is configured with carstore-c7d9e", () => {
  assert.equal(app.options.projectId, "carstore-c7d9e");
  assert.ok(app.options.apiKey && app.options.apiKey.length > 10);
});
