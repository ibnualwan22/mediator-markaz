"use client";

import { useState } from "react";
import {
  createPaket,
  deletePaket,
  setPaketDefault,
  createTahapPaket,
  deleteTahapPaket,
  createPoinTahap,
  deletePoinTahap,
  duplicatePaketFromPeriode,
} from "@/app/admin/(dashboard)/pembayaran/actions";
import { Plus, Trash2, ChevronDown, ChevronRight, CheckCircle2, Bookmark, Copy, Loader2 } from "lucide-react";
import Swal from "sweetalert2";

export default function MasterPaketManager({
  pakets,
  periodes,
  currentPeriodeId,
}: {
  pakets: any[];
  periodes: any[];
  currentPeriodeId?: string;
}) {
  const [expandedPaket, setExpandedPaket] = useState<string | null>(pakets[0]?.id ?? null);
  const [isLoading, setIsLoading] = useState(false);

  const [paketForm, setPaketForm] = useState({ nama: "", urutan: pakets.length + 1, isDefault: false });
  const [tahapForm, setTahapForm] = useState({ nama: "", urutan: 1, isIjazahBased: false });
  const [poinForm, setPoinForm] = useState({ nama: "", urutan: 1, nominal: 0, nominalIjazah: 0, isBebas: false });

  const [activeFormTarget, setActiveFormTarget] = useState<{ type: "tahap" | "poin"; id: string } | null>(null);

  const toast = (title: string) =>
    Swal.fire({ title, icon: "success", timer: 1600, showConfirmButton: false, toast: true, position: "top-end" });

  const handleCreatePaket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await createPaket({ ...paketForm, periodeId: currentPeriodeId });
      setPaketForm({ nama: "", urutan: pakets.length + 2, isDefault: false });
      toast("Paket berhasil dibuat!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal membuat paket.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetDefault = async (paketId: string) => {
    setIsLoading(true);
    try {
      await setPaketDefault(paketId);
      toast("Paket default diperbarui!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal mengatur paket default.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePaket = async (paket: any) => {
    const confirm = await Swal.fire({
      title: `Hapus Paket "${paket.nama}"?`,
      text: "Seluruh tahapan, poin tagihan, dan keterkaitan paket ini akan terhapus permanen!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Hapus Paket",
      cancelButtonText: "Batal",
    });
    if (!confirm.isConfirmed) return;

    setIsLoading(true);
    try {
      await deletePaket(paket.id);
      toast("Paket berhasil dihapus!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal menghapus paket.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTahap = async (paketId: string, e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await createTahapPaket({ paketPembayaranId: paketId, ...tahapForm });
      setTahapForm({ nama: "", urutan: 1, isIjazahBased: false });
      setActiveFormTarget(null);
      toast("Tahap berhasil ditambahkan!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal menambah tahap.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTahap = async (tahap: any) => {
    const confirm = await Swal.fire({
      title: `Hapus Tahap "${tahap.nama}"?`,
      text: "Semua poin pembayaran dan catatan cicilan di dalam tahap ini akan ikut terhapus permanen!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Hapus Tahap",
      cancelButtonText: "Batal",
    });
    if (!confirm.isConfirmed) return;

    setIsLoading(true);
    try {
      await deleteTahapPaket(tahap.id);
      toast("Tahap berhasil dihapus!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal menghapus tahap.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePoin = async (tahapId: string, isIjazahBased: boolean, e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await createPoinTahap({
        tahapPaketId: tahapId,
        nama: poinForm.nama,
        urutan: poinForm.urutan,
        nominal: poinForm.isBebas ? 0 : poinForm.nominal,
        nominalIjazah: poinForm.isBebas ? undefined : isIjazahBased ? poinForm.nominalIjazah : undefined,
        isBebas: poinForm.isBebas,
      });
      setPoinForm({ nama: "", urutan: 1, nominal: 0, nominalIjazah: 0, isBebas: false });
      setActiveFormTarget(null);
      toast("Poin tagihan berhasil ditambahkan!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal menambah poin tagihan.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePoin = async (poin: any) => {
    const confirm = await Swal.fire({
      title: `Hapus Poin "${poin.nama}"?`,
      text: "Data pembayaran santri yang terkait dengan poin tagihan ini akan ikut terhapus permanen!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Hapus Poin",
      cancelButtonText: "Batal",
    });
    if (!confirm.isConfirmed) return;

    setIsLoading(true);
    try {
      await deletePoinTahap(poin.id);
      toast("Poin tagihan terhapus!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal menghapus poin tagihan.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDuplicate = async () => {
    const periodesOptions = periodes
      .filter((p: any) => p.id !== currentPeriodeId)
      .reduce((acc: any, p: any) => {
        acc[p.id] = p.nama;
        return acc;
      }, {});

    if (Object.keys(periodesOptions).length === 0) {
      Swal.fire("Info", "Tidak ada periode lain yang tersedia untuk diduplikasi.", "info");
      return;
    }

    const { value: sourcePeriodeId } = await Swal.fire({
      title: "Duplikat Master Paket",
      text: "Pilih periode sumber untuk menyalin seluruh paket, tahapan, dan poin tagihannya.",
      input: "select",
      inputOptions: periodesOptions,
      inputPlaceholder: "Pilih Periode",
      showCancelButton: true,
      confirmButtonText: "Duplikat Sekarang",
      cancelButtonText: "Batal",
    });

    if (sourcePeriodeId && currentPeriodeId) {
      setIsLoading(true);
      const res = await duplicatePaketFromPeriode(sourcePeriodeId, currentPeriodeId);
      setIsLoading(false);
      if (res.success) {
        Swal.fire("Berhasil", "Paket telah diduplikasi secara menyeluruh!", "success");
      } else {
        Swal.fire("Gagal", res.error, "error");
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* KIRI - Form Tambah Paket */}
      <div className="lg:col-span-1">
        <div className="bg-white dark:bg-gray-900 p-5 sm:p-6 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 lg:sticky lg:top-6">
          <h2 className="font-heading font-bold text-lg text-text-primary dark:text-gray-100 mb-4 flex items-center gap-2">
            <Plus size={18} className="text-primary dark:text-primary-light" /> Tambah Paket Baru
          </h2>
          <form onSubmit={handleCreatePaket} className="space-y-4">
            <div>
              <label htmlFor="paket-nama" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Nama Paket
              </label>
              <input
                id="paket-nama"
                type="text"
                required
                value={paketForm.nama}
                onChange={(e) => setPaketForm((f) => ({ ...f, nama: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
                placeholder="Contoh: Paket Reguler"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="paket-urutan" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                  Urutan
                </label>
                <input
                  id="paket-urutan"
                  type="number"
                  required
                  value={paketForm.urutan}
                  onChange={(e) => setPaketForm((f) => ({ ...f, urutan: parseInt(e.target.value) || 1 }))}
                  className="w-full px-3 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm text-center"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm text-text-primary dark:text-gray-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={paketForm.isDefault}
                    onChange={(e) => setPaketForm((f) => ({ ...f, isDefault: e.target.checked }))}
                    className="rounded text-primary focus:ring-primary h-4 w-4"
                  />
                  Set Default?
                </label>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 shadow-xs flex items-center justify-center gap-2"
            >
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
              Buat Paket
            </button>
          </form>
        </div>
      </div>

      {/* KANAN - List Paket */}
      <div className="lg:col-span-2 space-y-4 min-w-0">
        {pakets.length === 0 && (
          <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-primary-light/20 dark:border-gray-800 text-center text-text-secondary dark:text-gray-400 flex flex-col items-center gap-4">
            <div className="italic text-sm">
              Belum ada paket pembayaran. Silakan buat di formulir, atau duplikat dari periode lalu agar lebih cepat.
            </div>
            <button
              type="button"
              onClick={handleDuplicate}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 hover:bg-black dark:hover:bg-white rounded-xl transition-colors text-sm font-semibold shadow-xs"
            >
              <Copy size={16} /> Duplikat dari Periode Lain
            </button>
          </div>
        )}

        {pakets.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleDuplicate}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-gray-900 border border-primary-light/40 dark:border-gray-700 text-primary dark:text-primary-light hover:bg-primary/10 hover:border-primary rounded-xl transition-colors text-xs sm:text-sm font-semibold shadow-xs"
            >
              <Copy size={15} /> Salin Paket Periode Lain
            </button>
          </div>
        )}

        {pakets.map((paket) => {
          const isExpanded = expandedPaket === paket.id;
          return (
            <div
              key={paket.id}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 overflow-hidden"
            >
              {/* Header Paket */}
              <div
                className={`p-4 flex items-center justify-between gap-2 transition-colors ${
                  isExpanded
                    ? "bg-primary/5 dark:bg-primary/10 border-b border-primary-light/20 dark:border-gray-800"
                    : "hover:bg-bg-cream/60 dark:hover:bg-gray-800/60"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedPaket((p) => (p === paket.id ? null : paket.id))}
                  className="flex items-center gap-2.5 flex-1 text-left min-w-0"
                >
                  {isExpanded ? (
                    <ChevronDown size={19} className="text-primary dark:text-primary-light shrink-0" />
                  ) : (
                    <ChevronRight size={19} className="text-text-secondary dark:text-gray-400 shrink-0" />
                  )}
                  <span className="font-heading font-bold text-text-primary dark:text-gray-100 text-lg truncate">
                    {paket.nama}
                  </span>
                  {paket.isDefault && (
                    <span className="px-2 py-0.5 bg-success/15 text-success text-[11px] uppercase font-bold rounded-full inline-flex items-center gap-1 shrink-0">
                      <CheckCircle2 size={12} /> Default
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!paket.isDefault && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSetDefault(paket.id)}
                      aria-label={`Jadikan ${paket.nama} sebagai paket default`}
                      className="p-2 text-text-secondary dark:text-gray-400 hover:text-success rounded-lg hover:bg-success/10 transition-colors"
                      title="Jadikan Default"
                    >
                      <Bookmark size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleDeletePaket(paket)}
                    aria-label={`Hapus paket ${paket.nama}`}
                    title="Hapus paket"
                    className="p-2 text-text-secondary dark:text-gray-400 hover:text-danger rounded-lg hover:bg-danger/10 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Konten Tahap */}
              {isExpanded && (
                <div className="p-4 bg-bg-cream/40 dark:bg-gray-950/40 space-y-4">
                  {paket.tahapPaket.map((tahap: any) => (
                    <div
                      key={tahap.id}
                      className="bg-white dark:bg-gray-900 border text-sm border-primary-light/20 dark:border-gray-800 rounded-xl overflow-hidden shadow-xs"
                    >
                      <div className="bg-bg-cream/60 dark:bg-gray-800/60 px-3.5 py-2.5 border-b border-primary-light/15 dark:border-gray-800 flex flex-wrap justify-between items-center gap-2">
                        <div className="font-semibold text-text-primary dark:text-gray-100 flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 bg-primary/10 text-primary dark:text-primary-light flex items-center justify-center rounded-full text-xs font-bold shrink-0">
                            {tahap.urutan}
                          </span>
                          <span className="truncate">{tahap.nama}</span>
                          {tahap.isIjazahBased && (
                            <span className="px-2 py-0.5 bg-warning/15 text-warning-dark dark:text-warning text-[11px] font-bold rounded shrink-0">
                              Berbasis Ijazah
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveFormTarget({ type: "poin", id: tahap.id })}
                            className="text-xs px-2.5 py-1.5 bg-primary/10 text-primary dark:text-primary-light hover:bg-primary hover:text-white rounded-lg transition-colors font-semibold"
                          >
                            + Poin
                          </button>
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => handleDeleteTahap(tahap)}
                            aria-label={`Hapus tahap ${tahap.nama}`}
                            title="Hapus tahap"
                            className="p-1.5 bg-danger/10 text-danger hover:bg-danger hover:text-white rounded-lg transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* List Poin */}
                      <div className="p-3 overflow-x-auto custom-scrollbar">
                        {tahap.poinTahap.length === 0 ? (
                          <p className="text-xs text-text-secondary dark:text-gray-400 italic py-1">
                            Belum ada poin pembayaran.
                          </p>
                        ) : (
                          <table className="w-full text-xs text-left min-w-[440px]">
                            <thead>
                              <tr className="text-text-secondary dark:text-gray-400 border-b border-primary-light/15 dark:border-gray-800">
                                <th className="pb-2 pr-2 font-semibold w-10">No</th>
                                <th className="pb-2 pr-2 font-semibold">Nama Poin</th>
                                <th className="pb-2 pr-2 font-semibold">Nominal</th>
                                {tahap.isIjazahBased && <th className="pb-2 pr-2 font-semibold">Nominal (MA/P)</th>}
                                <th className="pb-2 pr-2 font-semibold">Target</th>
                                <th className="pb-2 w-10 text-right">Aksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-primary-light/10 dark:divide-gray-800">
                              {tahap.poinTahap.map((poin: any) => (
                                <tr key={poin.id} className="hover:bg-bg-cream/50 dark:hover:bg-gray-800/40">
                                  <td className="py-2.5 pr-2 font-mono text-text-secondary dark:text-gray-400">{poin.urutan}</td>
                                  <td className="py-2.5 pr-2 font-semibold text-text-primary dark:text-gray-100">{poin.nama}</td>
                                  <td className="py-2.5 pr-2 whitespace-nowrap text-text-primary dark:text-gray-200">
                                    {poin.isBebas ? "-" : `Rp ${poin.nominal.toLocaleString("id-ID")}`}
                                  </td>
                                  {tahap.isIjazahBased && (
                                    <td className="py-2.5 pr-2 text-warning-dark dark:text-warning font-semibold whitespace-nowrap">
                                      {poin.isBebas ? "-" : `Rp ${poin.nominalIjazah?.toLocaleString("id-ID")}`}
                                    </td>
                                  )}
                                  <td className="py-2.5 pr-2">
                                    {poin.isBebas ? (
                                      <span className="bg-primary/10 text-primary dark:text-primary-light px-2 py-0.5 rounded text-[11px] font-bold">
                                        Fleksibel
                                      </span>
                                    ) : (
                                      <span className="text-text-secondary/50 dark:text-gray-500">Tetap</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 text-right">
                                    <button
                                      type="button"
                                      disabled={isLoading}
                                      onClick={() => handleDeletePoin(poin)}
                                      aria-label={`Hapus poin ${poin.nama}`}
                                      title="Hapus poin"
                                      className="text-danger hover:bg-danger/10 p-1.5 rounded-lg transition-colors"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>

                      {/* Form Tambah Poin (Responsive Grid) */}
                      {activeFormTarget?.type === "poin" && activeFormTarget.id === tahap.id && (
                        <div className="bg-primary/5 dark:bg-primary/10 p-4 border-t border-primary-light/20 dark:border-gray-800">
                          <form
                            onSubmit={(e) => handleCreatePoin(tahap.id, tahap.isIjazahBased, e)}
                            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
                          >
                            <div className="sm:col-span-2">
                              <label className="block text-xs font-medium text-text-secondary dark:text-gray-300 mb-1">
                                Nama Poin
                              </label>
                              <input
                                type="text"
                                required
                                value={poinForm.nama}
                                onChange={(e) => setPoinForm((f) => ({ ...f, nama: e.target.value }))}
                                placeholder="Contoh: Biaya Booking"
                                className="w-full px-2.5 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 text-xs outline-none focus:border-primary"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-text-secondary dark:text-gray-300 mb-1">
                                Urutan
                              </label>
                              <input
                                type="number"
                                required
                                value={poinForm.urutan}
                                onChange={(e) => setPoinForm((f) => ({ ...f, urutan: parseInt(e.target.value) || 1 }))}
                                className="w-full px-2.5 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 text-xs text-center outline-none focus:border-primary"
                              />
                            </div>
                            <div className="flex items-center pb-2">
                              <label className="flex items-center gap-2 text-xs font-medium text-text-primary dark:text-gray-200 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={poinForm.isBebas}
                                  onChange={(e) => setPoinForm((f) => ({ ...f, isBebas: e.target.checked }))}
                                  className="rounded text-primary focus:ring-primary h-4 w-4"
                                />
                                Fleksibel/Bebas
                              </label>
                            </div>
                            {!poinForm.isBebas && (
                              <>
                                <div>
                                  <label className="block text-xs font-medium text-text-secondary dark:text-gray-300 mb-1">
                                    Nominal {tahap.isIjazahBased ? "(Umum)" : ""}
                                  </label>
                                  <input
                                    type="number"
                                    required
                                    value={poinForm.nominal || ""}
                                    onChange={(e) => setPoinForm((f) => ({ ...f, nominal: parseInt(e.target.value) || 0 }))}
                                    className="w-full px-2.5 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 text-xs outline-none focus:border-primary"
                                  />
                                </div>
                                {tahap.isIjazahBased && (
                                  <div>
                                    <label className="block text-xs font-medium text-text-secondary dark:text-gray-300 mb-1">
                                      Nominal (MA/P)
                                    </label>
                                    <input
                                      type="number"
                                      required
                                      value={poinForm.nominalIjazah || ""}
                                      onChange={(e) =>
                                        setPoinForm((f) => ({ ...f, nominalIjazah: parseInt(e.target.value) || 0 }))
                                      }
                                      className="w-full px-2.5 py-2 rounded-lg border border-warning/40 bg-warning/5 dark:bg-warning/10 text-text-primary dark:text-gray-100 text-xs outline-none focus:border-warning"
                                    />
                                  </div>
                                )}
                              </>
                            )}
                            <div className="sm:col-span-2 lg:col-span-6 flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setActiveFormTarget(null)}
                                className="px-3 py-1.5 bg-gray-200 dark:bg-gray-800 text-text-primary dark:text-gray-200 text-xs rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-700 transition-colors"
                              >
                                Batal
                              </button>
                              <button
                                type="submit"
                                disabled={isLoading}
                                className="px-4 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs rounded-lg font-semibold disabled:opacity-50 transition-colors"
                              >
                                Simpan Poin
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Form Tambah Tahap */}
                  {activeFormTarget?.type === "tahap" && activeFormTarget.id === paket.id ? (
                    <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-primary text-sm shadow-xs">
                      <h4 className="font-bold text-text-primary dark:text-gray-100 mb-3">Tambah Tahap Baru</h4>
                      <form
                        onSubmit={(e) => handleCreateTahap(paket.id, e)}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
                      >
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-text-secondary dark:text-gray-300">
                            Nama Tahap
                          </label>
                          <input
                            type="text"
                            required
                            value={tahapForm.nama}
                            onChange={(e) => setTahapForm((f) => ({ ...f, nama: e.target.value }))}
                            placeholder="Contoh: Tahap 1"
                            className="w-full px-3 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 text-sm outline-none focus:border-primary mt-1"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-text-secondary dark:text-gray-300">
                            Urutan
                          </label>
                          <input
                            type="number"
                            required
                            value={tahapForm.urutan}
                            onChange={(e) => setTahapForm((f) => ({ ...f, urutan: parseInt(e.target.value) || 1 }))}
                            className="w-full px-3 py-2 rounded-lg border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 text-sm text-center outline-none focus:border-primary mt-1"
                          />
                        </div>
                        <div className="pb-2">
                          <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-text-primary dark:text-gray-200 select-none">
                            <input
                              type="checkbox"
                              checked={tahapForm.isIjazahBased}
                              onChange={(e) => setTahapForm((f) => ({ ...f, isIjazahBased: e.target.checked }))}
                              className="rounded text-primary focus:ring-primary h-4 w-4"
                            />
                            Berbasis Ijazah
                          </label>
                        </div>
                        <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => setActiveFormTarget(null)}
                            className="px-3.5 py-2 text-xs text-text-secondary dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg font-semibold transition-colors"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={isLoading}
                            className="px-4 py-2 text-xs bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold disabled:opacity-50 shadow-xs transition-colors"
                          >
                            Simpan Tahap
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveFormTarget({ type: "tahap", id: paket.id })}
                      className="w-full py-3 border-2 border-dashed border-primary-light/40 dark:border-gray-700 rounded-xl text-primary dark:text-primary-light font-semibold hover:bg-primary/5 hover:border-primary transition-colors text-sm flex items-center justify-center gap-2"
                    >
                      <Plus size={16} /> Tambah Tahap Baru
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
