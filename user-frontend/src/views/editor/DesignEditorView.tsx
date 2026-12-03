"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown, ArrowRight, ArrowUp, Check, ChevronDown, Circle, Copy, Download,
  Eye, EyeOff, ImagePlus, Layers3, Loader2, Minus, MousePointer2, Plus,
  Redo2, RectangleHorizontal, Save, Trash2, Type, Undo2,
} from "lucide-react";
import { API_BASE_URL, getAuthToken } from "@/services/api.service";
import { catalogService, type ProductDetail, type ProductEditorSetup } from "@/services/catalog.service";
import { designService, type DesignDocument, type DesignProject, type DesignSurface } from "@/services/design.service";
import { useAuthStore } from "@/store/auth.store";

type FabricCanvas = import("fabric").Canvas;
type FabricObject = import("fabric").FabricObject;
type FabricText = FabricObject & { text?: string; fontSize?: number; fontFamily?: string; fontWeight?: string | number };
type TemplateId = "forest" | "minimal" | "citrus";
const serializeCanvas = (canvas: FabricCanvas) => {
  const serialized = canvas.toObject(["assetId"]) as Record<string, unknown>;
  const objects = Array.isArray(serialized.objects) ? serialized.objects as Array<Record<string, unknown>> : [];
  serialized.objects = objects.map((object) => object.assetId
    ? { ...object, src: `/api/v1/designs/assets/${object.assetId}` }
    : object);
  return serialized;
};

function blobAsDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not load image."));
    reader.onerror = () => reject(new Error("Could not load image."));
    reader.readAsDataURL(blob);
  });
}

async function surfaceWithLoadedAssets(surface: DesignSurface): Promise<DesignSurface> {
  const assets = new Map<string, string>();
  const ids = new Set<string>();
  const objects = Array.isArray(surface.canvas.objects) ? surface.canvas.objects as Array<Record<string, unknown>> : [];
  for (const object of objects) if (typeof object.assetId === "string") ids.add(object.assetId);
  await Promise.all([...ids].map(async (id) => {
    const blob = await designService.assetBlob(id);
    assets.set(id, await blobAsDataUrl(blob));
  }));
  return {
    ...surface,
    canvas: {
      ...surface.canvas,
      objects: objects.map((object) => typeof object.assetId === "string" && assets.has(object.assetId)
        ? { ...object, src: assets.get(object.assetId) }
        : object),
    },
  };
}

const PX_PER_MM = 10;
const MAX_HISTORY = 50;
const FONT_FAMILIES = ["Arial", "Helvetica", "Georgia", "Verdana", "Trebuchet MS"];
const TEMPLATE_NAMES: Record<TemplateId, string> = {
  forest: "Forest studio",
  minimal: "Quiet modern",
  citrus: "Bright citrus",
};

function productEditorSetup(product: ProductDetail): ProductEditorSetup | null {
  return product.specJson?.editor ?? null;
}

function getSize(setup: ProductEditorSetup, variant: ProductDetail["variants"][number] | undefined) {
  const sizeCode = variant?.optionComboJson.size;
  const selectedSize = sizeCode ? setup.variantSizes?.[sizeCode] : undefined;
  return {
    trimWidthMm: selectedSize?.trimWidthMm ?? setup.trimWidthMm,
    trimHeightMm: selectedSize?.trimHeightMm ?? setup.trimHeightMm,
  };
}

function surfaceLabel(id: string) {
  const labels: Record<string, string> = {
    front: "Front", back: "Back", outside: "Outside", inside: "Inside", cover: "Cover",
  };
  if (labels[id]) return labels[id];
  const page = /^page-(\d+)$/.exec(id);
  return page ? `Page ${page[1]}` : id.replaceAll("-", " ");
}

function logicalArtboard(setup: ProductEditorSetup, trimWidthMm: number, trimHeightMm: number) {
  const widthMm = trimWidthMm + setup.bleedMm * 2;
  const heightMm = trimHeightMm + setup.bleedMm * 2;
  const pxPerMm = Math.min(PX_PER_MM, 1400 / Math.max(widthMm, heightMm));
  return {
    widthMm,
    heightMm,
    pxPerMm,
    width: Math.round(widthMm * pxPerMm),
    height: Math.round(heightMm * pxPerMm),
  };
}

function makeTemplate(canvas: FabricCanvas, template: TemplateId, width: number, height: number) {
  const { Rect, Circle, IText } = requireFabric();
  const scale = Math.min(width, height);
  const pad = scale * 0.14;
  const titleSize = Math.max(25, scale * 0.11);
  const bodySize = Math.max(15, scale * 0.052);
  const lineSize = Math.max(12, scale * 0.038);
  const dark = template !== "citrus";
  const background = template === "forest" ? "#174C37" : "#FFFFFF";
  const accent = template === "minimal" ? "#F58634" : "#00A859";
  canvas.backgroundColor = background;

  if (template === "forest") {
    canvas.add(new Rect({ left: width * 0.66, top: 0, width: width * 0.34, height, fill: "#00A859", selectable: false, evented: false }));
    canvas.add(new Circle({ left: width * 0.72, top: height * 0.13, radius: scale * 0.11, fill: "#F58634", opacity: 0.95 }));
  } else if (template === "minimal") {
    canvas.add(new Rect({ left: pad, top: pad, width: width - pad * 2, height: Math.max(8, height * 0.025), fill: accent, selectable: false, evented: false }));
    canvas.add(new Circle({ left: width * 0.78, top: height * 0.18, radius: scale * 0.09, fill: "#EAF6EF" }));
  } else {
    canvas.add(new Rect({ left: 0, top: 0, width, height: height * 0.54, fill: "#174C37", selectable: false, evented: false }));
    canvas.add(new Circle({ left: width * 0.68, top: height * 0.11, radius: scale * 0.12, fill: accent }));
    canvas.add(new Circle({ left: width * 0.76, top: height * 0.2, radius: scale * 0.055, fill: "#F58634" }));
  }

  const textColor = dark ? "#FFFFFF" : "#174C37";
  const textLeft = template === "forest" ? pad : pad * 1.3;
  const titleTop = template === "citrus" ? height * 0.61 : height * 0.23;
  canvas.add(new IText("YOUR BRAND", {
    left: textLeft, top: titleTop, originX: "left", originY: "top", fontFamily: "Arial", fontSize: titleSize,
    fontWeight: "bold", fill: textColor, editable: true, splitByGrapheme: false,
  }));
  canvas.add(new IText("A clearer way to stand out", {
    left: textLeft, top: titleTop + titleSize * 1.55, originX: "left", originY: "top", fontFamily: "Arial", fontSize: bodySize,
    fill: dark ? "#D8E8DE" : "#51645A", editable: true,
  }));
  canvas.add(new IText("hello@yourbrand.in   ·   +91 98765 43210", {
    left: textLeft, top: height - pad * 1.9, originX: "left", originY: "top", fontFamily: "Arial", fontSize: lineSize,
    fill: dark ? "#D8E8DE" : "#65776D", editable: true,
  }));
  canvas.renderAll();
}

// Loaded lazily in the browser so Fabric never enters the server component graph.
let fabricModule: typeof import("fabric") | null = null;
function requireFabric() {
  if (!fabricModule) throw new Error("The design canvas is still loading.");
  return fabricModule;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function combineSurfaceSvgs(surfaces: Array<{ id: string; svg: string }>, widthMm: number, heightMm: number, bleedMm: number) {
  if (surfaces.length === 0) throw new Error("There are no product surfaces to export.");

  const svgNamespace = "http://www.w3.org/2000/svg";
  const xlinkNamespace = "http://www.w3.org/1999/xlink";
  const gapMm = 5;
  const trimWidthMm = widthMm - bleedMm * 2;
  const trimHeightMm = heightMm - bleedMm * 2;
  if (trimWidthMm <= 0 || trimHeightMm <= 0) throw new Error("The product trim dimensions are invalid.");
  const combinedWidthMm = trimWidthMm * surfaces.length + gapMm * (surfaces.length - 1);
  const output = document.implementation.createDocument(svgNamespace, "svg", null);
  const root = output.documentElement;
  root.setAttribute("xmlns", svgNamespace);
  root.setAttribute("xmlns:xlink", xlinkNamespace);
  root.setAttribute("width", `${combinedWidthMm}mm`);
  root.setAttribute("height", `${trimHeightMm}mm`);
  root.setAttribute("viewBox", `0 0 ${combinedWidthMm} ${trimHeightMm}`);
  const definitions = output.createElementNS(svgNamespace, "defs");
  root.appendChild(definitions);

  surfaces.forEach(({ id, svg }, index) => {
    const parsed = new DOMParser().parseFromString(svg, "image/svg+xml");
    if (parsed.querySelector("parsererror") || parsed.documentElement.localName !== "svg") {
      throw new Error(`Could not prepare the ${surfaceLabel(id).toLowerCase()} surface for export.`);
    }
    const viewBox = parsed.documentElement.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
    if (!viewBox || viewBox.length !== 4 || !viewBox.every(Number.isFinite) || viewBox[2] <= 0 || viewBox[3] <= 0) {
      throw new Error(`The ${surfaceLabel(id).toLowerCase()} surface has invalid vector dimensions.`);
    }

    const prefix = `surface-${index}-`;
    const elements = Array.from(parsed.documentElement.querySelectorAll("*"));
    const idMap = new Map(elements.flatMap((element) => {
      const currentId = element.getAttribute("id");
      return currentId ? [[currentId, `${prefix}${currentId}`] as [string, string]] : [];
    }));

    for (const element of elements) {
      if (element.hasAttribute("id")) {
        element.setAttribute("id", idMap.get(element.getAttribute("id")!)!);
      }
      for (const attribute of Array.from(element.attributes)) {
        let namespacedValue = attribute.value
          .replace(/url\(#([^)]+)\)/g, (match, ref: string) => idMap.has(ref) ? `url(#${idMap.get(ref)})` : match)
          .replace(/^#(.+)$/, (match, ref: string) => idMap.has(ref) ? `#${idMap.get(ref)}` : match);
        if (attribute.name === "aria-labelledby" || attribute.name === "aria-describedby") {
          namespacedValue = namespacedValue.split(/\s+/).map((ref) => idMap.get(ref) ?? ref).join(" ");
        }
        if (namespacedValue !== attribute.value) element.setAttributeNS(attribute.namespaceURI, attribute.name, namespacedValue);
      }
      if (element.localName === "style" && element.textContent) {
        element.textContent = element.textContent.replace(/url\(#([^)]+)\)/g, (match, ref: string) =>
          idMap.has(ref) ? `url(#${idMap.get(ref)})` : match);
      }
    }

    const group = output.createElementNS(svgNamespace, "g");
    group.setAttribute("data-surface", id);
    group.setAttribute("aria-label", surfaceLabel(id));
    const clipId = `surface-trim-${index}`;
    const clipPath = output.createElementNS(svgNamespace, "clipPath");
    clipPath.setAttribute("id", clipId);
    clipPath.setAttribute("clipPathUnits", "userSpaceOnUse");
    const trimClip = output.createElementNS(svgNamespace, "rect");
    const scaleX = widthMm / viewBox[2];
    const scaleY = heightMm / viewBox[3];
    trimClip.setAttribute("x", String(viewBox[0] + bleedMm / scaleX));
    trimClip.setAttribute("y", String(viewBox[1] + bleedMm / scaleY));
    trimClip.setAttribute("width", String(trimWidthMm / scaleX));
    trimClip.setAttribute("height", String(trimHeightMm / scaleY));
    clipPath.appendChild(trimClip);
    definitions.appendChild(clipPath);
    group.setAttribute("clip-path", `url(#${clipId})`);
    const title = output.createElementNS(svgNamespace, "title");
    title.textContent = surfaceLabel(id);
    group.appendChild(title);
    group.setAttribute("transform", `translate(${index * (trimWidthMm + gapMm) - bleedMm} ${-bleedMm}) scale(${scaleX} ${scaleY}) translate(${-viewBox[0]} ${-viewBox[1]})`);

    for (const child of Array.from(parsed.documentElement.children)) {
      if (child.localName === "defs") {
        for (const definition of Array.from(child.children)) definitions.appendChild(output.importNode(definition, true));
      } else if (child.localName !== "title" && child.localName !== "desc") {
        group.appendChild(output.importNode(child, true));
      }
    }
    root.appendChild(group);
  });

  return new XMLSerializer().serializeToString(output);
}

export function DesignEditorView({ slug, requestedVariantId, requestedDesignId, requestedQuantity }: { slug: string; requestedVariantId?: string; requestedDesignId?: string; requestedQuantity?: string }) {
  const router = useRouter();
  const { authenticated, hydrated } = useAuthStore();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [activeSurface, setActiveSurface] = useState("front");
  const [surfaceIds, setSurfaceIds] = useState<string[]>(["front"]);
  const [selected, setSelected] = useState<FabricObject | null>(null);
  const [selectedSnapshot, setSelectedSnapshot] = useState({ text: "", fill: "#174C37", fontSize: 36, fontFamily: "Arial", opacity: 1 });
  const [projects, setProjects] = useState<DesignProject[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState("Untitled design");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState("Saved in this browser");
  const [showGuides, setShowGuides] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [canvasScale, setCanvasScale] = useState(0.7);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [template, setTemplate] = useState<TemplateId>("forest");
  const [assetBusy, setAssetBusy] = useState(false);
  const [warningMessage, setWarningMessage] = useState<string[]>([]);
  const canvasElement = useRef<HTMLCanvasElement>(null);
  const stageElement = useRef<HTMLDivElement>(null);
  const uploadElement = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<FabricCanvas | null>(null);
  const docRef = useRef<DesignDocument | null>(null);
  const currentSurfaceRef = useRef(activeSurface);
  const projectRef = useRef<string | null>(projectId);
  const revisionRef = useRef(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightSave = useRef(false);
  const saveQueued = useRef(false);
  const saveDesignRef = useRef<() => Promise<void>>(async () => {});
  const restoring = useRef(false);
  const history = useRef<string[]>([]);
  const historyIndex = useRef(-1);
  const openedDesignId = useRef<string | null>(null);

  const editor = product ? productEditorSetup(product) : null;
  const selectedVariant = product?.variants.find((variant) => variant.id === requestedVariantId)
    ?? product?.variants.find((variant) => variant.isActive);
  const artboard = editor ? logicalArtboard(editor, ...Object.values(getSize(editor, selectedVariant)) as [number, number]) : null;
  const storageKey = `ek-design-draft:${slug}:${requestedVariantId ?? "default"}`;

  const applyDoc = useCallback(async (document: DesignDocument, surfaceId?: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nextSurface = surfaceId ?? document.surfaces[0]?.id ?? "front";
    const payload = document.surfaces.find((surface) => surface.id === nextSurface)?.canvas;
    if (!payload) return;
    const surface = document.surfaces.find((item) => item.id === nextSurface);
    if (!surface) return;
    restoring.current = true;
    const hydratedSurface = await surfaceWithLoadedAssets(surface);
    await canvas.loadFromJSON(hydratedSurface.canvas);
    canvas.requestRenderAll();
    restoring.current = false;
    setWarningMessage(validateCanvas(canvas, artboard, editor));
    docRef.current = document;
    setActiveSurface(nextSurface);
    currentSurfaceRef.current = nextSurface;
    setSurfaceIds(document.surfaces.map((surface) => surface.id));
    setSelected(null);
    history.current = [JSON.stringify(serializeCanvas(canvas))];
    historyIndex.current = 0;
    setCanUndo(false);
    setCanRedo(false);
  }, [artboard, editor]);

  const captureDocument = useCallback(() => {
    const canvas = canvasRef.current;
    const current = docRef.current;
    if (!canvas || !current) return current;
    const snapshot = serializeCanvas(canvas);
    const surface = current.surfaces.find((item) => item.id === currentSurfaceRef.current);
    const surfaces = current.surfaces.map((item) => item.id === currentSurfaceRef.current
      ? { ...item, canvas: snapshot }
      : item);
    if (!surface) surfaces.push({ id: currentSurfaceRef.current, label: surfaceLabel(currentSurfaceRef.current), canvas: snapshot });
    const next: DesignDocument = { ...current, surfaces, updatedAt: new Date().toISOString() };
    docRef.current = next;
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Private mode or full storage; server autosave remains available. */ }
    return next;
  }, [storageKey]);

  const refreshSelection = useCallback((object?: FabricObject | null) => {
    const active = object ?? canvasRef.current?.getActiveObject() ?? null;
    setSelected(active);
    if (!active) return;
    const textObject = active as FabricText;
    setSelectedSnapshot({
      text: textObject.text ?? "",
      fill: typeof active.fill === "string" ? active.fill : "#174C37",
      fontSize: textObject.fontSize ?? 36,
      fontFamily: textObject.fontFamily ?? "Arial",
      opacity: active.opacity ?? 1,
    });
  }, []);

  const commitHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || restoring.current) return;
    const snapshot = JSON.stringify(serializeCanvas(canvas));
    const entries = history.current.slice(0, historyIndex.current + 1);
    if (entries.at(-1) === snapshot) return;
    entries.push(snapshot);
    if (entries.length > MAX_HISTORY) entries.shift();
    history.current = entries;
    historyIndex.current = entries.length - 1;
    setCanUndo(historyIndex.current > 0);
    setCanRedo(false);
    const document = captureDocument();
    if (document) setDirty(true);
    setSaveMessage(authenticated ? "Changes not saved" : "Saved in this browser");
    refreshSelection();
    const bounds = validateCanvas(canvas, artboard, editor);
    setWarningMessage(bounds);
  }, [artboard, authenticated, captureDocument, editor, refreshSelection]);

  const scheduleSave = useCallback(() => {
    if (!authenticated || !docRef.current || !product) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void saveDesignRef.current(); }, 1200);
  }, [authenticated, product]);

  const saveDesign = useCallback(async () => {
    if (!authenticated || !product) return;
    if (inFlightSave.current) { saveQueued.current = true; return; }
    const documentJson = captureDocument();
    if (!documentJson) return;
    inFlightSave.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const saved = projectRef.current
        ? await designService.update(projectRef.current, { name: projectName.trim() || "Untitled design", expectedRevision: revisionRef.current, documentJson })
        : await designService.create({ productId: product.id, name: projectName.trim() || "Untitled design", schemaVersion: 1, documentJson });
      projectRef.current = saved.id;
      revisionRef.current = saved.revision;
      setProjectId(saved.id);
      setProjects((current) => [saved, ...current.filter((project) => project.id !== saved.id)]);
      setDirty(false);
      setSaveMessage(`Saved ${new Date(saved.updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`);
      if (!requestedDesignId) {
        const params = new URLSearchParams(window.location.search);
        params.set("designId", saved.id);
        router.replace(`/products/${slug}/design?${params.toString()}`, { scroll: false });
      }
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Could not save this design.");
    } finally {
      inFlightSave.current = false;
      setSaving(false);
      if (saveQueued.current) {
        saveQueued.current = false;
        scheduleSave();
      }
    }
  }, [authenticated, captureDocument, product, projectName, requestedDesignId, router, scheduleSave, slug]);
  saveDesignRef.current = saveDesign;

  useEffect(() => {
    let alive = true;
    catalogService.getProductBySlug(slug)
      .then((data) => { if (alive) setProduct(data); })
      .catch((cause) => { if (alive) setError(cause instanceof Error ? cause.message : "Product details could not be loaded."); });
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => {
    if (!hydrated || !authenticated || !product) return;
    designService.list(product.id).then(setProjects).catch(() => setSaveError("Saved designs could not be loaded."));
  }, [authenticated, hydrated, product]);

  useEffect(() => {
    if (!hydrated || !authenticated || !canvasReady || !requestedDesignId || openedDesignId.current === requestedDesignId) return;
    openedDesignId.current = requestedDesignId;
    void loadProject(requestedDesignId);
  // loadProject intentionally changes with current canvas state; query IDs open once per URL.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, canvasReady, hydrated, requestedDesignId]);

  useEffect(() => {
    if (!product || !editor || !artboard || !canvasElement.current) return;
    let disposed = false;
    let unbind: (() => void) | null = null;
    void import("fabric").then(async (module) => {
      fabricModule = module;
      if (disposed || !canvasElement.current) return;
      const canvas = new module.Canvas(canvasElement.current, {
        width: artboard.width,
        height: artboard.height,
        backgroundColor: "#FFFFFF",
        preserveObjectStacking: true,
        selection: true,
        enableRetinaScaling: true,
        stopContextMenu: true,
        fireRightClick: false,
      });
      canvasRef.current = canvas;
      const dimensions = getSize(editor, selectedVariant);
      const configuredSurfaces = selectedVariant?.optionComboJson.sides === "single"
        ? editor.surfaces.filter((surface) => surface !== "back")
        : editor.surfaces;
      const ids = configuredSurfaces.length ? configuredSurfaces : ["front"];
      setSurfaceIds(ids);
      const front = ids[0];
      restoring.current = true;
      makeTemplate(canvas, "forest", artboard.width, artboard.height);
      const blank = { version: module.version, objects: [], background: "#FFFFFF" } as Record<string, unknown>;
      let initial: DesignDocument = {
        version: 1,
        productSlug: product.slug,
        variantId: selectedVariant?.id ?? null,
        surfaces: ids.map((id) => ({ id, label: surfaceLabel(id), canvas: id === front ? serializeCanvas(canvas) : blank })),
        updatedAt: new Date().toISOString(),
        printSpec: {
          trimWidthMm: dimensions.trimWidthMm,
          trimHeightMm: dimensions.trimHeightMm,
          bleedMm: editor.bleedMm,
          safeMarginMm: editor.safeMarginMm,
        },
      };
      const localDraft = window.localStorage.getItem(storageKey);
      if (localDraft) {
        try {
          const parsed = JSON.parse(localDraft) as DesignDocument;
          if (parsed.version === 1 && parsed.productSlug === product.slug && parsed.surfaces?.length) initial = parsed;
        } catch { window.localStorage.removeItem(storageKey); }
      }
      docRef.current = initial;
      const initialSurface = initial.surfaces.find((surface) => surface.id === front);
      const hydratedInitialSurface = initialSurface ? await surfaceWithLoadedAssets(initialSurface) : null;
      await canvas.loadFromJSON(hydratedInitialSurface?.canvas ?? blank).then(() => {
        if (disposed) return;
        restoring.current = false;
        canvas.requestRenderAll();
        setWarningMessage(validateCanvas(canvas, artboard, editor));
        history.current = [JSON.stringify(serializeCanvas(canvas))];
        historyIndex.current = 0;
        setCanvasReady(true);
      });

      const onSelection = () => refreshSelection();
      const onMutation = () => commitHistory();
      canvas.on("selection:created", onSelection);
      canvas.on("selection:updated", onSelection);
      canvas.on("selection:cleared", () => refreshSelection(null));
      canvas.on("object:modified", onMutation);
      canvas.on("object:added", onMutation);
      canvas.on("object:removed", onMutation);
      canvas.on("text:changed", onMutation);
      unbind = () => {
        canvas.off("selection:created", onSelection);
        canvas.off("selection:updated", onSelection);
        canvas.off("object:modified", onMutation);
        canvas.off("object:added", onMutation);
        canvas.off("object:removed", onMutation);
        canvas.off("text:changed", onMutation);
      };
      currentSurfaceRef.current = front;
      setActiveSurface(front);
      setProjectName(`${product.name} design`);
      void dimensions;
    }).catch((cause) => {
      setError(cause instanceof Error ? cause.message : "The design canvas could not start.");
    });

    return () => {
      disposed = true;
      unbind?.();
      canvasRef.current?.dispose();
      canvasRef.current = null;
      setCanvasReady(false);
    };
  // `selectedVariant` and config are fixed for this mounted product/editor URL.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artboard?.width, artboard?.height, editor, product?.id, slug, storageKey]);

  useEffect(() => {
    const stage = stageElement.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas || !artboard) return;
    const resize = () => {
      const availableWidth = Math.max(0, stage.clientWidth - 64);
      const availableHeight = Math.max(0, stage.clientHeight - 64);
      if (!availableWidth || !availableHeight) return;
      const fit = Math.min(1, availableWidth / artboard.width, availableHeight / artboard.height);
      setCanvasScale(Math.max(0.12, fit * zoom));
      canvas.calcOffset();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();
    return () => observer.disconnect();
  }, [artboard, canvasReady, zoom]);

  useEffect(() => {
    canvasRef.current?.calcOffset();
  }, [canvasScale]);

  useEffect(() => {
    if (!dirty || !authenticated || !canvasReady) return;
    scheduleSave();
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [authenticated, canvasReady, dirty, scheduleSave]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && (
        event.target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)
      )) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        void moveHistory(event.shiftKey ? 1 : -1);
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d") {
        event.preventDefault();
        void duplicateSelected();
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  async function moveHistory(direction: -1 | 1) {
    const index = historyIndex.current + direction;
    if (index < 0 || index >= history.current.length) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyIndex.current = index;
    restoring.current = true;
    const historySurface = await surfaceWithLoadedAssets({
      id: currentSurfaceRef.current,
      label: surfaceLabel(currentSurfaceRef.current),
      canvas: JSON.parse(history.current[index]) as Record<string, unknown>,
    });
    await canvas.loadFromJSON(historySurface.canvas);
    canvas.requestRenderAll();
    restoring.current = false;
    setWarningMessage(validateCanvas(canvas, artboard, editor));
    setCanUndo(index > 0);
    setCanRedo(index < history.current.length - 1);
    setDirty(true);
    captureDocument();
    refreshSelection();
  }

  function addText() {
    const canvas = canvasRef.current;
    if (!canvas || !artboard) return;
    const { IText } = requireFabric();
    const text = new IText("Type your message", {
      left: artboard.width * 0.12, top: artboard.height * 0.42,
      originX: "left", originY: "top",
      fontFamily: "Arial", fontSize: Math.max(24, Math.min(48, artboard.width * 0.05, artboard.height * 0.06)),
      fill: "#174C37", editable: true,
    });
    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.requestRenderAll();
  }

  function addShape(shape: "rectangle" | "circle") {
    const canvas = canvasRef.current;
    if (!canvas || !artboard) return;
    const { Rect, Circle } = requireFabric();
    const object = shape === "rectangle"
      ? new Rect({ left: artboard.width * 0.2, top: artboard.height * 0.25, width: artboard.width * 0.3, height: artboard.height * 0.2, fill: "#00A859", rx: 10, ry: 10 })
      : new Circle({ left: artboard.width * 0.3, top: artboard.height * 0.25, radius: artboard.height * 0.12, fill: "#F58634" });
    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!authenticated) {
      setSaveError("Sign in to upload and save your images.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setSaveError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setSaveError("Choose an image that is 6 MB or smaller.");
      return;
    }
    setAssetBusy(true);
    setSaveError(null);
    try {
      const asset = await designService.uploadImage(file);
      const imageBlob = await designService.assetBlob(asset.id);
      const imageDataUrl = await blobAsDataUrl(imageBlob);
      const image = await requireFabric().FabricImage.fromURL(imageDataUrl);
      const canvas = canvasRef.current;
      if (!canvas || !artboard) return;
      const targetWidth = artboard.width * 0.42;
      image.scaleToWidth(Math.min(targetWidth, image.width || targetWidth));
      image.set({ left: artboard.width * 0.28, top: artboard.height * 0.26 });
      image.set("assetId" as keyof typeof image, asset.id as never);
      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Image upload failed.");
    } finally {
      setAssetBusy(false);
    }
  }

  async function duplicateSelected() {
    const canvas = canvasRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;
    const copy = await active.clone();
    (copy as FabricObject & { assetId?: string }).assetId = (active as FabricObject & { assetId?: string }).assetId;
    copy.set({ left: (active.left ?? 0) + 20, top: (active.top ?? 0) + 20 });
    canvas.add(copy);
    canvas.setActiveObject(copy);
    canvas.requestRenderAll();
  }

  function deleteSelected() {
    const canvas = canvasRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;
    canvas.remove(active);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
  }

  function updateSelection(property: "fill" | "opacity" | "fontSize" | "fontFamily" | "text", value: string | number) {
    const canvas = canvasRef.current;
    if (!canvas || !selected) return;
    const active = selected as FabricText;
    if (property === "text") {
      active.set("text", String(value));
      (active as FabricText & { initDimensions?: () => void }).initDimensions?.();
    } else if (property === "fontSize") {
      active.set("fontSize", Number(value));
    } else if (property === "fontFamily") {
      active.set("fontFamily", String(value));
    } else {
      active.set(property, value);
    }
    canvas.requestRenderAll();
    commitHistory();
  }

  async function switchSurface(id: string) {
    if (id === activeSurface) return;
    const canvas = canvasRef.current;
    const current = docRef.current;
    if (!canvas || !current) return;
    const snapshot = serializeCanvas(canvas);
    const surfaces = current.surfaces.map((surface) => surface.id === activeSurface ? { ...surface, canvas: snapshot } : surface);
    const next = { ...current, surfaces, updatedAt: new Date().toISOString() };
    docRef.current = next;
    const blank = { version: fabricModule?.version, objects: [], background: "#FFFFFF" } as Record<string, unknown>;
    restoring.current = true;
    const targetSurface = next.surfaces.find((surface) => surface.id === id);
    const hydratedTarget = targetSurface ? await surfaceWithLoadedAssets(targetSurface) : null;
    await canvas.loadFromJSON(hydratedTarget?.canvas ?? blank);
    canvas.requestRenderAll();
    restoring.current = false;
    currentSurfaceRef.current = id;
    setActiveSurface(id);
    setSelected(null);
    history.current = [JSON.stringify(serializeCanvas(canvas))];
    historyIndex.current = 0;
    setCanUndo(false);
    setCanRedo(false);
    setWarningMessage(validateCanvas(canvas, artboard, editor));
  }

  async function loadProject(id: string) {
    try {
      const project = await designService.get(id);
      if (project.documentJson.productSlug !== slug) throw new Error("This design belongs to a different product.");
      projectRef.current = project.id;
      revisionRef.current = project.revision;
      setProjectId(project.id);
      setProjectName(project.name);
      await applyDoc(project.documentJson);
      setDirty(false);
      setSaveError(null);
      const params = new URLSearchParams(window.location.search);
      params.set("designId", project.id);
      router.replace(`/products/${slug}/design?${params.toString()}`, { scroll: false });
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Could not open this design.");
    }
  }

  async function continueWithDesign() {
    if (!authenticated) {
      router.push(`/login?next=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (saving) return;
    if (dirty || !projectRef.current) await saveDesign();
    const savedId = projectRef.current;
    if (!savedId) return;
    const params = new URLSearchParams();
    params.set("designId", savedId);
    if (requestedVariantId) params.set("variantId", requestedVariantId);
    if (requestedQuantity) params.set("quantity", requestedQuantity);
    router.push(`/products/${slug}?${params.toString()}`);
  }

  function startTemplate(nextTemplate: TemplateId) {
    const canvas = canvasRef.current;
    if (!canvas || !artboard || !docRef.current) return;
    if ((dirty || projectRef.current) && !window.confirm("Starting with a template replaces the current design. Continue?")) return;
    restoring.current = true;
    canvas.clear();
    makeTemplate(canvas, nextTemplate, artboard.width, artboard.height);
    restoring.current = false;
    canvas.requestRenderAll();
    setTemplate(nextTemplate);
    history.current = [];
    historyIndex.current = -1;
    commitHistory();
  }

  async function exportSvg(surfaceId = activeSurface) {
    const canvas = canvasRef.current;
    if (!canvas || !editor || !artboard) return null;
    const current = captureDocument();
    if (surfaceId !== activeSurface) {
      const surface = current?.surfaces.find((item) => item.id === surfaceId);
      if (!surface) return null;
      const temporary = new (requireFabric().StaticCanvas)(undefined, { width: artboard.width, height: artboard.height });
      const hydratedSurface = await surfaceWithLoadedAssets(surface);
      await temporary.loadFromJSON(hydratedSurface.canvas);
      const svg = temporary.toSVG({ width: `${artboard.widthMm}mm`, height: `${artboard.heightMm}mm`, viewBox: { x: 0, y: 0, width: artboard.width, height: artboard.height } });
      temporary.dispose();
      return embedAssets(svg);
    }
    const svg = canvas.toSVG({ width: `${artboard.widthMm}mm`, height: `${artboard.heightMm}mm`, viewBox: { x: 0, y: 0, width: artboard.width, height: artboard.height } });
    return embedAssets(svg);
  }

  async function embedAssets(svg: string) {
    const xml = new DOMParser().parseFromString(svg, "image/svg+xml");
    const imageNodes = Array.from(xml.querySelectorAll("image"));
    await Promise.all(imageNodes.map(async (node) => {
      const href = node.getAttribute("href") ?? node.getAttributeNS("http://www.w3.org/1999/xlink", "href");
      if (!href || href.startsWith("data:")) return;
      const headers = new Headers();
      const token = getAuthToken();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      const response = await fetch(href.startsWith("http") ? href : `${API_BASE_URL}${href}`, { credentials: "include", headers });
      if (!response.ok) throw new Error("An uploaded image could not be embedded in the print file.");
      const blob = await response.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not prepare an image for export."));
        reader.readAsDataURL(blob);
      });
      node.setAttribute("href", dataUrl);
      node.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", dataUrl);
    }));
    return new XMLSerializer().serializeToString(xml);
  }

  async function downloadAllSurfaces() {
    if (!artboard || !editor || exporting) return;
    const bleedMm = editor.bleedMm;
    setExporting(true);
    try {
      const exports = await Promise.all(surfaceIds.map(async (id) => {
        const svg = await exportSvg(id);
        if (!svg) throw new Error(`Could not export the ${surfaceLabel(id).toLowerCase()} surface.`);
        return { id, svg };
      }));
      const combinedSvg = combineSurfaceSvgs(exports, artboard.widthMm, artboard.heightMm, bleedMm);
      downloadBlob(new Blob([combinedSvg], { type: "image/svg+xml;charset=utf-8" }), `${slug}-all-surfaces.svg`);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Could not export this artwork.");
    } finally {
      setExporting(false);
    }
  }

  async function printProof() {
    if (!artboard || !editor) return;
    const proof = window.open("", "ek-print-proof", "width=1100,height=850");
    if (!proof) {
      setSaveError("Allow pop-ups to open the print proof.");
      return;
    }
    try {
      const surfaceSvgs = await Promise.all(surfaceIds.map(async (id) => ({ id, svg: await exportSvg(id) })));
      proof.document.write(`<!doctype html><html><head><title>${escapeHtml(projectName)} proof</title><style>@page{size:${artboard.widthMm}mm ${artboard.heightMm}mm;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}.page{width:${artboard.widthMm}mm;height:${artboard.heightMm}mm;page-break-after:always;display:grid;place-items:center}.page:last-child{page-break-after:auto}.page svg{width:100%;height:100%} .label{position:fixed;top:8px;left:8px;color:#5b6b62;font:12px Arial}@media print{.label{display:none}}</style></head><body>${surfaceSvgs.map(({ id, svg }) => `<section class="page"><span class="label">${escapeHtml(surfaceLabel(id))} · trim ${artboard.widthMm - editor.bleedMm * 2} × ${artboard.heightMm - editor.bleedMm * 2} mm · bleed ${editor.bleedMm} mm</span>${svg ?? ""}</section>`).join("")}<script>window.onload=()=>window.print()</script></body></html>`);
      proof.document.close();
    } catch (cause) {
      proof.close();
      setSaveError(cause instanceof Error ? cause.message : "Could not open the proof preview.");
    }
  }

  const layerObjects = canvasRef.current?.getObjects().slice().reverse() ?? [];
  const isTextSelected = selected ? /text/i.test(selected.type ?? "") : false;
  const returnParams = new URLSearchParams();
  if (requestedVariantId) returnParams.set("variantId", requestedVariantId);
  if (requestedDesignId) returnParams.set("designId", requestedDesignId);
  if (requestedQuantity) returnParams.set("quantity", requestedQuantity);
  const returnPath = `/products/${slug}/design${returnParams.size ? `?${returnParams.toString()}` : ""}`;
  const trimRect = artboard && editor ? {
    x: Math.round(editor.bleedMm * artboard.pxPerMm),
    y: Math.round(editor.bleedMm * artboard.pxPerMm),
    width: Math.round((artboard.widthMm - editor.bleedMm * 2) * artboard.pxPerMm),
    height: Math.round((artboard.heightMm - editor.bleedMm * 2) * artboard.pxPerMm),
  } : null;
  const safeRect = trimRect && editor && artboard ? {
    x: Math.round((editor.bleedMm + editor.safeMarginMm) * artboard.pxPerMm),
    y: Math.round((editor.bleedMm + editor.safeMarginMm) * artboard.pxPerMm),
    width: Math.round((artboard.widthMm - editor.bleedMm * 2 - editor.safeMarginMm * 2) * artboard.pxPerMm),
    height: Math.round((artboard.heightMm - editor.bleedMm * 2 - editor.safeMarginMm * 2) * artboard.pxPerMm),
  } : null;

  if (error) return <EditorMessage title="Editor unavailable" message={error} />;
  if (product && !editor) {
    return <EditorMessage
      title="Online design is not configured"
      message="This product is missing its print-size setup. Apply the latest admin-backend database migrations, then refresh this page."
    />;
  }
  if (!product || !editor || !artboard) return <EditorMessage title="Preparing your design space" message="Loading the product’s print size, bleed, and safe area." loading />;

  return (
    <main className="flex min-h-dvh flex-col bg-[#edf1ee] text-[#1e2d25] lg:h-dvh lg:min-h-0 lg:overflow-hidden">
      <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-[#d8e1db] bg-white px-4 py-2 shadow-sm sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => router.push(`/products/${slug}`)} className="rounded-md px-2 py-2 text-sm text-[#52635a] hover:bg-[#f3f6f4]">← Product</button>
          <span className="hidden h-7 border-l sm:block" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{product.name}</p>
            <p className="text-xs text-[#65776d]">{artboard.widthMm - editor.bleedMm * 2} × {artboard.heightMm - editor.bleedMm * 2} mm trim · {editor.bleedMm} mm bleed</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 flex items-center gap-1.5 text-xs text-[#65776d]" aria-live="polite">
            {saving
              ? <Loader2 className="size-3.5 animate-spin" />
              : dirty && authenticated
                ? <Circle className="size-2.5 fill-[#F58634] text-[#F58634]" />
                : <Check className="size-3.5 text-[#00A859]" />}
            {saving ? "Saving…" : dirty && authenticated ? "Unsaved changes" : saveMessage}
          </span>
          <button onClick={() => void printProof()} disabled={!canvasReady} className="inline-flex h-9 items-center gap-2 rounded-md border border-[#ced9d2] bg-white px-3 text-sm font-medium hover:bg-[#f6f8f6] disabled:cursor-not-allowed disabled:opacity-50">
            <Eye className="size-4" /> Proof
          </button>
          <button onClick={() => void downloadAllSurfaces()} disabled={!canvasReady || exporting} title="Download every product surface together as one vector SVG" className="inline-flex h-9 items-center gap-2 rounded-md border border-[#ced9d2] bg-white px-3 text-sm font-medium hover:bg-[#f6f8f6] disabled:cursor-not-allowed disabled:opacity-50">
            {exporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {exporting ? "Exporting…" : "All surfaces SVG"}
          </button>
          <button onClick={() => authenticated ? void saveDesign() : router.push(`/login?next=${encodeURIComponent(returnPath)}`)} disabled={!canvasReady} className="inline-flex h-9 items-center gap-2 rounded-md bg-[#00A859] px-4 text-sm font-semibold text-white hover:bg-[#07894d] disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}{authenticated ? "Save design" : "Sign in to save"}
          </button>
          <button onClick={() => void continueWithDesign()} disabled={saving || !canvasReady} className="inline-flex h-9 items-center gap-2 rounded-md border border-[#ced9d2] bg-white px-3 text-sm font-medium hover:bg-[#f6f8f6] disabled:opacity-50">
            Use design <ArrowRight className="size-4" />
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)_280px]">
        <aside className="order-2 border-r border-[#d8e1db] bg-white p-4 lg:order-1 lg:min-h-0 lg:overflow-y-auto">
          <label htmlFor="project-name" className="text-xs font-semibold uppercase tracking-wide text-[#65776d]">Project name</label>
          <input id="project-name" value={projectName} maxLength={160} onChange={(event) => { setProjectName(event.target.value); setDirty(true); }} className="mt-2 h-10 w-full rounded-md border border-[#ced9d2] px-3 text-sm outline-none focus:border-[#00A859] focus:ring-2 focus:ring-[#00A859]/15" />

          {authenticated && projects.length > 0 && (
            <section className="mt-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Layers3 className="size-4 text-[#00A859]" /> My designs</h2>
              <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                {projects.map((project) => (
                  <button key={project.id} onClick={() => void loadProject(project.id)} className={`block w-full truncate rounded px-2.5 py-2 text-left text-xs ${project.id === projectId ? "bg-[#e9f5ee] font-semibold text-[#174C37]" : "hover:bg-[#f3f6f4]"}`}>{project.name}</button>
                ))}
              </div>
            </section>
          )}

          <section className="mt-7">
            <h2 className="text-sm font-semibold">Start with a template</h2>
            <div className="mt-3 grid gap-2">
              {(["forest", "minimal", "citrus"] as TemplateId[]).map((id) => (
                <button key={id} disabled={!canvasReady} onClick={() => startTemplate(id)} className={`flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${template === id ? "border-[#00A859] bg-[#f2f8f4]" : "border-[#d8e1db] hover:border-[#9caf9f]"}`}>
                  <TemplateSwatch template={id} />
                  <span className="min-w-0 flex-1 text-sm font-medium">{TEMPLATE_NAMES[id]}</span>
                  {template === id && <Check className="size-4 text-[#00A859]" />}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-7">
            <h2 className="text-sm font-semibold">Add to design</h2>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <ToolButton icon={<Type />} label="Text" onClick={addText} disabled={!canvasReady} />
              <ToolButton icon={<ImagePlus />} label={assetBusy ? "Uploading" : "Image"} onClick={() => uploadElement.current?.click()} disabled={!canvasReady || assetBusy || !authenticated} />
              <ToolButton icon={<RectangleHorizontal />} label="Rectangle" onClick={() => addShape("rectangle")} disabled={!canvasReady} />
              <ToolButton icon={<Circle />} label="Circle" onClick={() => addShape("circle")} disabled={!canvasReady} />
            </div>
            <input ref={uploadElement} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => void uploadImage(event)} />
            {!authenticated && <p className="mt-2 text-xs text-[#75847c]">Sign in to upload images and sync designs.</p>}
          </section>

          <section className="mt-7 rounded-lg border border-[#d8e1db] bg-[#f8faf8] p-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#52635a]">Print setup</h2>
            <dl className="mt-2 space-y-1 text-xs text-[#65776d]">
              <div className="flex justify-between"><dt>Trim size</dt><dd>{artboard.widthMm - editor.bleedMm * 2} × {artboard.heightMm - editor.bleedMm * 2} mm</dd></div>
              <div className="flex justify-between"><dt>Bleed</dt><dd>{editor.bleedMm} mm all edges</dd></div>
              <div className="flex justify-between"><dt>Safe margin</dt><dd>{editor.safeMarginMm} mm</dd></div>
            </dl>
            <button onClick={() => setShowGuides((value) => !value)} className="mt-3 flex items-center gap-2 text-xs font-medium text-[#174C37]">
              {showGuides ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}{showGuides ? "Hide guides" : "Show guides"}
            </button>
          </section>
        </aside>

        <section className="order-1 flex min-h-[65dvh] flex-col bg-[#edf1ee] lg:order-2 lg:min-h-0" aria-label="Design canvas">
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-[#d8e1db] bg-white px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
              {surfaceIds.map((id) => (
                <button key={id} onClick={() => void switchSurface(id)} className={`border-b-2 px-3 py-3 text-sm ${activeSurface === id ? "border-[#00A859] font-semibold text-[#174C37]" : "border-transparent text-[#718077] hover:text-[#263a2f]"}`}>{surfaceLabel(id)}</button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={() => void moveHistory(-1)} className="rounded p-2 hover:bg-[#f2f5f3] disabled:opacity-35"><Undo2 className="size-4" /></button>
              <button aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={() => void moveHistory(1)} className="rounded p-2 hover:bg-[#f2f5f3] disabled:opacity-35"><Redo2 className="size-4" /></button>
              <span className="mx-1 h-5 border-l" />
              <button aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.5, value - 0.1))} className="rounded p-2 hover:bg-[#f2f5f3]"><Minus className="size-4" /></button>
              <span className="w-12 text-center text-xs tabular-nums text-[#65776d]">{Math.round(zoom * 100)}%</span>
              <button aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))} className="rounded p-2 hover:bg-[#f2f5f3]"><Plus className="size-4" /></button>
            </div>
          </div>

          <div ref={stageElement} className="relative flex min-h-[45dvh] flex-1 items-center justify-center overflow-hidden p-5 sm:p-8 lg:min-h-0">
            <div className="relative shrink-0" style={{ width: artboard.width * canvasScale, height: artboard.height * canvasScale }}>
              <div className="absolute left-1/2 top-1/2 bg-white shadow-[0_18px_55px_rgba(26,53,37,.19)]" style={{ width: artboard.width, height: artboard.height, transform: `translate(-50%, -50%) scale(${canvasScale})`, transformOrigin: "center" }}>
                <canvas ref={canvasElement} aria-label={`${product.name} ${surfaceLabel(activeSurface)} design canvas`} />
                {showGuides && trimRect && safeRect && (
                  <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${artboard.width} ${artboard.height}`} preserveAspectRatio="none">
                    <rect x={0.5} y={0.5} width={artboard.width - 1} height={artboard.height - 1} fill="none" stroke="#F58634" strokeDasharray="5 5" strokeWidth="2" />
                    <rect {...trimRect} fill="none" stroke="#174C37" strokeDasharray="8 5" strokeWidth="2" />
                    <rect {...safeRect} fill="none" stroke="#00A859" strokeDasharray="4 5" strokeWidth="2" />
                  </svg>
                )}
                {!canvasReady && <div className="absolute inset-0 grid place-items-center bg-white/80"><Loader2 className="size-7 animate-spin text-[#00A859]" /></div>}
              </div>
            </div>
            {canvasReady && (
              <div className="absolute bottom-4 left-4 flex flex-wrap gap-2 text-[11px] font-medium text-[#52635a]">
                <span className="rounded bg-white/90 px-2 py-1 shadow-sm"><i className="mr-1 inline-block size-2 rounded-full bg-[#F58634]" />Bleed edge</span>
                <span className="rounded bg-white/90 px-2 py-1 shadow-sm"><i className="mr-1 inline-block size-2 rounded-full bg-[#174C37]" />Trim edge</span>
                <span className="rounded bg-white/90 px-2 py-1 shadow-sm"><i className="mr-1 inline-block size-2 rounded-full bg-[#00A859]" />Safe area</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d8e1db] bg-white px-4 py-2.5 text-xs text-[#65776d]">
            <span>{selected ? "Drag to move · pull corners to resize · double-click text to edit" : "Select an object to move, resize, rotate, or edit it"}</span>
            <span>{artboard.widthMm} × {artboard.heightMm} mm including bleed</span>
          </div>
        </section>

        <aside className="order-3 border-l border-[#d8e1db] bg-white p-4 lg:min-h-0 lg:overflow-y-auto">
          {saveError && <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">{saveError}</p>}
          {warningMessage.length > 0 && <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><p className="font-semibold">Print safety check</p><ul className="mt-1 list-inside list-disc space-y-1">{warningMessage.map((warning) => <li key={warning}>{warning}</li>)}</ul></div>}

          {selected ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Selected object</h2>
                <button onClick={deleteSelected} aria-label="Delete selected object" className="rounded p-2 text-[#b2382e] hover:bg-red-50"><Trash2 className="size-4" /></button>
              </div>
              {isTextSelected && (
                <label className="mt-4 block text-xs font-medium text-[#65776d]">Text
                  <textarea value={selectedSnapshot.text} onChange={(event) => updateSelection("text", event.target.value)} rows={3} className="mt-1 w-full resize-y rounded-md border border-[#ced9d2] p-2 text-sm text-[#1e2d25] outline-none focus:border-[#00A859]" />
                </label>
              )}
              <label className="mt-4 block text-xs font-medium text-[#65776d]">Color
                <div className="mt-1 flex items-center gap-2 rounded-md border border-[#ced9d2] p-2">
                  <input type="color" value={toHexColor(selectedSnapshot.fill)} onChange={(event) => updateSelection("fill", event.target.value)} className="size-8 cursor-pointer border-0 bg-transparent" />
                  <input value={selectedSnapshot.fill} onChange={(event) => updateSelection("fill", event.target.value)} className="min-w-0 flex-1 text-sm outline-none" />
                </div>
              </label>
              {isTextSelected && (
                <>
                  <label className="mt-4 block text-xs font-medium text-[#65776d]">Font family
                    <select value={selectedSnapshot.fontFamily} onChange={(event) => updateSelection("fontFamily", event.target.value)} className="mt-1 h-10 w-full rounded-md border border-[#ced9d2] bg-white px-2 text-sm">
                      {FONT_FAMILIES.map((font) => <option key={font}>{font}</option>)}
                    </select>
                  </label>
                  <label className="mt-4 block text-xs font-medium text-[#65776d]">Font size
                    <input type="number" min={8} max={400} value={Math.round(selectedSnapshot.fontSize)} onChange={(event) => updateSelection("fontSize", Number(event.target.value))} className="mt-1 h-10 w-full rounded-md border border-[#ced9d2] px-3 text-sm" />
                  </label>
                </>
              )}
              <label className="mt-4 block text-xs font-medium text-[#65776d]">Opacity · {Math.round(selectedSnapshot.opacity * 100)}%
                <input type="range" min={0.1} max={1} step={0.05} value={selectedSnapshot.opacity} onChange={(event) => updateSelection("opacity", Number(event.target.value))} className="mt-2 w-full accent-[#00A859]" />
              </label>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <ToolButton icon={<Copy />} label="Duplicate" onClick={() => void duplicateSelected()} />
                <ToolButton icon={<ArrowUp />} label="Bring forward" onClick={() => { const c = canvasRef.current; if (c && selected) { c.bringObjectForward(selected); c.requestRenderAll(); commitHistory(); } }} />
                <ToolButton icon={<ArrowDown />} label="Send backward" onClick={() => { const c = canvasRef.current; if (c && selected) { c.sendObjectBackwards(selected); c.requestRenderAll(); commitHistory(); } }} />
              </div>
            </>
          ) : (
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold"><MousePointer2 className="size-4 text-[#00A859]" /> Object layers</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#75847c]">Select a layer to edit it. Drag items on the canvas to position them.</p>
              <div className="mt-3 max-h-[47dvh] space-y-1 overflow-y-auto">
                {layerObjects.length === 0 ? <p className="rounded-md bg-[#f6f8f6] p-3 text-xs text-[#75847c]">This side is blank. Add text, shapes, or an image.</p> : layerObjects.map((object, index) => (
                  <button key={`${object.type}-${index}`} onClick={() => { canvasRef.current?.setActiveObject(object); canvasRef.current?.requestRenderAll(); refreshSelection(object); }} className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-[#f2f7f3] ${selected === object ? "bg-[#e9f5ee] text-[#174C37]" : "text-[#47584f]"}`}>
                    <span className="grid size-6 place-items-center rounded bg-[#eef3ef]">{/text/i.test(object.type ?? "") ? <Type className="size-3.5" /> : /image/i.test(object.type ?? "") ? <ImagePlus className="size-3.5" /> : <RectangleHorizontal className="size-3.5" />}</span>
                    <span className="min-w-0 flex-1 truncate">{objectLayerName(object, index)}</span>
                    <ChevronDown className="size-3 -rotate-90 text-[#98a49d]" />
                  </button>
                ))}
              </div>
              <button onClick={() => void printProof()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-md border border-[#ced9d2] py-2.5 text-sm font-medium hover:bg-[#f6f8f6]"><Eye className="size-4" /> Review print proof</button>
            </div>
          )}
          <div className="mt-7 border-t border-[#e3e9e5] pt-4 text-xs leading-relaxed text-[#75847c]">
            <p className="font-semibold text-[#52635a]">Keep key details inside the green line.</p>
            <p className="mt-1">The orange band is trimmed away. Extend background colors and images through it to avoid white edges.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}

function validateCanvas(canvas: FabricCanvas, artboard: ReturnType<typeof logicalArtboard> | null, setup: ProductEditorSetup | null) {
  if (!artboard || !setup) return [];
  const safe = setup.safeMarginMm * artboard.pxPerMm + setup.bleedMm * artboard.pxPerMm;
  const right = artboard.width - safe;
  const bottom = artboard.height - safe;
  const outside = canvas.getObjects().some((object) => {
    if (!/text|image/i.test(object.type ?? "")) return false;
    const radians = (object.angle ?? 0) * Math.PI / 180;
    const width = (object.width ?? 0) * Math.abs(object.scaleX ?? 1);
    const height = (object.height ?? 0) * Math.abs(object.scaleY ?? 1);
    const leftOffset = object.originX === "center" ? width / 2 : object.originX === "right" ? width : 0;
    const topOffset = object.originY === "center" ? height / 2 : object.originY === "bottom" ? height : 0;
    const left = (object.left ?? 0) - leftOffset;
    const top = (object.top ?? 0) - topOffset;
    const objectWidth = Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians));
    const objectHeight = Math.abs(width * Math.sin(radians)) + Math.abs(height * Math.cos(radians));
    const objectRight = left + objectWidth;
    const objectBottom = top + objectHeight;
    return left < safe || top < safe || objectRight > right || objectBottom > bottom;
  });
  const warnings = outside ? ["Text or image content extends beyond the safe area and may be cut off."] : [];
  const lowResolution = canvas.getObjects().some((object) => {
    if (!/image/i.test(object.type ?? "")) return false;
    const image = object as FabricObject & { getElement?: () => HTMLImageElement; scaleX?: number };
    const naturalWidth = image.getElement?.()?.naturalWidth ?? 0;
    const displayedWidthMm = ((object.width ?? 0) * (image.scaleX ?? 1)) / artboard.pxPerMm;
    return naturalWidth > 0 && displayedWidthMm > 0 && naturalWidth / (displayedWidthMm / 25.4) < 150;
  });
  if (lowResolution) warnings.push("An image may print soft at this size. Use a larger image, ideally 300 DPI.");
  return warnings;
}

function objectLayerName(object: FabricObject, index: number) {
  const text = (object as FabricText).text;
  if (text) return text.trim().slice(0, 35) || `Text ${index + 1}`;
  if (/image/i.test(object.type ?? "")) return `Image ${index + 1}`;
  return `${object.type ? object.type[0].toUpperCase() + object.type.slice(1) : "Shape"} ${index + 1}`;
}

function toHexColor(color: string) {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  if (/^#[0-9a-f]{3}$/i.test(color)) return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
  return "#174C37";
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

function TemplateSwatch({ template }: { template: TemplateId }) {
  const colors = template === "forest" ? ["#174C37", "#00A859"] : template === "minimal" ? ["#FFFFFF", "#F58634"] : ["#174C37", "#F58634"];
  return <span className="flex size-10 shrink-0 overflow-hidden rounded-md border border-black/10"><i className="flex-1" style={{ background: colors[0] }} /><i className="flex-1" style={{ background: colors[1] }} /></span>;
}

function ToolButton({ icon, label, onClick, disabled = false }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return <button disabled={disabled} onClick={onClick} className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-md border border-[#d8e1db] bg-white px-2 py-2 text-[11px] font-medium text-[#52635a] transition-colors hover:border-[#9caf9f] hover:bg-[#f7f9f7] disabled:cursor-not-allowed disabled:opacity-50">{icon}{label}</button>;
}

function EditorMessage({ title, message, loading = false }: { title: string; message: string; loading?: boolean }) {
  return <main className="grid min-h-dvh place-items-center bg-[#edf1ee] p-6"><div className="max-w-md rounded-2xl border border-[#d8e1db] bg-white p-8 text-center shadow-sm">{loading && <Loader2 className="mx-auto mb-4 size-7 animate-spin text-[#00A859]" />}<h1 className="text-xl font-semibold text-[#174C37]">{title}</h1><p className="mt-2 text-sm leading-relaxed text-[#65776d]">{message}</p></div></main>;
}
