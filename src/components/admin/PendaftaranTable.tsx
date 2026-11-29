"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Filter, FileText, Eye, X } from "lucide-react";
import VerifyButton from "./VerifyButton";

function statusBadge(status: string | null) {
  if (status === "DITERIMA")
    return (
      <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-full">
        Diterima
      </span>
    );
  if (status === "DITOLAK")
    return (
      <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 text-xs font-bold rounded-full">
        Ditolak
      </span>
    );
  return (
    <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-full">
      Menunggu Konfirmasi
    </span>
  );
}

export default function PendaftaranTable({
  pendaftarList,
  gelombangList,
}: {
  pendaftarList: any[];
  gelombangList: any[];
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterGelombang, setFilterGelombang] = useState("");
  const [thumbFailed, setThumbFailed] = useState<Set<string>>(new Set());

  const filteredData = pendaftarList.filter((s) => {
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      s.namaLengkap.toLowerCase().includes(q) ||
      s.noPendaftaran.toLowerCase().includes(q);
    const matchGelombang = filterGelombang ? s.gelombangId === filterGelombang : true;
    return matchSearch && matchGelombang;
  });

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-primary-light/20 dark:border-gray-800 flex flex-col md:flex-row gap-3 justify-between md:items-center bg-bg-cream/50 dark:bg-gray-800/30">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              aria-label="Cari pendaftar berdasarkan nama atau nomor pendaftaran"
              placeholder="Cari nama, No. Daftar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 rounded-lg outline-none focus:border-primary text-sm text-text-primary dark:text-gray-100"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearchTerm("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-text-secondary hover:text-danger rounded"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter size={16} className="text-text-secondary dark:text-gray-400 shrink-0 hidden sm:block" />
            <select
              aria-label="Filter gelombang"
              value={filterGelombang}
              onChange={(e) => setFilterGelombang(e.target.value)}
              className="w-full sm:w-56 px-3 py-2 bg-white dark:bg-gray-900 border border-primary-light/30 dark:border-gray-700 rounded-lg outline-none focus:border-primary text-sm text-text-primary dark:text-gray-100"
            >
              <option value="">Semua Gelombang</option>
              {gelombangList.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.periode.nama} - {g.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs font-medium text-text-secondary dark:text-gray-400 shrink-0">
          Menampilkan <strong className="text-text-primary dark:text-gray-100">{filteredData.length}</strong> dari{" "}
          {pendaftarList.length} pendaftar
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-primary/5 dark:bg-gray-800/70 text-text-primary dark:text-gray-200 text-xs uppercase tracking-wider">
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800 w-12 text-center">No.</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">No. Pendaftaran</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">Nama Lengkap</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">Gelombang</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">Tanggal Daftar</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800">Bukti Pembayaran</th>
              <th className="p-3.5 font-semibold border-b border-primary-light/20 dark:border-gray-800 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-primary-light/10 dark:divide-gray-800">
            {filteredData.length > 0 ? (
              filteredData.map((s, index) => (
                <tr
                  key={s.id}
                  className="hover:bg-bg-cream/80 dark:hover:bg-gray-800/60 transition-colors"
                >
                  <td className="p-3.5 text-center font-medium text-text-secondary dark:text-gray-400">
                    {index + 1}
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <div className="font-mono font-semibold text-primary dark:text-primary-light">
                      {s.noPendaftaran}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-text-primary dark:text-gray-100">{s.namaLengkap}</div>
                    <div className="text-text-secondary dark:text-gray-400 text-xs mt-0.5">{s.noWaSantri}</div>
                  </td>
                  <td className="p-3.5 text-text-secondary dark:text-gray-300">
                    <div className="text-xs">{s.gelombang.periode.nama}</div>
                    <span className="font-medium text-xs border border-primary-light/30 dark:border-gray-700 rounded-md px-2 py-0.5 mt-1 inline-block bg-white dark:bg-gray-800">
                      {s.gelombang.nama}
                    </span>
                  </td>
                  <td className="p-3.5 text-text-secondary dark:text-gray-300 whitespace-nowrap text-xs">
                    {new Date(s.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="p-3.5">
                    {s.fileBuktiPembayaran ? (
                      <div className="flex flex-col items-start gap-1.5">
                        {thumbFailed.has(s.id) ? (
                          <a
                            href={s.fileBuktiPembayaran}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-32 h-20 flex flex-col items-center justify-center gap-1 bg-gray-100 dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 rounded-lg text-text-secondary dark:text-gray-300 hover:ring-2 hover:ring-primary/50 transition-shadow"
                          >
                            <FileText size={18} />
                            <span className="text-xs font-medium">Dokumen (PDF)</span>
                            <span className="text-primary dark:text-primary-light underline text-[11px]">Buka di Drive</span>
                          </a>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/admin/santri/${s.id}/bukti`}
                            alt={`Bukti pembayaran ${s.namaLengkap}`}
                            loading="lazy"
                            className="w-32 max-h-36 object-contain bg-gray-50 dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 rounded-lg"
                            onError={() =>
                              setThumbFailed((prev) => {
                                const next = new Set(prev);
                                next.add(s.id);
                                return next;
                              })
                            }
                          />
                        )}
                        {statusBadge(s.buktiPembayaranStatus)}
                      </div>
                    ) : (
                      <span className="text-text-secondary dark:text-gray-500 text-xs italic">
                        Belum upload bukti
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap justify-center items-center gap-2">
                      <Link
                        href={`/admin/santri/${s.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-gray-800 border border-primary-light/40 dark:border-gray-700 text-primary dark:text-primary-light hover:bg-primary hover:text-white rounded-lg transition-colors text-xs font-semibold whitespace-nowrap"
                      >
                        <Eye size={14} /> Detail
                      </Link>
                      <VerifyButton
                        santriId={s.id}
                        isVerified={s.isVerified}
                        buktiPembayaranStatus={s.buktiPembayaranStatus}
                        hasBuktiPembayaran={!!s.fileBuktiPembayaran}
                      />
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="p-10 text-center text-text-secondary dark:text-gray-400 italic">
                  Tidak ada pendaftar baru yang belum diverifikasi.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
