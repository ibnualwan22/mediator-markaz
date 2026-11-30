"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { kirimPesanVerifikasi } from "@/lib/pesanOtomatis";

// Format NIC/NIS: [kode gelombang 2 digit][tanggal lahir DDMMYY][nomor urut 3 digit].
// Sejak 2026-10-21 bagian tengah memakai tanggal LAHIR santri (sebelumnya
// tanggal mendaftar). NIC yang sudah terbit sebelumnya tidak diubah.
// Tanggal lahir dibaca dengan getter UTC: nilai dari form pendaftaran
// tersimpan sebagai tanggal kalender (tengah malam UTC), jadi getter UTC
// mengembalikan tanggal yang benar di zona waktu server mana pun.
function nisBagianTanggalLahir(tanggalLahir: Date | null): string | null {
  if (!tanggalLahir) return null;
  const dd = String(tanggalLahir.getUTCDate()).padStart(2, '0');
  const mm = String(tanggalLahir.getUTCMonth() + 1).padStart(2, '0');
  const yy = String(tanggalLahir.getUTCFullYear()).slice(-2);
  return `${dd}${mm}${yy}`;
}

export async function verifySantri(santriId: string) {
  const santri = await prisma.santri.findUnique({
    where: { id: santriId },
    include: { gelombang: true }
  });

  if (!santri || santri.isVerified) {
    return { success: false, error: "Santri tidak ditemukan atau sudah terverifikasi." };
  }

  // 1. Dapatkan angka gelombang (ekstrak dari nama gelombang)
  const gelombangMatch = santri.gelombang.nama.match(/\d+/);
  const gelombangNum = gelombangMatch ? parseInt(gelombangMatch[0]) : 1;
  const kodeGelombang = String(gelombangNum).padStart(2, '0');

  // 2. Dapatkan DDMMYY dari tanggal LAHIR santri (format NIC saat ini).
  // Tanpa tanggal lahir, NIC tidak bisa diterbitkan.
  const bagianTanggalLahir = nisBagianTanggalLahir(santri.tanggalLahir);
  if (!bagianTanggalLahir) {
    return { success: false, error: "Tanggal lahir santri belum terisi. Lengkapi tanggal lahir terlebih dahulu — NIC memakai tanggal lahir santri." };
  }

  // 3. Dapatkan nomor urut santri dalam gelombang ini saja
  const latestVerifiedCount = await prisma.santri.count({
    where: {
      isVerified: true,
      gelombangId: santri.gelombangId
    }
  });
  const nomorUrut = String(latestVerifiedCount + 1).padStart(3, '0');

  // Gabungkan format: [Gelombang(2)][Tanggal(6)][Urutan(3)]
  const generatedNis = `${kodeGelombang}${bagianTanggalLahir}${nomorUrut}`;

  // Resolve default paket — samakan urutan resolusi dengan
  // resolveBiayaPendaftaran (src/lib/biayaPendaftaran.ts):
  // 1) default milik periode gelombang santri, 2) default global,
  // 3) paket pertama. Tanpa batasan periode, santri 2026/2027 bisa
  // nyangkut di paket 2025/2026 karena kedua "Paket Reguler" sama-sama
  // isDefault=true (temuan 30 Nov 2026: 34 santri kena).
  let paket = await prisma.paketPembayaran.findFirst({
    where: { periodeId: santri.gelombang.periodeId, isDefault: true },
    include: {
      tahapPaket: {
        include: { poinTahap: true }
      }
    }
  });

  if (!paket) {
    paket = await prisma.paketPembayaran.findFirst({
      where: { isDefault: true },
      include: {
        tahapPaket: {
          include: { poinTahap: true }
        }
      }
    });
  }

  if (!paket) {
    paket = await prisma.paketPembayaran.findFirst({
      include: {
        tahapPaket: {
          include: { poinTahap: true }
        }
      }
    });
  }

  const isAgama = santri.riwayatAkademik === 'MA' || santri.riwayatAkademik === 'IJAZAH_PESANTREN';

  // Build pembayaran records if paket exists
  const pembayaranRecords: any[] = [];
  if (paket) {
    for (let t = 0; t < paket.tahapPaket.length; t++) {
      const tahap = paket.tahapPaket[t];
      for (let p = 0; p < tahap.poinTahap.length; p++) {
        const poin = tahap.poinTahap[p];
        const nominalActive = (tahap.isIjazahBased && isAgama && poin.nominalIjazah !== null) ? poin.nominalIjazah : poin.nominal;
        
        // Auto-pay Tahap 1 Poin 1 (Booking Rp 1.000.000) — HANYA bila bukti
        // transfernya sudah DITERIMA admin. Bila bukti masih menunggu /
        // ditolak (atau belum ada), tagihan booking dibuat BELUM lunas dan
        // menunggu konfirmasi di halaman Pembayaran.
        let nominalDibayar = 0;
        let isLunas = nominalActive === 0 && !poin.isBebas;

        if (t === 0 && p === 0 && santri.buktiPembayaranStatus === "DITERIMA") {
          nominalDibayar = nominalActive;
          isLunas = true; // Full bayar booking
        }

        pembayaranRecords.push({
          santriId,
          poinTahapId: poin.id,
          nominalHarus: nominalActive,
          nominalDibayar: nominalDibayar,
          isLunas: isLunas
        });
      }
    }
  }

  await prisma.santri.update({
    where: { id: santriId },
    data: {
      isVerified: true,
      nis: generatedNis,
      nomorUrut: nomorUrut,
      paketPembayaranId: paket?.id || null
    }
  });

  if (pembayaranRecords.length > 0) {
    await prisma.pembayaranSantri.createMany({
      data: pembayaranRecords
    });
  }

  revalidatePath(`/admin/santri/${santriId}`);
  revalidatePath("/admin/santri");
  revalidatePath("/admin/pembayaran");

  
  // Pesan otomatis WA (kegagalan kirim tidak menggagalkan verifikasi).
  // Tahap 1 auto-lunas hanya bila baris tagihan paket berhasil dibuat.
  try {
    await kirimPesanVerifikasi(
      {
        namaLengkap: santri.namaLengkap,
        noPendaftaran: santri.noPendaftaran,
        noWaSantri: santri.noWaSantri,
      },
      generatedNis,
      pembayaranRecords.length > 0
    );
  } catch (e) {
    console.warn("Pesan otomatis verifikasi gagal:", e);
  }

  return { success: true, nis: generatedNis };
}

export async function deleteSantri(santriId: string) {
  try {
    await prisma.santri.delete({
      where: { id: santriId }
    });
    revalidatePath("/admin/santri");
    revalidatePath("/admin/pembayaran");
    return { success: true };
  } catch (error: any) {
    console.error("Delete Santri Error:", error);
    return { success: false, error: "Gagal menghapus santri. Silakan coba lagi." };
  }
}

export async function updateSantriData(santriId: string, data: any) {
  try {
    const parseDate = (dString: any) => dString ? new Date(dString) : null;
    
    await prisma.santri.update({
      where: { id: santriId },
      data: {
        namaLengkap: data.namaLengkap,
        namaArab: data.namaArab,
        email: data.email,
        asalProvinsi: data.asalProvinsi,
        noWaSantri: data.noWaSantri,
        namaWali: data.namaWali,
        noWaWali: data.noWaWali,
        gender: data.gender,
        nomorPaspor: data.nomorPaspor,
        tanggalPembuatanPaspor: parseDate(data.tanggalPembuatanPaspor),
        tanggalKadaluarsaPaspor: parseDate(data.tanggalKadaluarsaPaspor),
        nis: data.nis,
        nomorUrut: data.nomorUrut,
        jurusan: data.jurusan || null,
      }
    });

    revalidatePath(`/admin/santri/${santriId}`);
    revalidatePath("/admin/santri");
    
    return { success: true };
  } catch (error: any) {
    console.error("Update Santri Error:", error);
    return { success: false, error: "Gagal menyimpan perubahan data santri." };
  }
}

export async function withdrawSantri(santriId: string, note: string) {
  try {
    await prisma.santri.update({
      where: { id: santriId },
      data: {
        isWithdrawn: true,
        withdrawnAt: new Date(),
        withdrawnNote: note,
      }
    });
    revalidatePath("/admin/santri");
    revalidatePath(`/admin/santri/${santriId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/admin/pemberkasan");
    return { success: true };
  } catch (error: any) {
    console.error("Withdraw Santri Error:", error);
    return { success: false, error: "Gagal merubah status santri." };
  }
}

export async function reactivateSantri(santriId: string) {
  try {
    await prisma.santri.update({
      where: { id: santriId },
      data: {
        isWithdrawn: false,
        withdrawnAt: null,
        withdrawnNote: null,
      }
    });
    revalidatePath("/admin/santri");
    revalidatePath(`/admin/santri/${santriId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/admin/pemberkasan");
    revalidatePath("/admin/darul-lughoh");
    revalidatePath("/admin/progres");
    return { success: true };
  } catch (error: any) {
    console.error("Reactivate Santri Error:", error);
    return { success: false, error: "Gagal mengaktifkan kembali santri." };
  }
}

export async function transferSantriToGelombang(santriId: string, targetGelombangId: string) {
  try {
    const santri = await prisma.santri.findUnique({
      where: { id: santriId },
      include: {
        pembayaranSantri: { include: { poinTahap: true } },
        paketPembayaran: true
      }
    });

    if (!santri) throw new Error("Santri tidak ditemukan");

    // Generate new NIS for the target gelombang
    const targetGelombang = await prisma.gelombang.findUnique({
      where: { id: targetGelombangId }
    });
    if (!targetGelombang) throw new Error("Gelombang tujuan tidak ditemukan");

    let newNis = santri.nis;
    const gelombangMatch = targetGelombang.nama.match(/\d+/);
    const kodeGelombang = String(gelombangMatch ? parseInt(gelombangMatch[0]) : 1).padStart(2, '0');
    
    // NIC baru mengikuti format saat ini: bagian tengah = tanggal LAHIR.
    const bagianTanggalLahir = nisBagianTanggalLahir(santri.tanggalLahir);
    if (!bagianTanggalLahir) {
      throw new Error("Tanggal lahir santri belum terisi. Lengkapi tanggal lahir terlebih dahulu — NIC memakai tanggal lahir santri.");
    }
    
    const latestVerifiedCount = await prisma.santri.count({
      where: { isVerified: true, gelombangId: targetGelombangId }
    });
    const nomorUrut = String(latestVerifiedCount + 1).padStart(3, '0');
    newNis = `${kodeGelombang}${bagianTanggalLahir}${nomorUrut}`;

    // Determine target Paket Pembayaran (match by name or use default)
    let targetPaketId = santri.paketPembayaranId;
    if (santri.paketPembayaran && targetGelombang.periodeId !== santri.paketPembayaran.periodeId) {
      const matchingPaket = await prisma.paketPembayaran.findFirst({
        where: { periodeId: targetGelombang.periodeId, nama: santri.paketPembayaran.nama }
      });
      if (matchingPaket) {
        targetPaketId = matchingPaket.id;
      } else {
        const defaultPaket = await prisma.paketPembayaran.findFirst({
          where: { periodeId: targetGelombang.periodeId, isDefault: true }
        });
        if (defaultPaket) targetPaketId = defaultPaket.id;
      }
    }

    let totalPaid = 0;
    let newPembayaranRecords: any[] = [];
    let deleteOld = false;

    // Check if period/paket is changing
    if (targetPaketId && targetPaketId !== santri.paketPembayaranId) {
      deleteOld = true;
      // Sum all previously paid Tahap
      totalPaid = santri.pembayaranSantri.reduce((sum, p) => sum + p.nominalDibayar, 0);

      // Fetch the new paket structure
      const targetPaket = await prisma.paketPembayaran.findUnique({
        where: { id: targetPaketId },
        include: {
          tahapPaket: {
            orderBy: { urutan: 'asc' },
            include: {
              poinTahap: { orderBy: { urutan: 'asc' } }
            }
          }
        }
      });

      if (targetPaket) {
        const isAgama = santri.riwayatAkademik === 'MA' || santri.riwayatAkademik === 'IJAZAH_PESANTREN';
        let remainingBalance = totalPaid;

        for (const tahap of targetPaket.tahapPaket) {
          for (const poin of tahap.poinTahap) {
            const nominalHarus = (tahap.isIjazahBased && isAgama && poin.nominalIjazah !== null) ? poin.nominalIjazah : poin.nominal;
            const toPay = Math.min(remainingBalance, nominalHarus);
            remainingBalance -= toPay;

            let isLunas = toPay >= nominalHarus && nominalHarus > 0;
            if (nominalHarus === 0 && !poin.isBebas) isLunas = true; // Auto-lunas if it is genuinely free

            newPembayaranRecords.push({
              santriId,
              poinTahapId: poin.id,
              nominalHarus,
              nominalDibayar: toPay,
              isLunas
            });
          }
        }
      }
    }

    // Wrap in transaction for safety
    await prisma.$transaction(async (tx) => {
      // 1. If paket changed, migrate payments
      if (deleteOld) {
        await tx.pembayaranSantri.deleteMany({
          where: { santriId }
        });
        if (newPembayaranRecords.length > 0) {
          await tx.pembayaranSantri.createMany({
            data: newPembayaranRecords
          });
        }
      }

      // 2. Update santri gelombang and paket and NIS
      await tx.santri.update({
        where: { id: santriId },
        data: {
          gelombangId: targetGelombangId,
          paketPembayaranId: targetPaketId,
          nis: newNis,
          isWithdrawn: false,
          withdrawnAt: null,
          withdrawnNote: null,
        }
      });
    });

    revalidatePath("/admin/santri");
    revalidatePath(`/admin/santri/${santriId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/admin/pemberkasan");
    
    return { success: true };
  } catch (error: any) {
    console.error("Transfer Gelombang Error:", error);
    return { success: false, error: error?.message?.includes("Tanggal lahir") ? error.message : "Gagal memindahkan santri." };
  }
}
