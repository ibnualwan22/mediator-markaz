"use client";

import { useState } from "react";
import {
  createTahapProgres,
  updateTahapProgres,
  deleteTahapProgres,
  duplicateTahapProgresFromPeriode,
} from "@/app/admin/(dashboard)/progres/actions";
import { Plus, Edit2, Trash2, X, Check, Copy } from "lucide-react";
import Swal from "sweetalert2";

export default function MasterProgresManager({
  tahaps,
  selectedPeriodeId,
  periodes,
}: {
  tahaps: any[];
  selectedPeriodeId: string;
  periodes: any[];
}) {
  const [formData, setFormData] = useState({
    nama: "",
    urutan: tahaps.length > 0 ? tahaps.length + 1 : 1,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({ id: "", nama: "", isActive: true, urutan: 1 });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim() || !selectedPeriodeId) return;
    setIsLoading(true);
    await createTahapProgres({ ...formData, periodeId: selectedPeriodeId });
    setFormData((f) => ({ ...f, nama: "", urutan: f.urutan + 1 }));
    setIsLoading(false);
    Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleEditData = (item: any) => {
    setEditingId(item.id);
    setEditFormData({ id: item.id, nama: item.nama, isActive: item.isActive ?? true, urutan: item.urutan });
  };

  const handleSaveEdit = async () => {
    if (!editFormData.nama.trim()) return;
    setIsLoading(true);
    await updateTahapProgres(editFormData.id, editFormData);
    setEditingId(null);
    setIsLoading(false);
    Swal.fire({ title: "Diperbarui!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleDelete = async (id: string, nama: string) => {
    const res = await Swal.fire({
      title: `Hapus Tahap "${nama}"?`,
      text: "Seluruh data progres camaba yang bersangkutan akan terhapus permanen!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
    });

    if (res.isConfirmed) {
      setIsLoading(true);
      await deleteTahapProgres(id);
      setIsLoading(false);
      Swal.fire({ title: "Terhapus!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
    }
  };

  const handleDuplicate = async () => {
    const periodesOptions = periodes
      .filter((p: any) => p.id !== selectedPeriodeId)
      .reduce((acc: any, p: any) => {
        acc[p.id] = p.nama;
        return acc;
      }, {});

    if (Object.keys(periodesOptions).length === 0) {
      Swal.fire("Info", "Tidak ada periode lain yang tersedia untuk diduplikasi.", "info");
      return;
    }

    const { value: sourcePeriodeId } = await Swal.fire({
      title: "Duplikat Master Tahap Progres",
      text: "Pilih periode sumber untuk menyalin seluruh struktur tahap progresnya.",
      input: "select",
      inputOptions: periodesOptions,
      inputPlaceholder: "Pilih Periode",
      showCancelButton: true,
      confirmButtonText: "Duplikat",
      cancelButtonText: "Batal",
    });

    if (sourcePeriodeId && selectedPeriodeId) {
      setIsLoading(true);
      const res = await duplicateTahapProgresFromPeriode(sourcePeriodeId, selectedPeriodeId);
      setIsLoading(false);
      if (res.success) {
        Swal.fire("Berhasil", "Tahap Progres telah diduplikasi!", "success");
      } else {
        Swal.fire("Gagal", res.error, "error");
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-1">
        <div className="bg-white dark:bg-gray-900 p-5 sm:p-6 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 lg:sticky lg:top-6">
          <h2 className="font-heading font-bold text-lg text-text-primary dark:text-gray-100 mb-4 flex items-center gap-2">
            <Plus size={18} className="text-primary dark:text-primary-light" /> Tambah Tahap
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="tahap-nama" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Nama Tahap Makro
              </label>
              <input
                id="tahap-nama"
                type="text"
                required
                value={formData.nama}
                onChange={(e) => setFormData((f) => ({ ...f, nama: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
                placeholder="Contoh: Tahdid Mustawa"
              />
            </div>
            <div>
              <label htmlFor="tahap-urutan" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Urutan
              </label>
              <input
                id="tahap-urutan"
                type="number"
                required
                value={formData.urutan}
                onChange={(e) => setFormData((f) => ({ ...f, urutan: parseInt(e.target.value) || 1 }))}
                className="w-full px-3 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm text-center"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !selectedPeriodeId}
              className="w-full px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 shadow-xs"
            >
              Simpan Tahap
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4 min-w-0">
        {tahaps.length === 0 && (
          <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-primary-light/20 dark:border-gray-800 text-center text-text-secondary dark:text-gray-400 flex flex-col items-center gap-4">
            <div className="italic text-sm">
              Belum ada tahap progres. Silakan buat di formulir, atau duplikat dari periode lalu agar lebih cepat.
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

        {tahaps.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleDuplicate}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-gray-900 border border-primary-light/40 dark:border-gray-700 text-primary dark:text-primary-light hover:bg-primary/10 hover:border-primary rounded-xl transition-colors text-xs sm:text-sm font-semibold shadow-xs"
            >
              <Copy size={15} /> Salin Progres Periode Lain
            </button>
          </div>
        )}

        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 overflow-hidden">
          <div className="bg-primary/5 dark:bg-gray-800/60 px-5 py-3.5 border-b border-primary-light/20 dark:border-gray-800">
            <h3 className="font-heading font-bold text-primary dark:text-primary-light text-base">
              Tahap Progres Studi ({tahaps.length} Tahap)
            </h3>
          </div>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-sm min-w-[480px]">
              <thead>
                <tr className="bg-bg-cream/60 dark:bg-gray-800/40 text-text-secondary dark:text-gray-300 text-xs uppercase tracking-wider">
                  <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800 w-16 text-center">Urutan</th>
                  <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800">Nama Makro Tahap</th>
                  <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800 w-28 text-center">Status</th>
                  <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800 w-24 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-light/10 dark:divide-gray-800">
                {tahaps.length > 0 ? (
                  tahaps.map((t) => (
                    <tr
                      key={t.id}
                      className={
                        editingId === t.id
                          ? "bg-primary/5 dark:bg-primary/10"
                          : "hover:bg-bg-cream/60 dark:hover:bg-gray-800/50 transition-colors"
                      }
                    >
                      {editingId === t.id ? (
                        <>
                          <td className="p-2.5">
                            <input
                              type="number"
                              aria-label="Urutan tahap"
                              className="w-full px-2 py-1.5 text-center border border-primary-light/30 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100"
                              value={editFormData.urutan}
                              onChange={(e) => setEditFormData((f) => ({ ...f, urutan: parseInt(e.target.value) || 0 }))}
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="text"
                              aria-label="Nama tahap"
                              className="w-full px-2.5 py-1.5 border border-primary-light/30 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100"
                              value={editFormData.nama}
                              onChange={(e) => setEditFormData((f) => ({ ...f, nama: e.target.value }))}
                            />
                          </td>
                          <td className="p-2.5 text-center">
                            <input
                              type="checkbox"
                              aria-label="Status aktif"
                              className="rounded h-4 w-4 text-primary"
                              checked={editFormData.isActive}
                              onChange={(e) => setEditFormData((f) => ({ ...f, isActive: e.target.checked }))}
                            />
                          </td>
                          <td className="p-2.5">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                aria-label="Simpan perubahan"
                                onClick={handleSaveEdit}
                                className="p-2 bg-success/15 text-success rounded-lg hover:bg-success hover:text-white transition-colors"
                              >
                                <Check size={15} />
                              </button>
                              <button
                                type="button"
                                aria-label="Batalkan edit"
                                onClick={() => setEditingId(null)}
                                className="p-2 bg-danger/15 text-danger rounded-lg hover:bg-danger hover:text-white transition-colors"
                              >
                                <X size={15} />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="p-3.5 text-center font-mono font-bold text-primary dark:text-primary-light">
                            {t.urutan}
                          </td>
                          <td className="p-3.5 font-semibold text-text-primary dark:text-gray-100">{t.nama}</td>
                          <td className="p-3.5 text-center">
                            {t.isActive ? (
                              <span className="px-2.5 py-0.5 bg-success/15 text-success text-xs font-bold rounded-full">Aktif</span>
                            ) : (
                              <span className="px-2.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-text-secondary dark:text-gray-400 text-xs font-medium rounded-full">
                                Non-Aktif
                              </span>
                            )}
                          </td>
                          <td className="p-3.5">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                aria-label={`Edit tahap ${t.nama}`}
                                title="Edit"
                                onClick={() => handleEditData(t)}
                                className="p-2 text-primary dark:text-primary-light hover:bg-primary/10 rounded-lg transition-colors"
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus tahap ${t.nama}`}
                                title="Hapus"
                                onClick={() => handleDelete(t.id, t.nama)}
                                className="p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-text-secondary dark:text-gray-400 italic">
                      Belum ada urutan tahap pada periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
