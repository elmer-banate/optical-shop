"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";

type UploadState = { error?: string; success?: boolean };

export default function ProductImageUpload({ action, imageUrl, name }: {
  action: (state: UploadState, data: FormData) => Promise<UploadState>;
  imageUrl: string | null;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      setPreview(null);
    }
  }, [state]);
  const src = preview ?? imageUrl;
  return (
    <section className="card space-y-4">
      <div><h2 className="font-semibold">Product photo</h2><p className="mt-1 text-xs text-slate-500">Add a clear photo to help identify this product.</p></div>
      <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-4">
        {src ? <Image src={src} alt={name} width={320} height={240} unoptimized className="max-h-60 w-auto rounded-lg object-contain" /> : <p className="text-sm text-slate-500">No photo uploaded yet</p>}
      </div>
      <form ref={formRef} action={formAction} className="space-y-3">
        <div><label htmlFor="product-photo" className="lbl">Choose product photo</label>
          <input id="product-photo" name="image" type="file" accept="image/jpeg,image/png,image/webp" required disabled={pending} className="inp" aria-describedby="photo-help" onChange={(event) => {
            const file = event.target.files?.[0];
            setError("");
            setPreview(null);
            if (!file) return;
            if (file.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
              setError("Choose a JPEG, PNG, or WebP image no larger than 2 MB.");
              event.target.value = "";
              return;
            }
            setPreview(URL.createObjectURL(file));
          }} />
          <p id="photo-help" className="mt-2 text-xs text-slate-500">JPEG, PNG, or WebP · Maximum 2 MB. Uploading replaces the current photo.</p>
        </div>
        {(error || state.error) && <p role="alert" className="text-sm text-red-600">{error || state.error}</p>}
        {state.success && !preview && !error && <p role="status" className="text-sm text-teal-700">Photo saved.</p>}
        <button className="btn" disabled={pending || !!error}>{pending ? "Uploading…" : imageUrl ? "Replace photo" : "Upload photo"}</button>
      </form>
    </section>
  );
}
