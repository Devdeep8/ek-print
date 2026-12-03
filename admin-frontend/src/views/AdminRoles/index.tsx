"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { IconLoader, IconPlus, IconRefresh, IconShieldLock, IconTrash } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminRolesService, type AdminRole, type PermissionDefinition } from "@/services/admin-roles.service";

export function AdminRoles() {
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<PermissionDefinition[]>([]);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [roleResult, permissionResult] = await Promise.all([
        adminRolesService.list(),
        adminRolesService.permissions()
      ]);
      setRoles(roleResult.items);
      setPermissions(permissionResult.items);
      setSelected(Object.fromEntries(roleResult.items.map((role) => [role.id, role.permissionKeys])));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load roles and permissions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const groups = useMemo(() => {
    const grouped = new Map<string, PermissionDefinition[]>();
    for (const permission of permissions) {
      grouped.set(permission.group, [...(grouped.get(permission.group) || []), permission]);
    }
    return [...grouped.entries()];
  }, [permissions]);

  const togglePermission = (role: AdminRole, key: string) => {
    if (role.name === "super_admin") return;
    setSelected((current) => {
      const currentKeys = current[role.id] || [];
      return {
        ...current,
        [role.id]: currentKeys.includes(key)
          ? currentKeys.filter((item) => item !== key)
          : [...currentKeys, key]
      };
    });
  };

  const toggleGroup = (role: AdminRole, keys: string[]) => {
    if (role.name === "super_admin") return;
    const current = selected[role.id] || [];
    const allSelected = keys.every((key) => current.includes(key));
    setSelected((values) => ({
      ...values,
      [role.id]: allSelected ? current.filter((key) => !keys.includes(key)) : [...new Set([...current, ...keys])]
    }));
  };

  const save = async (role: AdminRole) => {
    setSavingId(role.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await adminRolesService.updatePermissions(role.id, selected[role.id] || []);
      setRoles((current) => current.map((item) => item.id === role.id ? updated : item));
      setSelected((current) => ({ ...current, [role.id]: updated.permissionKeys }));
      setNotice(`Permissions saved for ${role.name}.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save permissions");
    } finally {
      setSavingId(null);
    }
  };

  const createRole = async () => {
    setError(null);
    try {
      await adminRolesService.create({ name, description });
      setName("");
      setDescription("");
      setCreateOpen(false);
      await load();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create role");
    }
  };

  const removeRole = async (role: AdminRole) => {
    if (!window.confirm(`Delete the ${role.name} role?`)) return;
    setError(null);
    try {
      await adminRolesService.remove(role.id);
      setRoles((current) => current.filter((item) => item.id !== role.id));
      setSelected((current) => {
        const next = { ...current };
        delete next[role.id];
        return next;
      });
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Unable to delete role");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Roles &amp; Permissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">Create roles and choose exactly which admin areas each role can access.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void load()} disabled={loading}><IconRefresh /> Refresh</Button>
          <Button onClick={() => setCreateOpen(true)}><IconPlus /> Create role</Button>
        </div>
      </header>

      {error && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}
      {notice && <div role="status" className="rounded-md border border-primary/30 bg-accent px-3 py-2 text-sm text-accent-foreground">{notice}</div>}
      {loading ? <div className="py-12 text-center text-muted-foreground"><IconLoader className="inline animate-spin" /> Loading roles…</div> : (
        <div className="space-y-4">
          {roles.map((role) => {
            const current = selected[role.id] || [];
            const changed = current.length !== role.permissionKeys.length || current.some((key) => !role.permissionKeys.includes(key));
            return (
              <section key={role.id} className="overflow-hidden rounded-lg border bg-card shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b bg-muted/40 px-4 py-3">
                  <div className="flex items-start gap-3">
                    <IconShieldLock className="mt-1 size-5 text-primary" />
                    <div>
                      <h2 className="font-heading font-semibold capitalize">{role.name.replaceAll("_", " ")}</h2>
                      <p className="text-sm text-muted-foreground">{role.description || "No description"} · {role.memberCount} admin{role.memberCount === 1 ? "" : "s"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{role.name === "super_admin" ? "All permissions" : `${current.length} selected`}</span>
                    {!role.isSystem && <Button size="icon-sm" variant="ghost" aria-label={`Delete ${role.name} role`} onClick={() => void removeRole(role)}><IconTrash className="text-destructive" /></Button>}
                    {role.name !== "super_admin" && <Button size="sm" onClick={() => void save(role)} disabled={!changed || savingId === role.id}>
                      {savingId === role.id && <IconLoader className="animate-spin" />} Save permissions
                    </Button>}
                  </div>
                </div>
                {role.name === "super_admin" && <div className="border-b bg-ek-orange-soft px-4 py-2 text-sm">Super admin always has every registered permission.</div>}
                <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
                  {groups.map(([group, entries]) => {
                    const keys = entries.map((entry) => entry.key);
                    const allSelected = keys.every((key) => current.includes(key));
                    return (
                      <fieldset key={group} className="rounded-md border p-3" disabled={role.name === "super_admin"}>
                        <legend className="px-1 text-sm font-semibold capitalize">{group.replaceAll("_", " ")}</legend>
                        <label className="mb-2 flex items-center gap-2 border-b pb-2 text-xs font-medium text-muted-foreground">
                          <input type="checkbox" checked={role.name === "super_admin" || allSelected} disabled={role.name === "super_admin"} onChange={() => toggleGroup(role, keys)} />
                          Select all
                        </label>
                        <div className="space-y-2">
                          {entries.map((permission) => (
                            <label key={permission.key} className="flex cursor-pointer items-start gap-2 text-sm">
                              <input className="mt-1" type="checkbox" checked={role.name === "super_admin" || current.includes(permission.key)} disabled={role.name === "super_admin"} onChange={() => togglePermission(role, permission.key)} />
                              <span><span className="block">{permission.label}</span><code className="text-xs text-muted-foreground">{permission.key}</code></span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {!roles.length && <div className="rounded-lg border py-12 text-center text-sm text-muted-foreground">No roles have been created yet.</div>}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create role</DialogTitle></DialogHeader>
          <label className="grid gap-1 text-sm font-medium">Role name<Input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. catalog_manager" /></label>
          <label className="grid gap-1 text-sm font-medium">Description<Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What should this role manage?" /></label>
          <p className="text-xs text-muted-foreground">New roles start with no permissions. Select permissions below after creating it.</p>
          <DialogFooter><DialogClose render={<Button variant="outline" />}>Cancel</DialogClose><Button onClick={() => void createRole()} disabled={!name.trim()}>Create role</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
