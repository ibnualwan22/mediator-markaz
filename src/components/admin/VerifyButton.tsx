"use client";

import { useState } from "react";
import { verifySantri } from "@/app/admin/(dashboard)/santri/actions";
import { CheckCircle2, Loader2 } from "lucide-react";
import Swal from "sweetalert2";

export default function VerifyButton({
  santriId,
  isVerified,
  buktiPembayaranStatus,
  hasBuktiPembayaran,
}: {
  santriId: string;
  isVerified: boolean;
  buktiPembayaranStatus?: string | null;
  hasBuktiPembayaran?: boolean;
}) {
  const [isLoading, setIsLoading] = useState(false);

  if (isVerified) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-success/10 text-success rounded-lg font-semibold text-xs whitespace-nowrap">
        <CheckCircle2 size={15} />
        Telah Terverifikasi
      </div>
    );
  }

  const handleVerify = async () => {
    let alertText = "Tindakan ini akan membuat NIC baru untuk camaba ini.";
    if (hasBuktiPembayaran === false) {
      alertText =
        "Camaba ini belum mengunggah bukti pembayaran. Verifikasi tetap membuat NIC baru, tetapi tagihan booking Tahap 1 tidak akan ditandai lunas. Lanjutkan verifikasi?";
    } else if (buktiPembayaranStatus === "DITOLAK") {
      alertText =
        "Bukti pembayaran camaba ini DITOLAK. Verifikasi tetap membuat NIC baru, tetapi tagihan booking Tahap 1 tidak akan ditandai lunas. Lanjutkan verifikasi?";
    } else if (buktiPembayaranStatus && buktiPembayaranStatus !== "DITERIMA") {
      alertText =
        "Bukti pembayaran camaba ini masih menunggu konfirmasi. Verifikasi tetap membuat NIC baru, tetapi tagihan booking Tahap 1 tidak akan ditandai lunas sampai bukti dikonfirmasi di halaman Pembayaran. Lanjutkan verifikasi?";
    }

    const confirmRes = await Swal.fire({
      title: "Verifikasi Camaba?",
      text: alertText,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#4A7C59",
      cancelButtonColor: "#A63D40",
      confirmButtonText: "Ya, Verifikasi!",
      cancelButtonText: "Batal",
    });

    if (!confirmRes.isConfirmed) return;

    setIsLoading(true);
    try {
      const res = await verifySantri(santriId);
      if (!res.success) {
        Swal.fire("Gagal!", res.error, "error");
      } else {
        Swal.fire({
          title: "Berhasil!",
          text: "Camaba telah diverifikasi dan NIC dibuat.",
          icon: "success",
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch {
      Swal.fire("Error!", "Terjadi kesalahan sistem saat verifikasi.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleVerify}
      disabled={isLoading}
      aria-busy={isLoading}
      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-success text-white rounded-lg font-semibold shadow-xs hover:bg-success-dark transition-colors disabled:opacity-60 text-xs whitespace-nowrap"
    >
      {isLoading ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
      {isLoading ? "Memproses..." : "Verifikasi & Buat NIC"}
    </button>
  );
}
