"use client";

import { useState, useEffect, useCallback, useRef, memo } from "react";
import { createPortal } from "react-dom";
import { X, Loader2, ExternalLink, Download, FileText } from "lucide-react";

/**
 * Tombol + modal pratinjau dokumen Drive.
 * Untuk mode thumbnail pada tabel besar (pemberkasan/progres), gambar hanya dimuat
 * ketika masuk area pandang (IntersectionObserver) dan memakai endpoint `?thumb=1`
 * (~5-15 KB JPEG + cache browser/server) sehingga scroll tetap lancar 60fps.
 */
function DokumenPreviewInner({
  title,
  previewUrl,
  driveUrl,
  trigger,
  triggerTitle,
  className,
  thumbnail,
}: {
  title: string;
  previewUrl: string;
  driveUrl?: string | null;
  trigger?: React.ReactNode;
  triggerTitle?: string;
  className?: string;
  thumbnail?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [inView, setInView] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  // Gunakan endpoint ?thumb=1 untuk thumbnail super ringan (~5-15 KB)
  const sep = previewUrl.includes("?") ? "&" : "?";
  const thumbUrl = `${previewUrl}${sep}thumb=1`;
  const downloadUrl = `${previewUrl}${sep}download=1`;

  // Reset status bila file diganti
  useEffect(() => {
    setThumbFailed(false);
    setImgLoaded(false);
  }, [previewUrl, driveUrl]);

  // Lazy-mount thumbnail hanya saat mendekati viewport agar scroll tidak berat
  useEffect(() => {
    if (!thumbnail || inView) return;
    const el = triggerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px 120px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [thumbnail, inView]);

  const close = useCallback(() => {
    setBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setOpen(false);
    setMimeType(null);
    setError(null);
    setLoading(false);
  }, []);

  const openPreview = async () => {
    close();
    setOpen(true);
    setLoading(true);
    try {
      const res = await fetch(previewUrl);
      if (!res.ok) throw new Error("Gagal memuat dokumen.");
      const blob = await res.blob();
      setMimeType(blob.type);
      setBlobUrl(URL.createObjectURL(blob));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat dokumen.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close]);

  const isImage = mimeType !== null && mimeType.startsWith("image/");
  const isPdf = mimeType === "application/pdf";

  return (
    <>
      {thumbnail ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={openPreview}
          title={triggerTitle ?? `Lihat pratinjau ${title}`}
          className={`relative overflow-hidden bg-primary/5 dark:bg-gray-800 ${className ?? ""}`}
        >
          {thumbFailed ? (
            <span className="w-full h-full flex flex-col items-center justify-center gap-0.5 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400">
              <FileText size={16} />
              <span className="text-[10px] font-bold">PDF</span>
            </span>
          ) : inView ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              onLoad={() => setImgLoaded(true)}
              onError={() => setThumbFailed(true)}
              className={`w-full h-full object-cover transition-opacity duration-150 ${
                imgLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
          ) : null}
        </button>
      ) : (
        <button type="button" onClick={openPreview} title={triggerTitle} className={className}>
          {trigger}
        </button>
      )}

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70"
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau ${title}`}
          >
            <div
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-primary-light/20 dark:border-gray-800">
                <div className="min-w-0">
                  <p className="font-semibold text-text-primary dark:text-gray-100 truncate">{title}</p>
                  <p className="text-xs text-text-secondary dark:text-gray-400">
                    Pratinjau dokumen — tanpa pindah ke Google Drive
                  </p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Tutup pratinjau"
                  title="Tutup (Esc)"
                  className="shrink-0 w-9 h-9 flex items-center justify-center rounded-full text-text-secondary dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-text-primary dark:hover:text-gray-100 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 min-h-0 bg-gray-100 dark:bg-gray-950 flex items-center justify-center overflow-auto">
                {loading ? (
                  <span className="flex items-center gap-2 py-16 text-text-secondary dark:text-gray-400">
                    <Loader2 size={20} className="animate-spin" /> Memuat dokumen…
                  </span>
                ) : error || !blobUrl ? (
                  <span className="py-16 px-6 text-sm text-danger text-center">
                    {error || "Dokumen tidak dapat dimuat."}
                  </span>
                ) : isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={blobUrl}
                    alt={title}
                    className="max-w-full max-h-[65vh] w-auto h-auto object-contain"
                  />
                ) : isPdf ? (
                  <iframe
                    src={blobUrl}
                    title={title}
                    className="w-full h-[65vh] bg-white"
                  />
                ) : (
                  <span className="py-16 px-6 text-sm text-text-secondary dark:text-gray-400 text-center">
                    Format dokumen ini tidak bisa dipratinjau. Silakan unduh untuk melihatnya.
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap px-5 py-3 border-t border-primary-light/20 dark:border-gray-800">
                {driveUrl ? (
                  <a
                    href={driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary dark:text-primary-light underline"
                  >
                    <ExternalLink size={14} /> Buka di Drive
                  </a>
                ) : (
                  <span />
                )}
                <a
                  href={downloadUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary dark:text-primary-light border border-primary-light/50 dark:border-gray-700 rounded-lg hover:bg-primary/10 transition-colors"
                >
                  <Download size={14} /> Download
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

const DokumenPreview = memo(DokumenPreviewInner);
export default DokumenPreview;
