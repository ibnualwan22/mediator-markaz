"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { deleteFileFromDrive } from "@/lib/googleDrive";

export async function createItemPemberkasan(data: { nama: string; tipe: string; isWajib: boolean; urutan: number; periodeId?: string }) {
  let periodeId = data.periodeId;
  if (!periodeId) {
    const activePeriode = await prisma.periode.findFirst({ where: { isActive: true } });
    periodeId = activePeriode ? activePeriode.id : (await prisma.periode.findFirst())?.id || "default";
  }

  await prisma.itemPemberkasan.create({
    data: {
      nama: data.nama,
      periodeId,
      kategori: data.tipe === 'INDO' ? 'INDONESIA' : 'MESIR',
      isActive: data.isWajib, // Using isActive to store isWajib logic for now
      urutan: data.urutan
    }
  });
  revalidatePath("/admin/pemberkasan/master");
}

export async function updateItemPemberkasan(id: string, data: { nama: string; urutan: number; isWajib: boolean }) {
  await prisma.itemPemberkasan.update({
    where: { id },
    data: {
      nama: data.nama,
      urutan: data.urutan,
      isActive: data.isWajib,
    }
  });
  revalidatePath("/admin/pemberkasan/master");
}

export async function deleteItemPemberkasan(id: string) {
  await prisma.itemPemberkasan.delete({ where: { id } });
  revalidatePath("/admin/pemberkasan/master");
}

export async function duplicateItemPemberkasanFromPeriode(sourcePeriodeId: string, targetPeriodeId: string) {
  try {
    const sourceItems = await prisma.itemPemberkasan.findMany({
      where: { periodeId: sourcePeriodeId },
      orderBy: { urutan: 'asc' }
    });

    if (sourceItems.length === 0) {
      return { success: false, error: 'Tidak ada item berkas di periode sumber.' };
    }

    await prisma.$transaction(async (tx) => {
      for (const item of sourceItems) {
        await tx.itemPemberkasan.create({
          data: {
            periodeId: targetPeriodeId,
            nama: item.nama,
            kategori: item.kategori,
            urutan: item.urutan,
            isActive: item.isActive,
          }
        });
      }
    });

    revalidatePath("/admin/pemberkasan/master");
    return { success: true };
  } catch (err) {
    console.error("Duplicate Error:", err);
    return { success: false, error: "Terjadi kesalahan saat menduplikasi item berkas." };
  }
}

export async function initSantriPemberkasan(santriId: string) {
  // Get all master items
  const items = await prisma.itemPemberkasan.findMany();
  
  // Get existing
  const existing = await prisma.pemberkasanSantri.findMany({
    where: { santriId }
  });
  
  const existingItemIds = existing.map(e => e.itemPemberkasanId);

  const missingItems = items.filter(i => !existingItemIds.includes(i.id));

  if (missingItems.length > 0) {
    await prisma.pemberkasanSantri.createMany({
      data: missingItems.map(i => ({
        santriId,
        itemPemberkasanId: i.id,
        sudahDikumpulkan: false
      }))
    });
  }

  revalidatePath(`/admin/pemberkasan/${santriId}`);
}

export async function updateStatusPemberkasan(id: string, status: string, catatan?: string) {
  const sudahDikumpulkan = status === "SELESAI";
  await prisma.pemberkasanSantri.update({
    where: { id },
    data: { 
      sudahDikumpulkan,
      ...(catatan !== undefined ? { catatan } : {}) 
    }
  });
  revalidatePath(`/admin/pemberkasan`);
}

export async function updateFileUrl(id: string, fileUrl: string | null) {
  if (fileUrl === null) {
    const record = await prisma.pemberkasanSantri.findUnique({ where: { id } });
    if (!record) {
      // Record sudah tidak ada — anggap sudah terhapus, jangan throw.
      revalidatePath(`/admin/pemberkasan`);
      return;
    }
    if (record.fileUrl) {
       const match = record.fileUrl.match(/\/d\/([a-zA-Z0-9_-]+)\//);
       if (match) {
           await deleteFileFromDrive(match[1]).catch(e => console.error("Drive delete error", e));
       }
    }
  }

  await prisma.pemberkasanSantri.update({
    where: { id },
    data: { fileUrl }
  });
  revalidatePath(`/admin/pemberkasan`);
}

export async function toggleCheckboxPemberkasan(id: string, sudahDikumpulkan: boolean) {
  await prisma.pemberkasanSantri.update({
    where: { id },
    data: { sudahDikumpulkan }
  });
  revalidatePath(`/admin/pemberkasan`);
}

// Dokumen form pendaftaran (field di tabel Santri, bukan PemberkasanSantri).
// Dipakai spreadsheet admin agar admin bisa mengupload/melengkapi dokumen
// form untuk santri hasil impor (yang tidak lewat form pendaftaran) maupun
// santri yang dokumennya masih kosong. Field dibatasi ke 7 dokumen form.
const DOKUMEN_FORM_FIELDS = [
  "fileAkteLahir",
  "fileKK",
  "fileKtp",
  "filePasFoto",
  "fileIjazah",
  "fileTranskrip",
  "filePaspor",
] as const;

export async function updateSantriDokumenForm(
  santriId: string,
  field: string,
  fileUrl: string | null
) {
  if (!(DOKUMEN_FORM_FIELDS as readonly string[]).includes(field)) {
    return { success: false, error: "Field dokumen tidak dikenal." };
  }
  if (fileUrl === null) {
    const santri = await prisma.santri.findUnique({ where: { id: santriId } });
    if (!santri) {
      // Santri sudah tidak ada — anggap sudah terhapus.
      revalidatePath("/admin/pemberkasan");
      return { success: true };
    }
    const oldUrl = (santri as any)?.[field] as string | null | undefined;
    if (oldUrl) {
      const match = oldUrl.match(/\/d\/([a-zA-Z0-9_-]+)\//);
      if (match) {
        await deleteFileFromDrive(match[1]).catch(e => console.error("Drive delete error", e));
      }
    }
  }
  await prisma.santri.update({
    where: { id: santriId },
    data: { [field]: fileUrl } as any,
  });
  revalidatePath("/admin/pemberkasan");
  return { success: true };
}

export async function bulkToggleCheckboxPemberkasan(ids: string[], sudahDikumpulkan: boolean) {
  await prisma.pemberkasanSantri.updateMany({
    where: { id: { in: ids } },
    data: { sudahDikumpulkan }
  });
  revalidatePath(`/admin/pemberkasan`);
}
