import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Settings } from "lucide-react";
import SpreadsheetPemberkasan from "@/components/admin/SpreadsheetPemberkasan";

import { cookies } from "next/headers";

export default async function AdminPemberkasanPage({ searchParams }: { searchParams: Promise<{ q?: string, gelombangId?: string, periodeId?: string }> }) {
  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams.q || "";
  const filterPeriodeId = resolvedSearchParams.periodeId || "";
  const filterGelombangId = resolvedSearchParams.gelombangId || "";

  const cookieStore = await cookies();
  const cookiePeriodeId = cookieStore.get('admin_active_periode')?.value;

  const periodes = await prisma.periode.findMany({ orderBy: { tahunDibuka: 'desc' } });
  const activePeriode = periodes.find(p => p.isActive) || periodes[0];
  
  const storedPeriode = cookiePeriodeId ? periodes.find(p => p.id === cookiePeriodeId) : null;
  const defaultPeriodeId = storedPeriode ? storedPeriode.id : (activePeriode ? activePeriode.id : "");
  
  const selectedPeriodeId = filterPeriodeId || defaultPeriodeId;
  
  const gelombangs = selectedPeriodeId ? await prisma.gelombang.findMany({
    where: { periodeId: selectedPeriodeId },
    orderBy: { nama: 'asc' }
  }) : [];

  const selectedGelombangId = filterGelombangId || (gelombangs.length > 0 ? gelombangs[0].id : "all");

  // Master Items
  const items = await prisma.itemPemberkasan.findMany({
    where: selectedPeriodeId ? { periodeId: selectedPeriodeId } : {},
    orderBy: [
      { kategori: 'asc' },
      { urutan: 'asc' }
    ]
  });

  let santriList = selectedGelombangId ? await prisma.santri.findMany({
    where: {
      isVerified: true,
      isWithdrawn: false,
      gelombangId: selectedGelombangId === "all" ? undefined : selectedGelombangId,
      gelombang: selectedGelombangId === "all" ? { periodeId: selectedPeriodeId } : undefined,
      OR: [
        { namaLengkap: { contains: query, mode: 'insensitive' } },
        { nis: { contains: query, mode: 'insensitive' } }
      ]
    },
    include: {
      pemberkasan: true,
      gelombang: {
        include: { periode: true }
      }
    }
  }) : [];

  // Auto-sync missing PemberkasanSantri records without requiring manual action.
  // createMany memakai skipDuplicates supaya dua render yang berkejaran
  // tidak gagal unique violation (@@unique santriId+itemPemberkasanId) —
  // gagalnya itu sebelumnya muncul sebagai React error #441 saat render
  // ulang halaman setelah hapus dokumen.
  if (items.length > 0 && santriList.length > 0) {
    const bulkInsertData: any[] = [];
    santriList.forEach(santri => {
      const existingItemIds = new Set(santri.pemberkasan.map(p => p.itemPemberkasanId));
      items.forEach(item => {
        if (!existingItemIds.has(item.id)) {
          bulkInsertData.push({ santriId: santri.id, itemPemberkasanId: item.id, sudahDikumpulkan: false });
        }
      });
    });

    if (bulkInsertData.length > 0) {
      await prisma.pemberkasanSantri.createMany({
        data: bulkInsertData,
        skipDuplicates: true,
      });
      // Ambil ulang supaya record yang baru dibuat tampil dengan ID asli
      // dari DB — klien tidak boleh menerima ID yang tidak ada di database.
      santriList = await prisma.santri.findMany({
        where: {
          isVerified: true,
          isWithdrawn: false,
          gelombangId: selectedGelombangId === "all" ? undefined : selectedGelombangId,
          gelombang: selectedGelombangId === "all" ? { periodeId: selectedPeriodeId } : undefined,
          OR: [
            { namaLengkap: { contains: query, mode: 'insensitive' } },
            { nis: { contains: query, mode: 'insensitive' } }
          ]
        },
        include: {
          pemberkasan: true,
          gelombang: {
            include: { periode: true }
          }
        }
      });
    }
  }

  if (santriList.length > 0) {
    santriList.sort((a, b) => {
      const getNo = (s: any) => s.nomorUrut ? parseInt(s.nomorUrut) || 9999 : (s.nis ? parseInt(s.nis.slice(-3)) || 9999 : 9999);
      return getNo(a) - getNo(b);
    });
  }

  return (
    <div className="space-y-4 min-w-0 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-primary dark:text-gray-100">Spreadsheet Pemberkasan</h1>
          <p className="text-sm text-text-secondary dark:text-gray-400 mt-0.5">Lacak kelengkapan berkas pendaftaran camaba secara horizontal.</p>
        </div>
        <Link 
          href={`/admin/pemberkasan/master${selectedPeriodeId ? `?periodeId=${selectedPeriodeId}` : ''}`} 
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-xl text-sm font-semibold hover:bg-black dark:hover:bg-white transition-colors shadow-xs self-start sm:self-auto whitespace-nowrap"
        >
          <Settings size={16} /> Master Item Berkas
        </Link>
      </div>

      <SpreadsheetPemberkasan 
        santriList={santriList}
        items={items}
        gelombangs={gelombangs}
        periodes={periodes}
        query={query}
        selectedGelombangId={selectedGelombangId}
        selectedPeriodeId={selectedPeriodeId}
      />
    </div>
  );
}
