"use client";

// src/app/(admin)/dashboard/page.tsx
// Auth guard + header live in the (admin) layout — this is pure page content.
// E-commerce stat cards are placeholders until the catalog/orders/quotes
// APIs land in later sprints (TEAM_AND_SPRINTS.md §3) — clearly marked,
// per standing rule 3. Recent activity is live data from the audit API.
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/store/auth.store";
import { auditLogsService, type AuditLog } from "@/services/audit-logs.service";

/** Latest audit entries — quick "who did what recently" glance */
function RecentActivity() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    auditLogsService.list({ limit: 5 })
      .then((res) => setLogs(res.items))
      .catch(() => setError(true));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>
          Latest logins and changes —{" "}
          <Link href="/system/audit-logs" className="underline underline-offset-4">
            view full audit trail
          </Link>
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="text-sm text-muted-foreground">Could not load recent activity.</p>
        ) : logs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
        ) : (
          <ul className="space-y-2">
            {logs.map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-medium">{log.actorEmail ?? "Unknown"}</span>{" "}
                  <span className="text-muted-foreground">
                    · {log.action.replace("_", " ")} · {log.entity}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { admin } = useAuthStore();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-heading text-lg font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in{admin ? ` as ${admin.email}` : ""} — store overview. Commerce stats arrive as
          each module ships.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Products</CardTitle>
            <CardDescription>Catalog — lands with the catalog sprint</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-muted-foreground">—</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Orders</CardTitle>
            <CardDescription>Store orders — lands with checkout &amp; payments</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-muted-foreground">—</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Quotes</CardTitle>
            <CardDescription>Bulk-order quotes — lands with the quotes sprint</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-muted-foreground">—</CardContent>
        </Card>
      </div>

      <RecentActivity />
    </div>
  );
}
