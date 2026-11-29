"use client";

import { useState, useRef, useCallback } from "react";
import { X, Upload, Download, FileSpreadsheet, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import Swal from "sweetalert2";
import { useModalBehavior } from "./useModalBehavior";

export default function ImportExcelModal({
  isOpen,
  onClose,
  gelombangList,
  onSuccess,
  uploadUrl = "/api/admin/santri/import",
  templateUrl = "/api/admin/santri/template",
  showGelombang = true,
}: {
  isOpen: boolean;
  onClose: () => void;
  gelombangList: any[];
  onSuccess: () => void;
  uploadUrl?: string;
  templateUrl?: string;
  showGelombang?: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [selectedGelombang, setSelectedGelombang] = useState("");
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = useCallback(() => {
    setFile(null);
    setSelectedGelombang("");
    setOverwriteExisting(false);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [resetForm, onClose]);

  useModalBehavior(isOpen, handleClose, isLoading);

  if (!isOpen) return null;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith(".xlsx") || droppedFile.name.endsWith(".xls")) {
        setFile(droppedFile);
      } else {
        Swal.fire({ icon: "error", title: "Salah Format", text: "Harap unggah file Excel (.xlsx atau .xls)" });
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const downloadTemplate = () => {
    window.location.href = templateUrl;
  };

  const handleImport = async () => {
    if (!file) {
      Swal.fire({ icon: "warning", title: "File Kosong", text: "Pilih file Excel terlebih dahulu" });
      return;
    }
    if (showGelombang && !selectedGelombang) {
      Swal.fire({ icon: "warning", title: "Gelombang Kosong", text: "Pilih gelombang penempatan camaba" });
      return;
    }

    setIsLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);
    if (showGelombang) {
      formData.append("gelombangId", selectedGelombang);
    }
    formData.append("overwriteExisting", overwriteExisting.toString());

    try {
      const res = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      setResult(data);

      if (data.success && data.summary.success > 0) {
        Swal.fire({
          title: "Import Selesai!",
          text: `Berhasil mengimpor ${data.summary.success} data.`,
          icon: "success",
          timer: 2000,
          showConfirmButton: false,
        });
        onSuccess();
      }
    } catch {
      setResult({ error: "Terjadi kesalahan koneksi server" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={() => !isLoading && handleClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-5 border-b border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-primary/10 text-primary dark:text-primary-light rounded-xl shrink-0">
              <FileSpreadsheet size={19} />
            </div>
            <div className="min-w-0">
              <h2 id="import-modal-title" className="text-lg sm:text-xl font-heading font-bold text-text-primary dark:text-gray-100">
                Import Data Excel
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-400 mt-0.5">
                Tambah atau perbarui data massal dari file Excel
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            disabled={isLoading}
            onClick={handleClose}
            className="p-2 text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto custom-scrollbar">
          {!result ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 p-3.5 bg-primary/5 dark:bg-primary/10 rounded-xl border border-primary/20">
                <div className="text-sm text-primary dark:text-primary-light font-semibold">1. Unduh Template Excel</div>
                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-800 border border-primary/30 hover:border-primary text-primary dark:text-primary-light rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0"
                >
                  <Download size={14} /> Download
                </button>
              </div>

              {showGelombang && (
                <div className="space-y-1.5">
                  <label htmlFor="import-gelombang" className="block text-sm font-semibold text-text-primary dark:text-gray-200">
                    2. Pilih Gelombang
                  </label>
                  <select
                    id="import-gelombang"
                    value={selectedGelombang}
                    onChange={(e) => setSelectedGelombang(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-bg-cream/50 dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 text-text-primary dark:text-gray-100 rounded-xl outline-none focus:border-primary text-sm"
                  >
                    <option value="">-- Pilih Gelombang Penempatan --</option>
                    {gelombangList.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.periode.nama} - {g.nama}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-text-primary dark:text-gray-200">
                  {showGelombang ? "3" : "2"}. Upload File Data
                </label>
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className="relative flex flex-col items-center justify-center p-6 sm:p-8 border-2 border-dashed border-primary-light/40 dark:border-gray-700 hover:border-primary bg-bg-cream/40 dark:bg-gray-800/60 hover:bg-primary/5 rounded-2xl transition-colors group"
                >
                  <input
                    type="file"
                    aria-label="Pilih file Excel"
                    ref={fileInputRef}
                    accept=".xlsx, .xls"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />

                  {file ? (
                    <div className="flex flex-col items-center text-center">
                      <div className="w-12 h-12 bg-success/15 text-success rounded-full flex items-center justify-center mb-2.5">
                        <FileSpreadsheet size={24} />
                      </div>
                      <p className="font-semibold text-sm text-text-primary dark:text-gray-100 break-all">{file.name}</p>
                      <p className="text-xs text-text-secondary dark:text-gray-400 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="mt-3 text-xs text-danger font-semibold hover:underline cursor-pointer z-10 relative"
                      >
                        Ganti File
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center">
                      <div className="w-12 h-12 bg-gray-200/70 dark:bg-gray-700 text-text-secondary dark:text-gray-400 group-hover:text-primary rounded-full flex items-center justify-center mb-2.5 transition-colors">
                        <Upload size={22} />
                      </div>
                      <p className="font-semibold text-sm text-text-primary dark:text-gray-200">
                        Klik atau Drag &amp; Drop file Excel
                      </p>
                      <p className="text-xs text-text-secondary dark:text-gray-400 mt-1">Mendukung format .xlsx / .xls</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="overwriteCheckbox"
                  checked={overwriteExisting}
                  onChange={(e) => setOverwriteExisting(e.target.checked)}
                  className="w-4 h-4 mt-0.5 text-primary rounded border-gray-300 dark:border-gray-600 focus:ring-primary accent-primary"
                />
                <label htmlFor="overwriteCheckbox" className="text-sm text-text-primary dark:text-gray-300 cursor-pointer select-none">
                  Timpa data camaba dengan Nama Lengkap yang sama (jika ada)
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {result.success ? (
                <div className="text-center p-5 border border-success/25 bg-success/5 rounded-2xl">
                  <div className="w-14 h-14 bg-success/20 text-success rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 size={28} />
                  </div>
                  <h3 className="text-lg font-bold text-text-primary dark:text-gray-100">Import Selesai!</h3>
                  <p className="text-sm text-text-secondary dark:text-gray-300 mt-1.5">
                    Berhasil memasukkan <strong className="text-success">{result.summary.success}</strong> data camaba.
                  </p>
                  {result.summary.failed > 0 && (
                    <p className="text-sm text-danger mt-1">
                      Gagal: <strong>{result.summary.failed}</strong> baris (lihat log di bawah).
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center p-5 border border-danger/25 bg-danger/5 rounded-2xl">
                  <div className="w-14 h-14 bg-danger/20 text-danger rounded-full flex items-center justify-center mx-auto mb-3">
                    <AlertCircle size={28} />
                  </div>
                  <h3 className="text-lg font-bold text-text-primary dark:text-gray-100">Import Gagal</h3>
                  <p className="text-sm text-text-secondary dark:text-gray-300 mt-1.5">{result.error}</p>
                </div>
              )}

              {result.summary?.errors?.length > 0 && (
                <div className="border border-primary-light/20 dark:border-gray-700 rounded-xl overflow-hidden">
                  <div className="bg-bg-cream/60 dark:bg-gray-800 px-4 py-2 border-b border-primary-light/20 dark:border-gray-700">
                    <h4 className="text-xs font-bold text-text-primary dark:text-gray-200 flex items-center gap-1.5">
                      <AlertCircle size={14} className="text-warning" /> Log Error
                    </h4>
                  </div>
                  <div className="p-3.5 max-h-40 overflow-y-auto bg-white dark:bg-gray-900 custom-scrollbar">
                    <ul className="text-xs text-danger space-y-1 font-mono">
                      {result.summary.errors.map((err: string, i: number) => (
                        <li key={i}>• {err}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {result.summary?.successLogs?.length > 0 && (
                <div className="border border-primary-light/20 dark:border-gray-700 rounded-xl overflow-hidden">
                  <div className="bg-bg-cream/60 dark:bg-gray-800 px-4 py-2 border-b border-primary-light/20 dark:border-gray-700">
                    <h4 className="text-xs font-bold text-text-primary dark:text-gray-200 flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-success" /> Log Berhasil
                    </h4>
                  </div>
                  <div className="p-3.5 max-h-40 overflow-y-auto bg-white dark:bg-gray-900 custom-scrollbar">
                    <ul className="text-xs text-success space-y-1 font-mono">
                      {result.summary.successLogs.map((log: string, i: number) => (
                        <li key={i}>• {log}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={result.success ? handleClose : resetForm}
                className="w-full py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-text-primary dark:text-gray-100 font-semibold rounded-xl transition-colors text-sm"
              >
                {result.success ? "Tutup & Refresh Tabel" : "Coba Lagi"}
              </button>
            </div>
          )}
        </div>

        {!result && (
          <div className="p-4 border-t border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70 flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="flex-1 py-2.5 bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 text-text-primary dark:text-gray-200 font-semibold rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 text-sm"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleImport}
              disabled={isLoading || !file || (showGelombang && !selectedGelombang)}
              className="flex-1 py-2.5 bg-primary text-white font-semibold rounded-xl shadow-xs hover:bg-primary-dark transition-colors disabled:opacity-50 flex justify-center items-center gap-2 text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Memproses...
                </>
              ) : (
                <>
                  <Upload size={16} /> Import Data
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
