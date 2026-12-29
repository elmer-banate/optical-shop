import assert from "node:assert/strict";
import test from "node:test";
import { dispensingDetails, parseOrderDate } from "./dispensing";

const now = new Date("2026-12-29T16:30:00Z");
const sale = { status: "OPEN", dispensingStatus: "READY", expectedPickupDate: new Date("2026-12-29T00:00:00Z") };

test("unclaimed orders become overdue after the pickup date in Manila", () => {
  assert.equal(dispensingDetails(sale, now).overdue, true);
  assert.equal(dispensingDetails({ ...sale, dispensingStatus: "PENDING" }, now).overdue, true);
  assert.equal(dispensingDetails({ ...sale, status: "PAID" }, now).overdue, true);
});

test("orders due today, in the future, or without a date are not overdue", () => {
  for (const expectedPickupDate of [new Date("2026-12-30T00:00:00Z"), new Date("2026-12-31T00:00:00Z"), null]) {
    assert.equal(dispensingDetails({ ...sale, expectedPickupDate }, now).overdue, false);
  }
});

test("claimed, cancelled, and void orders never become overdue", () => {
  assert.equal(dispensingDetails({ ...sale, dispensingStatus: "DISPENSED" }, now).label, "Claimed");
  for (const dispensingStatus of ["DISPENSED", "CANCELLED"]) {
    assert.equal(dispensingDetails({ ...sale, dispensingStatus }, now).overdue, false);
  }
  assert.equal(dispensingDetails({ ...sale, status: "VOID" }, now).overdue, false);
  assert.equal(dispensingDetails({ ...sale, status: "VOID" }, now).label, "Voided");
});

test("date inputs reject invalid dates and preserve date-only values", () => {
  assert.equal(parseOrderDate("2026-12-30")?.toISOString(), "2026-12-30T00:00:00.000Z");
  for (const value of ["", "2026-02-30", "not-a-date", "2026-13-01", "2026-1-1"]) {
    assert.equal(parseOrderDate(value), null);
  }
});
