import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { kirimPesanPendaftaran } from "@/lib/pesanOtomatis";

// Rate limit sederhana: maks 5 pendaftaran per IP per 10 menit.
// (In-memory; cukup untuk pola traffic form publik di Vercel serverless.)
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const rateLimitMap = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const attempts = (rateLimitMap.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (attempts.length >= RATE_LIMIT_MAX) {
    rateLimitMap.set(ip, attempts);
    return true;
  }
  attempts.push(now);
  rateLimitMap.set(ip, attempts);
  // Bersihkan entri kadaluarsa agar map tidak membesar tanpa batas.
  if (rateLimitMap.size > 10000) {
    for (const [key, val] of rateLimitMap) {
      if (val.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) rateLimitMap.delete(key);
    }
  }
  return false;
}

export async function POST(req: Request) {
  try {
    // Rate limiting per IP.
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Silakan coba lagi dalam beberapa menit." },
        { status: 429 }
      );
    }

    const body = await req.json();

    // Field dokumen hanya boleh berisi link Google Drive hasil upload
    // lewat form (upload-drive). Tanpa validasi ini, siapa pun bisa
    // menitipkan URL sembarang (mis. situs phishing) yang kemudian
    // di-redirect oleh proxy foto admin. Nilai kosong = belum upload.
    const DOKUMEN_FIELDS = [
      "fileAkteLahir",
      "fileKtp",
      "fileKK",
      "filePasFoto",
      "fileIjazah",
      "fileTranskrip",
      "filePaspor",
      "fileBuktiPembayaran",
    ];
    const isDriveUrl = (v: unknown): boolean => {
      if (typeof v !== "string" || v.trim() === "") return true;
      try {
        const u = new URL(v);
        if (u.protocol !== "https:") return false;
        if (u.hostname === "drive.google.com") {
          return (
            /\/d\/[a-zA-Z0-9_-]+/.test(u.pathname) ||
            /[?&]id=[a-zA-Z0-9_-]+/.test(u.search)
          );
        }
        if (u.hostname === "drive.usercontent.google.com") return true;
        return false;
      } catch {
        return false;
      }
    };
    for (const f of DOKUMEN_FIELDS) {
      if (!isDriveUrl(body[f])) {
        return NextResponse.json(
          { error: `Link dokumen ${f} tidak valid. Silakan unggah ulang lewat form.` },
          { status: 400 }
        );
      }
    }

    // Dokumen wajib: Pas Foto dan Akte Lahir harus diunggah.
    // (Dulu penegak server-side-nya hanya constraint NOT NULL di DB,
    // yang sudah dilonggarkan supaya admin bisa menghapus file yang
    // salah upload. Validasi ini memastikan pendaftaran baru tetap
    // tidak bisa lolos tanpa kedua dokumen ini, walau API dipanggil
    // langsung tanpa lewat form.)
    const DOKUMEN_WAJIB: { field: string; label: string }[] = [
      { field: "fileAkteLahir", label: "Akte Lahir" },
      { field: "filePasFoto", label: "Pas Foto" },
    ];
    for (const { field, label } of DOKUMEN_WAJIB) {
      const v = body[field];
      if (typeof v !== "string" || v.trim() === "") {
        return NextResponse.json(
          { error: `${label} wajib diunggah. Silakan unggah ${label} terlebih dahulu.` },
          { status: 400 }
        );
      }
    }

    // Normalisasi nomor WA ke format 628xxx (untuk otomatisasi).
    // Terima 08xxx, 628xxx, +628xxx, dengan/tanpa spasi & strip.
    const normalizePhone = (phone: any): string => {
      const digits = String(phone || "").replace(/\D/g, "");
      if (digits.startsWith("08")) return "62" + digits.slice(1);
      if (digits.startsWith("8")) return "62" + digits;
      return digits;
    };

    // Check if the applicant selected a Gelombang
    if (!body.gelombangId) {
      return NextResponse.json({ error: "Silakan pilih gelombang pendaftaran terlebih dahulu." }, { status: 400 });
    }

    // Find requested Gelombang
    const activeGelombang = await prisma.gelombang.findFirst({
      where: { id: body.gelombangId, isActive: true },
      include: { periode: true }
    });

    if (!activeGelombang) {
      return NextResponse.json({ error: "Gelombang tidak valid atau saat ini sedang ditutup." }, { status: 400 });
    }

    const santriData = {
      gelombangId: activeGelombang.id,

      namaLengkap: body.namaLengkap,
      namaArab: body.namaArab,
      tempatLahir: body.tempatLahir || null,
      tanggalLahir: body.tanggalLahir ? new Date(body.tanggalLahir) : null,
      asalProvinsi: body.asalProvinsi,
      noWaSantri: normalizePhone(body.noWaSantri),
      gender: body.gender,
      email: body.email,
      namaWali: body.namaWali,
      noWaWali: normalizePhone(body.noWaWali),

      fileAkteLahir: body.fileAkteLahir,
      fileKtp: body.fileKtp || null,
      fileKK: body.fileKK || null,
      filePasFoto: body.filePasFoto,

      riwayatAkademik: body.riwayatAkademik,
      riwayatAkademikLainnya: body.riwayatAkademikLainnya,
      tahunKelulusan: body.tahunKelulusan,
      fileIjazah: body.fileIjazah || null,
      fileTranskrip: body.fileTranskrip || null,

      // Bukti transfer booking (wajib di Step 4). File bukti disimpan
      // sebagai referensi; tidak ada lagi status verifikasi bukti.
      // Verifikasi hanya ada satu (isVerified di halaman Pendaftaran
      // Camaba). Tagihan booking dicatat lunas lewat halaman Pembayaran.
      fileBuktiPembayaran: body.fileBuktiPembayaran || null,

      nomorPaspor: body.nomorPaspor || null,
      kantorPenerbitPaspor: body.kantorPenerbitPaspor || null,
      tanggalPembuatanPaspor: body.tanggalPembuatanPaspor ? new Date(body.tanggalPembuatanPaspor) : null,
      tanggalKadaluarsaPaspor: body.tanggalKadaluarsaPaspor ? new Date(body.tanggalKadaluarsaPaspor) : null,
      filePaspor: body.filePaspor || null,

      setujuInvestasi: body.setujuInvestasi,
    };

    // Generate No Pendaftaran: MA-[Tahun]-XXXX dengan retry anti-duplikat.
    // Nomor dihitung dari nomor TERBESAR yang sudah ada (+1), bukan dari count,
    // karena count bisa menabrak nomor yang sudah ada bila ada data yang dihapus.
    // Tiap retry menaikkan nomor (+attempt) sehingga tidak pernah mencoba nomor
    // yang sama dua kali.
    const currentYear = new Date().getFullYear();
    const MAX_RETRY = 5;
    let santri: any = null;
    let noPendaftaran = "";
    let lastError: any = null;

    const lastSantri = await prisma.santri.findFirst({
      where: {
        noPendaftaran: { startsWith: `MA-${currentYear}-` }
      },
      orderBy: { noPendaftaran: "desc" },
      select: { noPendaftaran: true }
    });
    const baseNum = lastSantri
      ? parseInt(lastSantri.noPendaftaran.split("-")[2], 10) || 0
      : 0;

    for (let attempt = 0; attempt < MAX_RETRY; attempt++) {
      const nextNum = baseNum + 1 + attempt;
      const paddingCount = String(nextNum).padStart(4, '0');
      noPendaftaran = `MA-${currentYear}-${paddingCount}`;

      try {
        santri = await prisma.santri.create({
          data: {
            noPendaftaran,
            ...santriData,
          }
        });
        lastError = null;
        break;
      } catch (err: any) {
        // Retry hanya untuk duplikat noPendaftaran; error lain langsung dilempar.
        const target = JSON.stringify(err?.meta?.target ?? "");
        if (err?.code === "P2002" && target.includes("noPendaftaran")) {
          lastError = err;
          continue;
        }
        throw err;
      }
    }

    if (!santri) {
      console.error("Pendaftaran Error: gagal membuat noPendaftaran unik setelah retry", lastError);
      return NextResponse.json({
        error: "Gagal membuat nomor pendaftaran. Silakan coba lagi."
      }, { status: 500 });
    }

    // Generation of Tahap 1 pembayaran is now handled by PembayaranSantri system during verification.

    // Pesan otomatis WA (kegagalan kirim tidak menggagalkan pendaftaran).
    try {
      await kirimPesanPendaftaran({
        namaLengkap: santri.namaLengkap,
        noPendaftaran: santri.noPendaftaran,
        noWaSantri: santri.noWaSantri,
      });
    } catch (e) {
      console.warn("Pesan otomatis pendaftaran gagal:", e);
    }

    return NextResponse.json({ success: true, id: santri.id, noPendaftaran });
  } catch (error: any) {
    console.error("Pendaftaran Error:", error);
    // Detail error internal tidak dikirim ke klien.
    return NextResponse.json({
      error: "Terjadi kesalahan sistem saat menyimpan data."
    }, { status: 500 });
  }
}
