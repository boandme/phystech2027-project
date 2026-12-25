import type { Metadata } from "next";
import Checklist from "./Checklist";
export const metadata: Metadata = { title: "12-question checklist · SteadyHome" };
export default function Page() { return <Checklist />; }
