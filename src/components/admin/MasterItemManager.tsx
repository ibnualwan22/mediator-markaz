"use client";

import { useState } from "react";
import {
  createItemPemberkasan,
  updateItemPemberkasan,
  deleteItemPemberkasan,
  duplicateItemPemberkasanFromPeriode,
} from "@/app/admin/(dashboard)/pemberkasan/actions";
import { Plus, Edit2, Trash2, X, Check, Copy } from "lucide-react";
import Swal from "sweetalert2";

export default function MasterItemManager({
  items,
  periodes,
  currentPeriodeId,
}: {
  items: any[];
  periodes: any[];
  currentPeriodeId?: string;
}) {
  const [formData, setFormData] = useState({
    nama: "",
    tipe: "INDO",
    isWajib: true,
    urutan: items.length + 1,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({ id: "", nama: "", isWajib: true, urutan: 1 });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim()) return;
    setIsLoading(true);
    await createItemPemberkasan({ ...formData, periodeId: currentPeriodeId });
    setFormData((f) => ({ ...f, nama: "", urutan: f.urutan + 1 }));
    setIsLoading(false);
    Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleEditData = (item: any) => {
    setEditingId(item.id);
    setEditFormData({ id: item.id, nama: item.nama, isWajib: item.isActive || false, urutan: item.urutan });
  };

  const handleSaveEdit = async () => {
    if (!editFormData.nama.trim()) return;
    setIsLoading(true);
    await updateItemPemberkasan(editFormData.id, editFormData);
    setEditingId(null);
    setIsLoading(false);
    Swal.fire({ title: "Diperbarui!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
  };

  const handleDelete = async (id: string, nama: string) => {
    const res = await Swal.fire({
      title: `Hapus Berkas "${nama}"?`,
      text: "Peringatan: Seluruh data centang pemberkasan camaba yang berhubungan dengan berkas ini akan terhapus permanen!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Hapus!",
      cancelButtonText: "Batal",
    });
    if (res.isConfirmed) {
      setIsLoading(true);
      await deleteItemPemberkasan(id);
      setIsLoading(false);
      Swal.fire({ title: "Terhapus!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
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
      title: "Duplikat Master Berkas",
      text: "Pilih periode sumber untuk menyalin daftar berkasnya.",
      input: "select",
      inputOptions: periodesOptions,
      inputPlaceholder: "Pilih Periode",
      showCancelButton: true,
      confirmButtonText: "Duplikat",
      cancelButtonText: "Batal",
    });

    if (sourcePeriodeId && currentPeriodeId) {
      setIsLoading(true);
      const res = await duplicateItemPemberkasanFromPeriode(sourcePeriodeId, currentPeriodeId);
      setIsLoading(false);
      if (res.success) {
        Swal.fire("Berhasil", "Berkas telah disalin!", "success");
      } else {
        Swal.fire("Gagal", res.error, "error");
      }
    }
  };

  const indoItems = items.filter((i) => i.kategori === "INDONESIA");

  const renderTable = (data: any[], title: string) => (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 overflow-hidden">
      <div className="bg-primary/5 dark:bg-gray-800/60 px-5 py-3.5 border-b border-primary-light/20 dark:border-gray-800">
        <h3 className="font-heading font-bold text-primary dark:text-primary-light text-base">
          {title} ({data.length} Item)
        </h3>
      </div>
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse text-sm min-w-[480px]">
          <thead>
            <tr className="bg-bg-cream/60 dark:bg-gray-800/40 text-text-secondary dark:text-gray-300 text-xs uppercase tracking-wider">
              <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800 w-16 text-center">Urutan</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800">Nama Berkas</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800 w-28 text-center">Status</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/15 dark:border-gray-800 w-24 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-light/10 dark:divide-gray-800">
            {data.length > 0 ? (
              data.map((i) => (
                <tr
                  key={i.id}
                  className={
                    editingId === i.id
                      ? "bg-primary/5 dark:bg-primary/10"
                      : "hover:bg-bg-cream/60 dark:hover:bg-gray-800/50 transition-colors"
                  }
                >
                  {editingId === i.id ? (
                    <>
                      <td className="p-2.5">
                        <input
                          type="number"
                          aria-label="Urutan item"
                          className="w-full px-2 py-1.5 text-center border border-primary-light/30 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100"
                          value={editFormData.urutan}
                          onChange={(e) => setEditFormData((f) => ({ ...f, urutan: parseInt(e.target.value) || 0 }))}
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          aria-label="Nama berkas"
                          className="w-full px-2.5 py-1.5 border border-primary-light/30 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100"
                          value={editFormData.nama}
                          onChange={(e) => setEditFormData((f) => ({ ...f, nama: e.target.value }))}
                        />
                      </td>
                      <td className="p-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label="Berkas wajib"
                          className="rounded h-4 w-4 text-primary"
                          checked={editFormData.isWajib}
                          onChange={(e) => setEditFormData((f) => ({ ...f, isWajib: e.target.checked }))}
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
                      <td className="p-3.5 text-center font-mono font-semibold text-text-secondary dark:text-gray-400">
                        {i.urutan}
                      </td>
                      <td className="p-3.5 font-semibold text-text-primary dark:text-gray-100">{i.nama}</td>
                      <td className="p-3.5 text-center">
                        {i.isActive ? (
                          <span className="px-2.5 py-0.5 bg-danger/15 text-danger text-xs font-bold rounded-full">Wajib</span>
                        ) : (
                          <span className="px-2.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-text-secondary dark:text-gray-400 text-xs font-medium rounded-full">
                            Opsional
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit berkas ${i.nama}`}
                            title="Edit"
                            onClick={() => handleEditData(i)}
                            className="p-2 text-primary dark:text-primary-light hover:bg-primary/10 rounded-lg transition-colors"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus berkas ${i.nama}`}
                            title="Hapus"
                            onClick={() => handleDelete(i.id, i.nama)}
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
                  Belum ada item berkas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-1">
        <div className="bg-white dark:bg-gray-900 p-5 sm:p-6 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 lg:sticky lg:top-6">
          <h2 className="font-heading font-bold text-lg text-text-primary dark:text-gray-100 mb-4 flex items-center gap-2">
            <Plus size={18} className="text-primary dark:text-primary-light" /> Tambah Item Berkas
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="item-tipe" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Tipe Berkas
              </label>
              <select
                id="item-tipe"
                value={formData.tipe}
                onChange={(e) => setFormData((f) => ({ ...f, tipe: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 outline-none focus:border-primary mt-1 text-sm bg-bg-cream/60 dark:bg-gray-800 text-text-primary dark:text-gray-100"
              >
                <option value="INDO">Dalam Negeri (INDO)</option>
              </select>
            </div>
            <div>
              <label htmlFor="item-nama" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Nama Berkas
              </label>
              <input
                id="item-nama"
                type="text"
                required
                value={formData.nama}
                onChange={(e) => setFormData((f) => ({ ...f, nama: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
                placeholder="Contoh: Legalisir Kemenag"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="item-urutan" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                  Urutan
                </label>
                <input
                  id="item-urutan"
                  type="number"
                  required
                  value={formData.urutan}
                  onChange={(e) => setFormData((f) => ({ ...f, urutan: parseInt(e.target.value) || 1 }))}
                  className="w-full px-3 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm text-center"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-text-primary dark:text-gray-200 select-none">
                  <input
                    type="checkbox"
                    checked={formData.isWajib}
                    onChange={(e) => setFormData((f) => ({ ...f, isWajib: e.target.checked }))}
                    className="rounded text-primary focus:ring-primary h-4 w-4"
                  />
                  Wajib?
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 shadow-xs"
            >
              Simpan Item
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4 min-w-0">
        {items.length === 0 && (
          <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-primary-light/20 dark:border-gray-800 text-center text-text-secondary dark:text-gray-400 flex flex-col items-center gap-4">
            <div className="italic text-sm">
              Belum ada item berkas pada periode ini. Silakan buat di formulir, atau duplikat dari periode lalu.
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

        {items.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleDuplicate}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-gray-900 border border-primary-light/40 dark:border-gray-700 text-primary dark:text-primary-light hover:bg-primary/10 hover:border-primary rounded-xl transition-colors text-xs sm:text-sm font-semibold shadow-xs"
            >
              <Copy size={15} /> Salin Berkas Periode Lain
            </button>
          </div>
        )}

        {renderTable(indoItems, "Berkas Dalam Negeri (INDO)")}
      </div>
    </div>
  );
}
