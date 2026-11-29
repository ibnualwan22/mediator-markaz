"use client";

import { useState } from "react";
import {
  createPeriode,
  setPeriodeActive,
  createGelombang,
  toggleGelombangActive,
  deletePeriode,
  deleteGelombang,
  editPeriode,
  editGelombang,
} from "@/app/admin/(dashboard)/periode/actions";
import Swal from "sweetalert2";
import { Edit2, Trash2, Loader2, Calendar } from "lucide-react";

export default function PeriodeManager({ periodes }: { periodes: any[] }) {
  const [newPeriode, setNewPeriode] = useState({ nama: "", tahunDibuka: new Date().getFullYear() });
  const [newGelombang, setNewGelombang] = useState({ nama: "", periodeId: "", start: "", end: "" });
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const toast = (title: string, icon: "success" | "error" = "success") =>
    Swal.fire({ title, icon, timer: 1800, showConfirmButton: false, toast: true, position: "top-end" });

  const handleCreatePeriode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPeriode.nama.trim()) return;
    setBusyAction("create-periode");
    try {
      await createPeriode(newPeriode);
      setNewPeriode({ nama: "", tahunDibuka: new Date().getFullYear() });
      toast("Periode berhasil ditambahkan!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal menambah periode.", "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateGelombang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGelombang.nama.trim() || !newGelombang.periodeId || !newGelombang.start || !newGelombang.end) return;
    if (new Date(newGelombang.end) < new Date(newGelombang.start)) {
      Swal.fire("Tanggal Tidak Valid", "Tanggal tutup harus sama atau setelah tanggal buka.", "warning");
      return;
    }
    setBusyAction("create-gelombang");
    try {
      await createGelombang(newGelombang);
      setNewGelombang({ nama: "", periodeId: "", start: "", end: "" });
      toast("Gelombang berhasil ditambahkan!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal menambah gelombang.", "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSetPeriodeActive = async (id: string) => {
    setBusyAction(`active-${id}`);
    try {
      await setPeriodeActive(id);
      toast("Periode aktif diperbarui!");
    } catch (err: any) {
      Swal.fire("Gagal", err?.message || "Gagal mengaktifkan periode.", "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleGelombang = async (id: string, currentStatus: boolean, periodeId: string) => {
    setBusyAction(`toggle-${id}`);
    try {
      await toggleGelombangActive(id, currentStatus, periodeId);
      toast(currentStatus ? "Gelombang ditutup." : "Gelombang dibuka!");
    } catch (e: any) {
      Swal.fire("Gagal", e.message || "Gagal mengubah status gelombang", "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleEditPeriode = async (id: string, oldName: string) => {
    const { value: newName } = await Swal.fire({
      title: "Edit Nama Periode",
      input: "text",
      inputValue: oldName,
      showCancelButton: true,
      confirmButtonText: "Simpan",
      cancelButtonText: "Batal",
    });
    if (newName && newName !== oldName) {
      setBusyAction(`edit-p-${id}`);
      try {
        await editPeriode(id, newName);
        toast("Nama periode diperbarui!");
      } catch (e: any) {
        Swal.fire("Gagal", e?.message || "Gagal memperbarui periode.", "error");
      } finally {
        setBusyAction(null);
      }
    }
  };

  const handleEditGelombang = async (id: string, oldName: string) => {
    const { value: newName } = await Swal.fire({
      title: "Edit Nama Gelombang",
      input: "text",
      inputValue: oldName,
      showCancelButton: true,
      confirmButtonText: "Simpan",
      cancelButtonText: "Batal",
    });
    if (newName && newName !== oldName) {
      setBusyAction(`edit-g-${id}`);
      try {
        await editGelombang(id, newName);
        toast("Nama gelombang diperbarui!");
      } catch (e: any) {
        Swal.fire("Gagal", e?.message || "Gagal memperbarui gelombang.", "error");
      } finally {
        setBusyAction(null);
      }
    }
  };

  const handleDeletePeriode = async (id: string, nama: string) => {
    const res = await Swal.fire({
      title: `Hapus Periode "${nama}"?`,
      text: "Menghapus periode akan menghapus seluruh data gelombang dan santri pendaftar di dalamnya secara permanen!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (res.isConfirmed) {
      setBusyAction(`del-p-${id}`);
      try {
        await deletePeriode(id);
        toast("Periode terhapus!");
      } catch (e: any) {
        Swal.fire("Gagal", e?.message || "Gagal menghapus periode.", "error");
      } finally {
        setBusyAction(null);
      }
    }
  };

  const handleDeleteGelombang = async (id: string, nama: string) => {
    const res = await Swal.fire({
      title: `Hapus Gelombang "${nama}"?`,
      text: "Menghapus gelombang akan menghapus seluruh pendaftar yang mendaftar dalam gelombang ini secara permanen!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#A63D40",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (res.isConfirmed) {
      setBusyAction(`del-g-${id}`);
      try {
        await deleteGelombang(id);
        toast("Gelombang terhapus!");
      } catch (e: any) {
        Swal.fire("Gagal", e?.message || "Gagal menghapus gelombang.", "error");
      } finally {
        setBusyAction(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* List Periode */}
      <div className="grid gap-4 sm:gap-5">
        {periodes.length === 0 ? (
          <div className="p-8 rounded-2xl border border-primary-light/20 dark:border-gray-800 bg-white dark:bg-gray-900 text-center text-text-secondary dark:text-gray-400">
            Belum ada periode terdaftar. Gunakan formulir di bawah untuk menambahkan periode pertama.
          </div>
        ) : (
          periodes.map((p) => (
            <div
              key={p.id}
              className={`p-4 sm:p-6 rounded-2xl border transition-colors ${
                p.isActive
                  ? "border-primary ring-1 ring-primary/40 shadow-xs bg-primary/5 dark:bg-primary/10"
                  : "border-primary-light/20 dark:border-gray-800 bg-white dark:bg-gray-900"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-heading font-bold text-text-primary dark:text-gray-100">
                      {p.nama}
                    </h2>
                    <button
                      type="button"
                      aria-label={`Edit nama periode ${p.nama}`}
                      title="Edit nama periode"
                      onClick={() => handleEditPeriode(p.id, p.nama)}
                      disabled={busyAction !== null}
                      className="p-1.5 rounded-lg text-text-secondary dark:text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                    >
                      <Edit2 size={14} />
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-400 mt-0.5">
                    Tahun Periode: {p.tahunDibuka}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleSetPeriodeActive(p.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors disabled:opacity-60 ${
                      p.isActive
                        ? "bg-primary text-white"
                        : "bg-bg-cream dark:bg-gray-800 text-text-secondary dark:text-gray-300 hover:bg-primary/15 hover:text-primary"
                    }`}
                  >
                    {busyAction === `active-${p.id}` ? "Memproses..." : p.isActive ? "Periode Aktif" : "Set Aktif"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus periode ${p.nama}`}
                    title="Hapus periode"
                    disabled={busyAction !== null}
                    onClick={() => handleDeletePeriode(p.id, p.nama)}
                    className="p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors bg-bg-cream dark:bg-gray-800 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="mt-4 border-t border-primary-light/20 dark:border-gray-800 pt-4">
                <h3 className="font-semibold text-xs uppercase tracking-wider text-text-secondary dark:text-gray-400 mb-3">
                  Gelombang ({p.gelombang.length})
                </h3>
                {p.gelombang.length > 0 ? (
                  <div className="space-y-2">
                    {p.gelombang.map((g: any) => (
                      <div
                        key={g.id}
                        className="flex flex-col sm:flex-row justify-between sm:items-center bg-white dark:bg-gray-900 p-3 rounded-xl border border-primary-light/15 dark:border-gray-800 text-sm gap-2.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 min-w-0">
                          <span className="font-semibold text-text-primary dark:text-gray-100 flex items-center gap-1.5">
                            {g.nama}
                            <button
                              type="button"
                              aria-label={`Edit gelombang ${g.nama}`}
                              title="Edit nama gelombang"
                              onClick={() => handleEditGelombang(g.id, g.nama)}
                              className="p-1 rounded text-text-secondary dark:text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                            >
                              <Edit2 size={13} />
                            </button>
                          </span>
                          <span className="text-xs text-text-secondary dark:text-gray-400 inline-flex items-center gap-1">
                            <Calendar size={12} className="shrink-0" />
                            {new Date(g.tanggalBuka).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                            {" – "}
                            {new Date(g.tanggalTutup).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => p.isActive && handleToggleGelombang(g.id, g.isActive, p.id)}
                            disabled={!p.isActive || busyAction !== null}
                            title={!p.isActive ? "Aktifkan periode terlebih dahulu" : undefined}
                            className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-colors ${
                              !p.isActive
                                ? "opacity-50 cursor-not-allowed bg-gray-100 dark:bg-gray-800 text-text-secondary dark:text-gray-500"
                                : g.isActive
                                ? "bg-success text-white hover:bg-success-dark"
                                : "bg-gray-100 dark:bg-gray-800 hover:bg-success/20 text-text-secondary dark:text-gray-300"
                            }`}
                          >
                            {busyAction === `toggle-${g.id}`
                              ? "Memproses..."
                              : g.isActive
                              ? "Buka (Aktif)"
                              : "Buka Gelombang"}
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus gelombang ${g.nama}`}
                            title="Hapus gelombang"
                            disabled={busyAction !== null}
                            onClick={() => handleDeleteGelombang(g.id, g.nama)}
                            className="p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors shrink-0 disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-text-secondary dark:text-gray-400 italic">
                    Belum ada gelombang pada periode ini.
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Forms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Tambah Periode Form */}
        <div className="bg-white dark:bg-gray-900 p-5 sm:p-6 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800">
          <h3 className="font-heading font-bold text-lg text-text-primary dark:text-gray-100 mb-4">
            Tambahkan Periode Baru
          </h3>
          <form onSubmit={handleCreatePeriode} className="space-y-4">
            <div>
              <label htmlFor="periode-nama" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Nama Periode
              </label>
              <input
                id="periode-nama"
                type="text"
                required
                value={newPeriode.nama}
                onChange={(e) => setNewPeriode({ ...newPeriode, nama: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
                placeholder="Contoh: Tahun Ajaran 2026/2027"
              />
            </div>
            <div>
              <label htmlFor="periode-tahun" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Tahun Dibuka
              </label>
              <input
                id="periode-tahun"
                type="number"
                required
                value={newPeriode.tahunDibuka}
                onChange={(e) => setNewPeriode({ ...newPeriode, tahunDibuka: parseInt(e.target.value) || new Date().getFullYear() })}
                className="w-full px-3.5 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold w-full hover:bg-primary-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busyAction === "create-periode" ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Menyimpan...
                </>
              ) : (
                "Tambah Periode"
              )}
            </button>
          </form>
        </div>

        {/* Tambah Gelombang Form */}
        <div className="bg-white dark:bg-gray-900 p-5 sm:p-6 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800">
          <h3 className="font-heading font-bold text-lg text-text-primary dark:text-gray-100 mb-4">
            Tambahkan Gelombang
          </h3>
          <form onSubmit={handleCreateGelombang} className="space-y-4">
            <div>
              <label htmlFor="gelombang-periode" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Pilih Periode
              </label>
              <select
                id="gelombang-periode"
                required
                value={newGelombang.periodeId}
                onChange={(e) => setNewGelombang({ ...newGelombang, periodeId: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
              >
                <option value="">-- Pilih Periode --</option>
                {periodes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="gelombang-nama" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                Nama Gelombang
              </label>
              <input
                id="gelombang-nama"
                type="text"
                required
                value={newGelombang.nama}
                onChange={(e) => setNewGelombang({ ...newGelombang, nama: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
                placeholder="Contoh: Gelombang 1"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="gelombang-start" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                  Tanggal Buka
                </label>
                <input
                  id="gelombang-start"
                  type="date"
                  required
                  value={newGelombang.start}
                  onChange={(e) => setNewGelombang({ ...newGelombang, start: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
                />
              </div>
              <div>
                <label htmlFor="gelombang-end" className="block text-sm font-medium text-text-secondary dark:text-gray-300">
                  Tanggal Tutup
                </label>
                <input
                  id="gelombang-end"
                  type="date"
                  required
                  value={newGelombang.end}
                  onChange={(e) => setNewGelombang({ ...newGelombang, end: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 outline-none focus:border-primary mt-1 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold w-full hover:bg-primary-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busyAction === "create-gelombang" ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Menyimpan...
                </>
              ) : (
                "Tambah Gelombang"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
