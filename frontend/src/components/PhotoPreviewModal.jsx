import { useEffect } from "react";

export default function PhotoPreviewModal({ photo, onClose }) {
  useEffect(() => {
    if (!photo) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [photo, onClose]);

  if (!photo) return null;

  return (
    <div
      aria-labelledby="photo-preview-title"
      aria-modal="true"
      className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
    >
      <button
        aria-label="Close image preview"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        type="button"
      />
      <div className="relative max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between gap-4 px-4 py-3 text-white">
          <h2 className="text-sm font-semibold" id="photo-preview-title">
            {photo.title}
          </h2>
          <button
            aria-label="Close image preview"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-white transition hover:bg-white/15"
            onClick={onClose}
            type="button"
          >
            <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <img
          alt={photo.alt}
          className="mx-auto max-h-[calc(92vh-4rem)] w-full object-contain"
          src={photo.src}
        />
      </div>
    </div>
  );
}
