"use client";

import { useCallback, useEffect, useState } from "react";
import { IconLoader, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RichTextEditor } from "@/common/components/RichTextEditor";
import { CloudinaryImageField } from "@/common/components/CloudinaryImageField";
import { adminCommerce, type AdminRecord } from "@/services/admin-commerce.service";

export type Field = {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select" | "checkbox" | "html" | "image";
  options?: string[];
  required?: boolean;
  defaultValue?: string | boolean;
  visibleWhen?: { field: string; value: string };
};

type FilterTab = { label: string; value: string };
type StagedImage = { key: string; label: string; required?: boolean };

function formatCellValue(value: unknown, type?: Field["type"]): string {
  if (value == null) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string") {
    return type === "html" ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || "—" : value;
  }
  if (typeof value === "number") return String(value);
  return JSON.stringify(value) ?? String(value);
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function GenericResourceView({
  resource,
  title,
  description,
  fields,
  filterParam,
  filterTabs,
  tableFields,
  stagedImages
}: {
  resource: string;
  title: string;
  description: string;
  fields: Field[];
  filterParam?: string;
  filterTabs?: FilterTab[];
  tableFields?: Field[];
  stagedImages?: StagedImage[];
}) {
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedFilter, setSelectedFilter] = useState(filterTabs?.[0]?.value ?? "");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminRecord | null>(null);
  const [dialogStep, setDialogStep] = useState<1 | 2>(1);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const columns = tableFields ?? fields.slice(0, 5);

  const load = useCallback(async () => {
    try {
      const data = await adminCommerce.list(resource, {
        q,
        page,
        limit: 20,
        ...(filterParam && selectedFilter ? { [filterParam]: selectedFilter } : {})
      });
      setError(null);
      setItems(data.items || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (cause) {
      setError(getErrorMessage(cause, "Unable to load records"));
    } finally {
      setLoading(false);
    }
  }, [filterParam, page, q, resource, selectedFilter]);
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  const startCreate = () => {
    setEditing(null);
    setDialogStep(1);
    setValues(Object.fromEntries(fields.map(f => [
      f.key,
      f.key === filterParam && selectedFilter
        ? selectedFilter
        : f.defaultValue ?? (f.type === "checkbox" ? false : "")
    ])));
    setFormError(null);
    setOpen(true);
  };
  const startEdit = (row: AdminRecord) => {
    setEditing(row);
    setDialogStep(1);
    setValues(Object.fromEntries(fields.map(f => {
      const value = row[f.key];
      return [
        f.key,
        f.type === "textarea" && value != null && typeof value === "object"
          ? JSON.stringify(value, null, 2)
          : value ?? (f.type === "checkbox" ? false : "")
      ];
    })));
    setFormError(null);
    setOpen(true);
  };
  const fieldValue = (key: string) => {
    const value = values[key];
    return typeof value === "string" || typeof value === "number" ? String(value) : "";
  };
  const saveDetails = async () => {
    const stagedKeys = new Set(stagedImages?.map(image => image.key) ?? []);
    const missing = fields.find(f =>
      f.required &&
      !stagedKeys.has(f.key) &&
      (!f.visibleWhen || values[f.visibleWhen.field] === f.visibleWhen.value) &&
      !String(values[f.key] ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim()
    );
    if (missing) {
      setFormError(`${missing.label} is required`);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const saved = editing
        ? await adminCommerce.update(resource, editing.id, values)
        : await adminCommerce.create(resource, values);
      setEditing(saved);
      setValues(current => ({ ...current, ...saved }));
      if (stagedImages?.length) {
        setDialogStep(2);
        await load();
      } else {
        setOpen(false);
        setLoading(true);
        await load();
      }
    } catch (cause) {
      setFormError(getErrorMessage(cause, "Unable to save record"));
    } finally {
      setSaving(false);
    }
  };
  const saveStagedImage = async (key: string, url: string) => {
    if (!editing) throw new Error("Save the record details before uploading images.");
    const saved = await adminCommerce.update(resource, editing.id, { [key]: url });
    setEditing(saved);
    setValues(current => ({ ...current, [key]: saved[key] ?? url }));
    await load();
  };
  const submit = async () => {
    const missing = fields.find(f =>
      f.required &&
      (!f.visibleWhen || values[f.visibleWhen.field] === f.visibleWhen.value) &&
      !String(values[f.key] ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim()
    );
    if (missing) {
      setFormError(`${missing.label} is required`);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) await adminCommerce.update(resource, editing.id, values);
      else await adminCommerce.create(resource, values);
      setOpen(false);
      setLoading(true);
      await load();
    } catch (cause) {
      setFormError(getErrorMessage(cause, "Unable to save record"));
    } finally {
      setSaving(false);
    }
  };
  const remove = async (row: AdminRecord) => {
    if (!confirm(`Delete "${row.name || row.title || row.eventKey || row.id}"?`)) return;
    try {
      await adminCommerce.remove(resource, row.id);
      setLoading(true);
      await load();
    } catch (cause) {
      setError(getErrorMessage(cause, "Unable to delete record"));
    }
  };

  return <div className="mx-auto max-w-6xl space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-heading text-2xl font-semibold">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{description}</p></div><Button onClick={startCreate}><IconPlus/>Add {title.replace(/s$/,"")}</Button></div>
    {filterTabs&&<div role="tablist" aria-label={`${title} channels`} className="flex flex-wrap gap-2 border-b">
      {filterTabs.map(tab=><Button
        key={tab.value}
        type="button"
        role="tab"
        aria-selected={selectedFilter===tab.value}
        variant={selectedFilter===tab.value?"secondary":"ghost"}
        className="rounded-b-none"
        onClick={()=>{if(tab.value!==selectedFilter){setLoading(true);setPage(1);setSelectedFilter(tab.value);}}}
      >{tab.label}</Button>)}
    </div>}
    <div className="flex gap-2"><Input value={q} onChange={e=>{setLoading(true);setPage(1);setQ(e.target.value)}} placeholder="Search..." className="max-w-sm"/></div>
    {error&&<div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm"><thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground"><tr>{columns.map((f,index)=><th key={`${f.key}-${index}`} className="px-4 py-3 text-left">{f.label}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>
        {loading?<tr><td colSpan={columns.length+1} className="py-10 text-center text-muted-foreground"><IconLoader className="inline animate-spin"/> Loading...</td></tr>:items.length===0?<tr><td colSpan={columns.length+1} className="py-12 text-center text-muted-foreground">No records found.</td></tr>:items.map(row=><tr key={row.id} className="border-t">{columns.map((f,index)=><td key={`${f.key}-${index}`} className="max-w-48 truncate px-4 py-3">{formatCellValue(row[f.key],f.type)}</td>)}<td className="px-4 py-3"><div className="flex justify-end gap-1"><Button size="icon-sm" variant="ghost" onClick={()=>startEdit(row)} aria-label="Edit"><IconPencil/></Button><Button size="icon-sm" variant="ghost" className="text-destructive" onClick={()=>remove(row)} aria-label="Delete"><IconTrash/></Button></div></td></tr>)}
      </tbody></table>
      <div className="flex items-center justify-end gap-2 border-t px-4 py-3"><Button size="sm" variant="outline" disabled={page<=1} onClick={()=>{setLoading(true);setPage(page-1)}}>Previous</Button><span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span><Button size="sm" variant="outline" disabled={page>=totalPages} onClick={()=>{setLoading(true);setPage(page+1)}}>Next</Button></div>
    </div>

    <Dialog open={open} onOpenChange={nextOpen => {
      if (!saving) setOpen(nextOpen);
    }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {stagedImages?.length
              ? `${editing ? "Edit" : "Add"} ${title} · Step ${dialogStep} of 2`
              : editing ? `Edit ${title}` : `Add ${title}`}
          </DialogTitle>
        </DialogHeader>
        {formError && (
          <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </div>
        )}
        {dialogStep === 1 && <div className="grid gap-3">
          {fields
            .filter(field => !stagedImages?.some(image => image.key === field.key))
            .filter(f => !f.visibleWhen || values[f.visibleWhen.field] === f.visibleWhen.value)
            .map((field, index) => (
              <div key={`${field.key}-${field.label}-${index}`}>
                {field.type === "html" ? (
                  <label className="grid gap-1 text-sm font-medium">
                    {field.label}
                    <RichTextEditor
                      value={fieldValue(field.key)}
                      onChange={html => setValues(current => ({ ...current, [field.key]: html }))}
                      placeholder="Write rich content…"
                    />
                  </label>
                ) : field.type === "image" ? (
                  <CloudinaryImageField
                    label={field.label}
                    value={fieldValue(field.key)}
                    required={field.required}
                    onUpload={async url => setValues(current => ({ ...current, [field.key]: url }))}
                  />
                ) : field.type === "textarea" ? (
                  <label className="grid gap-1 text-sm font-medium">
                    {field.label}
                    <Textarea
                      required={field.required}
                      value={fieldValue(field.key)}
                      onChange={event => setValues(current => ({ ...current, [field.key]: event.target.value }))}
                    />
                  </label>
                ) : field.type === "select" ? (
                  <label className="grid gap-1 text-sm font-medium">
                    {field.label}
                    <select
                      required={field.required}
                      className="h-9 rounded-md border bg-background px-3"
                      value={fieldValue(field.key)}
                      onChange={event => setValues(current => ({ ...current, [field.key]: event.target.value }))}
                    >
                      {field.options?.map(option => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </label>
                ) : field.type === "checkbox" ? (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={values[field.key] === true}
                      onChange={event => setValues(current => ({ ...current, [field.key]: event.target.checked }))}
                    />
                    {field.label}
                  </label>
                ) : (
                  <label className="grid gap-1 text-sm font-medium">
                    {field.label}
                    <Input
                      required={field.required}
                      type={field.type || "text"}
                      value={fieldValue(field.key)}
                      onChange={event => setValues(current => ({
                        ...current,
                        [field.key]: field.type === "number"
                          ? (event.target.value === "" ? "" : Number(event.target.value))
                          : event.target.value
                      }))}
                    />
                  </label>
                )}
              </div>
            ))}
        </div>}
        {dialogStep === 2 && stagedImages && (
          <div className="grid gap-6">
            <p className="text-sm text-muted-foreground">
              The banner details are saved. Upload images to Cloudinary; each image URL is saved to this banner as soon as its upload completes.
            </p>
            {stagedImages.map(image => (
              <CloudinaryImageField
                key={image.key}
                label={image.label}
                value={fieldValue(image.key)}
                required={image.required}
                disabled={saving}
                onUpload={url => saveStagedImage(image.key, url)}
              />
            ))}
          </div>
        )}
        <DialogFooter>
          {dialogStep === 1 ? (
            <>
              <DialogClose render={<Button variant="outline" />} disabled={saving}>Cancel</DialogClose>
              <Button onClick={stagedImages?.length ? saveDetails : submit} disabled={saving}>
                {saving && <IconLoader className="animate-spin" />}
                {stagedImages?.length ? "Next: upload images" : editing ? "Save changes" : "Create"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setDialogStep(1)} disabled={saving}>Back to details</Button>
              <Button onClick={() => setOpen(false)} disabled={saving}>
                {stagedImages?.some(image => image.required && !fieldValue(image.key)) ? "Save and finish later" : "Finish"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
