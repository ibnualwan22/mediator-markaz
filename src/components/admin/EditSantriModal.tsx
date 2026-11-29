"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Save, Edit3, Loader2 } from "lucide-react";
import { updateSantriData } from "@/app/admin/(dashboard)/santri/actions";
import Swal from "sweetalert2";
import { useModalBehavior } from "./useModalBehavior";

export default function EditSantriModal({ santri }: { santri: any }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const closeModal = useCallback(() => setIsOpen(false), []);
  useModalBehavior(isOpen, closeModal, isLoading);

  const [formData, setFormData] = useState({
    namaLengkap: santri.namaLengkap || "",
    namaArab: santri.namaArab || "",
    email: santri.email || "",
    asalProvinsi: santri.asalProvinsi || "",
    noWaSantri: santri.noWaSantri || "",
    namaWali: santri.namaWali || "",
    noWaWali: santri.noWaWali || "",
    gender: santri.gender || "LAKI_LAKI",
    nomorPaspor: santri.nomorPaspor || "",
    tanggalPembuatanPaspor: santri.tanggalPembuatanPaspor ? new Date(santri.tanggalPembuatanPaspor).toISOString().split("T")[0] : "",
    tanggalKadaluarsaPaspor: santri.tanggalKadaluarsaPaspor ? new Date(santri.tanggalKadaluarsaPaspor).toISOString().split("T")[0] : "",
    nis: santri.nis || "",
    nomorUrut: santri.nomorUrut || "",
    jurusan: santri.jurusan || "",
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        namaLengkap: santri.namaLengkap || "",
        namaArab: santri.namaArab || "",
        email: santri.email || "",
        asalProvinsi: santri.asalProvinsi || "",
        noWaSantri: santri.noWaSantri || "",
        namaWali: santri.namaWali || "",
        noWaWali: santri.noWaWali || "",
        gender: santri.gender || "LAKI_LAKI",
        nomorPaspor: santri.nomorPaspor || "",
        tanggalPembuatanPaspor: santri.tanggalPembuatanPaspor ? new Date(santri.tanggalPembuatanPaspor).toISOString().split("T")[0] : "",
        tanggalKadaluarsaPaspor: santri.tanggalKadaluarsaPaspor ? new Date(santri.tanggalKadaluarsaPaspor).toISOString().split("T")[0] : "",
        nis: santri.nis || "",
        nomorUrut: santri.nomorUrut || "",
        jurusan: santri.jurusan || "",
      });
    }
  }, [isOpen, santri]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const res = await updateSantriData(santri.id, formData);
    setIsLoading(false);
    if (res.success) {
      setIsOpen(false);
      Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false, toast: true, position: "top-end" });
    } else {
      Swal.fire("Gagal Menyimpan", res.error, "error");
    }
  };

  const inputClass =
    "w-full px-3 py-2.5 bg-bg-cream/50 dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 text-text-primary dark:text-gray-100 rounded-xl outline-none focus:border-primary text-sm transition-colors";
  const labelClass = "block text-xs font-semibold text-text-secondary dark:text-gray-300 mb-1";

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex flex-shrink-0 items-center justify-center gap-2 px-3.5 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs sm:text-sm font-semibold rounded-xl hover:bg-black dark:hover:bg-white transition-colors whitespace-nowrap"
      >
        <Edit3 size={15} /> Edit Data Pribadi
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-santri-title"
          onClick={() => !isLoading && closeModal()}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-primary-light/20 dark:border-gray-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] my-auto"
          >
            <div className="flex flex-shrink-0 items-center justify-between p-5 border-b border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-primary/10 text-primary dark:text-primary-light rounded-xl shrink-0">
                  <Edit3 size={19} />
                </div>
                <div className="min-w-0">
                  <h2 id="edit-santri-title" className="text-lg sm:text-xl font-heading font-bold text-text-primary dark:text-gray-100">
                    Edit Data Pribadi
                  </h2>
                  <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-400 truncate mt-0.5">
                    Perbarui informasi profil {santri.namaLengkap}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog"
                disabled={isLoading}
                onClick={closeModal}
                className="p-2 text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors shrink-0"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto custom-scrollbar flex-1">
              <form id="editSantriForm" onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit-namaLengkap" className={labelClass}>Nama Lengkap</label>
                    <input id="edit-namaLengkap" required type="text" name="namaLengkap" value={formData.namaLengkap} onChange={handleChange} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="edit-namaArab" className={labelClass}>Nama Arab</label>
                    <input id="edit-namaArab" dir="rtl" type="text" name="namaArab" value={formData.namaArab} onChange={handleChange} className={`${inputClass} font-arabic text-xl text-right`} />
                  </div>
                  <div>
                    <label htmlFor="edit-gender" className={labelClass}>Jenis Kelamin</label>
                    <select id="edit-gender" name="gender" value={formData.gender} onChange={handleChange} className={inputClass}>
                      <option value="LAKI_LAKI">Laki-laki</option>
                      <option value="PEREMPUAN">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-jurusan" className={labelClass}>Jurusan / Program</label>
                    <select id="edit-jurusan" name="jurusan" value={formData.jurusan} onChange={handleChange} className={`${inputClass} text-primary dark:text-primary-light font-semibold`}>
                      <option value="">- Kosong / Belum diisi -</option>
                      <option value="LUGHAH">Lughah</option>
                      <option value="SYARIAH">Syariah wal qonun</option>
                      <option value="SYARIAH_ISLAMIYYAH">Syariah Islamiyyah</option>
                      <option value="USHULUDDIN">Ushuluddin</option>
                      <option value="DIRASAT">Dirosat Islamiyah</option>
                      <option value="ULUM">Kulliyatul Ulum</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-nis" className={labelClass}>NIC Lengkap</label>
                    <input id="edit-nis" type="text" name="nis" value={formData.nis} onChange={handleChange} className={`${inputClass} font-mono text-primary dark:text-primary-light font-bold`} />
                  </div>
                  <div>
                    <label htmlFor="edit-nomorUrut" className={labelClass}>Nomor Urut Pendaftaran</label>
                    <input id="edit-nomorUrut" type="text" name="nomorUrut" value={formData.nomorUrut} onChange={handleChange} className={`${inputClass} font-mono text-purple-600 dark:text-purple-400 font-bold`} />
                  </div>
                  <div>
                    <label htmlFor="edit-asalProvinsi" className={labelClass}>Asal Provinsi</label>
                    <input id="edit-asalProvinsi" type="text" name="asalProvinsi" value={formData.asalProvinsi} onChange={handleChange} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="edit-email" className={labelClass}>Email</label>
                    <input id="edit-email" type="email" name="email" value={formData.email} onChange={handleChange} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="edit-noWaSantri" className={labelClass}>No WA Camaba</label>
                    <input id="edit-noWaSantri" type="text" name="noWaSantri" value={formData.noWaSantri} onChange={handleChange} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="edit-nomorPaspor" className={labelClass}>Nomor Paspor</label>
                    <input id="edit-nomorPaspor" type="text" name="nomorPaspor" value={formData.nomorPaspor} onChange={handleChange} className={`${inputClass} font-mono`} />
                  </div>
                  <div>
                    <label htmlFor="edit-tglPembuatan" className={labelClass}>Tanggal Pembuatan Paspor</label>
                    <input id="edit-tglPembuatan" type="date" name="tanggalPembuatanPaspor" value={formData.tanggalPembuatanPaspor} onChange={handleChange} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="edit-tglKadaluarsa" className={labelClass}>Tanggal Kadaluarsa Paspor</label>
                    <input id="edit-tglKadaluarsa" type="date" name="tanggalKadaluarsaPaspor" value={formData.tanggalKadaluarsaPaspor} onChange={handleChange} className={inputClass} />
                  </div>

                  <div className="sm:col-span-2 pt-3 border-t border-primary-light/15 dark:border-gray-800">
                    <h3 className="text-xs font-bold text-text-secondary dark:text-gray-400 uppercase tracking-widest">
                      Data Wali
                    </h3>
                  </div>

                  <div>
                    <label htmlFor="edit-namaWali" className={labelClass}>Nama Wali</label>
                    <input id="edit-namaWali" type="text" name="namaWali" value={formData.namaWali} onChange={handleChange} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="edit-noWaWali" className={labelClass}>No WA Wali</label>
                    <input id="edit-noWaWali" type="text" name="noWaWali" value={formData.noWaWali} onChange={handleChange} className={inputClass} />
                  </div>
                </div>
              </form>
            </div>

            <div className="p-4 border-t border-primary-light/20 dark:border-gray-800 bg-bg-cream/60 dark:bg-gray-800/70 flex gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={closeModal}
                disabled={isLoading}
                className="px-5 py-2.5 bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 text-text-primary dark:text-gray-200 font-semibold rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                form="editSantriForm"
                disabled={isLoading || !formData.namaLengkap}
                className="flex-1 py-2.5 bg-primary text-white font-semibold rounded-xl shadow-xs hover:bg-primary-dark transition-colors disabled:opacity-50 flex justify-center items-center gap-2 text-sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Save size={16} /> Simpan Perubahan
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
