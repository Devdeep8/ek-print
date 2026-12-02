"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Canvas as FabricCanvas, FabricObject } from "fabric";
import {
  ArrowLeft, ArrowUp, ArrowDown, Check, Circle, Download, Eye, FileImage,
  ImagePlus, Layers3, LoaderCircle, LockKeyhole, Minus, Plus, Printer,
  RectangleHorizontal, Redo2, Save, Shapes, Trash2, Type, Undo2, ZoomIn, ZoomOut,
} from "lucide-react";
import { designService, type DesignDocument, type DesignProject, type DesignSurface } from "@/services/design.service";
import type { ProductDetail } from "@/services/catalog.service";
import { useAuthStore } from "@/store/auth.store";
import { canvasDimensions, EDITOR_DENSITY, getPrintSpec, createStarterDocument } from "@/lib/design-editor";

type EditableObject = FabricObject & {
  assetId?: string;
  getSrc?: () => string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string | number;
  fill?: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
  type?: string;
  text?: string;
};

type HistoryState = { past: Array<Record<string, unknown>>; future: Array<Record<string, unknown>> };
type EditorTemplate = "bold" | "clean";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3004";
const COLORS = ["#174C37", "#00A859", "#F58634", "#252B28", "#FFFFFF", "#EAF6EF"];
const FONT_FAMILIES = ["Arial", "Georgia", "Verdana", "Trebuchet MS", "Times New Roman"];
const SAVE_DELAY_MS = 1200;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

function getImageAssetIds(documentJson: DesignDocument): string[] {
  const ids = new Set<string>();
  for (const surface of documentJson.surfaces) {
    const objects = Array.isArray(surface.canvas.objects) ? surface.canvas.objects : [];
    for (const object of objects) {
      if (object && typeof object === "object" && typeof (object as { assetId?: unknown }).assetId === "string") {
        ids.add((object as { assetId: string }).assetId);
      }
    }
  }
  return [...ids];
}

function saveableCanvas(canvas: FabricCanvas): Record<string, unknown> {
  const value = canvas.toObject(["assetId"]) as Record<string, unknown>;
  const objects = Array.isArray(value.objects) ? value.objects as Array<Record<string, unknown>> : [];
  value.objects = objects.map((object) => object.assetId
    ? { ...object, src: `/api/v1/designs/assets/${object.assetId}` }
    : object);
  return value;
}

function serializedCanvas(canvas: FabricCanvas): Record<string, unknown> {
  return canvas.toObject(["assetId"]) as Record<string, unknown>;
}

function normalizeCanvasForLoad(value: Record<string, unknown>, assets: Map<string, string>): Record<string, unknown> {
  const objects = Array.isArray(value.objects) ? value.objects as Array<Record<string, unknown>> : [];
  return {
    ...value,
    objects: objects.map((object) => {
      const assetId = typeof object.assetId === "string" ? object.assetId : null;
      return assetId && assets.has(assetId) ? { ...object, src: assets.get(assetId) } : object;
    }),
  };
}

function readSurfaceObjects(surface: DesignSurface): Array<Record<string, unknown>> {
  return Array.isArray(surface.canvas.objects) ? surface.canvas.objects as Array<Record<string, unknown>> : [];
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not prepare the image for export."));
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not prepare the image for export."));
    reader.readAsDataURL(blob);
  });
}

export function DesignStudioView({
  product,
  designId,
  variantId = null,
}: {
  product: ProductDetail;
  designId?: string;
  variantId?: string | null;
}) {
  const router = useRouter();
  const { hydrated, authenticated } = useAuthStore();
  const spec = useMemo(() => getPrintSpec(product), [product]);
  const dimensions = useMemo(() => canvasDimensions(spec), [spec]);
  const initialDocument = useMemo(() => createStarterDocument(product, variantId), [product, variantId]);
  const [documentJson, setDocumentJson] = useState<DesignDocument>(initialDocument);
  const [project, setProject] = useState<DesignProject | null>(null);
  const [projectName, setProjectName] = useState(`${product.name} design`);
  const [activeSurface, setActiveSurface] = useState(0);
  const [selectedObject, setSelectedObject] = useState<EditableObject | null>(null);
  const [zoom, setZoom] = useState(0.78);
  const [saveState, setSaveState] = useState<"unsaved" | "saving" | "saved" | "error">("unsaved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [assetBusy, setAssetBusy] = useState(false);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [assetRefresh, setAssetRefresh] = useState(0);
  const [loadedProjectId, setLoadedProjectId] = useState<string | null>(null);
  const canvasElementRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<FabricCanvas | null>(null);
  const docRef = useRef(documentJson);
  const projectRef = useRef(project);
  const activeSurfaceRef = useRef(activeSurface);
  const assetsRef = useRef(new Map<string, string>());
  const historyRef = useRef<HistoryState>({ past: [], future: [] });
  const historySnapshotRef = useRef<Record<string, unknown> | null>(null);
  const loadingCanvasRef = useRef(false);
  const dirtyRef = useRef(false);
  const lastSavedSnapshotRef = useRef("");
  const uploadInputRef = useRef<HTMLInputElement>(null);

  docRef.current = documentJson;
  projectRef.current = project;
  activeSurfaceRef.current = activeSurface;

  const activeFace = documentJson.surfaces[activeSurface] ?? documentJson.surfaces[0];

  const setDocument = useCallback((next: DesignDocument, dirty = true) => {
    docRef.current = next;
    setDocumentJson(next);
    if (dirty) {
      dirtyRef.current = true;
      setSaveState("unsaved");
    }
  }, []);

  const updateCurrentSurface = useCallback((canvas = canvasRef.current) => {
    if (!canvas) return;
    const index = activeSurfaceRef.current;
    const current = docRef.current;
    const nextSurface = current.surfaces[index];
    if (!nextSurface) return;
    const canvasJson = saveableCanvas(canvas);
    const next: DesignDocument = {
      ...current,
      updatedAt: new Date().toISOString(),
      surfaces: current.surfaces.map((surface, surfaceIndex) =>
        surfaceIndex === index ? { ...surface, canvas: canvasJson } : surface),
    };
    setDocument(next);
  }, [setDocument]);

  const recordHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || loadingCanvasRef.current) return;
    const snapshot = serializedCanvas(canvas);
    const previous = historySnapshotRef.current;
    if (previous && JSON.stringify(previous) !== JSON.stringify(snapshot)) {
      const past = [...historyRef.current.past, previous].slice(-80);
      historyRef.current = { past, future: [] };
    }
    historySnapshotRef.current = snapshot;
    updateCurrentSurface(canvas);
  }, [updateCurrentSurface]);

  const loadSurface = useCallback(async (surface: DesignSurface, canvas = canvasRef.current) => {
    if (!canvas) return;
    loadingCanvasRef.current = true;
    const source = normalizeCanvasForLoad(surface.canvas, assetsRef.current);
    const size = dimensions;
    canvas.setDimensions({ width: size.widthPx, height: size.heightPx });
    await canvas.loadFromJSON(source);
    canvas.requestRenderAll();
    canvas.discardActiveObject();
    setSelectedObject(null);
    historyRef.current = { past: [], future: [] };
    historySnapshotRef.current = serializedCanvas(canvas);
    loadingCanvasRef.current = false;
  }, [dimensions]);

  useEffect(() => {
    if (!canvasElementRef.current) return;
    let stopped = false;
    let canvas: FabricCanvas | null = null;
    void import("fabric").then(async ({ Canvas }) => {
      if (stopped || !canvasElementRef.current) return;
      canvas = new Canvas(canvasElementRef.current, {
        width: dimensions.widthPx,
        height: dimensions.heightPx,
        preserveObjectStacking: true,
        selection: true,
        stopContextMenu: true,
        fireRightClick: true,
      });
      canvasRef.current = canvas;
      canvas.on("selection:created", () => setSelectedObject(canvas?.getActiveObject() as EditableObject ?? null));
      canvas.on("selection:updated", () => setSelectedObject(canvas?.getActiveObject() as EditableObject ?? null));
      canvas.on("selection:cleared", () => setSelectedObject(null));
      canvas.on("object:modified", recordHistory);
      canvas.on("object:added", recordHistory);
      canvas.on("object:removed", recordHistory);
      await loadSurface(docRef.current.surfaces[activeSurfaceRef.current] ?? docRef.current.surfaces[0], canvas);
    }).catch((error: unknown) => {
      setSaveError(error instanceof Error ? error.message : "Could not open the design canvas.");
    });
    return () => {
      stopped = true;
      const current = canvasRef.current;
      canvasRef.current = null;
      if (current) void current.dispose();
    };
  // Canvas lifecycle is product scoped; surface changes are loaded separately below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  useEffect(() => {
    if (!canvasRef.current || !activeFace) return;
    void loadSurface(activeFace);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSurface]);

  useEffect(() => {
    if (!authenticated || !hydrated || !designId || designId === loadedProjectId) return;
    let cancelled = false;
    void designService.get(designId).then(async (saved) => {
      if (cancelled) return;
      const nextDoc = saved.documentJson;
      const assetIds = getImageAssetIds(nextDoc);
      await Promise.all(assetIds.map(async (assetId) => {
        if (assetsRef.current.has(assetId)) return;
        const blob = await designService.assetBlob(assetId);
        assetsRef.current.set(assetId, URL.createObjectURL(blob));
      }));
      if (cancelled) return;
      setDocument(nextDoc, false);
      setActiveSurface(0);
      setProject(saved);
      setProjectName(saved.name);
      setLoadedProjectId(saved.id);
      dirtyRef.current = false;
      lastSavedSnapshotRef.current = JSON.stringify(nextDoc);
      setSaveState("saved");
      setAssetRefresh((value) => value + 1);
    }).catch((error: unknown) => {
      if (!cancelled) setSaveError(error instanceof Error ? error.message : "Could not load this design.");
    });
    return () => { cancelled = true; };
  }, [authenticated, hydrated, designId, loadedProjectId, setDocument]);

  useEffect(() => () => {
    assetsRef.current.forEach((url) => URL.revokeObjectURL(url));
    assetsRef.current.clear();
  }, []);

  const saveDesign = useCallback(async () => {
    if (!authenticated || !dirtyRef.current) return;
    const canvas = canvasRef.current;
    if (canvas) updateCurrentSurface(canvas);
    const snapshot = docRef.current;
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastSavedSnapshotRef.current) {
      dirtyRef.current = false;
      setSaveState("saved");
      return;
    }
    setSaveState("saving");
    setSaveError(null);
    try {
      const saved = projectRef.current
        ? await designService.update(projectRef.current.id, {
          name: projectName.trim() || `${product.name} design`,
          expectedRevision: projectRef.current.revision,
          documentJson: snapshot,
        })
        : await designService.create({
          productId: product.id,
          name: projectName.trim() || `${product.name} design`,
          schemaVersion: 1,
          documentJson: snapshot,
        });
      setProject(saved);
      projectRef.current = saved;
      setLoadedProjectId(saved.id);
      lastSavedSnapshotRef.current = serialized;
      if (JSON.stringify(docRef.current) === serialized) dirtyRef.current = false;
      setSaveState(dirtyRef.current ? "unsaved" : "saved");
      if (!designId) {
        router.replace(`/products/${product.slug}/design?designId=${saved.id}${variantId ? `&variantId=${encodeURIComponent(variantId)}` : ""}`);
      }
    } catch (error) {
      setSaveState("error");
      setSaveError(error instanceof Error ? error.message : "Could not save this design.");
    }
  }, [authenticated, designId, product.id, product.name, product.slug, projectName, router, updateCurrentSurface, variantId]);

  useEffect(() => {
    if (!authenticated || !project || !dirtyRef.current) return;
    const timeout = setTimeout(() => { void saveDesign(); }, SAVE_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [authenticated, documentJson, project, projectName, saveDesign]);

  const addText = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { Textbox } = await import("fabric");
    const object = new Textbox("Your text", {
      left: dimensions.trimX + dimensions.safeInsetPx,
      top: dimensions.trimY + dimensions.safeInsetPx,
      width: Math.min(dimensions.trimWidthPx * 0.7, 480),
      fontFamily: "Arial",
      fontSize: Math.max(18, dimensions.trimWidthPx * 0.055),
      fontWeight: 500,
      fill: "#174C37",
      splitByGrapheme: true,
    });
    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
  }, [dimensions]);

  const addShape = useCallback(async (shape: "rect" | "ellipse") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { Rect, Ellipse } = await import("fabric");
    const centerX = dimensions.trimX + dimensions.trimWidthPx / 2;
    const centerY = dimensions.trimY + dimensions.trimHeightPx / 2;
    const object = shape === "rect"
      ? new Rect({ left: centerX - 100, top: centerY - 70, width: 200, height: 140, fill: "#00A859", rx: 12, ry: 12 })
      : new Ellipse({ left: centerX - 90, top: centerY - 90, rx: 90, ry: 90, fill: "#F58634" });
    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
  }, [dimensions]);

  const uploadImage = useCallback(async (file?: File) => {
    if (!file) return;
    setAssetError(null);
    if (!file.type.startsWith("image/")) {
      setAssetError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setAssetError("Images must be 6 MB or smaller.");
      return;
    }
    setAssetBusy(true);
    try {
      const asset = await designService.uploadImage(file);
      const blob = await designService.assetBlob(asset.id);
      const objectUrl = URL.createObjectURL(blob);
      assetsRef.current.set(asset.id, objectUrl);
      const { FabricImage } = await import("fabric");
      const image = await FabricImage.fromURL(objectUrl, { crossOrigin: "anonymous" });
      const naturalWidth = image.width || 1;
      const naturalHeight = image.height || 1;
      const maxWidth = dimensions.trimWidthPx * 0.68;
      const maxHeight = dimensions.trimHeightPx * 0.55;
      const scale = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight, 1);
      image.set({
        left: dimensions.trimX + (dimensions.trimWidthPx - naturalWidth * scale) / 2,
        top: dimensions.trimY + (dimensions.trimHeightPx - naturalHeight * scale) / 2,
        scaleX: scale,
        scaleY: scale,
        objectCaching: true,
      });
      (image as EditableObject).assetId = asset.id;
      canvasRef.current?.add(image);
      canvasRef.current?.setActiveObject(image);
      canvasRef.current?.requestRenderAll();
      setAssetRefresh((value) => value + 1);
    } catch (error) {
      setAssetError(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setAssetBusy(false);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  }, [dimensions]);

  const applyTemplate = useCallback(async (template: EditorTemplate) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { Rect, Ellipse, Textbox } = await import("fabric");
    canvas.clear();
    canvas.backgroundColor = template === "bold" ? "#174C37" : "#FFFFFF";
    const left = dimensions.trimX + dimensions.safeInsetPx;
    const top = dimensions.trimY + dimensions.safeInsetPx;
    const availableWidth = dimensions.trimWidthPx - dimensions.safeInsetPx * 2;
    const compact = dimensions.trimWidthPx < 500;
    const accent = product.category?.family === "marketing_materials" ? "#F58634" : "#00A859";
    if (template === "bold") {
      canvas.add(new Rect({ left: dimensions.trimX, top: dimensions.trimY, width: dimensions.trimWidthPx, height: dimensions.trimHeightPx * 0.42, fill: accent, selectable: false, evented: false }));
      canvas.add(new Ellipse({ left: dimensions.trimX + dimensions.trimWidthPx * 0.7, top: dimensions.trimY + dimensions.trimHeightPx * 0.08, rx: Math.min(60, dimensions.trimWidthPx * 0.1), ry: Math.min(60, dimensions.trimWidthPx * 0.1), fill: "#FFFFFF", opacity: 0.24 }));
    }
    const title = new Textbox(compact ? "YOUR NAME" : product.name.toUpperCase(), {
      left, top: top + (template === "bold" ? dimensions.trimHeightPx * 0.06 : 0), width: availableWidth,
      fontFamily: compact ? "Arial" : "Georgia", fontSize: compact ? 22 : Math.max(26, Math.min(68, dimensions.trimWidthPx * 0.075)),
      fontWeight: 700, fill: template === "bold" && compact ? "#FFFFFF" : "#174C37", splitByGrapheme: true,
    });
    canvas.add(title);
    canvas.add(new Textbox(compact ? "YOUR ROLE · 98765 43210" : "Make your next impression count.", {
      left, top: top + dimensions.trimHeightPx * 0.46, width: availableWidth,
      fontFamily: "Arial", fontSize: compact ? 15 : Math.max(18, Math.min(34, dimensions.trimWidthPx * 0.032)),
      fill: template === "bold" ? "#EAF6EF" : "#58675F", splitByGrapheme: true,
    }));
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    historyRef.current = { past: [], future: [] };
    historySnapshotRef.current = serializedCanvas(canvas);
    updateCurrentSurface(canvas);
    setSelectedObject(null);
  }, [dimensions, product.category?.family, product.name, updateCurrentSurface]);

  const setObjectProperty = useCallback((property: string, value: string | number) => {
    if (!selectedObject || !canvasRef.current) return;
    selectedObject.set(property, value);
    canvasRef.current.requestRenderAll();
    updateCurrentSurface(canvasRef.current);
  }, [selectedObject, updateCurrentSurface]);

  const duplicateSelected = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedObject) return;
    const cloned = await selectedObject.clone(["assetId"]);
    cloned.set({ left: (selectedObject.left ?? 0) + 24, top: (selectedObject.top ?? 0) + 24 });
    if ((selectedObject as EditableObject).assetId) (cloned as EditableObject).assetId = (selectedObject as EditableObject).assetId;
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.requestRenderAll();
  }, [selectedObject]);

  const removeSelected = useCallback(() => {
    if (!canvasRef.current || !selectedObject) return;
    canvasRef.current.remove(selectedObject);
    canvasRef.current.discardActiveObject();
    setSelectedObject(null);
    canvasRef.current.requestRenderAll();
  }, [selectedObject]);

  const reorderSelected = useCallback((direction: "front" | "back") => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedObject) return;
    if (direction === "front") canvas.bringObjectToFront(selectedObject);
    else canvas.sendObjectBackwards(selectedObject);
    canvas.requestRenderAll();
    updateCurrentSurface(canvas);
  }, [selectedObject, updateCurrentSurface]);

  const undo = useCallback(async () => {
    const canvas = canvasRef.current;
    const previous = historyRef.current.past.pop();
    if (!canvas || !previous) return;
    const current = serializedCanvas(canvas);
    historyRef.current.future.push(current);
    loadingCanvasRef.current = true;
    await canvas.loadFromJSON(normalizeCanvasForLoad(previous, assetsRef.current));
    canvas.requestRenderAll();
    loadingCanvasRef.current = false;
    historySnapshotRef.current = serializedCanvas(canvas);
    updateCurrentSurface(canvas);
  }, [updateCurrentSurface]);

  const redo = useCallback(async () => {
    const canvas = canvasRef.current;
    const next = historyRef.current.future.pop();
    if (!canvas || !next) return;
    historyRef.current.past.push(serializedCanvas(canvas));
    loadingCanvasRef.current = true;
    await canvas.loadFromJSON(normalizeCanvasForLoad(next, assetsRef.current));
    canvas.requestRenderAll();
    loadingCanvasRef.current = false;
    historySnapshotRef.current = serializedCanvas(canvas);
    updateCurrentSurface(canvas);
  }, [updateCurrentSurface]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const command = event.metaKey || event.ctrlKey;
      if (command && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) void redo(); else void undo();
      } else if (command && event.key.toLowerCase() === "y") {
        event.preventDefault();
        void redo();
      } else if ((event.key === "Delete" || event.key === "Backspace") && selectedObject) {
        event.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo, selectedObject, removeSelected]);

  const getPrintSvg = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) throw new Error("The canvas is still loading.");
    let svg = canvas.toSVG({ suppressPreamble: true });
    const objects = canvas.getObjects() as EditableObject[];
    for (const object of objects) {
      const assetId = object.assetId;
      const blobUrl = object.getSrc?.();
      if (!assetId || !blobUrl) continue;
      const blob = await designService.assetBlob(assetId);
      svg = svg.split(blobUrl).join(await toDataUrl(blob));
    }
    svg = svg.replace(/<svg\b/, `<svg width="${dimensions.widthMm}mm" height="${dimensions.heightMm}mm"`);
    return svg;
  }, [dimensions.heightMm, dimensions.widthMm]);

  const exportSvg = useCallback(async () => {
    try {
      const svg = await getPrintSvg();
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${product.slug}-${activeFace?.id || "design"}.svg`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not export this design.");
    }
  }, [activeFace?.id, getPrintSvg, product.slug]);

  const printProof = useCallback(async () => {
    try {
      const svg = await getPrintSvg();
      const popup = window.open("", "_blank", "noopener,noreferrer");
      if (!popup) throw new Error("Allow pop-ups to print your proof.");
      popup.document.write(`<!doctype html><html><head><title>${product.name} proof</title><style>@page{size:${dimensions.widthMm}mm ${dimensions.heightMm}mm;margin:0}html,body{margin:0;padding:0;width:${dimensions.widthMm}mm;height:${dimensions.heightMm}mm}svg{display:block;width:${dimensions.widthMm}mm;height:${dimensions.heightMm}mm}</style></head><body>${svg}</body></html>`);
      popup.document.close();
      popup.onload = () => popup.print();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not open the print proof.");
    }
  }, [dimensions.heightMm, dimensions.widthMm, getPrintSvg, product.name]);

  const imageWarnings = useMemo(() => {
    const warnings: string[] = [];
    const canvas = canvasRef.current;
    if (!canvas) return warnings;
    for (const object of canvas.getObjects() as EditableObject[]) {
      if (!object.assetId || !object.width || !object.height) continue;
      const printWidthMm = ((object.width * (object.scaleX ?? 1)) / EDITOR_DENSITY);
      const printHeightMm = ((object.height * (object.scaleY ?? 1)) / EDITOR_DENSITY);
      const ppi = Math.min(object.width / (printWidthMm / 25.4), object.height / (printHeightMm / 25.4));
      if (ppi < 250) warnings.push(`An image may print soft at ${Math.round(ppi)} PPI.`);
    }
    return warnings;
    // Canvas object mutations are reflected through assetRefresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetRefresh, selectedObject, activeSurface]);

  const safeAreaWarnings = useMemo(() => {
    const warnings: string[] = [];
    const canvas = canvasRef.current;
    if (!canvas) return warnings;
    const minX = dimensions.safeInsetPx;
    const minY = dimensions.safeInsetPx;
    const maxX = dimensions.widthPx - dimensions.safeInsetPx;
    const maxY = dimensions.heightPx - dimensions.safeInsetPx;
    for (const object of canvas.getObjects() as EditableObject[]) {
      const isText = ["textbox", "text", "i-text"].includes((object.type || "").toLowerCase());
      if (!isText) continue;
      const right = (object.left ?? 0) + (object.width ?? 0) * (object.scaleX ?? 1);
      const bottom = (object.top ?? 0) + (object.height ?? 0) * (object.scaleY ?? 1);
      if ((object.left ?? 0) < minX || (object.top ?? 0) < minY || right > maxX || bottom > maxY) {
        warnings.push("Text is outside the safe area and may be trimmed.");
        break;
      }
    }
    return warnings;
  }, [activeSurface, dimensions, selectedObject]);

  const selectedIsText = selectedObject && ["textbox", "text", "i-text"].includes((selectedObject.type || "").toLowerCase());
  const canvasScale = zoom;
  const loginHref = `/login?next=${encodeURIComponent(`/products/${product.slug}/design${designId ? `?designId=${designId}` : ""}`)}`;
  const saveLabel = saveState === "saving" ? "Saving" : saveState === "saved" ? "Saved" : saveState === "error" ? "Save failed" : "Unsaved";

  if (!hydrated) {
    return <div className="flex min-h-[70dvh] items-center justify-center text-muted-foreground"><LoaderCircle className="mr-2 size-5 animate-spin" />Loading your editor…</div>;
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-[76dvh] items-center justify-center bg-surface px-4">
        <section className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-[var(--shadow-card)]">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-brand-tint text-brand"><LockKeyhole className="size-5" /></span>
          <h1 className="mt-4 font-display text-2xl font-bold">Sign in to design and save</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Your artwork stays in your EK Print account, so you can reopen it and finish later.</p>
          <Link href={loginHref} className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-brand-dark">Sign in to continue</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="design-studio min-h-dvh bg-[#F2F5F2] text-[#202923]">
      <style>{`@media print { body * { visibility: hidden !important; } .design-studio, .design-studio * { visibility: visible !important; } .design-studio { position: fixed !important; inset: 0 !important; background: white !important; } .editor-header, .editor-tools, .editor-inspector, .editor-surface-tabs, .editor-canvas-legend, .editor-footer { display: none !important; } .editor-print-surface { display: block !important; } .editor-canvas-viewport { overflow: visible !important; display: block !important; padding: 0 !important; } .editor-canvas-stage { transform: none !important; } } .editor-print-surface { display: none; }`}</style>
      <header className="editor-header flex h-14 items-center justify-between border-b bg-white px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={`/products/${product.slug}`} aria-label="Back to product" className="flex size-9 shrink-0 items-center justify-center rounded-md border text-muted-foreground hover:bg-surface hover:text-foreground"><ArrowLeft className="size-4" /></Link>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{projectName}</p>
            <p className="text-[11px] text-muted-foreground">{product.name} · {spec.trimWidthMm} × {spec.trimHeightMm} mm</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`hidden items-center gap-1.5 text-xs sm:inline-flex ${saveState === "error" ? "text-red-600" : "text-muted-foreground"}`} aria-live="polite">
            {saveState === "saved" ? <Check className="size-3.5 text-brand" /> : saveState === "saving" ? <LoaderCircle className="size-3.5 animate-spin" /> : <span className="size-1.5 rounded-full bg-amber-500" />}
            {saveLabel}
          </span>
          <button type="button" onClick={() => void undo()} title="Undo (Ctrl/Cmd+Z)" className="flex size-9 items-center justify-center rounded-md hover:bg-surface disabled:opacity-40" disabled={!historyRef.current.past.length}><Undo2 className="size-4" /></button>
          <button type="button" onClick={() => void redo()} title="Redo (Ctrl/Cmd+Shift+Z)" className="flex size-9 items-center justify-center rounded-md hover:bg-surface disabled:opacity-40" disabled={!historyRef.current.future.length}><Redo2 className="size-4" /></button>
          <button type="button" onClick={() => setPreviewMode((value) => !value)} className="hidden h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold hover:bg-surface sm:inline-flex"><Eye className="size-3.5" />{previewMode ? "Edit" : "Preview"}</button>
          <button type="button" onClick={() => void saveDesign()} disabled={saveState === "saving"} className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold hover:bg-surface disabled:opacity-50"><Save className="size-3.5" /><span className="hidden sm:inline">Save</span></button>
          <button type="button" onClick={() => void exportSvg()} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-white hover:bg-brand-dark"><Download className="size-3.5" /><span className="hidden sm:inline">Print file</span></button>
        </div>
      </header>

      <div className="grid min-h-[calc(100dvh-56px)] grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_280px]">
        {!previewMode && (
          <aside className="editor-tools flex flex-col gap-5 border-b bg-white p-4 lg:border-b-0 lg:border-r">
            <div>
              <label htmlFor="design-name" className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Project name</label>
              <input id="design-name" value={projectName} onChange={(event) => { setProjectName(event.target.value); dirtyRef.current = true; setSaveState("unsaved"); }} className="mt-1.5 h-9 w-full rounded-md border px-2.5 text-sm outline-none focus:border-brand" maxLength={160} />
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Add to design</p>
              <div className="grid grid-cols-2 gap-2">
                <ToolButton icon={<Type />} label="Text" onClick={() => void addText()} />
                <ToolButton icon={<RectangleHorizontal />} label="Rectangle" onClick={() => void addShape("rect")} />
                <ToolButton icon={<Circle />} label="Circle" onClick={() => void addShape("ellipse")} />
                <ToolButton icon={<ImagePlus />} label={assetBusy ? "Uploading" : "Image"} disabled={assetBusy} onClick={() => uploadInputRef.current?.click()} />
              </div>
              <input ref={uploadInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => void uploadImage(event.target.files?.[0])} />
              {assetBusy && <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><LoaderCircle className="size-3.5 animate-spin" />Uploading your image…</p>}
              {assetError && <p role="alert" className="mt-2 text-xs text-red-700">{assetError}</p>}
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Start with a layout</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => void applyTemplate("clean")} className="rounded-lg border p-2 text-left hover:border-brand"><span className="mb-2 flex h-12 items-center justify-center rounded bg-[#F5F7F5]"><span className="h-4 w-12 rounded-sm border-t-2 border-[#174C37] bg-white" /></span><span className="text-[11px] font-medium">Clean</span></button>
                <button type="button" onClick={() => void applyTemplate("bold")} className="rounded-lg border p-2 text-left hover:border-brand"><span className="mb-2 flex h-12 items-center justify-center rounded bg-[#174C37]"><span className="h-5 w-12 rounded-sm bg-[#00A859]" /></span><span className="text-[11px] font-medium">Bold</span></button>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Choose a starter, then edit every item on the canvas.</p>
            </div>

            {activeFace && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Layers · {activeFace.label}</p>
                <div className="max-h-44 space-y-1 overflow-y-auto">
                  {[...readSurfaceObjects(activeFace)].reverse().map((object, reverseIndex) => {
                    const objectIndex = readSurfaceObjects(activeFace).length - reverseIndex - 1;
                    const label = typeof object.text === "string" ? object.text.split("\n")[0].slice(0, 24) : object.assetId ? "Image" : object.type === "ellipse" ? "Circle" : object.type === "rect" ? "Shape" : "Layer";
                    const active = selectedObject && selectedObject === canvasRef.current?.getObjects()[objectIndex];
                    return <button type="button" key={`${object.type}-${objectIndex}`} onClick={() => { const item = canvasRef.current?.getObjects()[objectIndex]; if (item) { canvasRef.current?.setActiveObject(item); canvasRef.current?.requestRenderAll(); setSelectedObject(item as EditableObject); } }} className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs ${active ? "bg-brand-tint text-forest" : "hover:bg-surface"}`}><Layers3 className="size-3.5 shrink-0" /><span className="truncate">{label}</span></button>;
                  })}
                  {readSurfaceObjects(activeFace).length === 0 && <p className="rounded bg-surface px-2 py-2 text-[11px] text-muted-foreground">No objects yet. Add text, shapes or images.</p>}
                </div>
              </div>
            )}
          </aside>
        )}

        <section className="flex min-w-0 flex-col">
          <div className="editor-surface-tabs flex min-h-12 items-center justify-between border-b bg-white px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
              {documentJson.surfaces.map((surface, index) => (
                <button type="button" key={surface.id} onClick={() => {
                  if (activeSurface === index) return;
                  updateCurrentSurface();
                  setActiveSurface(index);
                }} className={`shrink-0 border-b-2 px-3 py-3 text-xs font-semibold ${activeSurface === index ? "border-brand text-forest" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                  {surface.label}
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <button type="button" onClick={() => setShowGuides((value) => !value)} className="rounded px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-surface">{showGuides ? "Hide guides" : "Show guides"}</button>
              <span className="h-4 border-l" />
              <button type="button" onClick={() => setZoom((value) => Math.max(0.25, +(value - 0.1).toFixed(2)))} aria-label="Zoom out" className="flex size-7 items-center justify-center rounded hover:bg-surface"><ZoomOut className="size-3.5" /></button>
              <span className="w-10 text-center text-[11px] tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
              <button type="button" onClick={() => setZoom((value) => Math.min(1.4, +(value + 0.1).toFixed(2)))} aria-label="Zoom in" className="flex size-7 items-center justify-center rounded hover:bg-surface"><ZoomIn className="size-3.5" /></button>
            </div>
          </div>

          <div className="editor-canvas-viewport flex min-h-[520px] flex-1 items-start justify-center overflow-auto p-8 sm:items-center sm:p-10">
            <div className="editor-canvas-stage relative shrink-0 bg-white shadow-[0_20px_70px_rgba(29,66,48,.18)]" style={{ width: dimensions.widthPx * canvasScale, height: dimensions.heightPx * canvasScale }}>
              <div className="absolute left-0 top-0 origin-top-left" style={{ width: dimensions.widthPx, height: dimensions.heightPx, transform: `scale(${canvasScale})` }}>
                <canvas ref={canvasElementRef} />
                {showGuides && !previewMode && <div className="pointer-events-none absolute inset-0 z-10">
                  <div className="absolute border border-[#E98B42]" style={{ inset: 0 }} />
                  <div className="absolute border border-dashed border-[#20734B]" style={{ left: dimensions.trimX, top: dimensions.trimY, width: dimensions.trimWidthPx, height: dimensions.trimHeightPx }} />
                  <div className="absolute border border-dashed border-[#CC5147]" style={{ left: dimensions.safeInsetPx, top: dimensions.safeInsetPx, right: dimensions.safeInsetPx, bottom: dimensions.safeInsetPx }} />
                </div>}
              </div>
            </div>
          </div>

          {!previewMode && <div className="editor-canvas-legend flex flex-wrap items-center justify-between gap-2 border-t bg-white px-4 py-2.5 text-[10px] text-muted-foreground sm:px-6">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#E98B42]" />Bleed</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#20734B]" />Trim</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#CC5147]" />Safe area</span></div>
            <span>{spec.trimWidthMm} × {spec.trimHeightMm} mm trim · {spec.bleedMm} mm bleed</span>
          </div>}
        </section>

        {!previewMode && <aside className="editor-inspector border-t bg-white p-4 lg:border-l lg:border-t-0 lg:p-5">
          {selectedObject ? (
            <>
              <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Edit selection</h2><button type="button" onClick={removeSelected} aria-label="Delete selected layer" className="flex size-8 items-center justify-center rounded text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button></div>
              {selectedIsText && <>
                <label className="mt-4 block text-[11px] font-semibold text-muted-foreground">Text</label>
                <textarea value={selectedObject.text || ""} rows={3} onChange={(event) => setObjectProperty("text", event.target.value)} className="mt-1 w-full resize-y rounded-md border p-2 text-sm outline-none focus:border-brand" />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="text-[11px] font-semibold text-muted-foreground">Font<select value={selectedObject.fontFamily || "Arial"} onChange={(event) => setObjectProperty("fontFamily", event.target.value)} className="mt-1 h-9 w-full rounded-md border px-2 text-xs font-normal text-foreground">{FONT_FAMILIES.map((font) => <option key={font}>{font}</option>)}</select></label>
                  <label className="text-[11px] font-semibold text-muted-foreground">Size<input type="number" min={5} max={300} value={Math.round(selectedObject.fontSize || 24)} onChange={(event) => setObjectProperty("fontSize", Number(event.target.value))} className="mt-1 h-9 w-full rounded-md border px-2 text-xs font-normal text-foreground" /></label>
                </div>
              </>}
              <div className="mt-4">
                <label className="text-[11px] font-semibold text-muted-foreground">Color</label>
                <div className="mt-2 flex items-center gap-2"><input type="color" value={typeof selectedObject.fill === "string" && selectedObject.fill.startsWith("#") ? selectedObject.fill : "#174C37"} onChange={(event) => setObjectProperty("fill", event.target.value)} className="size-9 cursor-pointer rounded border p-1" />{COLORS.map((color) => <button key={color} type="button" onClick={() => setObjectProperty("fill", color)} aria-label={`Set color ${color}`} className="size-6 rounded-full border" style={{ background: color }} />)}</div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="text-[11px] font-semibold text-muted-foreground">X<input type="number" value={Math.round(selectedObject.left || 0)} onChange={(event) => setObjectProperty("left", Number(event.target.value))} className="mt-1 h-9 w-full rounded-md border px-2 text-xs font-normal text-foreground" /></label>
                <label className="text-[11px] font-semibold text-muted-foreground">Y<input type="number" value={Math.round(selectedObject.top || 0)} onChange={(event) => setObjectProperty("top", Number(event.target.value))} className="mt-1 h-9 w-full rounded-md border px-2 text-xs font-normal text-foreground" /></label>
                <label className="text-[11px] font-semibold text-muted-foreground">Width<input type="number" min={8} value={Math.round((selectedObject.width || 0) * (selectedObject.scaleX || 1))} onChange={(event) => setObjectProperty("scaleX", Number(event.target.value) / Math.max(selectedObject.width || 1, 1))} className="mt-1 h-9 w-full rounded-md border px-2 text-xs font-normal text-foreground" /></label>
                <label className="text-[11px] font-semibold text-muted-foreground">Rotate<input type="number" min={-180} max={180} value={Math.round(selectedObject.angle || 0)} onChange={(event) => setObjectProperty("angle", Number(event.target.value))} className="mt-1 h-9 w-full rounded-md border px-2 text-xs font-normal text-foreground" /></label>
              </div>
              <div className="mt-4 flex gap-2"><button type="button" onClick={() => reorderSelected("front")} className="flex h-9 flex-1 items-center justify-center gap-1 rounded-md border text-xs hover:bg-surface"><ArrowUp className="size-3.5" />Forward</button><button type="button" onClick={() => reorderSelected("back")} className="flex h-9 flex-1 items-center justify-center gap-1 rounded-md border text-xs hover:bg-surface"><ArrowDown className="size-3.5" />Backward</button></div>
              <button type="button" onClick={() => void duplicateSelected()} className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-md border text-xs font-medium hover:bg-surface"><Plus className="size-3.5" />Duplicate layer</button>
            </>
          ) : (
            <>
              <h2 className="text-sm font-semibold">Print setup</h2>
              <div className="mt-3 rounded-lg bg-surface p-3 text-xs leading-relaxed text-muted-foreground"><p className="font-semibold text-foreground">{product.name}</p><p className="mt-1">Trim: {spec.trimWidthMm} × {spec.trimHeightMm} mm</p><p>Bleed: {spec.bleedMm} mm each edge</p><p>Safe margin: {spec.safeMarginMm} mm</p></div>
              <button type="button" onClick={() => setShowGuides((value) => !value)} className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-md border text-xs font-medium hover:bg-surface">{showGuides ? <Eye className="size-3.5" /> : <Eye className="size-3.5 opacity-50" />}{showGuides ? "Hide print guides" : "Show print guides"}</button>
              <div className="mt-5"><h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Print check</h3><div className="mt-2 space-y-2">{safeAreaWarnings.length + imageWarnings.length === 0 ? <p className="flex items-start gap-2 rounded-lg bg-brand-tint p-2.5 text-xs leading-relaxed text-forest"><Check className="mt-0.5 size-3.5 shrink-0" />No current print warnings.</p> : [...safeAreaWarnings, ...imageWarnings].map((warning) => <p key={warning} className="flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900"><span className="mt-0.5 size-3.5 shrink-0 rounded-full border border-amber-600 text-center text-[9px] leading-3">!</span>{warning}</p>)}</div></div>
              <div className="mt-5 border-t pt-4"><button type="button" onClick={() => void printProof()} className="flex h-10 w-full items-center justify-center gap-2 rounded-md border text-xs font-semibold hover:bg-surface"><Printer className="size-3.5" />Print / save PDF proof</button><p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">In the print dialog, choose “Save as PDF” and keep scale at 100%.</p></div>
            </>
          )}
          {saveError && <p role="alert" className="mt-4 rounded-md bg-red-50 p-2.5 text-xs leading-relaxed text-red-700">{saveError}</p>}
        </aside>}
      </div>
      <footer className="editor-footer flex min-h-11 flex-wrap items-center justify-between gap-2 border-t bg-white px-4 py-2 text-[10px] text-muted-foreground sm:px-6"><span className="flex items-center gap-1.5"><FileImage className="size-3.5" />Design files save to your account automatically.</span><span>Print colors may differ from the screen preview.</span></footer>
    </main>
  );
}

function ToolButton({ icon, label, onClick, disabled = false }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border text-[11px] font-medium transition-colors hover:border-brand hover:bg-brand-tint disabled:opacity-50">{icon}{label}</button>;
}
