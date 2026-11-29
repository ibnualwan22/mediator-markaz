import { prisma } from "@/lib/prisma";
import MasterProgresManager from "@/components/admin/MasterProgresManager";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MasterProgresPage({ searchParams }: { searchParams: Promise<{ periodeId?: string }> }) {
  const resolvedSearchParams = await searchParams;
  const filterPeriodeId = resolvedSearchParams.periodeId || "";

  const periodes = await prisma.periode.findMany({ orderBy: { tahunDibuka: 'desc' } });
  const activePeriode = periodes.find(p => p.isActive) || periodes[0];
  const selectedPeriodeId = filterPeriodeId || (activePeriode ? activePeriode.id : "");

  const tahaps = await prisma.tahapProgres.findMany({
    where: selectedPeriodeId ? { periodeId: selectedPeriodeId } : {},
    orderBy: { urutan: 'asc' }
  });

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      <div className="flex items-start gap-3">
        <Link
          href={`/admin/progres${selectedPeriodeId ? `?periodeId=${selectedPeriodeId}` : ''}`}
          aria-label="Kembali ke Manajemen Progres Studi"
          className="p-2 border border-primary-light/40 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 hover:bg-bg-cream dark:hover:bg-gray-800 transition-colors mt-0.5 shadow-xs shrink-0"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-primary dark:text-gray-100">Master Tahap Progres</h1>
          <p className="text-sm text-text-secondary dark:text-gray-400 mt-0.5">Konfigurasi urutan langkah-langkah besar untuk seluruh camaba.</p>
        </div>
      </div>

      <MasterProgresManager tahaps={tahaps} selectedPeriodeId={selectedPeriodeId} periodes={periodes} />
    </div>
  );
}
