import test from "node:test";
import assert from "node:assert/strict";
import { validateJobReportInput } from "./report-validator.ts";

test("validateJobReportInput accepts valid reason and sanitized details", () => {
  const result = validateJobReportInput({
    reason: "SCAM_FEE",
    details: "  Rekruter meminta transfer <b>Rp 500.000</b> untuk biaya travel. ",
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.reason, "SCAM_FEE");
    assert.equal(result.details, "Rekruter meminta transfer Rp 500.000 untuk biaya travel.");
  }
});

test("validateJobReportInput rejects unknown reason or short details", () => {
  const badReason = validateJobReportInput({
    reason: "UNKNOWN",
    details: "Detail laporan cukup panjang dan valid.",
  });
  assert.deepEqual(badReason, { ok: false, error: "invalid-reason" });

  const shortDetails = validateJobReportInput({
    reason: "FAKE_COMPANY",
    details: "Palsu",
  });
  assert.deepEqual(shortDetails, { ok: false, error: "invalid-details" });
});
