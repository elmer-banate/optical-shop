export const EXAM_SECTIONS = [
  { title: "Unaided VA", fields: [
    ["unaidedOdVa", "OD · Right Eye"], ["unaidedOsVa", "OS · Left Eye"],
  ] },
  { title: "Pinhole VA", fields: [
    ["pinholeOdVa", "OD · Right Eye"], ["pinholeOsVa", "OS · Left Eye"],
  ] },
  { title: "Covert Test", fields: [
    ["coverTestOd", "OD · Right Eye"], ["coverTestOs", "OS · Left Eye"],
  ] },
  { title: "Refraction · Right Eye (OD)", fields: [
    ["refractionOdSph", "SPH"], ["refractionOdCyl", "CYL"], ["refractionOdAxis", "AXIS"], ["refractionOdAdd", "ADD"], ["refractionOdVa", "VA"],
  ] },
  { title: "Refraction · Left Eye (OS)", fields: [
    ["refractionOsSph", "SPH"], ["refractionOsCyl", "CYL"], ["refractionOsAxis", "AXIS"], ["refractionOsAdd", "ADD"], ["refractionOsVa", "VA"],
  ] },
  { title: "Eyeglass prescription · Right Eye (OD)", fields: [
    ["odSph", "SPH"], ["odCyl", "CYL"], ["odAxis", "AXIS"], ["odAdd", "ADD"], ["odVa", "VA"],
  ] },
  { title: "Eyeglass prescription · Left Eye (OS)", fields: [
    ["osSph", "SPH"], ["osCyl", "CYL"], ["osAxis", "AXIS"], ["osAdd", "ADD"], ["osVa", "VA"],
  ] },
  { title: "Lens and dispensing details", fields: [
    ["pd", "PD (mm)"], ["prism", "Prism / base direction"], ["tint", "Tint"], ["lensType", "Lens type"],
  ] },
  { title: "Contact lens prescription", fields: [
    ["clOd", "OD prescription"], ["clOs", "OS prescription"], ["clOdVa", "VA · OD"], ["clOsVa", "VA · OS"],
    ["clBaseCurve", "Base curve (BC)"], ["clDiameter", "Diameter (DIA)"], ["clPrescriptionType", "Type (CL prescription)"], ["clType", "Type of CL"],
  ] },
  { title: "Phoria test and near vision", fields: [
    ["phoriaTest", "Phoria test"], ["npa", "NPA"], ["npc", "NPC"], ["colorVision", "Color vision"],
  ] },
  { title: "Additional clinical tests", fields: [
    ["iopOd", "IOP · OD"], ["iopOs", "IOP · OS"], ["nra", "NRA (additional test)"],
  ] },
] as const;

export const EXAM_TEXT_FIELDS = [
  "examiner", "complaint", "history", "caseHistory", "medicalHistory", "diagnosis", "advice", "remarks",
  ...EXAM_SECTIONS.flatMap((section) => section.fields.map(([name]) => name)),
] as const;
