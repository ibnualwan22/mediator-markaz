"use client";

import { useState, useCallback } from "react";
import { UserMinus, ArrowRightLeft, Loader2, X, UserCheck } from "lucide-react";
import { withdrawSantri, transferSantriToGelombang, reactivateSantri } from "@/app/admin/(dashboard)/santri/actions";
import Swal from "sweetalert2";
import { useModalBehavior } from "./useModalBehavior";

export default function WithdrawSantriButton({
  santriId,
  isWithdrawn,
  gelombangList,
}: {
  santriId: string;
  isWithdrawn: boolean;
  gelombangList: any[];
  paketList: any[];
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const [targetPeriodeId, setTargetPeriodeId] = useState("");
  const [targetGelombangId, setTargetGelombangId] = useState("");

  const closeTransferModal = useCallback(() => setIsTransferModalOpen(false), []);
  useModalBehavior(isTransferModalOpen, closeTransferModal, isLoading);

  const periodes = Array.from(new Set(gelombangList.map((g) => g.periodeId))).map((pid) => {
    return gelombangList.find((g) => g.periodeId === pid).periode;
  });

  const filteredGelombang = gelombangList.filter((g) => g.periodeId === targetPeriodeId);

  const handleWithdraw = async () => {
    const { value: text } = await Swal.fire({
      title: "Konfirmasi Mundur",
      input: "textarea",
      inputLabel: "Tulis Catatan / Alasan (Opsional)",
      inputPlaceholder: "Alasan mundur...",
      showCancelButton: true,
      confirmButtonText: "Nonaktifkan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#A63D40",
    });

    if (text !== undefined) {
      setIsLoading(true);
      const res = await withdrawSantri(santriId, text);
      setIsLoading(false);
      if (res.success) {
        Swal.fire({
          title: "Telah Nonaktif",
          text: "Camaba telah ditandai mundur dari gelombang ini",
          icon: "success",
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 2000,
        });
      } else {
        Swal.fire("Gagal", res.error, "error");
      }
    }
  };

  const handleReactivate = async () => {
    const result = await Swal.fire({
      title: "Aktifkan Kembali?",
      text: "Camaba akan dikembalikan statusnya menjadi aktif tanpa mengubah gelombangnya.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Aktifkan",
      cancelButtonText: "Batal",
    });

    if (result.isConfirmed) {
      setIsLoading(true);
      const res = await reactivateSantri(santriId);
      setIsLoading(false);
      if (res.success) {
        Swal.fire({
          title: "Berhasil",
          text: "Camaba telah aktif kembali",
          icon: "success",
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 2000,
        });
      } else {
        Swal.fire("Gagal", res.error, "error");
      }
    }
  };

  const handleTransfer = async () => {
    if (!targetPeriodeId || !targetGelombangId) {
      Swal.fire("Error", "Harap pilih Periode dan Gelombang tujuan.", "error");
      return;
    }

    setIsLoading(true);
    const res = await transferSantriToGelombang(santriId, targetGelombangId);
    setIsLoading(false);

    if (res.success) {
      setIsTransferModalOpen(false);
      Swal.fire(
        "Berhasil",
        "Camaba berhasil dipindahkan. Saldo pembayaran tahap telah didistribusikan ke tagihan paket periode baru (jika pindah periode). Data pemberkasan dan DL tetap dipertahankan.",
        "success"
      );
    } else {
      Swal.fire("Gagal", res.error, "error");
    }
  };

  return (
    <>
      {!isWithdrawn ? (
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-danger/10 text-danger hover:bg-danger hover:text-white border border-danger/20 rounded-xl transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap disabled:opacity-50"
        >
          <UserMinus size={15} /> Mengundurkan Diri
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={handleReactivate}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-success/10 text-success hover:bg-success hover:text-white rounded-xl transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap border border-success/25 disabled:opacity-50"
          >
            <UserCheck size={15} /> Aktifkan Kembali
          </button>

          <button
            type="button"
            onClick={() => setIsTransferModalOpen(true)}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-primary/10 text-primary dark:text-primary-light hover:bg-primary hover:text-white rounded-xl transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap border border-primary/25 disabled:opacity-50"
          >
            <ArrowRightLeft size={15} /> Pindah Periode / Gelombang
          </button>
        </>
      )}

      {isTransferModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="transfer-modal-title"
          onClick={() => !isLoading && closeTransferModal()}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-lg overflow-hidden flex flex-col my-auto"
          >
            <div className="flex flex-shrink-0 items-center justify-between p-5 border-b border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-primary/10 text-primary dark:text-primary-light rounded-xl shrink-0">
                  <ArrowRightLeft size={19} />
                </div>
                <div className="min-w-0">
                  <h2 id="transfer-modal-title" className="text-lg sm:text-xl font-heading font-bold text-text-primary dark:text-gray-100">
                    Pindah Periode &amp; Gelombang
                  </h2>
                  <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-400 mt-0.5">
                    Pemindahan otomatis akumulasi pembayaran
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog"
                disabled={isLoading}
                onClick={closeTransferModal}
                className="p-2 text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors shrink-0"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-left">
              <div className="bg-warning/10 border border-warning/25 p-4 rounded-xl">
                <h3 className="font-bold text-warning-dark dark:text-warning text-sm">Informasi Penting Migrasi:</h3>
                <ul className="text-xs text-warning-dark/90 dark:text-warning/90 mt-1.5 list-disc pl-4 space-y-1">
                  <li>
                    Nomor Induk Camaba (NIC) <strong>akan dibuat ulang</strong> sesuai gelombang tujuan agar nomor urut tidak bertabrakan.
                  </li>
                  <li>Progres Pemberkasan &amp; Dauroh Lughoh camaba tetap dipertahankan utuh.</li>
                  <li>
                    Jika Paket Pembayaran berbeda, total saldo tagihan tahap lama otomatis didistribusikan urut ke paket baru tujuan.
                  </li>
                </ul>
              </div>

              <div>
                <label htmlFor="transfer-periode" className="block text-xs font-semibold text-text-secondary dark:text-gray-300 mb-1">
                  Pilih Periode Tujuan
                </label>
                <select
                  id="transfer-periode"
                  value={targetPeriodeId}
                  onChange={(e) => {
                    setTargetPeriodeId(e.target.value);
                    setTargetGelombangId("");
                  }}
                  className="w-full px-3.5 py-2.5 bg-bg-cream/50 dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 text-text-primary dark:text-gray-100 rounded-xl outline-none focus:border-primary text-sm transition-colors"
                >
                  <option value="" disabled>-- Pilih Periode --</option>
                  {periodes.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="transfer-gelombang" className="block text-xs font-semibold text-text-secondary dark:text-gray-300 mb-1">
                  Pilih Gelombang Tujuan
                </label>
                <select
                  id="transfer-gelombang"
                  value={targetGelombangId}
                  onChange={(e) => setTargetGelombangId(e.target.value)}
                  disabled={!targetPeriodeId}
                  className="w-full px-3.5 py-2.5 bg-bg-cream/50 dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 text-text-primary dark:text-gray-100 rounded-xl outline-none focus:border-primary text-sm transition-colors disabled:opacity-50"
                >
                  <option value="" disabled>-- Pilih Gelombang --</option>
                  {filteredGelombang.map((g: any) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 border-t border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70 flex gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={closeTransferModal}
                disabled={isLoading}
                className="px-5 py-2.5 bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 text-text-primary dark:text-gray-200 font-semibold rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleTransfer}
                disabled={isLoading || !targetPeriodeId || !targetGelombangId}
                className="flex-1 py-2.5 bg-primary text-white font-semibold rounded-xl shadow-xs hover:bg-primary-dark transition-colors disabled:opacity-50 flex justify-center items-center gap-2 text-sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Memigrasikan...
                  </>
                ) : (
                  <>
                    <ArrowRightLeft size={16} /> Konfirmasi Pindah
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
