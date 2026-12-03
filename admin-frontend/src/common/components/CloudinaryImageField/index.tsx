"use client";

import { useRef, useState } from "react";
import { IconLoader, IconPhotoPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { uploadsService } from "@/services/uploads.service";
import { ApiError } from "@/services/api.service";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type CloudinaryImageFieldProps = {
  label: string;
  value: string;
  onUpload: (url: string) => Promise<void>;
  disabled?: boolean;
  required?: boolean;
};

export function CloudinaryImageField({
  label,
  value,
  onUpload,
  disabled = false,
  required = false
}: CloudinaryImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError("Image must be 5MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadsService.image(file);
      await onUpload(uploaded.url);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Image upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">
        {label}{required ? <span className="text-destructive"> *</span> : null}
      </span>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt={`${label} preview`} className="max-h-56 w-fit max-w-full rounded-md border object-contain" />
      ) : (
        <div className="grid min-h-32 place-items-center rounded-md border border-dashed bg-muted/30 text-sm text-muted-foreground">
          No image uploaded
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled || uploading}
        onChange={(event) => { void handleFile(event.target.files?.[0]); }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? <IconLoader className="animate-spin" /> : <IconPhotoPlus />}
        {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
      </Button>
      <p className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 5MB. Files are stored in Cloudinary.</p>
      {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
