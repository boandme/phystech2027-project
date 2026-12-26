import type { Metadata } from "next";
import ActivityPlan from "./ActivityPlan";
export const metadata: Metadata = { title: "After the check: a week of activity · SteadyHome" };
export default function Page() { return <ActivityPlan />; }
