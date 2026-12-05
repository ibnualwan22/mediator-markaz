"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { Filter, Eye, FileSpreadsheet, Loader2, X } from "lucide-react";
import ImportExcelModal from "./ImportExcelModal";
import SearchAutocomplete from "@/components/admin/SearchAutocomplete";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { useModalBehavior } from "./useModalBehavior";

export default function SantriTable({
  santriList,
  gelombangs,
  periodes,
  query,
  selectedGelombangId,
  selectedPeriodeId,
}: {
  santriList: any[];
  gelombangs: any[];
  periodes: any[];
  query: string;
  selectedGelombangId: string;
  selectedPeriodeId: string;
}) {
  const [showImportModal, setShowImportModal] = useState(false);
  const [showUrutModal, setShowUrutModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const router = useRouter();

  const [isCopying, setIsCopying] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);

  const closeCopyModal = useCallback(() => setShowCopyModal(false), []);
  useModalBehavior(showCopyModal, closeCopyModal, isCopying);

  const COPY_FIELDS = [
    "Nama Arab",
    "Asal Provinsi",
    "Email",
    "No. WA Santri",
    "Nama Wali",
    "No. WA Wali",
    "Pendidikan Terakhir (Lainnya)",
    "Tahun Kelulusan",
    "Foto Profil (Background Merah)",
    "Nomor Paspor",
    "Tanggal Pembuatan Paspor",
    "Tanggal Kadaluarsa Paspor",
    "Pilihan Jurusan",
  ];
  const [selectedCopyFields, setSelectedCopyFields] = useState<string[]>(COPY_FIELDS);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const url = new URL("/api/admin/santri/export", window.location.origin);
      if (query) url.searchParams.set("search", query);
      if (selectedGelombangId !== "all") url.searchParams.set("gelombangId", selectedGelombangId);
      url.searchParams.set("periodeId", selectedPeriodeId);

      const response = await fetch(url.toString());
      if (!response.ok) throw new Error("Transfer gagal");

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `Data_Santri_${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal", "Gagal mengekspor data ke Excel. Coba lagi.", "error");
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyIncompleteData = async () => {
    if (selectedCopyFields.length === 0) {
      Swal.fire("Pilih Field", "Pilih minimal 1 jenis data untuk dicek kekosongannya!", "warning");
      return;
    }

    setIsCopying(true);
    let copyText = "Data santri yang data dirinya belum lengkap:\n\n";
    let incompleteCount = 0;

    santriList.forEach((s) => {
      const missingFields: string[] = [];

      if (selectedCopyFields.includes("Nama Arab") && (!s.namaArab || s.namaArab === "-" || s.namaArab === ""))
        missingFields.push("Nama Arab");
      if (selectedCopyFields.includes("Asal Provinsi") && (!s.asalProvinsi || s.asalProvinsi === "-" || s.asalProvinsi === ""))
        missingFields.push("Asal Provinsi");
      if (selectedCopyFields.includes("Email") && (!s.email || s.email === "-" || s.email === ""))
        missingFields.push("Email");
      if (selectedCopyFields.includes("No. WA Santri") && (!s.noWaSantri || s.noWaSantri === "-" || s.noWaSantri === ""))
        missingFields.push("No. WA Santri");
      if (selectedCopyFields.includes("Nama Wali") && (!s.namaWali || s.namaWali === "-" || s.namaWali === ""))
        missingFields.push("Nama Wali");
      if (selectedCopyFields.includes("No. WA Wali") && (!s.noWaWali || s.noWaWali === "-" || s.noWaWali === ""))
        missingFields.push("No. WA Wali");

      if (
        selectedCopyFields.includes("Pendidikan Terakhir (Lainnya)") &&
        s.riwayatAkademik === "LAINNYA" &&
        (!s.riwayatAkademikLainnya || s.riwayatAkademikLainnya === "-" || s.riwayatAkademikLainnya === "")
      ) {
        missingFields.push("Pendidikan Terakhir (Lainnya)");
      }
      if (selectedCopyFields.includes("Tahun Kelulusan") && (!s.tahunKelulusan || s.tahunKelulusan === 0))
        missingFields.push("Tahun Kelulusan");

      if (selectedCopyFields.includes("Foto Profil (Background Merah)") && (!s.fotoProfil || s.fotoProfil === "-" || s.fotoProfil === ""))
        missingFields.push("Foto Profil (Background Merah)");

      if (selectedCopyFields.includes("Nomor Paspor") && (!s.nomorPaspor || s.nomorPaspor === "-" || s.nomorPaspor === ""))
        missingFields.push("Nomor Paspor");
      if (selectedCopyFields.includes("Tanggal Pembuatan Paspor") && !s.tanggalPembuatanPaspor)
        missingFields.push("Tanggal Pembuatan Paspor");
      if (selectedCopyFields.includes("Tanggal Kadaluarsa Paspor") && !s.tanggalKadaluarsaPaspor)
        missingFields.push("Tanggal Kadaluarsa Paspor");
      if (selectedCopyFields.includes("Pilihan Jurusan") && !s.jurusan)
        missingFields.push("Pilihan Jurusan");

      if (missingFields.length > 0) {
        incompleteCount++;
        copyText += `${incompleteCount}. ${s.namaLengkap}\n`;
        missingFields.forEach((field) => {
          copyText += `- ${field}\n`;
        });
        copyText += "\n";
      }
    });

    if (incompleteCount === 0) {
      Swal.fire("Lengkap!", "Semua camaba pada filter ini sudah memiliki data lengkap.", "success");
      setIsCopying(false);
      setShowCopyModal(false);
      return;
    }

    try {
      await navigator.clipboard.writeText(copyText);
      Swal.fire({
        title: "Disalin!",
        text: `Berhasil menyalin ${incompleteCount} camaba dengan data belum lengkap ke clipboard.`,
        icon: "success",
        timer: 2200,
        showConfirmButton: false,
        toast: true,
        position: "top-end",
      });
      setShowCopyModal(false);
    } catch (err) {
      console.error("Failed to copy text: ", err);
      Swal.fire("Gagal", "Gagal menyalin ke clipboard.", "error");
    } finally {
      setIsCopying(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-primary-light/20 dark:border-gray-800 space-y-3 bg-bg-cream/50 dark:bg-gray-800/30">
        <div className="flex flex-col lg:flex-row gap-3 justify-between lg:items-center">
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 flex-1 min-w-0">
            {/* PERIODE FILTER */}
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
                router.push(`/admin/santri?${params.toString()}`);
              }}
            >
              <option value="" disabled>Pilih Periode</option>
              {periodes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>

            {/* GELOMBANG FILTER */}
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

          <div className="text-xs font-medium text-text-secondary dark:text-gray-400 shrink-0">
            Menampilkan <strong className="text-text-primary dark:text-gray-100">{santriList.length}</strong> camaba
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-primary-light/15 dark:border-gray-800/80">
          <button
            type="button"
            onClick={() => setShowCopyModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-danger/10 hover:bg-danger text-danger hover:text-white border border-danger/20 rounded-lg transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap"
            title="Saring camaba dengan data tidak lengkap"
          >
            <Filter size={15} /> Cek Data Kosong
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            title="Export camaba aktif yang sudah lunas Tahap 1 (biaya pendaftaran/booking)"
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap border ${
              isExporting
                ? "bg-gray-300 dark:bg-gray-700 cursor-not-allowed text-gray-600 dark:text-gray-300 border-transparent"
                : "bg-primary/10 hover:bg-primary text-primary dark:text-primary-light hover:text-white border-primary/25"
            }`}
          >
            {isExporting ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}
            {isExporting ? "Mengekspor..." : "Export Excel"}
          </button>

          <button
            type="button"
            onClick={() => setShowUrutModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-success/10 hover:bg-success text-success hover:text-white border border-success/25 rounded-lg transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap"
          >
            <FileSpreadsheet size={15} /> Import No. Urut
          </button>

          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-primary text-white hover:bg-primary-dark rounded-lg transition-colors text-xs sm:text-sm font-semibold whitespace-nowrap shadow-xs"
          >
            <FileSpreadsheet size={15} /> Import Bio
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-primary/5 dark:bg-gray-800/70 text-text-primary dark:text-gray-200 text-xs uppercase tracking-wider">
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800 w-12 text-center">No.</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">No. Pendaftaran / NIC</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">Nama Lengkap</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">No. Paspor</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">Gelombang</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-primary-light/10 dark:divide-gray-800">
            {santriList.length > 0 ? (
              santriList.map((s, index) => (
                <tr
                  key={s.id}
                  className={`hover:bg-bg-cream/80 dark:hover:bg-gray-800/60 transition-colors ${
                    s.isWithdrawn ? "opacity-65 bg-danger/5 dark:bg-red-950/25" : ""
                  }`}
                >
                  <td className="p-3.5 text-center font-medium text-text-secondary dark:text-gray-400">
                    {index + 1}
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <div className="font-mono font-semibold text-primary dark:text-primary-light">
                      {s.noPendaftaran}
                    </div>
                    {s.nis ? (
                      <div className="text-xs font-mono font-bold text-success mt-0.5">NIC: {s.nis}</div>
                    ) : (
                      <div className="text-xs text-text-secondary dark:text-gray-500 mt-0.5">NIC belum ada</div>
                    )}
                    {s.nomorUrut && (
                      <div className="text-[11px] font-bold text-purple-700 dark:text-purple-300 mt-1 bg-purple-100 dark:bg-purple-900/40 px-2 py-0.5 rounded-full inline-block">
                        Urut: {s.nomorUrut}
                      </div>
                    )}
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-text-primary dark:text-gray-100">{s.namaLengkap}</div>
                    <div className="text-text-secondary dark:text-gray-400 text-xs mt-0.5">{s.noWaSantri}</div>
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    {s.nomorPaspor ? (
                      <div className="font-mono text-sm font-semibold text-text-primary dark:text-gray-200">
                        {s.nomorPaspor}
                      </div>
                    ) : (
                      <span className="text-xs italic text-text-secondary/60 dark:text-gray-500">- Kosong -</span>
                    )}
                  </td>
                  <td className="p-3.5 text-text-secondary dark:text-gray-300">
                    <div className="text-xs">{s.gelombang.periode.nama}</div>
                    <span className="font-medium text-xs border border-primary-light/30 dark:border-gray-700 rounded-md px-2 py-0.5 mt-1 inline-block bg-white dark:bg-gray-800">
                      {s.gelombang.nama}
                    </span>
                  </td>
                  <td className="p-3.5 text-center">
                    <Link
                      href={`/admin/santri/${s.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-800 border border-primary-light/40 dark:border-gray-700 text-primary dark:text-primary-light hover:bg-primary hover:text-white rounded-lg transition-colors text-xs font-semibold whitespace-nowrap"
                    >
                      <Eye size={14} /> Detail
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="p-10 text-center text-text-secondary dark:text-gray-400 italic">
                  Tidak ada data camaba ditemukan pada filter ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ImportExcelModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        gelombangList={gelombangs}
        onSuccess={() => {
          setShowImportModal(false);
          router.refresh();
        }}
        showGelombang={false}
      />

      <ImportExcelModal
        isOpen={showUrutModal}
        onClose={() => setShowUrutModal(false)}
        gelombangList={gelombangs}
        onSuccess={() => {
          setShowUrutModal(false);
          router.refresh();
        }}
        uploadUrl="/api/admin/santri/nis/import"
        templateUrl="/api/admin/santri/nis/template"
        showGelombang={false}
      />

      {showCopyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="copy-incomplete-title"
          onClick={closeCopyModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="flex items-center justify-between p-5 border-b border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70">
              <h2 id="copy-incomplete-title" className="text-lg font-heading font-bold text-text-primary dark:text-gray-100">
                Filter Salin Data Kosong
              </h2>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={closeCopyModal}
                className="p-2 text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto w-full">
              <p className="text-sm text-text-secondary dark:text-gray-300 mb-3">
                Pilih field yang ingin diperiksa kekosongannya pada daftar camaba yang tampil saat ini:
              </p>
              <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar border border-primary-light/20 dark:border-gray-700 rounded-xl p-3.5 bg-bg-cream/40 dark:bg-gray-800/40">
                {COPY_FIELDS.map((col) => (
                  <label
                    key={col}
                    className="flex items-center gap-3 text-sm text-text-primary dark:text-gray-200 cursor-pointer select-none py-0.5"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCopyFields.includes(col)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedCopyFields([...selectedCopyFields, col]);
                        else setSelectedCopyFields(selectedCopyFields.filter((c) => c !== col));
                      }}
                      className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                    />
                    <span className="truncate">{col}</span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopyIncompleteData}
                disabled={isCopying}
                className="w-full mt-5 py-2.5 bg-danger hover:bg-danger-dark text-white font-semibold rounded-xl transition-colors flex justify-center items-center gap-2 shadow-xs text-sm disabled:opacity-60"
              >
                {isCopying ? <Loader2 size={16} className="animate-spin" /> : <Filter size={16} />}
                {isCopying ? "Menyalin..." : "Salin ke Clipboard"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
