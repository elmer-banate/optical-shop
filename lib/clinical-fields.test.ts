import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { patientData } from "../components/PatientForm";
import { ExamForm, examData } from "../components/ExamForm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EXAM_SECTIONS, EXAM_TEXT_FIELDS } from "./exam-fields";

test("patient history fields are saved separately without replacing existing notes", () => {
  const fd = new FormData();
  fd.set("firstName", " Test ");
  fd.set("lastName", " Patient ");
  fd.set("notes", " Existing notes ");
  fd.set("caseHistory", " Case history ");
  fd.set("medicalHistory", " Medical history ");
  const data = patientData(fd);
  assert.equal(data.firstName, "Test");
  assert.equal(data.notes, "Existing notes");
  assert.equal(data.caseHistory, "Case history");
  assert.equal(data.medicalHistory, "Medical history");
  assert.equal(data.birthDate, null);
});

test("every clinical field round-trips through the examination serializer", () => {
  const fd = new FormData();
  fd.set("date", "2026-12-10");
  fd.set("nextVisit", "2026-12-20");
  for (const name of EXAM_TEXT_FIELDS) fd.set(name, ` ${name} value `);
  const data = examData(fd);
  for (const name of EXAM_TEXT_FIELDS) assert.equal(data[name], `${name} value`);
  assert.equal(data.date.toISOString(), "2026-12-10T00:00:00.000Z");
  assert.equal(data.nextVisit?.toISOString(), "2026-12-20T00:00:00.000Z");
  assert.notEqual(data.refractionOdSph, data.odSph);
  assert.notEqual(data.clOd, data.odSph);
  const names = EXAM_SECTIONS.flatMap((section) => section.fields.map(([name]) => name));
  assert.equal(new Set(names).size, names.length);
});

test("paper form has distinct acuity sections, NPA, and both CL type entries", () => {
  const sections = new Map<string, ReadonlyArray<readonly [string, string]>>(EXAM_SECTIONS.map((section) => [section.title, section.fields]));
  for (const title of ["Unaided VA", "Pinhole VA", "Covert Test"] as const) {
    const fields = sections.get(title);
    assert.ok(fields);
    assert.equal(fields.length, 2);
    assert.match(fields[0][1], /OD/);
    assert.match(fields[1][1], /OS/);
  }
  for (const field of ["npa", "npc", "clPrescriptionType", "clType", "nra"] as const) assert.ok(EXAM_TEXT_FIELDS.includes(field));
  const fd = new FormData();
  fd.set("date", "2026-12-10");
  fd.set("npa", "8 cm");
  fd.set("nra", "+2.00");
  fd.set("clPrescriptionType", "Spherical");
  fd.set("clType", "Daily disposable");
  const data = examData(fd);
  assert.equal(data.npa, "8 cm");
  assert.equal(data.nra, "+2.00");
  assert.equal(data.clPrescriptionType, "Spherical");
  assert.equal(data.clType, "Daily disposable");
});

test("optional clinical values default to empty strings for old records", () => {
  const fd = new FormData();
  fd.set("date", "2026-12-10");
  const data = examData(fd);
  for (const name of EXAM_TEXT_FIELDS) assert.equal(data[name], "");
  assert.equal(data.nextVisit, null);
});

test("new clinical records have editable history inputs and old records never inherit current profile history", () => {
  Object.assign(globalThis, { React });
  const initialHistory = { caseHistory: "PROFILE_CASE_ONLY", medicalHistory: "PROFILE_MEDICAL_ONLY" };
  const fresh = renderToStaticMarkup(React.createElement(ExamForm, { action: async () => {}, patientId: 1, initialHistory }));
  assert.ok(fresh.includes('name="caseHistory"'));
  assert.ok(fresh.includes('name="medicalHistory"'));
  assert.ok(fresh.includes("PROFILE_CASE_ONLY"));
  assert.ok(fresh.includes("Create clinical record"));
  const fd = new FormData();
  fd.set("date", "2026-12-10");
  const e = { ...examData(fd), id: 1, patientId: 1, branchId: 1, caseHistory: null, medicalHistory: null };
  const existing = renderToStaticMarkup(React.createElement(ExamForm, { action: async () => {}, patientId: 1, e, initialHistory }));
  assert.ok(!existing.includes("PROFILE_CASE_ONLY"));
  assert.ok(!existing.includes("PROFILE_MEDICAL_ONLY"));
  assert.ok(existing.includes("older record did not capture"));
  assert.ok(existing.includes("Save clinical record"));
});

test("visit history migration preserves unknown histories instead of backfilling current profile values", async () => {
  const sql = await readFile(new URL("../prisma/migrations/20261210080000_visit_history_snapshots/migration.sql", import.meta.url), "utf8");
  const statements = sql.split(";").map((statement) => statement.trim()).filter(Boolean);
  assert.equal(statements.length, 2);
  for (const statement of statements) assert.match(statement, /^ALTER TABLE "Examination" ADD COLUMN "(caseHistory|medicalHistory)" TEXT$/);
});

test("clinical migration only adds defaulted columns", async () => {
  const sql = await readFile(new URL("../prisma/migrations/20261210070000_clinical_record_fields/migration.sql", import.meta.url), "utf8");
  const statements = sql.split(";").map((statement) => statement.trim()).filter(Boolean);
  assert.equal(statements.length, 33);
  for (const statement of statements) assert.match(statement, /^ALTER TABLE "(Patient|Examination)" ADD COLUMN "\w+" TEXT NOT NULL DEFAULT ''$/);
  const completion = await readFile(new URL("../prisma/migrations/20261210073000_complete_paper_form_fields/migration.sql", import.meta.url), "utf8");
  const additions = completion.split(";").map((statement) => statement.trim()).filter(Boolean);
  assert.equal(additions.length, 2);
  for (const statement of additions) assert.match(statement, /^ALTER TABLE "Examination" ADD COLUMN "(npa|clPrescriptionType)" TEXT NOT NULL DEFAULT ''$/);
});
