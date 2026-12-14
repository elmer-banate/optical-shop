"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ClinicIcon, { type ClinicIconName } from "./ClinicIcon";

export default function NavMenu({ links }: { links: string[][] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="clinic-nav">
      {links.map(([href, label]) => {
        const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
        const icon = (href === "/" ? "dashboard" : href.slice(1)) as ClinicIconName;
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`nav-link ${active ? "nav-link-active" : ""}`}>
            <ClinicIcon name={icon} />
            <span>{label}</span>
            {active && <span className="nav-active-dot" />}
          </Link>
        );
      })}
    </nav>
  );
}
