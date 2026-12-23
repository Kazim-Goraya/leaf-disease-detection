"use client";

import { ImageUp, LoaderCircle } from "lucide-react";
import { useId, useRef, useState } from "react";

type Props = {
  file: File | null;
  previewUrl: string | null;
  error: string | null;
  checking: boolean;
  onSelect: (file: File) => void;
  onDiagnose: () => void;
};

export function UploadPanel({ file, previewUrl, error, checking, onSelect, onDiagnose }: Props) {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (files: FileList | null) => {
    if (files?.[0]) onSelect(files[0]);
  };

  const input = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept="image/jpeg,image/png"
      className="peer sr-only"
      aria-describedby={error ? errorId : undefined}
      onChange={(e) => {
        pick(e.target.files);
        e.target.value = ""; // allow choosing the same file again
      }}
    />
  );

  return (
    <section aria-labelledby="check-title" className="panel p-5 md:p-6">
      <h1 id="check-title" className="section-title">Check a leaf</h1>

      {!file || !previewUrl ? (
        <div className="mt-5">
          {input}
          <label
            htmlFor={inputId}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              pick(e.dataTransfer.files);
            }}
            className={`flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-leaf ${
              dragging ? "border-leaf bg-mist" : "border-edge hover:bg-mist"
            }`}
          >
            <ImageUp className="size-10 text-leaf" aria-hidden="true" />
            <span>
              Drop a photo here, or <span className="font-semibold text-leaf underline underline-offset-4">choose a file</span>
            </span>
            <span className="small-text text-stone">JPG or PNG, up to 10 MB</span>
          </label>
        </div>
      ) : (
        <div className="mt-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
          <img
            src={previewUrl}
            alt={`Selected photo: ${file.name}`}
            className="aspect-[4/3] w-full rounded-xl border border-line bg-mist object-contain"
          />
          <p className="small-text mt-3 truncate text-stone" title={file.name}>{file.name}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {input}
            <button type="button" className="btn-secondary" onClick={() => inputRef.current?.click()} disabled={checking}>
              Change photo
            </button>
            <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={onDiagnose} disabled={checking}>
              {checking && <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />}
              {checking ? "Checking leaf…" : "Diagnose"}
            </button>
          </div>
        </div>
      )}

      <div aria-live="polite">
        {error && (
          <p id={errorId} className="mt-4 font-semibold text-rust">{error}</p>
        )}
      </div>
    </section>
  );
}
