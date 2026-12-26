"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: [string, string, string][] = [["/check", "Start the check", "Check"], ["/history", "My progress", "Progress"], ["/plan", "Activity plan", "Plan"], ["/demo", "See the sensor", "Sensor"], ["/accuracy", "Accuracy", "Accuracy"]];

export function Nav() {
  const path = usePathname();
  return (
    <ul className="flex flex-wrap items-center text-[16px] sm:text-[17px]">
      {LINKS.map(([h, l, s]) => (
        <li key={h}>
          <Link className="navlink whitespace-nowrap" href={h} aria-current={path === h || path === `${h}/` ? "page" : undefined}>
            <span className="hidden md:inline">{l}</span><span className="md:hidden">{s}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
