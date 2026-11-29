"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  assignLevelDL,
  updateStatusUjianDL,
  updateSettingDL,
  generateNextLevelDL,
  resetAllLevelDL,
  bulkUpdateStatusLulusDL,
  undoStatusUjianDL,
  deleteAttemptDL,
} from "@/app/admin/(dashboard)/darul-lughoh/actions";
import { Settings, Save, AlertTriangle, CheckCircle2, Upload, Download, RotateCcw, Trash2 } from "lucide-react";
import ImportExcelModal from "./ImportExcelModal";
import SearchAutocomplete from "@/components/admin/SearchAutocomplete";
import Swal from "sweetalert2";

export default function SpreadsheetDarulLughoh({
  santriList,
  gelombangs,
  periodes,
  query,
  selectedGelombangId,
  selectedPeriodeId,
  setting,
}: {
  santriList: any[];
  gelombangs: any[];
  periodes: any[];
  query: string;
  selectedGelombangId: string;
  selectedPeriodeId: string;
  setting: any;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [nominalSetting, setNominalSetting] = useState(setting.nominalPerLevel);

  const levels = [1, 2, 3, 4, 5, 6];

  const handleSaveSettings = async () => {
    setIsLoading(true);
    await updateSettingDL(nominalSetting);
    setShowSettings(false);
    setIsLoading(false);
    Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleAssignLevel = async (santriId: string, level: number) => {
    setIsLoading(true);
    await assignLevelDL(santriId, level);
    setIsLoading(false);
    Swal.fire({ title: "Level diterapkan!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleStatusChange = async (dlId: string, status: "LULUS" | "REMIDI") => {
    const confirmRes = await Swal.fire({
      title: "Konfirmasi",
      text: `Set status menjadi ${status}? ${status === "REMIDI" ? "Ini akan membuat tagihan percobaan baru di level yang sama." : ""}`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Lanjutkan",
      cancelButtonText: "Batal",
    });
    if (!confirmRes.isConfirmed) return;

    setIsLoading(true);
    await updateStatusUjianDL(dlId, status);
    setIsLoading(false);
    Swal.fire({ title: `Status menjadi ${status}!`, icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleResetDL = async (santriId: string, nama: string) => {
    const confirmRes = await Swal.fire({
      title: "Reset Histori?",
      text: `Yakin ingin mereset dan menghapus seluruh histori level Dauroh Lughoh untuk camaba ${nama}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Reset!",
      cancelButtonText: "Batal",
    });
    if (!confirmRes.isConfirmed) return;

    setIsLoading(true);
    await resetAllLevelDL(santriId);
    setIsLoading(false);
    Swal.fire({ title: "Telah direset!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleBulkLulus = async (lvl: number) => {
    const idsToLulus: string[] = [];
    santriList.forEach((santri) => {
      const attempts = santri.darulLughoh
        .filter((d: any) => d.level === lvl)
        .sort((a: any, b: any) => b.percobaan - a.percobaan);
      if (attempts.length > 0) {
        const latestAttempt = attempts[0];
        if (latestAttempt.statusUjian === "BELUM_UJIAN") {
          idsToLulus.push(latestAttempt.id);
        }
      }
    });

    if (idsToLulus.length === 0) {
      Swal.fire({ title: "Tidak ada camaba!", text: `Tidak ada camaba yang berstatus BELUM_UJIAN di level ${lvl}.`, icon: "info" });
      return;
    }

    const confirmRes = await Swal.fire({
      title: "Luluskan Semua?",
      text: `Ada ${idsToLulus.length} camaba yang akan diluluskan pada level ${lvl}. Yakin?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Luluskan",
      cancelButtonText: "Batal",
    });
    if (!confirmRes.isConfirmed) return;

    setIsLoading(true);
    await bulkUpdateStatusLulusDL(idsToLulus);
    setIsLoading(false);
    Swal.fire({ title: "Berhasil!", text: `${idsToLulus.length} camaba berhasil diluluskan.`, icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleUndoStatus = async (attempt: any) => {
    const confirmRes = await Swal.fire({
      title: "Batalkan Status?",
      text: "Yakin membatalkan status Lulus/Remidi pada level ini? Aksi ini juga akan menghapus level di atasnya yang sudah otomatis terbuat sebelumnya.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Batalkan",
      cancelButtonText: "Tidak",
    });
    if (!confirmRes.isConfirmed) return;

    setIsLoading(true);
    await undoStatusUjianDL(attempt.id);
    setIsLoading(false);
    Swal.fire({ title: "Status dibatalkan!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleDeleteAttempt = async (attempt: any) => {
    const confirmRes = await Swal.fire({
      title: "Hapus Riwayat?",
      text: `Yakin ingin menghapus riwayat tes ke-${attempt.percobaan} (Level ${attempt.level}) yang belum dilaksanakan ini?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal",
    });
    if (!confirmRes.isConfirmed) return;

    setIsLoading(true);
    await deleteAttemptDL(attempt.id);
    setIsLoading(false);
    Swal.fire({ title: "Terhapus!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 flex flex-col min-h-[500px] h-[calc(100dvh-11.5rem)] w-full min-w-0 overflow-hidden">
      {/* Top Bar (Filter + Actions) */}
      <div className="p-3.5 sm:p-4 border-b border-primary-light/20 dark:border-gray-800 space-y-3 bg-bg-cream/60 dark:bg-gray-800/30 shrink-0">
        <div className="flex flex-col lg:flex-row gap-2.5 justify-between lg:items-center">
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
                router.push(`/admin/darul-lughoh?${params.toString()}`);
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
              className="w-full sm:w-auto px-3 py-2 bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 rounded-lg outline-none focus:border-primary text-sm font-medium text-text-primary dark:text-gray-200"
              value={selectedGelombangId}
              onChange={(e) => {
                const params = new URLSearchParams(window.location.search);
                params.set("gelombangId", e.target.value);
                router.push(`?${params.toString()}`);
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-text-secondary dark:text-gray-400 mr-1">
              <strong className="text-text-primary dark:text-gray-100">{santriList.length}</strong> camaba
            </span>
            <a
              href="/api/admin/darul-lughoh/template"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-primary/10 text-primary dark:text-primary-light border border-primary/25 rounded-lg text-xs sm:text-sm font-semibold hover:bg-primary hover:text-white transition-colors whitespace-nowrap"
            >
              <Download size={15} /> Template
            </a>
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-success text-white rounded-lg text-xs sm:text-sm font-semibold hover:bg-success-dark transition-colors whitespace-nowrap"
            >
              <Upload size={15} /> Import Excel
            </button>
            <button
              type="button"
              aria-expanded={showSettings}
              onClick={() => setShowSettings(!showSettings)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-lg text-xs sm:text-sm font-semibold hover:bg-black dark:hover:bg-white transition-colors whitespace-nowrap"
            >
              <Settings size={15} /> Pengaturan DL
            </button>
          </div>
        </div>
      </div>

      {showSettings && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/60 flex flex-col md:flex-row md:items-end gap-3 shrink-0">
          <div className="w-full sm:w-64">
            <label htmlFor="dl-nominal-setting" className="text-xs text-amber-900 dark:text-amber-300 font-bold mb-1 block">
              Nominal Biaya per Level (Default Baru)
            </label>
            <input
              id="dl-nominal-setting"
              type="number"
              value={nominalSetting}
              onChange={(e) => setNominalSetting(parseInt(e.target.value) || 0)}
              className="px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 w-full outline-none focus:border-amber-500 text-sm"
            />
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={handleSaveSettings}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 text-sm shrink-0 self-start md:self-auto"
          >
            <Save size={15} /> Simpan
          </button>
          <p className="text-xs text-amber-800 dark:text-amber-300/90 md:max-w-md md:ml-2">
            <AlertTriangle size={14} className="inline mr-1 -mt-0.5" />
            Perubahan nominal hanya berlaku untuk tagihan baru (camaba yang baru diatur levelnya atau baru remidi). Tagihan lama tetap memakai nominal sebelumnya.
          </p>
        </div>
      )}

      {/* Spreadsheet Table */}
      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-max">
          <thead className="sticky top-0 z-20 shadow-xs text-xs sm:text-sm text-text-primary dark:text-gray-100 font-bold">
            <tr className="border-b border-primary-light/20 dark:border-gray-700">
              <th className="hidden md:table-cell p-2.5 border-r border-primary-light/15 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 w-[96px] min-w-[96px] max-w-[96px] sticky left-0 z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                NIC
              </th>
              <th className="p-2.5 border-r border-primary-light/25 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] sticky left-0 md:left-[96px] z-30 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                Nama
              </th>
              <th className="p-2.5 border-r border-primary-light/25 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 w-[115px] min-w-[115px] text-center">
                Set Level
              </th>

              {levels.map((lvl) => (
                <th
                  key={lvl}
                  className="p-2.5 text-center border-r border-primary-light/20 dark:border-gray-700 bg-[#f4f2eb] dark:bg-gray-800 min-w-[175px]"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span>DL Level {lvl}</span>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleBulkLulus(lvl)}
                      className="px-2 py-0.5 bg-success/15 text-success hover:bg-success hover:text-white rounded text-[11px] font-bold transition-colors w-max"
                    >
                      Luluskan Semua
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-xs">
            {santriList.map((santri: any) => {
              const maxLvl = santri.darulLughoh.reduce((max: number, d: any) => Math.max(max, d.level), 0);

              return (
                <tr
                  key={santri.id}
                  className="border-b border-primary-light/10 dark:border-gray-800 hover:bg-[#faf9f5] dark:hover:bg-gray-800/60 transition-colors group"
                >
                  <td className="hidden md:table-cell p-2.5 border-r border-primary-light/15 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 font-mono font-bold text-primary dark:text-primary-light whitespace-nowrap w-[96px] min-w-[96px] max-w-[96px] sticky left-0 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                    {santri.nis}
                  </td>
                  <td className="p-2.5 border-r border-primary-light/25 dark:border-gray-800 sticky left-0 md:left-[96px] z-10 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 w-[148px] min-w-[148px] max-w-[148px] md:w-[225px] md:min-w-[225px] md:max-w-[225px] shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                    <div className="flex justify-between items-start gap-1.5 group/name w-full">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-text-primary dark:text-gray-100 text-xs sm:text-sm whitespace-normal break-words leading-snug" title={santri.namaLengkap}>
                          {santri.namaLengkap}
                        </div>
                        <div className="md:hidden font-mono text-[10px] text-primary dark:text-primary-light truncate">
                          {santri.nis || "-"}
                        </div>
                      </div>
                      {santri.darulLughoh && santri.darulLughoh.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleResetDL(santri.id, santri.namaLengkap)}
                          disabled={isLoading}
                          aria-label={`Reset seluruh level DL ${santri.namaLengkap}`}
                          title="Reset Seluruh Level DL"
                          className="text-text-secondary/60 dark:text-gray-500 hover:text-danger md:opacity-50 md:group-hover/name:opacity-100 focus-visible:opacity-100 transition-all p-1.5 rounded-md hover:bg-danger/10 shrink-0"
                        >
                          <RotateCcw size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="p-2 border-r border-primary-light/25 dark:border-gray-800 bg-white dark:bg-gray-900 group-hover:bg-[#faf9f5] dark:group-hover:bg-gray-800 text-center">
                    <select
                      aria-label={`Atur level DL untuk ${santri.namaLengkap}`}
                      className="p-1.5 border border-primary-light/30 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-text-primary dark:text-gray-200 text-xs w-full cursor-pointer outline-none focus:border-primary"
                      onChange={(e) => handleAssignLevel(santri.id, parseInt(e.target.value))}
                      value=""
                      disabled={isLoading}
                    >
                      <option value="" disabled>Pilih Level</option>
                      {levels.map((l) => (
                        <option key={l} value={l} disabled={l <= maxLvl}>
                          Mulai Level {l}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Level Columns */}
                  {levels.map((lvl) => {
                    const attempts = santri.darulLughoh
                      .filter((d: any) => d.level === lvl)
                      .sort((a: any, b: any) => b.percobaan - a.percobaan);

                    if (attempts.length === 0) {
                      const prevLvl = santri.darulLughoh
                        .filter((d: any) => d.level === lvl - 1)
                        .sort((a: any, b: any) => b.percobaan - a.percobaan)[0];
                      if (prevLvl && prevLvl.statusUjian === "LULUS") {
                        return (
                          <td key={lvl} className="border-r border-primary-light/10 dark:border-gray-800 p-2 text-center align-middle">
                            <button
                              type="button"
                              onClick={async () => {
                                setIsLoading(true);
                                await generateNextLevelDL(santri.id, lvl);
                                setIsLoading(false);
                                Swal.fire({ title: `Level ${lvl} aktif!`, icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
                              }}
                              className="px-2.5 py-1.5 bg-primary/10 text-primary dark:text-primary-light hover:bg-primary hover:text-white text-xs rounded-lg transition-colors font-bold whitespace-nowrap"
                              disabled={isLoading}
                            >
                              + Buat Level {lvl}
                            </button>
                          </td>
                        );
                      }
                      return <td key={lvl} className="border-r border-primary-light/10 dark:border-gray-800 p-2" />;
                    }

                    return (
                      <td key={lvl} className="border-r border-primary-light/10 dark:border-gray-800 p-0 align-top min-w-[175px] max-w-[205px]">
                        <div className="flex flex-col h-full">
                          {attempts.map((attempt: any, idx: number) => {
                            const isCellLunas = attempt.nominalDibayar >= attempt.nominalHarus;
                            const isFree = attempt.nominalHarus === 0;

                            return (
                              <div
                                key={attempt.id}
                                className={`p-2 flex flex-col gap-1.5 ${idx > 0 ? "border-t border-primary-light/15 dark:border-gray-800" : ""} ${
                                  isCellLunas ? "bg-success/5 dark:bg-success/10" : "bg-warning/5 dark:bg-warning/10"
                                }`}
                              >
                                <div className="flex justify-between items-center text-xs font-bold gap-1">
                                  <span className="text-text-secondary dark:text-gray-400">Tes ke-{attempt.percobaan}</span>
                                  {attempt.statusUjian === "LULUS" ? (
                                    <div className="flex items-center gap-1 group/undo">
                                      <span className="text-success flex items-center gap-0.5">
                                        <CheckCircle2 size={12} /> LULUS
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleUndoStatus(attempt)}
                                        disabled={isLoading}
                                        aria-label="Batalkan status lulus"
                                        className="text-text-secondary/60 hover:text-danger p-1 rounded hover:bg-danger/10 transition-colors"
                                        title="Batalkan Lulus"
                                      >
                                        <RotateCcw size={12} />
                                      </button>
                                    </div>
                                  ) : attempt.statusUjian === "REMIDI" ? (
                                    <div className="flex items-center gap-1 group/undo">
                                      <span className="text-danger flex items-center gap-0.5">
                                        <AlertTriangle size={12} /> REMIDI
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleUndoStatus(attempt)}
                                        disabled={isLoading}
                                        aria-label="Batalkan status remidi"
                                        className="text-text-secondary/60 hover:text-danger p-1 rounded hover:bg-danger/10 transition-colors"
                                        title="Batalkan Remidi"
                                      >
                                        <RotateCcw size={12} />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1 group/undo">
                                      <span className="text-warning-dark dark:text-warning">Tertunda</span>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteAttempt(attempt)}
                                        disabled={isLoading}
                                        aria-label="Hapus riwayat tertunda"
                                        className="text-text-secondary/60 hover:text-danger p-1 rounded hover:bg-danger/10 transition-colors"
                                        title="Hapus Riwayat Tertunda"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 text-xs font-bold">
                                  {isCellLunas ? (
                                    <span className="text-success">{isFree ? "BEBAS BIAYA" : "LUNAS"}</span>
                                  ) : (
                                    <span className="text-danger">
                                      Kurang: {(attempt.nominalHarus - attempt.nominalDibayar) / 1000}k / {attempt.nominalHarus / 1000}k
                                    </span>
                                  )}
                                </div>

                                {idx === 0 && attempt.statusUjian === "BELUM_UJIAN" && (
                                  <div className="flex gap-1.5 mt-0.5">
                                    <button
                                      type="button"
                                      disabled={isLoading}
                                      onClick={() => handleStatusChange(attempt.id, "LULUS")}
                                      className="flex-1 py-1.5 bg-success text-white text-[11px] font-bold rounded-md hover:bg-success-dark transition-colors"
                                    >
                                      LULUS
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isLoading}
                                      onClick={() => handleStatusChange(attempt.id, "REMIDI")}
                                      className="flex-1 py-1.5 bg-danger text-white text-[11px] font-bold rounded-md hover:bg-danger-dark transition-colors"
                                    >
                                      REMIDI
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            {santriList.length === 0 && (
              <tr>
                <td colSpan={10} className="p-10 text-center italic text-text-secondary dark:text-gray-400 bg-white dark:bg-gray-900">
                  Belum ada data camaba pada filter ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ImportExcelModal
        isOpen={showImport}
        onClose={() => setShowImport(false)}
        gelombangList={gelombangs}
        onSuccess={() => {
          setShowImport(false);
          router.refresh();
        }}
        uploadUrl="/api/admin/darul-lughoh/import"
        templateUrl="/api/admin/darul-lughoh/template"
        showGelombang={false}
      />
    </div>
  );
}
