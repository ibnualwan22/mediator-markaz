"use client";

import { useState, useCallback } from "react";
import { FileText, X, Download } from "lucide-react";
import { useModalBehavior } from "./useModalBehavior";

export default function DocumentViewer({ url, label = "Dokumen" }: { url: string; label?: string }) {
  const [isOpen, setIsOpen] = useState(false);

  const closeModal = useCallback(() => setIsOpen(false), []);
  useModalBehavior(isOpen, closeModal);

  const isImage = url.startsWith("data:image") || url.match(/\.(jpeg|jpg|gif|png)$/i);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          setIsOpen(true);
        }}
        className="text-primary dark:text-primary-light underline inline-flex items-center gap-1 hover:text-primary-dark transition-colors"
      >
        <FileText size={16} /> Lihat Dokumen
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-viewer-title"
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border border-primary-light/20 dark:border-gray-800 overflow-hidden"
          >
            <div className="flex items-center justify-between p-4 border-b border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70">
              <h3 id="doc-viewer-title" className="font-heading font-bold text-text-primary dark:text-gray-100 text-lg flex items-center gap-2 truncate">
                <FileText size={20} className="text-primary dark:text-primary-light shrink-0" />
                <span className="truncate">Pratinjau {label}</span>
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={url}
                  download={`File_Camaba_${label.replace(/\s+/g, "_")}`}
                  aria-label="Unduh dokumen"
                  title="Unduh Dokumen"
                  className="p-2 hover:bg-primary/10 rounded-lg transition-colors text-primary dark:text-primary-light"
                >
                  <Download size={19} />
                </a>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Tutup pratinjau"
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-text-secondary dark:text-gray-400"
                  title="Tutup (Esc)"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-gray-100 dark:bg-gray-950 min-h-[50vh]">
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={label} className="max-w-full max-h-[70vh] object-contain rounded-lg drop-shadow-md" />
              ) : (
                <div className="text-center p-8">
                  <FileText size={56} className="mx-auto text-primary-light mb-4" />
                  <p className="text-text-primary dark:text-gray-100 font-medium mb-4">
                    File ini berupa Dokumen (Bukan Gambar).
                  </p>
                  <a
                    href={url}
                    download={`File_Camaba_${label.replace(/\s+/g, "_")}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition-colors shadow-xs text-sm"
                  >
                    <Download size={16} /> Unduh File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
