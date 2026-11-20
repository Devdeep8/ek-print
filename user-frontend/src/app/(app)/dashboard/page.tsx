import type { Metadata } from "next";
import { DashboardView } from "@/views/DashboardView";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your EK Print dashboard",
};

export default function DashboardPage() {
  return <DashboardView />;
}
