"use client";

import { useState, useCallback } from "react";
import { Trash2, AlertTriangle, X, Loader2 } from "lucide-react";
import { deleteSantri } from "@/app/admin/(dashboard)/santri/actions";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { useModalBehavior } from "./useModalBehavior";

export default function DeleteSantriButton({ santriId, namaLengkap }: { santriId: string; namaLengkap: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const closeModal = useCallback(() => {
    setIsOpen(false);
    setConfirmName("");
  }, []);

  useModalBehavior(isOpen, closeModal, isLoading);

  const handleDelete = async () => {
    if (confirmName !== namaLengkap) return;

    setIsLoading(true);
    const result = await deleteSantri(santriId);

    if (result.success) {
      Swal.fire({ title: "Terhapus!", text: "Data camaba berhasil dihapus.", icon: "success", timer: 1500, showConfirmButton: false });
      router.push("/admin/santri");
    } else {
      Swal.fire("Gagal Menghapus", result.error, "error");
      setIsLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-danger/10 text-danger hover:bg-danger hover:text-white rounded-xl transition-colors font-semibold text-xs sm:text-sm border border-danger/25 whitespace-nowrap"
      >
        <Trash2 size={15} />
        Hapus Data
      </button>

      {isOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-santri-title"
          onClick={() => !isLoading && closeModal()}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-danger/25 w-full max-w-md overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between p-5 border-b border-danger/20 bg-danger/10">
              <div className="flex items-center gap-2.5 text-danger">
                <AlertTriangle size={22} />
                <h2 id="delete-santri-title" className="text-lg font-heading font-bold">
                  Hapus Data Camaba
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                disabled={isLoading}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-text-secondary dark:text-gray-300 leading-relaxed">
                Tindakan ini <strong className="text-danger">PERMANEN</strong> dan tidak dapat dibatalkan. Semua data terkait pendaftaran, pembayaran, pemberkasan, dan progres camaba ini akan dihapus dari sistem.
              </p>

              <div className="bg-bg-cream/60 dark:bg-gray-800 p-4 rounded-xl border border-primary-light/25 dark:border-gray-700">
                <label htmlFor="confirm-delete-name" className="block text-xs sm:text-sm font-semibold text-text-primary dark:text-gray-200 mb-2">
                  Ketik nama lengkap <span className="font-bold text-danger">&quot;{namaLengkap}&quot;</span> untuk mengonfirmasi:
                </label>
                <input
                  id="confirm-delete-name"
                  type="text"
                  value={confirmName}
                  onChange={(e) => setConfirmName(e.target.value)}
                  placeholder="Ketik persis nama lengkap di atas"
                  className="w-full px-3.5 py-2.5 outline-none border border-primary-light/30 dark:border-gray-600 bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 focus:border-danger rounded-xl transition-colors text-sm"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="p-4 border-t border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70 flex gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="flex-1 py-2.5 bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 font-semibold rounded-xl text-text-primary dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm"
                disabled={isLoading}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={confirmName !== namaLengkap || isLoading}
                className="flex-1 py-2.5 bg-danger text-white font-semibold rounded-xl hover:bg-danger-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Menghapus...
                  </>
                ) : (
                  "Hapus Permanen"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
