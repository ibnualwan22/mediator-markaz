import { prisma } from "@/lib/prisma";
import DashboardCharts from "@/components/admin/DashboardCharts";
import { Users, UserCheck, CalendarDays, Activity } from "lucide-react";
import Link from "next/link";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ periodeId?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const filterPeriodeId = resolvedSearchParams.periodeId || "";

  const cookieStore = await cookies();
  const cookiePeriodeId = cookieStore.get("admin_active_periode")?.value;

  const periodes = await prisma.periode.findMany({ orderBy: { tahunDibuka: "desc" } });
  const activePeriode = periodes.find((p) => p.isActive) || periodes[0];

  const storedPeriode = cookiePeriodeId ? periodes.find((p) => p.id === cookiePeriodeId) : null;
  const defaultPeriodeId = storedPeriode ? storedPeriode.id : activePeriode ? activePeriode.id : "";
  const selectedPeriodeId = filterPeriodeId || defaultPeriodeId;

  const selectedPeriode = periodes.find((p) => p.id === selectedPeriodeId);

  const [totalSantriInPeriode, verifiedSantriInPeriode, withdrawnSantriInPeriode, activeGelombang, gelombangs, periodesWithSantri] =
    await Promise.all([
      prisma.santri.count({ where: { gelombang: { periodeId: selectedPeriodeId } } }),
      prisma.santri.count({ where: { gelombang: { periodeId: selectedPeriodeId }, isVerified: true } }),
      prisma.santri.count({ where: { gelombang: { periodeId: selectedPeriodeId }, isWithdrawn: true } }),
      prisma.gelombang.findFirst({
        where: { isActive: true },
        include: { periode: true },
      }),
      prisma.gelombang.findMany({
        where: { periodeId: selectedPeriodeId },
        include: { _count: { select: { santri: true } } },
        orderBy: { nama: "asc" },
      }),
      prisma.periode.findMany({
        orderBy: { tahunDibuka: "asc" },
        include: {
          gelombang: {
            include: { _count: { select: { santri: true } } },
          },
        },
      }),
    ]);

  const gelombangData = gelombangs.map((g) => ({ name: g.nama, count: g._count.santri }));
  const globalData = periodesWithSantri.map((p) => {
    const totalSantri = p.gelombang.reduce((acc, curr) => acc + curr._count.santri, 0);
    return { name: p.nama, count: totalSantri };
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-primary dark:text-gray-100">
            Dashboard
          </h1>
          <p className="text-sm text-text-secondary dark:text-gray-400 mt-0.5">
            Ringkasan pendaftaran Mediator Markaz Arabiyah.
          </p>
        </div>
        {selectedPeriode && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light self-start sm:self-auto">
            Periode aktif tampilan: {selectedPeriode.nama}
          </span>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 relative overflow-hidden">
          <div className="absolute -right-3 -bottom-3 text-primary/5 pointer-events-none" aria-hidden="true">
            <Users size={88} />
          </div>
          <div className="flex items-center gap-2.5 mb-2.5 relative z-10">
            <div className="p-2 bg-primary/10 rounded-lg text-primary dark:text-primary-light">
              <Users size={18} />
            </div>
            <p className="text-xs font-bold text-text-secondary dark:text-gray-400 uppercase tracking-wider">
              Total Pendaftar
            </p>
          </div>
          <p className="text-3xl sm:text-4xl font-black text-text-primary dark:text-gray-100 relative z-10 tabular-nums">
            {totalSantriInPeriode}
          </p>
          <p className="text-xs text-text-secondary dark:text-gray-400 mt-1.5 relative z-10 truncate">
            Camaba periode {selectedPeriode?.nama || "-"}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-xs border border-success/25 dark:border-success/20 relative overflow-hidden">
          <div className="absolute -right-3 -bottom-3 text-success/5 pointer-events-none" aria-hidden="true">
            <UserCheck size={88} />
          </div>
          <div className="flex items-center gap-2.5 mb-2.5 relative z-10">
            <div className="p-2 bg-success/10 rounded-lg text-success">
              <UserCheck size={18} />
            </div>
            <p className="text-xs font-bold text-text-secondary dark:text-gray-400 uppercase tracking-wider">
              Terverifikasi
            </p>
          </div>
          <p className="text-3xl sm:text-4xl font-black text-text-primary dark:text-gray-100 relative z-10 tabular-nums">
            {verifiedSantriInPeriode}
          </p>
          <p className="text-xs text-text-secondary dark:text-gray-400 mt-1.5 relative z-10">
            Sudah memiliki NIC
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-xs border border-danger/25 dark:border-danger/20 relative overflow-hidden">
          <div className="absolute -right-3 -bottom-3 text-danger/5 pointer-events-none" aria-hidden="true">
            <Activity size={88} />
          </div>
          <div className="flex items-center gap-2.5 mb-2.5 relative z-10">
            <div className="p-2 bg-danger/10 rounded-lg text-danger">
              <Activity size={18} />
            </div>
            <p className="text-xs font-bold text-text-secondary dark:text-gray-400 uppercase tracking-wider">
              Mundur
            </p>
          </div>
          <p className="text-3xl sm:text-4xl font-black text-text-primary dark:text-gray-100 relative z-10 tabular-nums">
            {withdrawnSantriInPeriode}
          </p>
          <p className="text-xs text-text-secondary dark:text-gray-400 mt-1.5 relative z-10">
            Camaba yang mundur
          </p>
        </div>

        <Link
          href="/admin/periode"
          className="bg-gradient-to-br from-primary to-primary-dark p-5 rounded-2xl shadow-sm text-white relative overflow-hidden group hover:shadow-md transition-shadow block"
        >
          <div className="absolute -right-3 -bottom-3 opacity-10 group-hover:scale-105 transition-transform pointer-events-none" aria-hidden="true">
            <CalendarDays size={88} />
          </div>
          <div className="flex items-center gap-2.5 mb-2.5 relative z-10">
            <div className="p-2 bg-white/20 rounded-lg text-white">
              <CalendarDays size={18} />
            </div>
            <p className="text-xs font-bold text-white/85 uppercase tracking-wider">
              Gelombang Aktif
            </p>
          </div>
          <p className="text-xl sm:text-2xl font-black relative z-10 leading-tight line-clamp-1" title={activeGelombang?.nama}>
            {activeGelombang ? activeGelombang.nama : "Tidak ada"}
          </p>
          <p className="text-xs text-white/85 mt-1.5 relative z-10 line-clamp-1" title={activeGelombang?.periode.nama}>
            {activeGelombang ? activeGelombang.periode.nama : "Klik untuk atur di Periode & Gelombang"}
          </p>
        </Link>
      </div>

      {/* Charts component */}
      <DashboardCharts
        gelombangData={gelombangData}
        globalData={globalData}
        periodes={periodes.map((p) => ({ id: p.id, nama: p.nama }))}
        selectedPeriodeId={selectedPeriodeId}
        selectedPeriodeName={selectedPeriode?.nama || ""}
      />
    </div>
  );
}
