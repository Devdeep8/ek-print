"use client";

import { useEffect, useState } from "react";
import { IconLoader, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminCommerce, type AdminRecord } from "@/services/admin-commerce.service";

export type Field = { key:string; label:string; type?:"text"|"number"|"textarea"|"select"|"checkbox"; options?:string[]; required?:boolean };

function formatCellValue(value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return JSON.stringify(value) ?? String(value);
}

export function GenericResourceView({ resource, title, description, fields }: { resource:string; title:string; description:string; fields:Field[] }) {
  const [items,setItems]=useState<AdminRecord[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState<string|null>(null);
  const [q,setQ]=useState(""); const [page,setPage]=useState(1); const [totalPages,setTotalPages]=useState(1);
  const [open,setOpen]=useState(false); const [editing,setEditing]=useState<AdminRecord|null>(null); const [values,setValues]=useState<Record<string,any>>({}); const [saving,setSaving]=useState(false); const [formError,setFormError]=useState<string|null>(null);

  const load=async()=>{ setLoading(true);setError(null);try{const data=await adminCommerce.list(resource,{q,page,limit:20});setItems(data.items||[]);setTotalPages(data.pagination?.totalPages||1);}catch(e:any){setError(e?.message||"Unable to load records");}finally{setLoading(false);} };
  useEffect(()=>{load();},[resource,page,q]);
  const startCreate=()=>{setEditing(null);setValues(Object.fromEntries(fields.map(f=>[f.key,f.type==="checkbox"?false:""])));setFormError(null);setOpen(true);};
  const startEdit=(row:AdminRecord)=>{setEditing(row);setValues(Object.fromEntries(fields.map(f=>{const value=row[f.key];return [f.key,f.type==="textarea"&&value!=null&&typeof value==="object"?JSON.stringify(value,null,2):value ?? (f.type==="checkbox"?false:"")]})));setFormError(null);setOpen(true);};
  const submit=async()=>{setSaving(true);setFormError(null);try{if(editing)await adminCommerce.update(resource,editing.id,values);else await adminCommerce.create(resource,values);setOpen(false);await load();}catch(e:any){setFormError(e?.message||"Unable to save record");}finally{setSaving(false);} };
  const remove=async(row:AdminRecord)=>{if(!confirm(`Delete "${row.name||row.title||row.eventKey||row.id}"?`))return;try{await adminCommerce.remove(resource,row.id);await load();}catch(e:any){setError(e?.message||"Unable to delete record");} };

  return <div className="mx-auto max-w-6xl space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-heading text-2xl font-semibold">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{description}</p></div><Button onClick={startCreate}><IconPlus/>Add {title.replace(/s$/,"")}</Button></div>
    <div className="flex gap-2"><Input value={q} onChange={e=>{setPage(1);setQ(e.target.value)}} placeholder="Search..." className="max-w-sm"/></div>
    {error&&<div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm"><thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground"><tr>{fields.slice(0,5).map(f=><th key={f.key} className="px-4 py-3 text-left">{f.label}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>
        {loading?<tr><td colSpan={7} className="py-10 text-center text-muted-foreground"><IconLoader className="inline animate-spin"/> Loading...</td></tr>:items.length===0?<tr><td colSpan={7} className="py-12 text-center text-muted-foreground">No records found.</td></tr>:items.map(row=><tr key={row.id} className="border-t">{fields.slice(0,5).map(f=><td key={f.key} className="max-w-48 truncate px-4 py-3">{formatCellValue(row[f.key])}</td>)}<td className="px-4 py-3"><div className="flex justify-end gap-1"><Button size="icon-sm" variant="ghost" onClick={()=>startEdit(row)} aria-label="Edit"><IconPencil/></Button><Button size="icon-sm" variant="ghost" className="text-destructive" onClick={()=>remove(row)} aria-label="Delete"><IconTrash/></Button></div></td></tr>)}
      </tbody></table>
      <div className="flex items-center justify-end gap-2 border-t px-4 py-3"><Button size="sm" variant="outline" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</Button><span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span><Button size="sm" variant="outline" disabled={page>=totalPages} onClick={()=>setPage(page+1)}>Next</Button></div>
    </div>

    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{editing?`Edit ${title}`:`Add ${title}`}</DialogTitle></DialogHeader>{formError&&<div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</div>}<div className="grid gap-3">{fields.map(f=>f.type==="textarea"?<label key={f.key} className="grid gap-1 text-sm font-medium">{f.label}<Textarea value={values[f.key]||""} onChange={e=>setValues({...values,[f.key]:e.target.value})}/></label>:f.type==="select"?<label key={f.key} className="grid gap-1 text-sm font-medium">{f.label}<select className="h-9 rounded-md border bg-background px-3" value={values[f.key]||""} onChange={e=>setValues({...values,[f.key]:e.target.value})}>{f.options?.map(o=><option key={o} value={o}>{o}</option>)}</select></label>:f.type==="checkbox"?<label key={f.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!values[f.key]} onChange={e=>setValues({...values,[f.key]:e.target.checked})}/>{f.label}</label>:<label key={f.key} className="grid gap-1 text-sm font-medium">{f.label}<Input required={f.required} type={f.type||"text"} value={values[f.key]??""} onChange={e=>setValues({...values,[f.key]:f.type==="number"?(e.target.value===""?"":Number(e.target.value)):e.target.value})}/></label>)}</div><DialogFooter><DialogClose render={<Button variant="outline"/>}>Cancel</DialogClose><Button onClick={submit} disabled={saving}>{saving&&<IconLoader className="animate-spin"/>}{editing?"Save changes":"Create"}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
