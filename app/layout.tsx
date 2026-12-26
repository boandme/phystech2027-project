import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Nav } from "@/components/Nav";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/atkinson-hyperlegible-mono/400.css";
import "@fontsource/atkinson-hyperlegible-mono/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SteadyHome: a 10-minute fall-risk check at home",
  description: "The CDC STEADI strength and balance checks, guided step by step at home, with a phone that counts and watches for steps, a printable summary for the doctor and progress over time.",
};
export const viewport: Viewport = { themeColor: "#15171a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only z-50 bg-sheet px-3 py-2 focus:not-sr-only focus:absolute focus:left-2 focus:top-2">Skip to content</a>
        <header className="border-b-2 border-ink bg-sheet">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 px-4">
            <Link href="/" className="flex shrink-0 items-center gap-2 py-3 text-xl font-bold" aria-label="SteadyHome home"><Logo /><span className="hidden sm:inline">SteadyHome</span></Link>
            <Nav />
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t-2 border-ink bg-sheet">
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-6 text-[16px] text-muted">
            <p><strong className="text-ink">A screening aid, not a diagnosis or medical device.</strong> Always have someone stand next to you during the tests. Results are for sharing with your doctor or physical therapist.</p>
            <p>Based on the public CDC STEADI assessment sheets (2017) and provider pocket guide (2019); SteadyHome is not made by or affiliated with the CDC. Nothing you enter leaves this device.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
