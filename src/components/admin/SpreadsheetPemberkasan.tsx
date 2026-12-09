"use client";

import { useState, useTransition, useCallback, useMemo } from "react";
import { toggleCheckboxPemberkasan, bulkToggleCheckboxPemberkasan, updateFileUrl, updateSantriDokumenForm } from "@/app/admin/(dashboard)/pemberkasan/actions";
import { useRouter } from "next/navigation";
import { UploadCloud, CheckCircle2, ChevronDown, ChevronUp, X, Loader2, Trash2, Download } from "lucide-react";
import DokumenPreview from "@/components/DokumenPreview";
import SearchAutocomplete from "@/components/admin/SearchAutocomplete";
import SalinLaporanButton from "@/components/admin/SalinLaporanButton";
import { formatLaporanPerItem, formatLaporanGlobal, labelKonteksLaporan } from "@/lib/laporanBelum";
import Swal from "sweetalert2";
import { MAX_UPLOAD_SIZE } from "@/lib/uploadValidation";
import { useModalBehavior } from "./useModalBehavior";

export default function SpreadsheetPemberkasan({
  santriList,
  items,
  gelombangs,
  periodes,
  query,
  selectedGelombangId,
  selectedPeriodeId,
}: {
  santriList: any[];
  items: any[];
  gelombangs: any[];
  periodes: any[];
  query: string;
  selectedGelombangId: string;
  selectedPeriodeId: string;
}) {
  const router = useRouter();
  const [loadingCells, setLoadingCells] = useState<Set<string>>(new Set());
  const [optimisticData, setOptimisticData] = useState<Record<string, { sudahDikumpulkan?: boolean; fileUrl?: string | null }>>({});
  const [, startTransition] = useTransition();
  const [bulkLoading, setBulkLoading] = useState<Set<string>>(new Set());
  const [activeItemModal, setActiveItemModal] = useState<any | null>(null);
  const [itemModalView, setItemModalView] = useState<"MISSING" | "ARSIP">("MISSING");
  const [activeDokumenModal, setActiveDokumenModal] = useState<{ field: string; nama: string } | null>(null);
  const [showSummary, setShowSummary] = useState(true);

  const closeItemModal = useCallback(() => setActiveItemModal(null), []);
  useModalBehavior(!!activeItemModal, closeItemModal);

  const visibleItems = items.filter((i) => i.kategori !== "MESIR");

  const dokumenPendaftaran = useMemo(
    () => [
      { field: "fileAkteLahir", nama: "Scan Akte Kelahiran" },
      { field: "fileKK", nama: "Scan Kartu Keluarga (KK)" },
      { field: "fileKtp", nama: "Scan/Foto KTP" },
      { field: "filePasFoto", nama: "Pas Foto" },
      { field: "fileIjazah", nama: "Scan Ijazah Asli" },
      { field: "fileTranskrip", nama: "Scan Transkrip Nilai" },
      { field: "filePaspor", nama: "Scan Paspor" },
    ],
    []
  );

  const indoCount = visibleItems.filter((i) => i.kategori === "INDONESIA").length;
  const mesirCount = visibleItems.filter((i) => i.kategori === "MESIR").length;

  const itemStats = useMemo(() => {
    const stats: Record<string, { sudah: any[]; belum: any[] }> = {};
    visibleItems.forEach((item) => {
      stats[item.id] = { sudah: [], belum: [] };
    });

    santriList.forEach((santri) => {
      visibleItems.forEach((item) => {
        const record = santri.pemberkasan.find((p: any) => p.itemPemberkasanId === item.id);
        const opt = record ? optimisticData[record.id] : undefined;
        const isChecked = opt?.sudahDikumpulkan ?? record?.sudahDikumpulkan ?? false;

        if (isChecked) stats[item.id].sudah.push(santri);
        else stats[item.id].belum.push(santri);
      });
    });
    return stats;
  }, [santriList, visibleItems, optimisticData]);

  const { dokumenStats, laporanGlobalEntries } = useMemo(() => {
    const stats: Record<string, { sudah: any[]; belum: any[] }> = {};
    dokumenPendaftaran.forEach((dok) => {
      stats[dok.field] = { sudah: [], belum: [] };
    });

    santriList.forEach((santri) => {
      dokumenPendaftaran.forEach((dok) => {
        const cellKey = `${santri.id}:${dok.field}`;
        const opt = optimisticData[cellKey];
        const cellFileUrl = opt ? opt.fileUrl ?? null : santri[dok.field] ?? null;
        if (cellFileUrl) stats[dok.field].sudah.push(santri);
        else stats[dok.field].belum.push(santri);
      });
    });

    const entries = santriList
      .map((santri) => ({
        nama: santri.namaLengkap,
        items: dokumenPendaftaran
          .filter((dok) => stats[dok.field].belum.includes(santri))
          .map((dok) => dok.nama),
      }))
      .filter((entry) => entry.items.length > 0);

    return { dokumenStats: stats, laporanGlobalEntries: entries };
  }, [santriList, optimisticData, dokumenPendaftaran]);

  const konteksLaporan = labelKonteksLaporan(gelombangs, periodes, selectedGelombangId, selectedPeriodeId);

  const addLoading = (id: string) => setLoadingCells((prev) => new Set(prev).add(id));
  const removeLoading = (id: string) =>
    setLoadingCells((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

  const handleToggle = useCallback(
    async (pemberkasanId: string, currentStatus: boolean) => {
      addLoading(pemberkasanId);
      setOptimisticData((prev) => ({ ...prev, [pemberkasanId]: { ...prev[pemberkasanId], sudahDikumpulkan: !currentStatus } }));
      try {
        await toggleCheckboxPemberkasan(pemberkasanId, !currentStatus);
        startTransition(() => router.refresh());
      } catch {
        setOptimisticData((prev) => ({ ...prev, [pemberkasanId]: { ...prev[pemberkasanId], sudahDikumpulkan: currentStatus } }));
        Swal.fire({ title: "Gagal memperbarui status", icon: "error", toast: true, position: "top-end", timer: 2500, showConfirmButton: false });
      }
      removeLoading(pemberkasanId);
    },
    [router]
  );

  const handleCheckAll = useCallback(
    async (itemId: string) => {
      const idsToUpdate: string[] = [];
      for (const santri of santriList) {
        const record = santri.pemberkasan.find((p: any) => p.itemPemberkasanId === itemId);
        if (record && !record.sudahDikumpulkan) {
          idsToUpdate.push(record.id);
        }
      }
      if (idsToUpdate.length === 0) return;
      setBulkLoading((prev) => new Set(prev).add(itemId));
      const updates: Record<string, { sudahDikumpulkan?: boolean; fileUrl?: string | null }> = {};
      idsToUpdate.forEach((id) => {
        updates[id] = { sudahDikumpulkan: true };
      });
      setOptimisticData((prev) => ({ ...prev, ...updates }));
      try {
        await bulkToggleCheckboxPemberkasan(idsToUpdate, true);
        startTransition(() => router.refresh());
      } catch {
        const reverts: Record<string, { sudahDikumpulkan?: boolean; fileUrl?: string | null }> = {};
        idsToUpdate.forEach((id) => {
          reverts[id] = { sudahDikumpulkan: false };
        });
        setOptimisticData((prev) => ({ ...prev, ...reverts }));
        Swal.fire("Gagal", "Gagal mencentang semua item.", "error");
      }
      setBulkLoading((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    },
    [santriList, router]
  );

  const handleUploadFile = useCallback(
    async (
      e: React.ChangeEvent<HTMLInputElement>,
      recordId: string,
      santriName: string,
      documentName: string,
      gelombangNama?: string,
      periodeNama?: string
    ) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = "";

      if (file.size > MAX_UPLOAD_SIZE) {
        Swal.fire("Gagal", "Ukuran file maksimal 4 MB. Silakan kompres/perkecil file terlebih dahulu.", "error");
        return;
      }

      addLoading(recordId);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("santriName", santriName);
        formData.append("documentName", documentName);
        if (gelombangNama) formData.append("gelombangNama", gelombangNama);
        if (periodeNama) formData.append("periodeNama", periodeNama);

        const res = await fetch("/api/upload-drive", { method: "POST", body: formData });
        const data = await res.json();

        if (data.success && data.secure_url) {
          setOptimisticData((prev) => ({ ...prev, [recordId]: { sudahDikumpulkan: true, fileUrl: data.secure_url } }));
          await Promise.all([
            updateFileUrl(recordId, data.secure_url),
            toggleCheckboxPemberkasan(recordId, true),
          ]);
          startTransition(() => router.refresh());
        } else {
          Swal.fire("Gagal Upload", data.error || "Gagal mengupload file.", "error");
        }
      } catch (err: any) {
        Swal.fire("Error", "Terjadi kesalahan: " + err.message, "error");
      }
      removeLoading(recordId);
    },
    [router]
  );

  const handleDeleteFile = useCallback(
    async (recordId: string) => {
      const res = await Swal.fire({
        title: "Hapus Dokumen?",
        text: "File di Google Drive juga akan ikut terhapus secara permanen.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#A63D40",
        confirmButtonText: "Ya, Hapus",
        cancelButtonText: "Batal",
      });
      if (!res.isConfirmed) return;

      addLoading(recordId);
      try {
        setOptimisticData((prev) => ({ ...prev, [recordId]: { ...prev[recordId], fileUrl: null } }));
        await updateFileUrl(recordId, null);
        startTransition(() => router.refresh());
      } catch (err: any) {
        Swal.fire("Gagal", "Gagal menghapus dokumen: " + err.message, "error");
      }
      removeLoading(recordId);
    },
    [router]
  );

  const handleUploadFormDoc = useCallback(
    async (
      e: React.ChangeEvent<HTMLInputElement>,
      santriId: string,
      field: string,
      santriName: string,
      documentName: string,
      gelombangNama?: string,
      periodeNama?: string
    ) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = "";

      if (file.size > MAX_UPLOAD_SIZE) {
        Swal.fire("Gagal", "Ukuran file maksimal 4 MB. Silakan kompres/perkecil file terlebih dahulu.", "error");
        return;
      }

      const cellKey = `${santriId}:${field}`;
      addLoading(cellKey);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("santriName", santriName);
        formData.append("documentName", documentName);
        if (gelombangNama) formData.append("gelombangNama", gelombangNama);
        if (periodeNama) formData.append("periodeNama", periodeNama);

        const res = await fetch("/api/upload-drive", { method: "POST", body: formData });
        const data = await res.json();

        if (data.success && data.secure_url) {
          setOptimisticData((prev) => ({ ...prev, [cellKey]: { fileUrl: data.secure_url } }));
          await updateSantriDokumenForm(santriId, field, data.secure_url);
          startTransition(() => router.refresh());
        } else {
          Swal.fire("Gagal Upload", data.error || "Gagal mengupload file.", "error");
        }
      } catch (err: any) {
        Swal.fire("Error", "Terjadi kesalahan: " + err.message, "error");
      }
      removeLoading(cellKey);
    },
    [router]
  );

  const handleDeleteFormDoc = useCallback(
    async (santriId: string, field: string) => {
      const res = await Swal.fire({
        title: "Hapus Dokumen?",
        text: "File di Google Drive juga akan ikut terhapus secara permanen.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#A63D40",
        confirmButtonText: "Ya, Hapus",
        cancelButtonText: "Batal",
      });
      if (!res.isConfirmed) return;

      const cellKey = `${santriId}:${field}`;
      addLoading(cellKey);
      try {
        setOptimisticData((prev) => ({ ...prev, [cellKey]: { fileUrl: null } }));
        await updateSantriDokumenForm(santriId, field, null);
        startTransition(() => router.refresh());
      } catch (err: any) {
        Swal.fire("Gagal", "Gagal menghapus dokumen: " + err.message, "error");
      }
      removeLoading(cellKey);
    },
    [router]
  );

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Collapsible Summary Cards */}
      {santriList.length > 0 && (dokumenPendaftaran.length > 0 || visibleItems.length > 0) && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-primary-light/20 dark:border-gray-800 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 flex-wrap border-b border-primary-light/15 dark:border-gray-800 bg-bg-cream/50 dark:bg-gray-800/30">
            <button
              type="button"
              aria-expanded={showSummary}
              onClick={() => setShowSummary((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-secondary dark:text-gray-300 hover:text-primary dark:hover:text-primary-light transition-colors"
            >
              {showSummary ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              Ringkasan Pemberkasan ({dokumenPendaftaran.length + visibleItems.length} item)
            </button>
            <SalinLaporanButton
              text={formatLaporanGlobal(`Laporan Dokumen Belum Terkumpul — ${konteksLaporan}`, laporanGlobalEntries)}
              label="Salin Laporan"
              disabled={laporanGlobalEntries.length === 0}
              title="Salin laporan camaba yang masih ada dokumen belum terkumpul"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-primary dark:text-primary-light bg-white dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 rounded-lg hover:bg-primary/10 transition-colors disabled:opacity-50"
            />
          </div>

          {showSummary && (
            <div className="divide-y divide-primary-light/15 dark:divide-gray-800">
              {dokumenPendaftaran.length > 0 && (
                <div className="p-3.5 space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-text-secondary dark:text-gray-400">
                    Dokumen Pendaftaran (dari Form)
                  </h2>
                  <div className="flex gap-3 overflow-x-auto pb-1 custom-scrollbar">
                    {dokumenPendaftaran.map((dok) => {
                      const stat = dokumenStats[dok.field];
                      const total = stat.sudah.length + stat.belum.length;
                      const progress = total === 0 ? 0 : Math.round((stat.sudah.length / total) * 100);

                      return (
                        <div
                          key={dok.field}
                          role="button"
                          tabIndex={0}
                          onClick={() => setActiveDokumenModal(dok)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setActiveDokumenModal(dok);
                            }
                          }}
                          className="flex-shrink-0 w-56 bg-bg-cream/40 dark:bg-gray-800/60 border border-primary-light/20 dark:border-gray-700 rounded-xl p-3 cursor-pointer hover:border-primary/60 hover:shadow-xs transition-all"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-sm text-text-primary dark:text-gray-100 truncate" title={dok.nama}>
                              {dok.nama}
                            </h3>
                            <SalinLaporanButton
                              text={formatLaporanPerItem(
                                `Belum mengumpulkan: ${dok.nama} (${stat.belum.length} santri)`,
                                stat.belum.map((s: any) => s.namaLengkap)
                              )}
                              label="Salin"
                              disabled={stat.belum.length === 0}
                              title="Salin daftar camaba yang belum mengumpulkan dokumen ini"
                              className="shrink-0 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-primary dark:text-primary-light bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 rounded-md hover:bg-primary/10 transition-colors disabled:opacity-50"
                            />
                          </div>
                          <div className="flex justify-between mt-2 text-xs">
                            <span className="text-success font-semibold">Sudah: {stat.sudah.length}</span>
                            <span className="text-danger font-semibold">Belum: {stat.belum.length}</span>
                          </div>
                          <div className="w-full bg-gray-200/80 dark:bg-gray-700 rounded-full h-1.5 mt-2 overflow-hidden">
                            <div className="bg-success h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {visibleItems.length > 0 && (
                <div className="p-3.5 space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-text-secondary dark:text-gray-400">
                    Berkas Tambahan
                  </h2>
                  <div className="flex gap-3 overflow-x-auto pb-1 custom-scrollbar">
                    {visibleItems.map((item) => {
                      const stat = itemStats[item.id];
                      const total = stat.sudah.length + stat.belum.length;
                      const progress = total === 0 ? 0 : Math.round((stat.sudah.length / total) * 100);

                      return (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setActiveItemModal(item);
                            setItemModalView("MISSING");
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setActiveItemModal(item);
                              setItemModalView("MISSING");
                            }
                          }}
                          className="flex-shrink-0 w-56 bg-bg-cream/40 dark:bg-gray-800/60 border border-primary-light/20 dark:border-gray-700 rounded-xl p-3 cursor-pointer hover:border-primary/60 hover:shadow-xs transition-all"
                        >
                          <h3 className="font-bold text-sm text-text-primary dark:text-gray-100 truncate" title={item.nama}>
                            {item.nama}
                          </h3>
                          <div className="flex justify-between mt-2 text-xs">
                            <span className="text-success font-semibold">Lengkap: {stat.sudah.length}</span>
                            <span className="text-danger font-semibold">Kurang: {stat.belum.length}</span>
                          </div>
                          <div className="w-full bg-gray-200/80 dark:bg-gray-700 rounded-full h-1.5 mt-2 overflow-hidden">
                            <div className="bg-success h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Spreadsheet Box */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 flex flex-col min-h-[500px] h-[calc(100dvh-11.5rem)] w-full overflow-hidden">
        {/* Filter and Search Bar */}
        <div className="p-3.5 sm:p-4 border-b border-primary-light/20 dark:border-gray-800 flex flex-col lg:flex-row gap-2.5 lg:items-center justify-between bg-bg-cream/60 dark:bg-gray-800/30 shrink-0">
          <div className="flex flex-col sm:flex-row flex-wrap gap-2 flex-1 min-w-0">
            <select
              aria-label="Filter periode"
              className="w-full sm:w-auto sm:max-w-[200px] px-3 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 text-sm outline-none bg-white dark:bg-gray-900 font-medium text-text-primary dark:text-gray-200 focus:border-primary"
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
                router.push(`/admin/pemberkasan?${params.toString()}`);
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
                router.push(`/admin/pemberkasan?${params.toString()}`);
              }}
            >
              <option value="all">Semua Gelombang</option>
              {gelombangs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nama}
                </option>
              ))}
            </select>

            <SearchAutocomplete periodeId={selectedPeriodeId} currentQuery={query} />
          </div>

          <div className="text-xs font-medium text-text-secondary dark:text-gray-400 shrink-0">
            Menampilkan <strong className="text-text-primary dark:text-gray-100">{santriList.length}</strong> camaba
          </div>
        </div>

        {/* Item Modal (Popup Detail Ringkasan) */}
        {activeItemModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-modal-title"
            onClick={closeItemModal}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden"
            >
              <div className="p-4 border-b border-primary-light/20 dark:border-gray-800 flex flex-wrap justify-between items-center gap-3 bg-bg-cream/60 dark:bg-gray-800/70">
                <div className="min-w-0">
                  <h2 id="item-modal-title" className="font-heading font-bold text-primary dark:text-primary-light text-lg leading-tight">
                    {activeItemModal.nama}
                  </h2>
                  <div className="flex gap-2 text-xs text-text-secondary dark:text-gray-400 mt-0.5">
                    <span>Kategori: {activeItemModal.kategori}</span>
                    <span>•</span>
                    <span>Wajib: {activeItemModal.isActive ? "Ya" : "Tidak"}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                  <div className="bg-gray-100 dark:bg-gray-900 p-1 rounded-xl flex items-center" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={itemModalView === "MISSING"}
                      onClick={() => setItemModalView("MISSING")}
                      className={`px-3 py-1.5 text-xs sm:text-sm rounded-lg transition-colors font-medium whitespace-nowrap ${
                        itemModalView === "MISSING"
                          ? "bg-white dark:bg-gray-800 shadow-xs text-danger font-bold"
                          : "text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100"
                      }`}
                    >
                      Belum Kumpul
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={itemModalView === "ARSIP"}
                      onClick={() => setItemModalView("ARSIP")}
                      className={`px-3 py-1.5 text-xs sm:text-sm rounded-lg transition-colors font-medium flex items-center gap-1.5 whitespace-nowrap ${
                        itemModalView === "ARSIP"
                          ? "bg-white dark:bg-gray-800 shadow-xs text-primary dark:text-primary-light font-bold"
                          : "text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100"
                      }`}
                    >
                      <UploadCloud size={14} /> Arsip Dokumen
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup dialog"
                    onClick={closeItemModal}
                    className="text-text-secondary dark:text-gray-400 p-2 hover:text-danger hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto custom-scrollbar">
                <table className="w-full text-left border-collapse text-sm min-w-[600px]">
                  <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800 shadow-xs z-10 text-xs uppercase tracking-wider text-text-secondary dark:text-gray-300">
                    <tr>
                      <th className="p-3 border-b border-primary-light/20 dark:border-gray-700">NIC / No. Urut</th>
                      <th className="p-3 border-b border-primary-light/20 dark:border-gray-700">Nama Camaba</th>
                      <th className="p-3 border-b border-primary-light/20 dark:border-gray-700 text-center">Periode &amp; Gelombang</th>
                      <th className="p-3 border-b border-primary-light/20 dark:border-gray-700 text-center">Status</th>
                      <th className="p-3 border-b border-primary-light/20 dark:border-gray-700 text-center">Aksi / File</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-light/10 dark:divide-gray-800">
                    {santriList
                      .filter((santri) => {
                        if (itemModalView === "ARSIP") return true;
                        const record = santri.pemberkasan.find((p: any) => p.itemPemberkasanId === activeItemModal.id);
                        return !record || !record.sudahDikumpulkan;
                      })
                      .map((santri) => {
                        const record = santri.pemberkasan.find((p: any) => p.itemPemberkasanId === activeItemModal.id);
                        const noUrut = santri.nomorUrut ? santri.nomorUrut : santri.nis ? santri.nis.slice(-3) : "-";

                        return (
                          <tr key={santri.id} className="hover:bg-bg-cream/60 dark:hover:bg-gray-800/50 transition-colors">
                            <td className="p-3">
                              <div className="font-mono text-xs sm:text-sm font-semibold text-primary dark:text-primary-light">
                                {santri.nis || "-"}
                              </div>
                              <div className="text-xs text-text-secondary dark:text-gray-400 mt-0.5">Urut: {noUrut}</div>
                            </td>
                            <td className="p-3 font-semibold text-text-primary dark:text-gray-100">{santri.namaLengkap}</td>
                            <td className="p-3 text-center text-xs">
                              <div className="text-text-primary dark:text-gray-200">{santri.gelombang?.periode?.nama || "-"}</div>
                              <div className="text-text-secondary dark:text-gray-400">{santri.gelombang?.nama || "-"}</div>
                            </td>
                            <td className="p-3 text-center">
                              {(() => {
                                const opt = record ? optimisticData[record.id] : undefined;
                                const isChecked = opt?.sudahDikumpulkan ?? record?.sudahDikumpulkan ?? false;
                                const cellLoading = record ? loadingCells.has(record.id) : false;
                                return (
                                  <label
                                    className={`inline-flex items-center gap-2 cursor-pointer ${
                                      cellLoading ? "opacity-50" : "hover:bg-primary/10"
                                    } p-1.5 rounded-lg transition-colors`}
                                  >
                                    {cellLoading ? (
                                      <Loader2 size={16} className="animate-spin text-primary" />
                                    ) : (
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => record && handleToggle(record.id, isChecked)}
                                        disabled={!record}
                                        className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-success focus:ring-success"
                                      />
                                    )}
                                    <span className="text-xs font-semibold">{isChecked ? "Lengkap" : "Kurang"}</span>
                                  </label>
                                );
                              })()}
                            </td>
                            <td className="p-3 text-center">
                              {record ? (
                                (() => {
                                  const opt = optimisticData[record.id];
                                  const cellFileUrl = opt?.fileUrl ?? record.fileUrl;
                                  const cellLoading = loadingCells.has(record.id);
                                  return (
                                    <div className="flex flex-col items-center gap-1.5">
                                      {cellFileUrl ? (
                                        <div className="flex flex-col items-center gap-1.5 w-full">
                                          <DokumenPreview
                                            title={`${activeItemModal.nama} — ${santri.namaLengkap}`}
                                            previewUrl={`/api/admin/santri/${santri.id}/pemberkasan-file?record=${record.id}`}
                                            driveUrl={cellFileUrl}
                                            thumbnail
                                            triggerTitle="Pratinjau Dokumen"
                                            className="w-24 h-12 rounded-md border border-primary-light/25 dark:border-gray-700 hover:opacity-90"
                                          />
                                          <div className="flex items-stretch justify-center gap-1">
                                            <a
                                              href={`/api/admin/santri/${santri.id}/pemberkasan-file?record=${record.id}&download=1`}
                                              aria-label="Download dokumen"
                                              title="Download Dokumen"
                                              className="bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 p-1.5 rounded-md transition-colors shrink-0 flex items-center justify-center"
                                            >
                                              <Download size={12} />
                                            </a>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteFile(record.id)}
                                              disabled={cellLoading}
                                              aria-label="Hapus dokumen"
                                              title="Hapus Dokumen"
                                              className="bg-danger/10 text-danger hover:bg-danger/20 p-1.5 rounded-md transition-colors disabled:opacity-50 shrink-0 flex items-center justify-center"
                                            >
                                              <Trash2 size={12} />
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="text-xs text-text-secondary dark:text-gray-400">Belum Upload</div>
                                      )}

                                      <label
                                        className={`text-xs font-semibold bg-primary text-white px-2.5 py-1.5 rounded-lg cursor-pointer hover:bg-primary-dark transition-colors flex items-center justify-center gap-1 w-full max-w-[130px] ${
                                          cellLoading ? "opacity-50 pointer-events-none" : ""
                                        }`}
                                      >
                                        {cellLoading ? <Loader2 size={12} className="animate-spin" /> : <UploadCloud size={12} />}
                                        {cellFileUrl ? "Ganti File" : "Upload"}
                                        <input
                                          type="file"
                                          className="hidden"
                                          accept=".pdf,.jpg,.jpeg,.png"
                                          onChange={(e) =>
                                            handleUploadFile(
                                              e,
                                              record.id,
                                              santri.namaLengkap,
                                              activeItemModal.nama,
                                              santri.gelombang?.nama,
                                              santri.gelombang?.periode?.nama
                                            )
                                          }
                                          disabled={cellLoading}
                                        />
                                      </label>
                                    </div>
                                  );
                                })()
                              ) : (
                                <span className="text-gray-400 text-xs italic">No record</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    {santriList.filter((santri) => {
                      if (itemModalView === "ARSIP") return true;
                      const record = santri.pemberkasan.find((p: any) => p.itemPemberkasanId === activeItemModal.id);
                      return !record || !record.sudahDikumpulkan;
                    }).length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center bg-bg-cream/40 dark:bg-gray-800/30">
                          <CheckCircle2 size={32} className="mx-auto text-success/60 mb-2" />
                          <div className="text-success font-bold text-sm">Semua Camaba Sudah Lengkap!</div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeDokumenModal && (
          <DokumenStatsModal
            dok={activeDokumenModal}
            stats={dokumenStats[activeDokumenModal.field]}
            onClose={() => setActiveDokumenModal(null)}
          />
        )}

        {/* Spreadsheet Table */}
        <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-max">
            <thead className="sticky top-0 z-20 shadow-xs text-xs sm:text-sm text-text-primary dark:text-gray-100">
              {/* Header 1: Category Group */}
              <tr className="border-b border-primary-light/20 dark:border-gray-700">
                <th
                  colSpan={1}
                  className="md:hidden p-2 border-r border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 text-center font-bold sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]"
                >
                  Camaba
                </th>
                <th
                  colSpan={3}
                  className="hidden md:table-cell p-2 border-r border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 text-center font-bold sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]"
                >
                  Data Camaba
                </th>

                <th
                  colSpan={dokumenPendaftaran.length}
                  className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300"
                >
                  Dokumen Pendaftaran (dari Form)
                </th>

                {indoCount > 0 && (
                  <th
                    colSpan={indoCount}
                    className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300"
                  >
                    Berkas Dalam Negeri (INDONESIA)
                  </th>
                )}
                {mesirCount > 0 && (
                  <th
                    colSpan={mesirCount}
                    className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300"
                  >
                    Berkas Luar Negeri (MESIR)
                  </th>
                )}

                <th className="p-2 bg-[#f4f2eb] dark:bg-gray-800 text-center font-bold border-l border-primary-light/20 dark:border-gray-700">
                  Summary
                </th>
              </tr>

              {/* Header 2: Item Names */}
              <tr className="border-b border-primary-light/20 dark:border-gray-700">
                <th className="hidden md:table-cell p-2 border-r border-primary-light/15 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 w-[56px] min-w-[56px] max-w-[56px] sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)] text-center">
                  No.
                </th>
                <th className="p-2 border-r border-primary-light/25 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] sticky left-0 md:left-[56px] z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                  Nama
                </th>
                <th className="hidden md:table-cell p-2 border-r border-primary-light/15 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 min-w-[95px]">
                  NIC
                </th>

                {dokumenPendaftaran.map((dok) => (
                  <th
                    key={dok.field}
                    className="p-2 border-r border-primary-light/10 dark:border-gray-700 bg-emerald-50 dark:bg-[#102a21] min-w-[120px] max-w-[145px] align-bottom"
                    title={dok.nama}
                  >
                    <div className="flex justify-between items-start gap-1 text-xs">
                      <span className="font-semibold whitespace-normal break-words leading-tight">{dok.nama}</span>
                      <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0">FORM</span>
                    </div>
                  </th>
                ))}

                {visibleItems.map((item) => (
                  <th
                    key={item.id}
                    className="p-2 border-r border-primary-light/10 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 min-w-[115px] max-w-[145px] align-bottom"
                    title={item.nama}
                  >
                    <div className="flex justify-between items-start gap-1 text-xs">
                      <span className="font-semibold whitespace-normal break-words leading-tight">{item.nama}</span>
                      {item.isActive && (
                        <span className="bg-danger text-white text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0">WJB</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCheckAll(item.id)}
                      disabled={bulkLoading.has(item.id)}
                      className="mt-1.5 w-full text-[11px] bg-success/15 text-success hover:bg-success hover:text-white border border-success/25 px-1.5 py-1 rounded-md transition-colors font-bold whitespace-nowrap disabled:opacity-50"
                    >
                      {bulkLoading.has(item.id) ? <Loader2 size={12} className="animate-spin mx-auto" /> : "CHECK ALL"}
                    </button>
                  </th>
                ))}

                <th className="p-2 border-l border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 min-w-[95px] text-center text-xs">
                  Progress
                </th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {santriList.map((santri: any) => {
                let totalSelesai = 0;
                let requiredItemsLeft = 0;
                const noUrut = santri.nomorUrut || (santri.nis ? santri.nis.slice(-3) : "-");

                return (
                  <tr
                    key={santri.id}
                    className="border-b border-primary-light/10 dark:border-gray-800 hover:bg-[#faf9f5] dark:hover:bg-gray-800/60 group"
                  >
                    <td className="hidden md:table-cell p-2 border-r border-primary-light/15 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 font-mono font-bold text-text-secondary dark:text-gray-400 text-center sticky left-0 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.06)] w-[56px] min-w-[56px] max-w-[56px]">
                      {noUrut}
                    </td>
                    <td
                      className="p-2 border-r border-primary-light/25 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] sticky left-0 md:left-[56px] z-10 shadow-[2px_0_4px_rgba(0,0,0,0.06)]"
                      title={santri.namaLengkap}
                    >
                      <div className="font-semibold text-xs sm:text-sm text-text-primary dark:text-gray-100 whitespace-normal break-words leading-snug">
                        {santri.namaLengkap}
                      </div>
                      <div className="md:hidden font-mono text-[10px] text-primary dark:text-primary-light mt-0.5 truncate">
                        #{noUrut} · {santri.nis || "-"}
                      </div>
                    </td>
                    <td className="hidden md:table-cell p-2 border-r border-primary-light/15 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 font-mono font-medium text-primary dark:text-primary-light text-xs whitespace-nowrap min-w-[95px]">
                      {santri.nis}
                    </td>

                    {dokumenPendaftaran.map((dok) => {
                      const url = santri[dok.field] as string | null | undefined;
                      const cellKey = `${santri.id}:${dok.field}`;
                      const opt = optimisticData[cellKey];
                      const cellFileUrl = opt ? opt.fileUrl ?? null : url ?? null;
                      const cellLoading = loadingCells.has(cellKey);
                      return (
                        <td
                          key={dok.field}
                          className={`border-r border-primary-light/10 dark:border-gray-800 text-center ${
                            cellFileUrl
                              ? "bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                              : "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                          }`}
                        >
                          <div className="flex flex-col items-center justify-center h-full p-2 gap-1.5">
                            {cellLoading ? (
                              <Loader2 size={16} className="animate-spin text-primary" />
                            ) : cellFileUrl ? (
                              <div className="flex flex-col items-center gap-1.5 w-full">
                                <DokumenPreview
                                  title={`${dok.nama} — ${santri.namaLengkap}`}
                                  previewUrl={`/api/admin/santri/${santri.id}/dokumen?field=${dok.field}`}
                                  driveUrl={cellFileUrl}
                                  thumbnail
                                  triggerTitle="Pratinjau Dokumen"
                                  className="w-full max-w-[110px] h-12 rounded-md border border-primary-light/25 dark:border-gray-700 hover:opacity-90"
                                />
                                <div className="flex items-stretch justify-center gap-1">
                                  <a
                                    href={`/api/admin/santri/${santri.id}/dokumen?field=${dok.field}&download=1`}
                                    aria-label={`Download ${dok.nama}`}
                                    title="Download Dokumen"
                                    className="bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 p-1.5 rounded-md transition-colors shrink-0 flex items-center justify-center"
                                  >
                                    <Download size={12} />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteFormDoc(santri.id, dok.field)}
                                    disabled={cellLoading}
                                    aria-label={`Hapus ${dok.nama}`}
                                    title="Hapus Dokumen"
                                    className="bg-danger/10 text-danger hover:bg-danger/20 p-1.5 rounded-md transition-colors disabled:opacity-50 shrink-0 flex items-center justify-center"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-text-secondary/70 dark:text-gray-500">Belum</span>
                            )}
                            <label
                              className={`text-[11px] font-bold text-white bg-primary hover:bg-primary-dark px-2 py-1 rounded-md cursor-pointer flex items-center justify-center gap-1 w-full whitespace-nowrap transition-colors ${
                                cellLoading ? "pointer-events-none opacity-50" : ""
                              }`}
                            >
                              {cellLoading ? <Loader2 size={11} className="animate-spin" /> : <UploadCloud size={11} />}
                              {cellFileUrl ? "Ganti" : "Upload"}
                              <input
                                type="file"
                                className="hidden"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={(e) =>
                                  handleUploadFormDoc(
                                    e,
                                    santri.id,
                                    dok.field,
                                    santri.namaLengkap,
                                    dok.nama,
                                    santri.gelombang?.nama,
                                    santri.gelombang?.periode?.nama
                                  )
                                }
                                disabled={cellLoading}
                              />
                            </label>
                          </div>
                        </td>
                      );
                    })}

                    {visibleItems.map((item) => {
                      const record = santri.pemberkasan.find((p: any) => p.itemPemberkasanId === item.id);
                      const opt = record ? optimisticData[record.id] : undefined;
                      const isChecked = opt?.sudahDikumpulkan ?? record?.sudahDikumpulkan ?? false;
                      const cellFileUrl = opt?.fileUrl ?? record?.fileUrl ?? null;
                      const cellLoading = record ? loadingCells.has(record.id) : false;

                      if (isChecked) totalSelesai++;
                      else if (item.isActive && !isChecked) requiredItemsLeft++;

                      return (
                        <td
                          key={item.id}
                          className={`border-r border-primary-light/10 dark:border-gray-800 text-center ${
                            isChecked
                              ? "bg-success/5 dark:bg-success/10 hover:bg-success/10"
                              : "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                          }`}
                        >
                          {record ? (
                            <div className="flex flex-col items-center justify-between h-full p-2 gap-1.5">
                              {cellLoading ? (
                                <Loader2 size={16} className="animate-spin text-primary" />
                              ) : (
                                <input
                                  type="checkbox"
                                  aria-label={`${item.nama} - ${santri.namaLengkap}`}
                                  checked={isChecked}
                                  onChange={() => handleToggle(record.id, isChecked)}
                                  className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-success focus:ring-success cursor-pointer"
                                />
                              )}

                              {cellFileUrl && (
                                <div className="flex flex-col items-center gap-1.5 w-full">
                                  <DokumenPreview
                                    title={`${item.nama} — ${santri.namaLengkap}`}
                                    previewUrl={`/api/admin/santri/${santri.id}/pemberkasan-file?record=${record.id}`}
                                    driveUrl={cellFileUrl}
                                    thumbnail
                                    triggerTitle="Pratinjau Dokumen"
                                    className="w-full max-w-[110px] h-12 rounded-md border border-primary-light/25 dark:border-gray-700 hover:opacity-90"
                                  />
                                  <div className="flex items-stretch justify-center gap-1">
                                    <a
                                      href={`/api/admin/santri/${santri.id}/pemberkasan-file?record=${record.id}&download=1`}
                                      aria-label={`Download ${item.nama}`}
                                      title="Download Dokumen"
                                      className="bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 p-1.5 rounded-md shrink-0 flex items-center justify-center"
                                    >
                                      <Download size={12} />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFile(record.id)}
                                      disabled={cellLoading}
                                      aria-label={`Hapus ${item.nama}`}
                                      title="Hapus Dokumen"
                                      className="bg-danger/10 text-danger hover:bg-danger/20 p-1.5 rounded-md disabled:opacity-50 shrink-0 flex items-center justify-center"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="w-full">
                                <label
                                  className={`text-[11px] font-bold text-white bg-primary hover:bg-primary-dark px-2 py-1 rounded-md cursor-pointer flex items-center justify-center gap-1 w-full whitespace-nowrap ${
                                    cellLoading ? "pointer-events-none opacity-50" : ""
                                  }`}
                                >
                                  {cellLoading ? <Loader2 size={11} className="animate-spin" /> : <UploadCloud size={11} />}
                                  {cellFileUrl ? "Ganti" : "Upload"}
                                  <input
                                    type="file"
                                    className="hidden"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={(e) =>
                                      handleUploadFile(
                                        e,
                                        record.id,
                                        santri.namaLengkap,
                                        item.nama,
                                        santri.gelombang?.nama,
                                        santri.gelombang?.periode?.nama
                                      )
                                    }
                                    disabled={cellLoading}
                                  />
                                </label>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center h-full p-2">
                              <span className="text-gray-400 text-xs italic">No record</span>
                            </div>
                          )}
                        </td>
                      );
                    })}

                    <td className="p-2 border-l border-primary-light/20 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 text-center font-bold whitespace-nowrap">
                      {requiredItemsLeft === 0 ? (
                        <span className="text-success">
                          {totalSelesai} / {visibleItems.length} (OK)
                        </span>
                      ) : (
                        <span className="text-danger">
                          {totalSelesai} / {visibleItems.length}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {santriList.length === 0 && (
                <tr>
                  <td colSpan={visibleItems.length + 11} className="p-10 text-center italic text-text-secondary dark:text-gray-400 bg-white dark:bg-gray-900">
                    Belum ada data camaba pada filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function DokumenStatsModal({
  dok,
  stats,
  onClose,
}: {
  dok: { field: string; nama: string };
  stats: { sudah: any[]; belum: any[] };
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"SUDAH" | "BELUM">("BELUM");
  const list = tab === "SUDAH" ? stats.sudah : stats.belum;
  useModalBehavior(true, onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dok-stats-title"
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between p-4 border-b border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70">
          <div className="min-w-0 pr-3">
            <h2 id="dok-stats-title" className="text-lg font-heading font-bold text-text-primary dark:text-gray-100 truncate">
              {dok.nama}
            </h2>
            <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5">Daftar camaba pada dokumen ini</p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="p-2 shrink-0 text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex border-b border-primary-light/20 dark:border-gray-800 text-sm" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "SUDAH"}
            onClick={() => setTab("SUDAH")}
            className={`flex-1 py-3 font-semibold text-center transition-colors ${
              tab === "SUDAH"
                ? "text-success border-b-2 border-success bg-success/5"
                : "text-text-secondary dark:text-gray-400 hover:bg-bg-cream/60 dark:hover:bg-gray-800"
            }`}
          >
            Sudah ({stats.sudah.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "BELUM"}
            onClick={() => setTab("BELUM")}
            className={`flex-1 py-3 font-semibold text-center transition-colors ${
              tab === "BELUM"
                ? "text-danger border-b-2 border-danger bg-danger/5"
                : "text-text-secondary dark:text-gray-400 hover:bg-bg-cream/60 dark:hover:bg-gray-800"
            }`}
          >
            Belum ({stats.belum.length})
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 custom-scrollbar min-h-[260px]">
          {tab === "BELUM" && list.length > 0 && (
            <div className="flex justify-end mb-3">
              <SalinLaporanButton
                text={formatLaporanPerItem(
                  `Belum mengumpulkan: ${dok.nama} (${stats.belum.length} santri)`,
                  stats.belum.map((s: any) => s.namaLengkap)
                )}
                label="Salin Daftar Belum"
                title="Salin daftar camaba yang belum mengumpulkan dokumen ini"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-primary dark:text-primary-light bg-primary/10 border border-primary-light/30 dark:border-gray-700 rounded-lg hover:bg-primary/20 transition-colors"
              />
            </div>
          )}
          {list.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-text-secondary dark:text-gray-400 h-full">
              <CheckCircle2 size={32} className="mb-2 opacity-30" />
              <p className="text-sm font-semibold">Kosong</p>
              <p className="text-xs mt-0.5">Tidak ada camaba dengan status ini pada filter tabel aktif.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {list.map((s: any, idx: number) => (
                <li
                  key={s.id}
                  className="flex gap-3 p-3 rounded-xl border border-primary-light/15 dark:border-gray-800 hover:bg-bg-cream/50 dark:hover:bg-gray-800/50 transition-colors"
                >
                  <div className="font-mono text-xs font-bold text-text-secondary dark:text-gray-400 w-6 text-right mt-0.5 shrink-0">
                    {idx + 1}.
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-text-primary dark:text-gray-100 whitespace-normal break-words leading-snug" title={s.namaLengkap}>
                      {s.namaLengkap}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
