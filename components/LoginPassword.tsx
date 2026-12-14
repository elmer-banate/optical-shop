"use client";

import { useState } from "react";

export default function LoginPassword() {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="lbl">Password</label>
      <input id="password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required className="inp" />
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} aria-controls="password" className="h-4 w-4 accent-teal-700" />
        Show password
      </label>
    </div>
  );
}
