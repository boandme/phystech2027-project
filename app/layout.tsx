import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: "SteadyHome: a 10-minute fall-risk check at home",
  description: "The CDC STEADI strength and balance checks, guided step by step at home, with a phone that counts and watches for steps, a printable summary for the doctor and progress over time.",
};
export const viewport: Viewport = { themeColor: "#24694a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 rounded z-50">Skip to content</a>
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-bold tracking-tight" aria-label="SteadyHome home"><Logo /><span className="hidden sm:inline">SteadyHome</span></Link>
            <ul className="flex items-center gap-0.5 text-[15px] sm:gap-1">
              {[["/check", "Start the check", "Check"], ["/history", "My progress", "Progress"], ["/demo", "See the sensor", "Sensor"], ["/accuracy", "Accuracy", "Accuracy"]].map(([h, l, s]) => (
                <li key={h}><Link className="whitespace-nowrap rounded-md px-2 py-1.5 hover:bg-brand-soft sm:px-3" href={h}><span className="hidden md:inline">{l}</span><span className="md:hidden">{s}</span></Link></li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-6 text-sm text-muted">
            <p><strong className="text-ink">A screening aid, not a diagnosis or medical device.</strong> Always have someone stand next to you during the tests. Results are for sharing with your doctor or physical therapist.</p>
            <p>Based on the public CDC STEADI assessment sheets (2017) and provider pocket guide (2019); SteadyHome is not made by or affiliated with the CDC. Nothing you enter leaves this device except to be scored, and nothing is stored on a server.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
