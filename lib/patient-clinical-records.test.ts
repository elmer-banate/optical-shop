import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PatientClinicalRecords from "../components/PatientClinicalRecords";
import { examData } from "../components/ExamForm";
import { EXAM_SECTIONS, EXAM_TEXT_FIELDS } from "./exam-fields";

Object.assign(globalThis, { React });

function record(id: number) {
  const fd = new FormData();
  fd.set("date", "2026-12-10");
  for (const name of EXAM_TEXT_FIELDS) fd.set(name, `visit${id}_${name}`);
  return { ...examData(fd), id, patientId: 1, branchId: 1 };
}

test("patient view displays every visit and every saved clinical field", () => {
  const html = renderToStaticMarkup(React.createElement(PatientClinicalRecords, { records: [record(2), record(1)], patientId: 1 }));
  for (const id of [1, 2]) {
    for (const name of EXAM_TEXT_FIELDS) assert.ok(html.includes(`visit${id}_${name}`), `Missing ${name} for visit ${id}`);
    assert.ok(html.includes(`/exams/${id}?print=record`));
    assert.ok(html.includes(`/exams/${id}?print=1`));
  }
  assert.ok(html.indexOf("Record #2") < html.indexOf("Record #1"));
  for (const section of EXAM_SECTIONS) assert.ok(html.includes(section.title));
});

test("patient view distinguishes absent historical values and has an empty state", () => {
  const e = { ...record(1), caseHistory: null, medicalHistory: null };
  const html = renderToStaticMarkup(React.createElement(PatientClinicalRecords, { records: [e], patientId: 1 }));
  assert.ok(html.includes("Not captured for this visit"));
  assert.ok(!html.includes("visit1_caseHistory"));
  const empty = renderToStaticMarkup(React.createElement(PatientClinicalRecords, { records: [], patientId: 1 }));
  assert.ok(empty.includes("No clinical records in this branch yet"));
  assert.ok(empty.includes("/exams/new?patient=1"));
});
