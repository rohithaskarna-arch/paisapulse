import assert from "node:assert/strict";
import {
  formatINR,
  parseINRToPaise,
  percentage,
  savingsRate,
} from "../lib/money";
import {
  addDaysISO,
  daysInMonthFor,
  monthBounds,
  salaryCycleDays,
} from "../lib/date";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`✓ ${name}`);
}

check("parses Indian comma amounts into integer paise", () => {
  assert.equal(parseINRToPaise("1,00,000"), 10_000_000);
  assert.equal(parseINRToPaise("₹2,666.67"), 266_667);
  assert.equal(parseINRToPaise("(1,500)"), -150_000);
});

check("formats paise as INR without floating point drift", () => {
  assert.equal(formatINR(10_000_000), "₹1,00,000");
  assert.equal(formatINR(266_667, { decimals: true }), "₹2,666.67");
});

check("computes percentages safely", () => {
  assert.equal(percentage(50, 200), 25);
  assert.equal(percentage(50, 0), 0);
  assert.equal(Math.round(savingsRate(10_000_000, 8_000_000)), 20);
});

check("daily budget maths holds for demo plan", () => {
  const income = 10_000_000;
  const savings = 2_000_000;
  const spendable = income - savings;
  const daily = Math.round(spendable / 30);
  assert.equal(spendable, 8_000_000);
  assert.equal(daily, 266_667);
  assert.equal(daily * 30, 8_000_010);
  assert.ok(Math.abs(daily * 30 - spendable) <= 30);
});

check("month boundaries and day counts are correct", () => {
  assert.deepEqual(monthBounds("2026-02"), {
    start: "2026-02-01",
    end: "2026-02-28",
  });
  assert.equal(daysInMonthFor("2028-02"), 29);
  assert.equal(addDaysISO("2026-03-01", -1), "2026-02-28");
});

check("salary cycle spans from credit day to the day before next credit", () => {
  assert.equal(salaryCycleDays(1, "2026-05-15"), 31);
  assert.equal(salaryCycleDays(15, "2026-05-15"), 31);
  assert.ok(salaryCycleDays(28, "2026-05-10") >= 1);
});

console.log(`\n${passed} finance checks passed.`);
