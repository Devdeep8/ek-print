import { redirect } from "next/navigation";

// The marketing site is gone — the logged-in dashboard is the effective
// home. Unauthenticated visitors are sent to /login by the (app) layout.
export default function RootPage() {
  redirect("/dashboard");
}
