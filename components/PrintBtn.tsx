"use client";
export function PrintBtn() {
  return <button onClick={() => window.print()} className="btn">Print</button>;
}
