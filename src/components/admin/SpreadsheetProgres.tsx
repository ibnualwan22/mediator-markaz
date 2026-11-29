"use client";

import { useState, useTransition, useCallback, useMemo } from "react";
import { UploadCloud, CheckCircle2, Loader2, Trash2, X, Download, ChevronDown, ChevronUp } from "lucide-react";
import { toggleCheckboxProgres, updateProgresFileUrl } from "@/app/admin/(dashboard)/progres/actions";
import { useRouter } from "next/navigation";
import SearchAutocomplete from "@/components/admin/SearchAutocomplete";
import DokumenPreview from "@/components/DokumenPreview";
import SalinLaporanButton from "@/components/admin/SalinLaporanButton";
import { formatLaporanPerItem, formatLaporanGlobal, labelKonteksLaporan } from "@/lib/laporanBelum";
import Swal from "sweetalert2";
import { useModalBehavior } from "./useModalBehavior";

export default function SpreadsheetProgres({
  santriList,
  tahaps,
  gelombangs,
  periodes,
  query,
  selectedGelombangId,
  selectedPeriodeId,
}: {
  santriList: any[];
  tahaps: any[];
  gelombangs: any[];
  periodes: any[];
  query: string;
  selectedGelombangId: string;
  selectedPeriodeId: string;
}) {
  const router = useRouter();
  const [loadingCells, setLoadingCells] = useState<Set<string>>(new Set());
  const [optimisticData, setOptimisticData] = useState<Record<string, { selesai?: boolean; fileUrl?: string | null }>>({});
  const [, startTransition] = useTransition();
  const [modalTahap, setModalTahap] = useState<any | null>(null);
  const [showSummary, setShowSummary] = useState(true);

  const tahapStats = useMemo(() => {
    const stats: Record<string, { selesai: any[]; belum: any[] }> = {};
    tahaps.forEach((tahap) => {
      stats[tahap.id] = { selesai: [], belum: [] };
    });

    santriList.forEach((santri) => {
      tahaps.forEach((tahap) => {
        const record = santri.progresSantri.find((p: any) => p.tahapProgresId === tahap.id);
        const opt = record ? optimisticData[record.id] : undefined;
        const isSelesai = opt?.selesai ?? record?.selesai ?? false;

        if (isSelesai) {
          stats[tahap.id].selesai.push(santri);
        } else {
          stats[tahap.id].belum.push(santri);
        }
      });
    });
    return stats;
  }, [santriList, tahaps, optimisticData]);

  const activeTahaps = tahaps.filter((t) => t.isActive);
  const inactiveTahapsCount = tahaps.length - activeTahaps.length;

  const laporanGlobalEntries = useMemo(() => {
    const active = tahaps.filter((t: any) => t.isActive);
    return santriList
      .map((santri) => ({
        nama: santri.namaLengkap,
        items: active
          .filter((tahap) => {
            const record = santri.progresSantri.find((p: any) => p.tahapProgresId === tahap.id);
            const opt = record ? optimisticData[record.id] : undefined;
            const isSelesai = opt?.selesai ?? record?.selesai ?? false;
            return !isSelesai;
          })
          .map((tahap: any) => tahap.nama),
      }))
      .filter((entry) => entry.items.length > 0);
  }, [santriList, tahaps, optimisticData]);

  const konteksLaporan = labelKonteksLaporan(gelombangs, periodes, selectedGelombangId, selectedPeriodeId);

  const addLoading = (id: string) => setLoadingCells((prev) => new Set(prev).add(id));
  const removeLoading = (id: string) =>
    setLoadingCells((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

  const handleToggle = useCallback(
    async (progresSantriId: string, currentStatus: boolean) => {
      addLoading(progresSantriId);
      setOptimisticData((prev) => ({ ...prev, [progresSantriId]: { ...prev[progresSantriId], selesai: !currentStatus } }));
      try {
        await toggleCheckboxProgres(progresSantriId, !currentStatus);
        startTransition(() => router.refresh());
      } catch {
        setOptimisticData((prev) => ({ ...prev, [progresSantriId]: { ...prev[progresSantriId], selesai: currentStatus } }));
        Swal.fire({ title: "Gagal memperbarui status", icon: "error", toast: true, position: "top-end", timer: 2500, showConfirmButton: false });
      }
      removeLoading(progresSantriId);
    },
    [router]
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

      addLoading(recordId);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("santriName", santriName);
        formData.append("documentName", documentName);
        if (gelombangNama) formData.append("gelombangNama", gelombangNama);
        if (periodeNama) formData.append("periodeNama", periodeNama);

        const res = await fetch("/api/upload-drive", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();

        if (data.success && data.secure_url) {
          setOptimisticData((prev) => ({ ...prev, [recordId]: { selesai: true, fileUrl: data.secure_url } }));
          await Promise.all([
            updateProgresFileUrl(recordId, data.secure_url),
            toggleCheckboxProgres(recordId, true),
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
        await updateProgresFileUrl(recordId, null);
        startTransition(() => router.refresh());
      } catch (err: any) {
        Swal.fire("Gagal", "Gagal menghapus dokumen: " + err.message, "error");
      }
      removeLoading(recordId);
    },
    [router]
  );

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Collapsible Summary Cards */}
      {tahaps.length > 0 && santriList.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-primary-light/20 dark:border-gray-800 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 flex-wrap border-b border-primary-light/15 dark:border-gray-800 bg-bg-cream/50 dark:bg-gray-800/30">
            <button
              type="button"
              aria-expanded={showSummary}
              onClick={() => setShowSummary((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-secondary dark:text-gray-300 hover:text-primary dark:hover:text-primary-light transition-colors"
            >
              {showSummary ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              Ringkasan Tahap ({tahaps.length})
            </button>
            <SalinLaporanButton
              text={formatLaporanGlobal(`Laporan Tahap Belum Selesai — ${konteksLaporan}`, laporanGlobalEntries)}
              label="Salin Laporan"
              disabled={laporanGlobalEntries.length === 0}
              title="Salin laporan santri yang masih ada tahap belum selesai"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-primary dark:text-primary-light bg-white dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 rounded-lg hover:bg-primary/10 transition-colors disabled:opacity-50"
            />
          </div>

          {showSummary && (
            <div className="flex gap-3 overflow-x-auto p-3.5 custom-scrollbar">
              {tahaps.map((tahap) => {
                const stat = tahapStats[tahap.id];
                const total = stat.selesai.length + stat.belum.length;
                const progress = total === 0 ? 0 : Math.round((stat.selesai.length / total) * 100);

                return (
                  <div
                    key={tahap.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setModalTahap(tahap)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setModalTahap(tahap);
                      }
                    }}
                    className="flex-shrink-0 w-56 bg-bg-cream/40 dark:bg-gray-800/60 border border-primary-light/20 dark:border-gray-700 rounded-xl p-3 cursor-pointer hover:border-primary/60 hover:shadow-xs transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-text-primary dark:text-gray-100 truncate" title={tahap.nama}>
                        {tahap.nama}
                      </h3>
                      <SalinLaporanButton
                        text={formatLaporanPerItem(
                          `Belum selesai: ${tahap.nama} (${stat.belum.length} santri)`,
                          stat.belum.map((s: any) => s.namaLengkap)
                        )}
                        label="Salin"
                        disabled={stat.belum.length === 0}
                        title="Salin daftar santri yang belum menyelesaikan tahap ini"
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-primary dark:text-primary-light bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 rounded-md hover:bg-primary/10 transition-colors disabled:opacity-50"
                      />
                    </div>
                    <div className="flex justify-between mt-2 text-xs">
                      <span className="text-success font-semibold">Selesai: {stat.selesai.length}</span>
                      <span className="text-danger font-semibold">Belum: {stat.belum.length}</span>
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
                router.push(`/admin/progres?${params.toString()}`);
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
                router.push(`/admin/progres?${params.toString()}`);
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
                  colSpan={2}
                  className="hidden md:table-cell p-2 border-r border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 text-center font-bold sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]"
                >
                  Data Camaba
                </th>

                {activeTahaps.length > 0 && (
                  <th
                    colSpan={activeTahaps.length}
                    className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300"
                  >
                    Tahap Akademik Aktif
                  </th>
                )}
                {inactiveTahapsCount > 0 && (
                  <th
                    colSpan={inactiveTahapsCount}
                    className="p-2 border-r border-primary-light/20 dark:border-gray-700 text-center font-bold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
                  >
                    Tahap Non-Aktif (Legacy)
                  </th>
                )}

                <th className="p-2 bg-[#f4f2eb] dark:bg-gray-800 text-center font-bold border-l border-primary-light/20 dark:border-gray-700">
                  Summary
                </th>
              </tr>

              {/* Header 2: Item Names */}
              <tr className="border-b border-primary-light/20 dark:border-gray-700">
                <th className="hidden md:table-cell p-2.5 border-r border-primary-light/15 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 w-[96px] min-w-[96px] max-w-[96px] sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                  NIC
                </th>
                <th className="p-2.5 border-r border-primary-light/25 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] sticky left-0 md:left-[96px] z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                  Nama
                </th>

                {tahaps.map((tahap) => (
                  <th
                    key={tahap.id}
                    className={`p-2 border-r border-primary-light/10 dark:border-gray-700 min-w-[115px] max-w-[150px] align-bottom ${
                      tahap.isActive ? "bg-[#f4f2eb] dark:bg-gray-800" : "bg-gray-100 dark:bg-gray-800 text-gray-400"
                    }`}
                    title={tahap.nama}
                  >
                    <span className="block text-xs font-semibold whitespace-normal break-words leading-tight">
                      {tahap.nama}
                    </span>
                  </th>
                ))}

                <th className="p-2 border-l border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 min-w-[95px] text-center text-xs">
                  Penyelesaian
                </th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {santriList.map((santri: any) => {
                let totalSelesai = 0;
                let activeRequiredCount = 0;

                return (
                  <tr
                    key={santri.id}
                    className="border-b border-primary-light/10 dark:border-gray-800 hover:bg-[#faf9f5] dark:hover:bg-gray-800/60 transition-colors group"
                  >
                    <td className="hidden md:table-cell p-2.5 border-r border-primary-light/15 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 font-mono font-bold text-primary dark:text-primary-light whitespace-nowrap w-[96px] min-w-[96px] max-w-[96px] sticky left-0 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                      {santri.nis}
                    </td>
                    <td
                      className="p-2.5 border-r border-primary-light/25 dark:border-gray-800 sticky left-0 md:left-[96px] z-10 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] shadow-[2px_0_4px_rgba(0,0,0,0.06)]"
                      title={santri.namaLengkap}
                    >
                      <div className="font-semibold text-xs sm:text-sm text-text-primary dark:text-gray-100 whitespace-normal break-words leading-snug">
                        {santri.namaLengkap}
                      </div>
                      <div className="md:hidden font-mono text-[10px] text-primary dark:text-primary-light truncate">
                        {santri.nis || "-"}
                      </div>
                    </td>

                    {tahaps.map((tahap) => {
                      const record = santri.progresSantri.find((p: any) => p.tahapProgresId === tahap.id);
                      const opt = record ? optimisticData[record.id] : undefined;
                      const isSelesai = opt?.selesai ?? record?.selesai ?? false;
                      const cellFileUrl = opt?.fileUrl ?? record?.fileUrl ?? null;
                      const cellLoading = record ? loadingCells.has(record.id) : false;

                      if (isSelesai) totalSelesai++;
                      if (tahap.isActive) activeRequiredCount++;

                      return (
                        <td
                          key={tahap.id}
                          className={`p-2 border-r border-primary-light/10 dark:border-gray-800 text-center transition-colors ${
                            isSelesai
                              ? "bg-success/5 dark:bg-success/10 hover:bg-success/10"
                              : !tahap.isActive
                              ? "bg-gray-50 dark:bg-gray-800/50"
                              : "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                          }`}
                        >
                          {record ? (
                            <div className="flex flex-col items-center justify-between h-full p-1 gap-2">
                              {cellLoading ? (
                                <Loader2 size={16} className="animate-spin text-primary" />
                              ) : (
                                <input
                                  type="checkbox"
                                  aria-label={`${tahap.nama} - ${santri.namaLengkap}`}
                                  checked={isSelesai}
                                  onChange={() => handleToggle(record.id, isSelesai)}
                                  className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-success focus:ring-success cursor-pointer"
                                />
                              )}

                              <div className="w-full">
                                {!cellFileUrl ? (
                                  <label
                                    className={`text-[11px] font-bold text-white bg-primary hover:bg-primary-dark px-2 py-1 rounded-md cursor-pointer flex items-center justify-center gap-1 w-full whitespace-nowrap transition-colors ${
                                      cellLoading ? "pointer-events-none opacity-50" : ""
                                    }`}
                                  >
                                    <UploadCloud size={11} /> Upload
                                    <input
                                      type="file"
                                      className="hidden"
                                      accept=".pdf,.jpg,.jpeg,.png"
                                      onChange={(e) =>
                                        handleUploadFile(
                                          e,
                                          record.id,
                                          santri.namaLengkap,
                                          tahap.nama,
                                          santri.gelombang?.nama,
                                          santri.gelombang?.periode?.nama
                                        )
                                      }
                                      disabled={cellLoading}
                                    />
                                  </label>
                                ) : (
                                  <div className="flex flex-col items-center gap-1.5">
                                    <DokumenPreview
                                      title={`${tahap.nama} — ${santri.namaLengkap}`}
                                      previewUrl={`/api/admin/santri/${santri.id}/progres-file?record=${record.id}`}
                                      driveUrl={cellFileUrl}
                                      thumbnail
                                      triggerTitle="Pratinjau Dokumen"
                                      className="w-full max-w-[110px] h-12 rounded-md border border-primary-light/25 dark:border-gray-700 hover:opacity-90 transition-opacity"
                                    />
                                    <div className="flex items-stretch justify-center gap-1">
                                      <a
                                        href={`/api/admin/santri/${santri.id}/progres-file?record=${record.id}&download=1`}
                                        aria-label="Download dokumen"
                                        title="Download Dokumen"
                                        className="bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 p-1.5 rounded-md transition-colors shrink-0 flex items-center justify-center"
                                      >
                                        <Download size={12} />
                                      </a>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteFile(record.id)}
                                        disabled={cellLoading}
                                        aria-label="Hapus dokumen"
                                        title="Hapus Dokumen"
                                        className="bg-danger/10 text-danger hover:bg-danger/20 hover:text-danger-dark p-1.5 rounded-md transition-colors disabled:opacity-50 flex items-center justify-center"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center h-full p-2">
                              <span className="text-gray-400 text-xs italic">{tahap.isActive ? "Belum sync" : "-"}</span>
                            </div>
                          )}
                        </td>
                      );
                    })}

                    <td className="p-2 border-l border-primary-light/20 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 text-center font-bold">
                      <span className="text-primary dark:text-primary-light">
                        {totalSelesai} / {activeRequiredCount}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {santriList.length === 0 && (
                <tr>
                  <td colSpan={tahaps.length + 3} className="p-10 text-center italic text-text-secondary dark:text-gray-400 bg-white dark:bg-gray-900">
                    Belum ada data camaba pada filter ini.
                  </td>
                </tr>
              )}

              {tahaps.length === 0 && santriList.length > 0 && (
                <tr>
                  <td colSpan={20} className="p-10 text-center italic text-text-secondary dark:text-gray-400 bg-white dark:bg-gray-900">
                    Master tahap progres akademik masih kosong. Silakan atur di halaman Pengaturan Tahap.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {modalTahap && (
          <ProgresStatsModal
            tahap={modalTahap}
            stats={tahapStats[modalTahap.id]}
            onClose={() => setModalTahap(null)}
            optimisticData={optimisticData}
            loadingCells={loadingCells}
            handleToggle={handleToggle}
            handleUploadFile={handleUploadFile}
            handleDeleteFile={handleDeleteFile}
          />
        )}
      </div>
    </div>
  );
}

function ProgresStatsModal({
  tahap,
  stats,
  onClose,
  optimisticData,
  loadingCells,
  handleToggle,
  handleUploadFile,
  handleDeleteFile,
}: {
  tahap: any;
  stats: { selesai: any[]; belum: any[] };
  onClose: () => void;
  optimisticData: Record<string, any>;
  loadingCells: Set<string>;
  handleToggle: (id: string, current: boolean) => void;
  handleUploadFile: (e: any, id: string, santriName: string, docName: string, gName?: string, pName?: string) => void;
  handleDeleteFile: (id: string) => void;
}) {
  const [tab, setTab] = useState<"SELESAI" | "BELUM">("SELESAI");
  const list = tab === "SELESAI" ? stats.selesai : stats.belum;
  useModalBehavior(true, onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="progres-stats-title"
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between p-4 border-b border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70">
          <div className="min-w-0 pr-3">
            <h2 id="progres-stats-title" className="text-lg font-heading font-bold text-text-primary dark:text-gray-100 truncate">
              {tahap.nama}
            </h2>
            <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5">Daftar camaba pada progres ini</p>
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
            aria-selected={tab === "SELESAI"}
            onClick={() => setTab("SELESAI")}
            className={`flex-1 py-3 font-semibold text-center transition-colors ${
              tab === "SELESAI"
                ? "text-success border-b-2 border-success bg-success/5"
                : "text-text-secondary dark:text-gray-400 hover:bg-bg-cream/60 dark:hover:bg-gray-800"
            }`}
          >
            Selesai ({stats.selesai.length})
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
          {list.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-text-secondary dark:text-gray-400 h-full">
              <CheckCircle2 size={32} className="mb-2 opacity-30" />
              <p className="text-sm font-semibold">Kosong</p>
              <p className="text-xs mt-0.5">Tidak ada camaba dengan status ini pada filter tabel aktif.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {list.map((s: any, idx: number) => {
                const record = s.progresSantri.find((p: any) => p.tahapProgresId === tahap.id);
                const opt = record ? optimisticData[record.id] : undefined;
                const isSelesai = opt?.selesai ?? record?.selesai ?? false;
                const cellFileUrl = opt?.fileUrl ?? record?.fileUrl ?? null;
                const cellLoading = record ? loadingCells.has(record.id) : false;

                return (
                  <li
                    key={s.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-primary-light/15 dark:border-gray-800 hover:bg-bg-cream/50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <div className="font-mono text-xs font-bold text-text-secondary dark:text-gray-400 w-6 text-right shrink-0">
                      {idx + 1}.
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-text-primary dark:text-gray-100 whitespace-normal break-words leading-snug" title={s.namaLengkap}>
                        {s.namaLengkap}
                      </div>
                      <div className="text-xs text-primary dark:text-primary-light font-mono font-medium mt-0.5">
                        {s.nis || s.noPendaftaran}
                      </div>
                    </div>

                    {record && (
                      <div className="flex items-center gap-2 shrink-0">
                        <label
                          className={`inline-flex items-center cursor-pointer ${
                            cellLoading ? "opacity-50" : "hover:bg-primary/10"
                          } p-1.5 rounded-lg transition-colors`}
                        >
                          {cellLoading ? (
                            <Loader2 size={16} className="animate-spin text-primary" />
                          ) : (
                            <input
                              type="checkbox"
                              aria-label={`Status selesai ${s.namaLengkap}`}
                              checked={isSelesai}
                              onChange={() => handleToggle(record.id, isSelesai)}
                              className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-success focus:ring-success"
                            />
                          )}
                        </label>

                        <div className="flex items-center justify-end">
                          {!cellFileUrl ? (
                            <label
                              className={`text-xs font-semibold text-white bg-primary hover:bg-primary-dark px-2.5 py-1.5 rounded-lg cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                                cellLoading ? "pointer-events-none opacity-50" : ""
                              }`}
                            >
                              <UploadCloud size={13} className="shrink-0" />
                              <span className="hidden sm:inline">Upload</span>
                              <input
                                type="file"
                                className="hidden"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={(e) =>
                                  handleUploadFile(
                                    e,
                                    record.id,
                                    s.namaLengkap,
                                    tahap.nama,
                                    s.gelombang?.nama,
                                    s.gelombang?.periode?.nama
                                  )
                                }
                                disabled={cellLoading}
                              />
                            </label>
                          ) : (
                            <div className="flex items-center justify-end gap-1">
                              <DokumenPreview
                                title={`${tahap.nama} — ${s.namaLengkap}`}
                                previewUrl={`/api/admin/santri/${s.id}/progres-file?record=${record.id}`}
                                driveUrl={cellFileUrl}
                                thumbnail
                                triggerTitle="Pratinjau Dokumen"
                                className="w-14 h-10 shrink-0 rounded-md border border-primary-light/25 dark:border-gray-700 hover:opacity-90 transition-opacity"
                              />
                              <a
                                href={`/api/admin/santri/${s.id}/progres-file?record=${record.id}&download=1`}
                                aria-label="Download dokumen"
                                title="Download Dokumen"
                                className="bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 p-2 rounded-lg transition-colors shrink-0 flex items-center justify-center"
                              >
                                <Download size={13} />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleDeleteFile(record.id)}
                                disabled={cellLoading}
                                aria-label="Hapus dokumen"
                                title="Hapus Dokumen"
                                className="bg-danger/10 text-danger hover:bg-danger/20 p-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center shrink-0"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
