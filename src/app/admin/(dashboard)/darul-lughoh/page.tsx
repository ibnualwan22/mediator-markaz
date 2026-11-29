import { prisma } from "@/lib/prisma";
import { getSettingDL } from "./actions";
import SpreadsheetDarulLughoh from "@/components/admin/SpreadsheetDarulLughoh";

import { cookies } from "next/headers";

export default async function DarulLughohPage({ searchParams }: { searchParams: Promise<{ q?: string, gelombangId?: string, periodeId?: string }> }) {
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

  const setting = await getSettingDL();

  const santriList = selectedGelombangId ? await prisma.santri.findMany({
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
      darulLughoh: {
        orderBy: [
          { level: 'asc' },
          { percobaan: 'desc' }, // Latest percobaan first
        ]
      }
    },
    orderBy: [
      { nomorUrut: 'asc' },
      { namaLengkap: 'asc' }
    ]
  }) : [];

  return (
    <div className="space-y-4 min-w-0 w-full">
      <div>
        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-primary dark:text-gray-100">Manajemen Dauroh Lughoh</h1>
        <p className="text-sm text-text-secondary dark:text-gray-400 mt-0.5">Atur penempatan level, pembayaran, dan hasil ujian Dauroh Lughoh.</p>
      </div>

      <SpreadsheetDarulLughoh
        santriList={santriList}
        gelombangs={gelombangs}
        periodes={periodes}
        query={query}
        selectedGelombangId={selectedGelombangId}
        selectedPeriodeId={selectedPeriodeId}
        setting={setting}
      />
    </div>
  );
}
