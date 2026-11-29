"use client";

import { useState, useCallback } from "react";
import { upsertCicilanPembayaran, changePaketSantri, markAsLunas, updatePembayaranSantriMeta } from "@/app/admin/(dashboard)/pembayaran/actions";
import { updatePembayaranDL, markAsLunasDL, updateDarulLughohMeta, waivePembayaranDL, resetTagihanDL } from "@/app/admin/(dashboard)/darul-lughoh/actions";
import { CheckCircle2, AlertCircle, CalendarRange, X, Save, Upload, FileSpreadsheet, ChevronDown, ChevronUp, RefreshCw, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import ImportExcelModal from "@/components/admin/ImportExcelModal";
import SearchAutocomplete from "@/components/admin/SearchAutocomplete";
import SalinLaporanButton from "@/components/admin/SalinLaporanButton";
import { formatLaporanPerItem, formatLaporanGlobal, labelKonteksLaporan } from "@/lib/laporanBelum";
import { useModalBehavior } from "./useModalBehavior";

const fmt = (num: number) => `Rp ${num.toLocaleString("id-ID")}`;

function StatusDLIcon({ status }: { status: string }) {
  if (status === "LULUS") {
    return (
      <span className="inline-flex items-center gap-0.5 text-success" title="Lulus">
        <CheckCircle2 size={13} />
      </span>
    );
  }
  if (status === "REMIDI") {
    return (
      <span className="inline-flex items-center gap-0.5 text-danger" title="Remidi">
        <RefreshCw size={12} />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-warning-dark dark:text-warning" title="Belum ujian">
      <Clock size={12} />
    </span>
  );
}

export default function SpreadsheetPembayaran({
  santriList,
  targetPakets,
  allPakets,
  gelombangs,
  periodes,
  query,
  selectedGelombangId,
  selectedPaketId,
  selectedPeriodeId,
}: {
  santriList: any[];
  targetPakets: any[];
  allPakets: any[];
  gelombangs: any[];
  periodes: any[];
  query: string;
  selectedGelombangId: string;
  selectedPaketId: string;
  selectedPeriodeId: string;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [localCicilan, setLocalCicilan] = useState<{ [key: string]: number }>({});
  const [showSummary, setShowSummary] = useState(true);

  const [metaModal, setMetaModal] = useState<{
    isOpen: boolean;
    type: "TAHAP" | "DL";
    recordId: string;
    santriId?: string;
    poinTahapId?: string;
    nama: string;
    tanggal: string;
    catatan: string;
    isBebas?: boolean;
    nominalHarus?: number;
  } | null>(null);

  const closeMetaModal = useCallback(() => setMetaModal(null), []);
  useModalBehavior(!!metaModal?.isOpen, closeMetaModal, isLoading);

  const [overdueAlertClosed, setOverdueAlertClosed] = useState(false);

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const overdueItems: { santriNama: string; poinNama: string; tanggal: Date }[] = [];

  if (targetPakets) {
    targetPakets.forEach((pkt) => {
      santriList.forEach((santri) => {
        if (santri.paketPembayaranId !== pkt.id) return;
        (pkt.tahapPaket || []).forEach((t: any) => {
          t.poinTahap.forEach((pt: any) => {
            const ps = santri.pembayaranSantri.find((s: any) => s.poinTahapId === pt.id);
            if (ps && ps.tanggalJatuhTempo && new Date(ps.tanggalJatuhTempo) < now && !ps.isLunas) {
              overdueItems.push({ santriNama: santri.namaLengkap, poinNama: pt.nama, tanggal: new Date(ps.tanggalJatuhTempo) });
            }
          });
        });
        (santri.darulLughoh || []).forEach((dl: any) => {
          if (dl.tanggalJatuhTempo && new Date(dl.tanggalJatuhTempo) < now && !dl.isLunas) {
            overdueItems.push({ santriNama: santri.namaLengkap, poinNama: `DL Level ${dl.level} (Tes ${dl.percobaan})`, tanggal: new Date(dl.tanggalJatuhTempo) });
          }
        });
      });
    });
  }

  if (!targetPakets || targetPakets.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-primary-light/20 dark:border-gray-800 text-center italic text-text-secondary dark:text-gray-400">
        Belum ada Paket Pembayaran default. Silakan atur di Master Paket.
      </div>
    );
  }

  const hitungHarus = (santri: any, t: any, pt: any) => {
    let h = pt.nominal;
    const ps = santri.pembayaranSantri.find((s: any) => s.poinTahapId === pt.id);
    if (ps && ps.nominalHarus !== undefined) h = ps.nominalHarus;
    else if (t.isIjazahBased && pt.nominalIjazah && (santri.riwayatAkademik === "MA" || santri.riwayatAkademik === "IJAZAH_PESANTREN"))
      h = pt.nominalIjazah;
    return h;
  };

  const isPoinLunas = (santri: any, t: any, pt: any) => {
    const ps = santri.pembayaranSantri.find((s: any) => s.poinTahapId === pt.id);
    const h = hitungHarus(santri, t, pt);
    const dibayar = ps?.nominalDibayar || 0;
    return (dibayar >= h && (h > 0 || !pt.isBebas)) || ps?.isLunas === true;
  };

  const belumPerPoin: {
    paketId: string;
    paketNama: string;
    tahapNama: string;
    poinId: string;
    poinNama: string;
    nominal: number;
    belum: string[];
    sudah: number;
  }[] = [];
  targetPakets.forEach((pkt: any) => {
    const pktSantris = santriList.filter((s: any) => s.paketPembayaranId === pkt.id);
    (pkt.tahapPaket || []).forEach((t: any) => {
      (t.poinTahap || []).forEach((pt: any) => {
        const belum = pktSantris.filter((s: any) => !isPoinLunas(s, t, pt)).map((s: any) => s.namaLengkap);
        belumPerPoin.push({
          paketId: pkt.id,
          paketNama: pkt.nama,
          tahapNama: t.nama,
          poinId: pt.id,
          poinNama: pt.nama,
          nominal: pt.nominal,
          belum,
          sudah: pktSantris.length - belum.length,
        });
      });
    });
  });

  const belumByPoinId: Record<string, { belum: string[]; sudah: number }> = {};
  belumPerPoin.forEach((b) => {
    belumByPoinId[b.poinId] = { belum: b.belum, sudah: b.sudah };
  });

  const konteksLaporan = labelKonteksLaporan(gelombangs, periodes, selectedGelombangId, selectedPeriodeId);

  const laporanGlobalEntries: { nama: string; items: string[] }[] = [];
  santriList.forEach((s: any) => {
    const items: string[] = [];
    targetPakets.forEach((pkt: any) => {
      if (s.paketPembayaranId !== pkt.id) return;
      (pkt.tahapPaket || []).forEach((t: any) => {
        (t.poinTahap || []).forEach((pt: any) => {
          if (!isPoinLunas(s, t, pt)) items.push(`${pkt.nama} — ${t.nama}: ${pt.nama}`);
        });
      });
    });
    if (items.length > 0) laporanGlobalEntries.push({ nama: s.namaLengkap, items });
  });

  const handleExportExcel = async () => {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const byAbjad = (a: any, b: any) =>
      (a.namaLengkap || "").localeCompare(b.namaLengkap || "", "id", { sensitivity: "base" });

    targetPakets.forEach((pkt: any) => {
      const pktSantris = santriList
        .filter((s: any) => s.paketPembayaranId === pkt.id)
        .sort(byAbjad);
      const rows: any[][] = [["Tahap", "Poin Tagihan", "Nama Camaba", "Nominal Harus", "Dibayar", "Kekurangan"]];
      (pkt.tahapPaket || []).forEach((t: any) => {
        (t.poinTahap || []).forEach((pt: any) => {
          pktSantris.forEach((s: any) => {
            if (isPoinLunas(s, t, pt)) return;
            const ps = s.pembayaranSantri.find((x: any) => x.poinTahapId === pt.id);
            const h = hitungHarus(s, t, pt);
            const dibayar = ps?.nominalDibayar || 0;
            rows.push([t.nama, pt.nama, s.namaLengkap, h, dibayar, Math.max(0, h - dibayar)]);
          });
        });
      });
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = [{ wch: 32 }, { wch: 42 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
      XLSX.utils.book_append_sheet(wb, ws, pkt.nama.slice(0, 31));
    });
    const globalRows: any[][] = [["Paket", "Tahap", "Poin Tagihan", "Nominal", "Belum (santri)", "Total (santri)"]];
    belumPerPoin.forEach((b) => globalRows.push([b.paketNama, b.tahapNama, b.poinNama, b.nominal, b.belum.length, b.belum.length + b.sudah]));
    const wsGlobal = XLSX.utils.aoa_to_sheet(globalRows);
    wsGlobal["!cols"] = [{ wch: 16 }, { wch: 12 }, { wch: 42 }, { wch: 15 }, { wch: 14 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsGlobal, "Rekap Global");
    XLSX.writeFile(wb, `Pembayaran-Belum-Lunas-${konteksLaporan.replace(/[^A-Za-z0-9]+/g, "-")}.xlsx`);
  };

  const dlLevels = [1, 2, 3, 4, 5, 6];

  const handleCicilanChange = (k: string, value: string) => {
    const raw = value.replace(/\D/g, "");
    const val = raw ? parseInt(raw, 10) : 0;
    setLocalCicilan((prev) => ({ ...prev, [k]: val }));
  };

  const handleBlur = async (santriId: string, poinTahapId: string, currentVal: number, originalVal: number, nominalHarus: number) => {
    if (currentVal === originalVal) return;
    setIsLoading(true);
    const res = await upsertCicilanPembayaran(santriId, poinTahapId, currentVal, nominalHarus);
    setIsLoading(false);

    setLocalCicilan((prev) => {
      const next = { ...prev };
      delete next[`${santriId}-${poinTahapId}`];
      return next;
    });

    router.refresh();

    if (res?.success && currentVal > nominalHarus && !res.wasAutoAdjusted) {
      const Swal = (await import("sweetalert2")).default;
      if (res.remainingSurplus && res.remainingSurplus > 0) {
        Swal.fire({
          title: "Perhatian",
          text: `Sisa uang Rp ${res.remainingSurplus.toLocaleString("id-ID")} tidak bisa dibagikan karena tidak ada tagihan kolom berikutnya.`,
          icon: "warning",
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 4000,
        });
      } else {
        Swal.fire({
          title: "Didistribusikan!",
          text: "Kelebihan nominal berhasil otomatis didistribusikan ke tagihan berikutnya.",
          icon: "success",
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 3000,
        });
      }
    }
  };

  const handleBlurDL = async (dlId: string, currentVal: number, originalVal: number, nominalHarus: number) => {
    if (currentVal === originalVal) return;
    setIsLoading(true);
    const res = await updatePembayaranDL(dlId, currentVal);
    setIsLoading(false);

    setLocalCicilan((prev) => {
      const next = { ...prev };
      delete next[`dl-${dlId}`];
      return next;
    });

    router.refresh();

    if (res?.success && currentVal > nominalHarus) {
      const Swal = (await import("sweetalert2")).default;
      if (res.remainingSurplus && res.remainingSurplus > 0) {
        Swal.fire({
          title: "Perhatian",
          text: `Sisa uang Rp ${res.remainingSurplus.toLocaleString("id-ID")} tidak bisa dibagikan karena tidak ada tagihan DL berikutnya.`,
          icon: "warning",
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 4000,
        });
      } else {
        Swal.fire({
          title: "Didistribusikan!",
          text: "Kelebihan nominal berhasil otomatis didistribusikan ke level DL berikutnya.",
          icon: "success",
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 3000,
        });
      }
    }
  };

  const getDLRecords = (santri: any, level: number) => {
    const records = santri.darulLughoh?.filter((d: any) => d.level === level) || [];
    if (records.length === 0) return null;
    records.sort((a: any, b: any) => a.percobaan - b.percobaan);
    return records;
  };

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Collapsible Ringkasan Belum Membayar */}
      {belumPerPoin.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-primary-light/20 dark:border-gray-800 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 flex-wrap border-b border-primary-light/15 dark:border-gray-800 bg-bg-cream/50 dark:bg-gray-800/30">
            <button
              type="button"
              aria-expanded={showSummary}
              onClick={() => setShowSummary((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-secondary dark:text-gray-300 hover:text-primary dark:hover:text-primary-light transition-colors"
            >
              {showSummary ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              Belum Membayar per Tahap ({belumPerPoin.length} poin)
            </button>
            <div className="flex items-center gap-2 flex-wrap">
              <SalinLaporanButton
                text={formatLaporanGlobal(`Laporan Belum Membayar — ${konteksLaporan}`, laporanGlobalEntries)}
                label="Salin Laporan"
                disabled={laporanGlobalEntries.length === 0}
                title="Salin laporan global camaba yang masih ada tagihan belum lunas"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-primary dark:text-primary-light bg-white dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 rounded-lg hover:bg-primary/10 transition-colors disabled:opacity-50"
              />
              <button
                type="button"
                onClick={handleExportExcel}
                title="Unduh Excel: daftar belum membayar per paket + rekap global"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-white bg-primary rounded-lg hover:bg-primary-dark transition-colors"
              >
                <FileSpreadsheet size={14} /> Export Excel
              </button>
            </div>
          </div>

          {showSummary && (
            <div className="flex gap-3 overflow-x-auto p-3.5 custom-scrollbar">
              {belumPerPoin.map((b) => {
                const total = b.belum.length + b.sudah;
                const progress = total === 0 ? 0 : Math.round((b.sudah / total) * 100);
                return (
                  <div
                    key={b.poinId}
                    className="flex-shrink-0 w-56 bg-bg-cream/40 dark:bg-gray-800/60 border border-primary-light/20 dark:border-gray-700 rounded-xl p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className="font-bold text-sm text-text-primary dark:text-gray-100 truncate"
                        title={`${b.paketNama} — ${b.tahapNama}: ${b.poinNama}`}
                      >
                        {b.poinNama}
                      </h3>
                      <SalinLaporanButton
                        text={formatLaporanPerItem(
                          `Belum membayar: ${b.paketNama} — ${b.tahapNama}: ${b.poinNama} (${b.belum.length} santri)`,
                          b.belum
                        )}
                        label="Salin"
                        disabled={b.belum.length === 0}
                        title="Salin daftar camaba yang belum membayar poin ini"
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-primary dark:text-primary-light bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 rounded-md hover:bg-primary/10 transition-colors disabled:opacity-50"
                      />
                    </div>
                    <p
                      className="text-[11px] text-text-secondary dark:text-gray-400 mt-1 truncate"
                      title={`${b.paketNama} — ${b.tahapNama}`}
                    >
                      {b.paketNama} — {b.tahapNama}
                    </p>
                    <div className="flex justify-between mt-2 text-xs">
                      <span className="text-success font-semibold">Lunas: {b.sudah}</span>
                      <span className="text-danger font-semibold">Belum: {b.belum.length}</span>
                    </div>
                    <div className="w-full bg-gray-200/80 dark:bg-gray-700 rounded-full h-1.5 mt-2 overflow-hidden">
                      <div className="bg-success h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Spreadsheet Box */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 flex flex-col min-h-[500px] h-[calc(100dvh-11rem)] w-full min-w-0 overflow-hidden">
        {/* Overdue Alert */}
        {overdueItems.length > 0 && !overdueAlertClosed && (
          <div
            role="alert"
            className="bg-danger/10 border-l-4 border-danger p-3 m-3 mb-0 rounded-r-lg flex items-start justify-between gap-2 flex-shrink-0"
          >
            <div className="flex gap-2 min-w-0">
              <AlertCircle className="text-danger flex-shrink-0 mt-0.5" size={18} />
              <div className="min-w-0">
                <h3 className="text-danger font-bold text-xs sm:text-sm">
                  Peringatan: Ada {overdueItems.length} tagihan yang melewati jatuh tempo!
                </h3>
                <p className="text-danger/85 text-xs mt-0.5 truncate">
                  Atas Nama:{" "}
                  {overdueItems
                    .slice(0, 3)
                    .map((o) => `${o.santriNama} (${o.poinNama})`)
                    .join(", ")}
                  {overdueItems.length > 3 ? ", dll." : "."}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Tutup peringatan jatuh tempo"
              onClick={() => setOverdueAlertClosed(true)}
              className="text-danger/70 hover:text-danger p-1.5 rounded-lg hover:bg-danger/10 shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Meta Modal */}
        {metaModal?.isOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="meta-modal-title"
            onClick={closeMetaModal}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs px-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-sm overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-primary-light/20 dark:border-gray-800 flex justify-between items-center bg-bg-cream/60 dark:bg-gray-800/70">
                <h2 id="meta-modal-title" className="font-heading font-bold text-lg text-primary dark:text-primary-light">
                  Target &amp; Catatan Cicilan
                </h2>
                <button
                  type="button"
                  aria-label="Tutup dialog"
                  disabled={isLoading}
                  onClick={closeMetaModal}
                  className="p-1.5 rounded-lg text-text-secondary dark:text-gray-400 hover:text-danger hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 space-y-4">
                <p className="text-xs text-text-secondary dark:text-gray-400">
                  Poin Tagihan: <span className="font-bold text-text-primary dark:text-gray-100">{metaModal.nama}</span>
                </p>
                <div>
                  <label htmlFor="meta-jatuh-tempo" className="block text-xs font-semibold text-text-primary dark:text-gray-200 mb-1">
                    Tanggal Jatuh Tempo
                  </label>
                  <input
                    id="meta-jatuh-tempo"
                    type="date"
                    value={metaModal.tanggal}
                    onChange={(e) => setMetaModal({ ...metaModal, tanggal: e.target.value })}
                    className="w-full px-3 py-2 border border-primary-light/30 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary"
                  />
                </div>
                {metaModal.type === "TAHAP" && metaModal.isBebas && (
                  <div>
                    <label htmlFor="meta-target-nominal" className="block text-xs font-semibold text-text-primary dark:text-gray-200 mb-1 flex justify-between">
                      Target Nominal (Bebas)
                      <span className="text-[10px] text-primary dark:text-primary-light font-normal">Diperbarui saat disimpan</span>
                    </label>
                    <input
                      id="meta-target-nominal"
                      type="number"
                      value={metaModal.nominalHarus ?? ""}
                      onChange={(e) => setMetaModal({ ...metaModal, nominalHarus: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-primary-light/30 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="meta-catatan" className="block text-xs font-semibold text-text-primary dark:text-gray-200 mb-1">
                    Catatan Tambahan
                  </label>
                  <textarea
                    id="meta-catatan"
                    rows={3}
                    value={metaModal.catatan}
                    onChange={(e) => setMetaModal({ ...metaModal, catatan: e.target.value })}
                    className="w-full px-3 py-2 border border-primary-light/30 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary resize-none"
                    placeholder="Keterangan opsional yang berlaku untuk poin tagihan ini..."
                  />
                </div>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={async () => {
                    setIsLoading(true);
                    if (metaModal.type === "TAHAP" && metaModal.santriId && metaModal.poinTahapId) {
                      await updatePembayaranSantriMeta(
                        metaModal.santriId,
                        metaModal.poinTahapId,
                        metaModal.tanggal ? new Date(metaModal.tanggal) : null,
                        metaModal.catatan || null,
                        metaModal.nominalHarus
                      );
                    } else if (metaModal.type === "DL") {
                      await updateDarulLughohMeta(
                        metaModal.recordId,
                        metaModal.tanggal ? new Date(metaModal.tanggal) : null,
                        metaModal.catatan || null
                      );
                    }
                    setIsLoading(false);
                    setMetaModal(null);
                  }}
                  className="w-full flex justify-center items-center gap-2 bg-primary text-white py-2.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors text-sm disabled:opacity-50"
                >
                  {isLoading ? "Menyimpan..." : <><Save size={15} /> Simpan</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="p-3.5 sm:p-4 border-b border-primary-light/20 dark:border-gray-800 flex flex-col xl:flex-row gap-2.5 xl:items-center justify-between bg-bg-cream/60 dark:bg-gray-800/30 shrink-0">
          <div className="flex flex-col sm:flex-row flex-wrap gap-2 flex-1 min-w-0">
            <select
              aria-label="Filter periode"
              className="w-full sm:w-auto sm:max-w-[190px] px-3 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 text-sm outline-none bg-white dark:bg-gray-900 font-medium text-text-primary dark:text-gray-200 focus:border-primary"
              value={selectedPeriodeId}
              onChange={(e) => {
                const params = new URLSearchParams(window.location.search);
                if (e.target.value) {
                  params.set("periodeId", e.target.value);
                  document.cookie = `admin_active_periode=${e.target.value}; path=/; max-age=31536000`;
                } else {
                  params.delete("periodeId");
                }
                params.delete("gelombangId");
                params.delete("paketId");
                router.push(`/admin/pembayaran?${params.toString()}`);
              }}
            >
              <option value="" disabled>Pilih Periode</option>
              {periodes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter gelombang"
              className="w-full sm:w-auto px-3 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 text-sm outline-none bg-white dark:bg-gray-900 font-medium text-text-primary dark:text-gray-200 focus:border-primary"
              value={selectedGelombangId}
              onChange={(e) => {
                const params = new URLSearchParams(window.location.search);
                if (e.target.value) params.set("gelombangId", e.target.value);
                router.push(`/admin/pembayaran?${params.toString()}`);
              }}
            >
              <option value="all">Semua Gelombang</option>
              {gelombangs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nama}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter paket pembayaran"
              className="w-full sm:w-auto px-3 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 text-sm outline-none bg-white dark:bg-gray-900 font-medium text-text-primary dark:text-gray-200 focus:border-primary"
              value={selectedPaketId}
              onChange={(e) => {
                const params = new URLSearchParams(window.location.search);
                if (e.target.value) params.set("paketId", e.target.value);
                else params.delete("paketId");
                router.push(`/admin/pembayaran?${params.toString()}`);
              }}
            >
              <option value="all">Semua Paket</option>
              {allPakets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>

            <SearchAutocomplete periodeId={selectedPeriodeId} currentQuery={query} />
          </div>

          <div className="flex items-center justify-between xl:justify-end gap-3 shrink-0">
            <span className="text-xs font-medium text-text-secondary dark:text-gray-400">
              <strong className="text-text-primary dark:text-gray-100">{santriList.length}</strong> camaba
            </span>
            <button
              type="button"
              onClick={async () => {
                if (selectedPaketId === "all" || !selectedPaketId) {
                  const Swal = (await import("sweetalert2")).default;
                  Swal.fire({
                    icon: "info",
                    title: "Pilih Paket Dulu",
                    text: "Silakan pilih/filter ke sebuah spesifik Paket Pembayaran terlebih dahulu sebelum mengimpor.",
                  });
                  return;
                }
                setIsImportModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-success/15 text-success hover:bg-success hover:text-white border border-success/25 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Upload size={15} /> Import Excel
            </button>
          </div>
        </div>

        {/* Spreadsheet Container */}
        <div className="flex-1 min-h-0 w-full relative bg-bg-cream/25 dark:bg-gray-950/30 rounded-b-2xl overflow-auto custom-scrollbar">
          <div className="pt-3 pb-6 space-y-8">
            {targetPakets.map((pkt) => {
              const tahaps = pkt.tahapPaket || [];
              const tahap1 = tahaps.length > 0 ? tahaps[0] : null;
              const remainingTahaps = tahaps.slice(1);
              const pktSantris = santriList.filter((s) => s.paketPembayaranId === pkt.id);

              return (
                <div key={pkt.id} className="last:mb-0">
                  <h2 className="text-base sm:text-lg font-heading font-bold text-primary dark:text-primary-light mb-2.5 mx-3 px-3 border-l-4 border-primary bg-white dark:bg-gray-900 py-1 inline-block shadow-xs rounded-r-lg">
                    Paket: {pkt.nama} ({pktSantris.length})
                  </h2>

                  {pktSantris.length === 0 ? (
                    <div className="mx-3 p-6 bg-white dark:bg-gray-900 rounded-xl border border-primary-light/20 dark:border-gray-800 text-center text-text-secondary dark:text-gray-400 italic text-sm">
                      Belum ada data camaba di paket ini untuk gelombang yang dipilih.
                    </div>
                  ) : (
                    <div className="relative border-y border-primary-light/20 dark:border-gray-800 bg-white dark:bg-gray-900 inline-block min-w-full">
                      <table className="text-left border-collapse w-max">
                        <thead className="sticky top-0 z-20 shadow-xs bg-[#faf9f5] dark:bg-gray-800">
                          {/* Header Row 1: Groups */}
                          <tr className="text-text-primary dark:text-gray-100 text-xs sm:text-sm border-b border-primary-light/20 dark:border-gray-700">
                            <th
                              colSpan={1}
                              className="md:hidden p-2 border-r border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 text-center font-bold sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]"
                            >
                              Camaba
                            </th>
                            <th
                              colSpan={2}
                              className="hidden md:table-cell p-2 border-r border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 text-center font-bold sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]"
                            >
                              Data Camaba
                            </th>

                            {tahap1 && tahap1.poinTahap.length > 0 && (
                              <th colSpan={tahap1.poinTahap.length} className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold">
                                {tahap1.nama}
                              </th>
                            )}

                            <th
                              colSpan={6}
                              className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300"
                            >
                              Dauroh Lughoh (DL)
                            </th>

                            {remainingTahaps.map(
                              (t: any) =>
                                t.poinTahap.length > 0 && (
                                  <th key={t.id} colSpan={t.poinTahap.length} className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold">
                                    {t.nama}
                                  </th>
                                )
                            )}

                            <th className="p-2 text-center font-bold bg-[#f4f2eb] dark:bg-gray-800 border-l border-primary-light/20 dark:border-gray-700">
                              Summary
                            </th>
                          </tr>

                          {/* Header Row 2: Sub-columns */}
                          <tr className="text-text-secondary dark:text-gray-300 text-xs border-b border-primary-light/20 dark:border-gray-700">
                            <th className="p-2 border-r border-primary-light/25 dark:border-gray-700 bg-white dark:bg-gray-900 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                              Nama
                            </th>
                            <th className="hidden md:table-cell p-2 border-r border-primary-light/15 dark:border-gray-700 bg-white dark:bg-gray-900 min-w-[92px]">
                              NIC
                            </th>

                            {tahap1 &&
                              tahap1.poinTahap.map((poin: any) => (
                                <th key={poin.id} className="p-2 border-r border-primary-light/10 dark:border-gray-700 min-w-[165px]" title={poin.nama}>
                                  <div className="font-semibold text-text-primary dark:text-gray-100 flex items-center justify-between gap-1">
                                    <span className="truncate">{poin.nama}</span>
                                    {tahap1.isIjazahBased && (
                                      <span className="bg-warning text-white text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0">Ijazah</span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-text-secondary dark:text-gray-400 font-normal mt-0.5">
                                    {tahap1.isIjazahBased && poin.nominalIjazah
                                      ? `${fmt(poin.nominal)} / ${fmt(poin.nominalIjazah)}`
                                      : fmt(poin.nominal)}
                                  </div>
                                  <div className="text-[11px] font-bold text-danger mt-0.5">
                                    Belum: {belumByPoinId[poin.id]?.belum.length ?? 0}
                                  </div>
                                </th>
                              ))}

                            {dlLevels.map((lvl) => (
                              <th
                                key={lvl}
                                className="p-2 border-r border-primary-light/10 dark:border-gray-700 min-w-[155px] bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 font-bold"
                              >
                                <div className="text-center w-full">Level {lvl}</div>
                              </th>
                            ))}

                            {remainingTahaps.map((t: any) =>
                              t.poinTahap.map((poin: any) => (
                                <th key={poin.id} className="p-2 border-r border-primary-light/10 dark:border-gray-700 min-w-[165px]" title={poin.nama}>
                                  <div className="font-semibold text-text-primary dark:text-gray-100 flex items-center justify-between gap-1">
                                    <span className="truncate">{poin.nama}</span>
                                    {t.isIjazahBased && (
                                      <span className="bg-warning text-white text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0">Ijazah</span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-text-secondary dark:text-gray-400 font-normal mt-0.5">
                                    {t.isIjazahBased && poin.nominalIjazah
                                      ? `${fmt(poin.nominal)} / ${fmt(poin.nominalIjazah)}`
                                      : fmt(poin.nominal)}
                                  </div>
                                  <div className="text-[11px] font-bold text-danger mt-0.5">
                                    Belum: {belumByPoinId[poin.id]?.belum.length ?? 0}
                                  </div>
                                </th>
                              ))
                            )}
                            <th className="p-2 bg-white dark:bg-gray-900 border-l border-primary-light/20 dark:border-gray-700 min-w-[105px] text-center">
                              Status
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {pktSantris.map((santri) => {
                            let globalKekurangan = 0;

                            const calcHarusList: { [poinId: string]: number } = {};
                            tahaps.forEach((t: any) => {
                              t.poinTahap.forEach((pt: any) => {
                                let h = pt.nominal;
                                const ps = santri.pembayaranSantri.find((s: any) => s.poinTahapId === pt.id);

                                if (ps && ps.nominalHarus !== undefined) {
                                  h = ps.nominalHarus;
                                } else if (t.isIjazahBased && pt.nominalIjazah) {
                                  if (santri.riwayatAkademik === "MA" || santri.riwayatAkademik === "IJAZAH_PESANTREN") {
                                    h = pt.nominalIjazah;
                                  }
                                }
                                const dibayar = ps?.nominalDibayar || 0;
                                const isLunasTagihan = (dibayar >= h && (h > 0 || !pt.isBebas)) || ps?.isLunas === true;

                                if (isLunasTagihan && dibayar < h) h = dibayar;

                                calcHarusList[pt.id] = h;
                                if (!isLunasTagihan) globalKekurangan += Math.max(0, h - dibayar);
                              });
                            });

                            dlLevels.forEach((lvl) => {
                              const dlArray = getDLRecords(santri, lvl);
                              if (dlArray) {
                                dlArray.forEach((dl: any) => {
                                  const dibayarDL = dl.nominalDibayar;
                                  let harusDL = dl.nominalHarus;
                                  const isLunasDLTagihan = (dibayarDL >= harusDL && harusDL > 0) || dl.isLunas === true;

                                  if (isLunasDLTagihan && dibayarDL < harusDL) {
                                    harusDL = dibayarDL;
                                    dl.nominalHarus = harusDL;
                                  }

                                  if (!isLunasDLTagihan) globalKekurangan += Math.max(0, harusDL - dibayarDL);
                                });
                              }
                            });

                            const renderTahapCell = (poin: any) => {
                              const ps = santri.pembayaranSantri.find((s: any) => s.poinTahapId === poin.id);
                              const harus = calcHarusList[poin.id];
                              const dibayar = ps?.nominalDibayar || 0;
                              const k = `${santri.id}-${poin.id}`;
                              const displayVal = localCicilan[k] !== undefined ? localCicilan[k] : dibayar;
                              const isInputLunas = (displayVal >= harus && (harus > 0 || !poin.isBebas)) || ps?.isLunas === true;
                              const displayStr = displayVal === 0 ? "" : displayVal.toLocaleString("id-ID");

                              const isOverdue = !isInputLunas && ps?.tanggalJatuhTempo && new Date(ps.tanggalJatuhTempo) < now;
                              const borderClass = isInputLunas
                                ? "border-success/35 focus:border-success text-success"
                                : isOverdue
                                ? "border-danger focus:border-danger text-danger bg-danger/5 ring-1 ring-danger/30"
                                : "border-warning/40 focus:border-warning text-warning-dark dark:text-warning";

                              if (harus === 0 && !poin.isBebas) {
                                return (
                                  <td
                                    key={poin.id}
                                    className="p-2 border-r border-primary-light/10 dark:border-gray-800 text-center text-text-secondary/40 dark:text-gray-600 align-top"
                                  >
                                    -
                                  </td>
                                );
                              }

                              return (
                                <td
                                  key={poin.id}
                                  className={`p-1.5 border-r border-primary-light/10 dark:border-gray-800 align-top ${
                                    isInputLunas
                                      ? "bg-success/5 dark:bg-success/10"
                                      : isOverdue
                                      ? "bg-danger/10"
                                      : "bg-warning/5 dark:bg-warning/10"
                                  }`}
                                >
                                  <div className="flex flex-col gap-1">
                                    <input
                                      title={poin.nama}
                                      aria-label={`${poin.nama} - ${santri.namaLengkap}`}
                                      type="text"
                                      inputMode="numeric"
                                      value={displayStr}
                                      placeholder="0"
                                      onChange={(e) => handleCicilanChange(k, e.target.value)}
                                      onBlur={() => handleBlur(santri.id, poin.id, displayVal, dibayar, harus)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") e.currentTarget.blur();
                                      }}
                                      disabled={isLoading}
                                      className={`w-full px-2.5 py-1.5 text-sm outline-none border rounded-lg bg-white dark:bg-gray-900 font-semibold ${borderClass}`}
                                    />
                                    <div className="flex justify-between items-center gap-1 px-0.5">
                                      <div className="flex items-center gap-1">
                                        {!isInputLunas ? (
                                          <button
                                            type="button"
                                            disabled={isLoading}
                                            onClick={async () => {
                                              setIsLoading(true);
                                              await markAsLunas(santri.id, poin.id, displayVal, harus);
                                              setIsLoading(false);
                                              setLocalCicilan((prev) => {
                                                const next = { ...prev };
                                                delete next[k];
                                                return next;
                                              });
                                              router.refresh();
                                            }}
                                            className="text-[10px] bg-success/20 text-success hover:bg-success hover:text-white px-1.5 py-0.5 rounded transition-colors font-bold whitespace-nowrap"
                                          >
                                            ✓ LUNAS
                                          </button>
                                        ) : null}
                                        <button
                                          type="button"
                                          aria-label={`Target dan catatan ${poin.nama} untuk ${santri.namaLengkap}`}
                                          title="Target & Catatan Cicilan"
                                          onClick={() =>
                                            setMetaModal({
                                              isOpen: true,
                                              type: "TAHAP",
                                              recordId: ps?.id || "",
                                              santriId: santri.id,
                                              poinTahapId: poin.id,
                                              nama: poin.nama,
                                              tanggal: ps?.tanggalJatuhTempo ? new Date(ps.tanggalJatuhTempo).toISOString().split("T")[0] : "",
                                              catatan: ps?.catatan || "",
                                              isBebas: poin.isBebas,
                                              nominalHarus: harus,
                                            })
                                          }
                                          className="p-1 rounded text-primary/70 dark:text-primary-light/80 hover:text-primary hover:bg-primary/10 transition-colors"
                                        >
                                          <CalendarRange size={13} />
                                        </button>
                                      </div>
                                      <div className="text-[11px] text-text-secondary dark:text-gray-400 text-right font-medium whitespace-nowrap">
                                        / {fmt(harus)}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              );
                            };

                            return (
                              <tr
                                key={santri.id}
                                className="border-b border-primary-light/10 dark:border-gray-800 hover:bg-[#faf9f5] dark:hover:bg-gray-800/60 transition-colors group"
                              >
                                {/* Fixed Left Info */}
                                <td className="p-2 border-r border-primary-light/25 dark:border-gray-800 sticky left-0 z-10 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] align-top shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                                  <div className="font-semibold text-text-primary dark:text-gray-100 text-xs sm:text-sm whitespace-normal break-words leading-snug" title={santri.namaLengkap}>
                                    {santri.namaLengkap}
                                  </div>
                                  <div className="md:hidden font-mono text-[10px] text-primary dark:text-primary-light truncate">
                                    {santri.nis || "-"}
                                  </div>
                                  <select
                                    aria-label={`Paket pembayaran ${santri.namaLengkap}`}
                                    className="text-xs mt-1 w-full border border-primary-light/30 dark:border-gray-700 rounded-md px-1.5 py-1 bg-bg-cream/60 dark:bg-gray-800 outline-none text-text-secondary dark:text-gray-300 cursor-pointer hover:border-primary/60"
                                    value={santri.paketPembayaranId || ""}
                                    onChange={(e) => changePaketSantri(santri.id, e.target.value)}
                                  >
                                    <option value="">Pilih Paket...</option>
                                    {allPakets.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.nama}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="hidden md:table-cell p-2 border-r border-primary-light/15 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 font-mono text-xs text-primary dark:text-primary-light align-top whitespace-nowrap">
                                  {santri.nis}
                                </td>

                                {/* TAHAP 1 CELLS */}
                                {tahap1 && tahap1.poinTahap.map((poin: any) => renderTahapCell(poin))}

                                {/* DL CELLS */}
                                {dlLevels.map((lvl) => {
                                  const maxAssignedLevel =
                                    santri.darulLughoh?.length > 0
                                      ? Math.max(...santri.darulLughoh.map((d: any) => d.level))
                                      : 0;
                                  const attempts = getDLRecords(santri, lvl);

                                  if (!attempts) {
                                    if (lvl < maxAssignedLevel) {
                                      return (
                                        <td
                                          key={lvl}
                                          className="p-2 border-r border-primary-light/10 dark:border-gray-800 text-center bg-gray-50/70 dark:bg-gray-800/40 text-text-secondary dark:text-gray-400 align-top"
                                        >
                                          <div className="text-xs font-bold text-success flex items-center justify-center gap-1">
                                            <CheckCircle2 size={12} /> LULUS
                                          </div>
                                          <div className="text-[11px] opacity-75 mt-0.5">TERLEWATI</div>
                                        </td>
                                      );
                                    }
                                    return (
                                      <td
                                        key={lvl}
                                        className="p-2 border-r border-primary-light/10 dark:border-gray-800 text-center text-text-secondary/40 dark:text-gray-600 align-top"
                                      >
                                        -
                                      </td>
                                    );
                                  }

                                  return (
                                    <td key={lvl} className="border-r border-primary-light/10 dark:border-gray-800 p-0 align-top min-w-[155px] max-w-[175px]">
                                      <div className="flex flex-col h-full">
                                        {attempts.map((dl: any, idx: number) => {
                                          const isFree = dl.nominalHarus === 0;

                                          if (isFree && dl.statusUjian === "LULUS") {
                                            return (
                                              <div
                                                key={dl.id}
                                                className={`p-2 text-center bg-gray-50/70 dark:bg-gray-800/40 text-text-secondary dark:text-gray-400 ${
                                                  idx > 0 ? "border-t border-primary-light/15 dark:border-gray-800" : ""
                                                }`}
                                              >
                                                <div className="text-xs font-bold text-success flex items-center justify-center gap-1">
                                                  <CheckCircle2 size={12} /> LULUS
                                                </div>
                                                <div className="text-[11px] opacity-75 mt-0.5">TERLEWATI</div>
                                              </div>
                                            );
                                          }

                                          if ((dl.statusUjian === "LULUS" || dl.statusUjian === "REMIDI") && dl.nominalDibayar >= dl.nominalHarus) {
                                            return (
                                              <div
                                                key={dl.id}
                                                className={`p-2 text-center bg-success/5 dark:bg-success/10 ${
                                                  idx > 0 ? "border-t border-primary-light/15 dark:border-gray-800" : ""
                                                }`}
                                              >
                                                <div className="flex justify-between items-center text-xs font-bold mb-1">
                                                  <span className="text-text-secondary dark:text-gray-400">Tes ke-{dl.percobaan}</span>
                                                  <StatusDLIcon status={dl.statusUjian} />
                                                </div>
                                                <div className="flex items-center justify-between">
                                                  <div className="text-xs font-bold text-success">LUNAS</div>
                                                  <button
                                                    type="button"
                                                    onClick={async () => {
                                                      const Swal = (await import("sweetalert2")).default;
                                                      const isWaived = dl.nominalHarus === 0;
                                                      const result = await Swal.fire({
                                                        title: isWaived ? "Batalkan Pembebasan?" : "Batalkan Pembayaran?",
                                                        text: isWaived
                                                          ? `Yakin ingin mengembalikan tagihan DL Tes ke-${dl.percobaan} ke semula?`
                                                          : `Yakin ingin mengulang nominal pembayaran menjadi 0 untuk DL Tes ke-${dl.percobaan}?`,
                                                        icon: "warning",
                                                        showCancelButton: true,
                                                        confirmButtonText: "Ya, Batalkan",
                                                        cancelButtonText: "Tidak",
                                                        confirmButtonColor: "#A63D40",
                                                      });
                                                      if (result.isConfirmed) {
                                                        if (isWaived) {
                                                          setIsLoading(true);
                                                          await resetTagihanDL(dl.id);
                                                          setIsLoading(false);
                                                        } else {
                                                          handleBlurDL(dl.id, 0, dl.nominalDibayar, dl.nominalHarus);
                                                        }
                                                      }
                                                    }}
                                                    disabled={isLoading}
                                                    className="text-xs text-danger hover:underline disabled:opacity-50"
                                                    title="Batalkan pembayaran"
                                                  >
                                                    Batal
                                                  </button>
                                                </div>
                                              </div>
                                            );
                                          }

                                          const k = `dl-${dl.id}`;
                                          const displayVal = localCicilan[k] !== undefined ? localCicilan[k] : dl.nominalDibayar;
                                          const isInputLunas = (displayVal >= dl.nominalHarus && dl.nominalHarus > 0) || dl.isLunas === true;
                                          const displayStr = displayVal === 0 ? "" : displayVal.toLocaleString("id-ID");
                                          const isOverdueDL = !isInputLunas && dl.tanggalJatuhTempo && new Date(dl.tanggalJatuhTempo) < now;

                                          return (
                                            <div
                                              key={dl.id}
                                              className={`p-1.5 ${idx > 0 ? "border-t border-primary-light/15 dark:border-gray-800" : ""} ${
                                                isInputLunas
                                                  ? "bg-success/5 dark:bg-success/10"
                                                  : isOverdueDL
                                                  ? "bg-danger/10"
                                                  : "bg-warning/5 dark:bg-warning/10"
                                              }`}
                                            >
                                              <div className="flex flex-col gap-1">
                                                <div className="flex justify-between items-center px-0.5 text-xs font-bold">
                                                  <span className="text-text-secondary dark:text-gray-400 whitespace-nowrap">
                                                    Tes ke-{dl.percobaan}
                                                  </span>
                                                  <StatusDLIcon status={dl.statusUjian} />
                                                </div>
                                                <input
                                                  title="Cicilan Pembayaran DL"
                                                  aria-label={`Cicilan DL Level ${dl.level} Tes ${dl.percobaan} - ${santri.namaLengkap}`}
                                                  type="text"
                                                  inputMode="numeric"
                                                  value={displayStr}
                                                  placeholder="0"
                                                  onChange={(e) => handleCicilanChange(k, e.target.value)}
                                                  onBlur={() => handleBlurDL(dl.id, displayVal, dl.nominalDibayar, dl.nominalHarus)}
                                                  onKeyDown={(e) => {
                                                    if (e.key === "Enter") e.currentTarget.blur();
                                                  }}
                                                  disabled={isLoading}
                                                  className={`w-full px-2.5 py-1.5 text-sm outline-none border rounded-lg bg-white dark:bg-gray-900 font-semibold ${
                                                    isInputLunas
                                                      ? "border-success/35 focus:border-success text-success"
                                                      : "border-warning/40 focus:border-warning text-danger"
                                                  }`}
                                                />
                                                <div className="flex justify-between items-center gap-1 px-0.5 flex-wrap">
                                                  <div className="flex items-center gap-1">
                                                    {!isInputLunas ? (
                                                      <>
                                                        <button
                                                          type="button"
                                                          disabled={isLoading}
                                                          onClick={async () => {
                                                            setIsLoading(true);
                                                            await markAsLunasDL(dl.id, displayVal);
                                                            setIsLoading(false);
                                                            setLocalCicilan((prev) => {
                                                              const next = { ...prev };
                                                              delete next[k];
                                                              return next;
                                                            });
                                                            router.refresh();
                                                          }}
                                                          className="text-[10px] bg-success/20 text-success hover:bg-success hover:text-white px-1.5 py-0.5 rounded transition-colors font-bold whitespace-nowrap"
                                                        >
                                                          ✓ LUNAS
                                                        </button>
                                                        <button
                                                          type="button"
                                                          disabled={isLoading}
                                                          onClick={async () => {
                                                            setIsLoading(true);
                                                            await waivePembayaranDL(dl.id);
                                                            setIsLoading(false);
                                                          }}
                                                          className="text-[10px] bg-warning/20 text-warning-dark dark:text-warning hover:bg-warning hover:text-white px-1.5 py-0.5 rounded transition-colors font-bold"
                                                        >
                                                          BEBAS
                                                        </button>
                                                      </>
                                                    ) : dl.nominalHarus === 0 ? (
                                                      <button
                                                        type="button"
                                                        onClick={async () => {
                                                          setIsLoading(true);
                                                          await resetTagihanDL(dl.id);
                                                          setIsLoading(false);
                                                        }}
                                                        className="text-[10px] text-danger hover:underline"
                                                      >
                                                        Batal Bebas
                                                      </button>
                                                    ) : null}
                                                    <button
                                                      type="button"
                                                      aria-label={`Target dan catatan DL Level ${dl.level}`}
                                                      title="Target & Catatan Cicilan"
                                                      onClick={() =>
                                                        setMetaModal({
                                                          isOpen: true,
                                                          type: "DL",
                                                          recordId: dl.id,
                                                          nama: `DL Level ${dl.level}`,
                                                          tanggal: dl.tanggalJatuhTempo ? new Date(dl.tanggalJatuhTempo).toISOString().split("T")[0] : "",
                                                          catatan: dl.catatan || "",
                                                        })
                                                      }
                                                      className="p-1 rounded text-primary/70 dark:text-primary-light/80 hover:text-primary hover:bg-primary/10 transition-colors"
                                                    >
                                                      <CalendarRange size={13} />
                                                    </button>
                                                  </div>
                                                  <div className="text-[11px] text-text-secondary dark:text-gray-400 text-right font-medium whitespace-nowrap">
                                                    / {fmt(dl.nominalHarus)}
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </td>
                                  );
                                })}

                                {/* TAHAP LANJUTAN CELLS */}
                                {remainingTahaps.map((t: any) => t.poinTahap.map((poin: any) => renderTahapCell(poin)))}

                                <td className="p-2 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 border-l border-primary-light/20 dark:border-gray-800 text-center align-top">
                                  {globalKekurangan === 0 ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-success/15 text-success text-xs font-bold rounded-md">
                                      <CheckCircle2 size={12} /> LUNAS
                                    </span>
                                  ) : (
                                    <div className="text-xs font-bold text-danger text-center w-full whitespace-nowrap flex flex-col justify-center gap-0.5">
                                      <span>KURANG</span>
                                      <span>Rp {globalKekurangan.toLocaleString("id-ID")}</span>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <ImportExcelModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          gelombangList={gelombangs}
          showGelombang={false}
          uploadUrl="/api/admin/pembayaran/import"
          templateUrl={`/api/admin/pembayaran/template?paketId=${selectedPaketId}`}
          onSuccess={() => {
            setIsImportModalOpen(false);
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}
