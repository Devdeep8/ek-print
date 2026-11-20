import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "EK Print template dashboard",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:max-w-6xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <CardTitle className="text-2xl font-bold text-stone-900">
              EK Print — template dashboard
            </CardTitle>
            <Badge variant="secondary">Template</Badge>
          </div>
          <CardDescription>
            Clean starting point for the EK Print app. Replace this page with
            real features.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-stone-600">
            The template ships with authentication, an app shell and shared UI
            components. Add your pages under <code>src/app/(app)/</code>.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
