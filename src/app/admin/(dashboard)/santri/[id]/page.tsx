import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, User, GraduationCap, Globe, ChevronRight } from "lucide-react";
import DocumentViewer from "@/components/admin/DocumentViewer";
import DeleteSantriButton from "@/components/admin/DeleteSantriButton";
import EditSantriModal from "@/components/admin/EditSantriModal";
import WithdrawSantriButton from "@/components/admin/WithdrawSantriButton";
import { redirect } from "next/navigation";

export default async function AdminSantriDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const santri = await prisma.santri.findUnique({
    where: { id: resolvedParams.id },
    include: {
      gelombang: { include: { periode: true } },
    },
  });

  if (!santri) {
    redirect("/admin/santri");
  }

  const [gelombangList, paketList] = await Promise.all([
    prisma.gelombang.findMany({
      include: { periode: true },
      orderBy: { nama: "asc" },
    }),
    prisma.paketPembayaran.findMany({
      orderBy: { urutan: "asc" },
    }),
  ]);

  const fmtDate = (d: Date | string | null | undefined) =>
    d
      ? new Date(d).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : null;

  const DataGroup = ({ title, icon, children }: any) => (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-primary-light/20 dark:border-gray-800 shadow-xs overflow-hidden">
      <div className="bg-bg-cream/70 dark:bg-gray-800/70 border-b border-primary-light/20 dark:border-gray-800 px-5 py-3.5 flex items-center gap-2.5">
        <div className="text-primary dark:text-primary-light">{icon}</div>
        <h2 className="font-heading font-bold text-text-primary dark:text-gray-100 text-lg">
          {title}
        </h2>
      </div>
      <div className="p-5">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          {children}
        </dl>
      </div>
    </div>
  );

  const DataItem = ({ label, value, isFile = false }: any) => (
    <div className="sm:col-span-1 min-w-0">
      <dt className="text-xs font-medium text-text-secondary dark:text-gray-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-text-primary dark:text-gray-100 font-semibold break-words">
        {isFile && value ? (
          <DocumentViewer url={value} label={label} />
        ) : (
          value || (
            <span className="text-text-secondary/50 dark:text-gray-500 italic font-normal">
              Kosong
            </span>
          )
        )}
      </dd>
    </div>
  );

  const fotoSumber = santri.fotoProfil || santri.filePasFoto;
  const fotoProfilSrc = fotoSumber
    ? `/api/admin/santri/${santri.id}/photo?v=${encodeURIComponent(fotoSumber.slice(-15))}`
    : null;

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-text-secondary dark:text-gray-400">
        <Link href="/admin/santri" className="hover:text-primary dark:hover:text-primary-light transition-colors font-medium">
          Data Camaba
        </Link>
        <ChevronRight size={14} />
        <span className="text-text-primary dark:text-gray-200 font-semibold truncate">{santri.namaLengkap}</span>
      </nav>

      {/* Header + Actions */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Link
            href="/admin/santri"
            aria-label="Kembali ke Data Camaba"
            className="p-2 border border-primary-light/30 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 hover:bg-bg-cream dark:hover:bg-gray-800 transition-colors mt-0.5 shrink-0"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-primary dark:text-gray-100">
                Detail Camaba
              </h1>
              {santri.isWithdrawn ? (
                <span className="px-3 py-1 bg-danger/10 text-danger text-xs font-bold rounded-full">
                  Mengundurkan Diri
                </span>
              ) : santri.nis ? (
                <span className="px-3 py-1 bg-success/10 text-success text-xs font-bold rounded-full font-mono">
                  NIC: {santri.nis}
                </span>
              ) : (
                <span className="px-3 py-1 bg-warning/15 text-warning-dark dark:text-warning text-xs font-bold rounded-full">
                  Menunggu Verifikasi
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-400 mt-1">
              No. Pendaftaran: <span className="font-mono font-medium">{santri.noPendaftaran}</span> • Terdaftar: {fmtDate(santri.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
          <WithdrawSantriButton
            santriId={santri.id}
            isWithdrawn={santri.isWithdrawn}
            gelombangList={gelombangList}
            paketList={paketList}
          />
          <EditSantriModal santri={santri} />
          <DeleteSantriButton santriId={santri.id} namaLengkap={santri.namaLengkap} />
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        <div className="md:col-span-2 space-y-5">
          <DataGroup title="1. Data Pribadi" icon={<User size={18} />}>
            <DataItem label="Nama Lengkap" value={santri.namaLengkap} />
            <DataItem label="Nama Arab" value={santri.namaArab} />
            <DataItem label="Tempat Lahir" value={santri.tempatLahir} />
            <DataItem label="Tanggal Lahir" value={fmtDate(santri.tanggalLahir)} />
            <DataItem label="Asal Provinsi" value={santri.asalProvinsi} />
            <DataItem label="Email" value={santri.email} />
            <DataItem label="Jenis Kelamin" value={santri.gender === "LAKI_LAKI" ? "Laki-laki" : "Perempuan"} />
            <DataItem label="Nomor WA Camaba" value={santri.noWaSantri} />
            <DataItem label="Nama Wali" value={santri.namaWali} />
            <DataItem label="Nomor WA Wali" value={santri.noWaWali} />
          </DataGroup>

          <DataGroup title="2. Riwayat Akademik" icon={<GraduationCap size={18} />}>
            <DataItem
              label="Pilihan Jurusan / Program Studi"
              value={
                santri.jurusan === "LUGHAH"
                  ? "Lughah"
                  : santri.jurusan === "SYARIAH"
                  ? "Syariah wal qonun"
                  : santri.jurusan === "SYARIAH_ISLAMIYYAH"
                  ? "Syariah Islamiyyah"
                  : santri.jurusan === "USHULUDDIN"
                  ? "Ushuluddin"
                  : santri.jurusan === "DIRASAT"
                  ? "Dirosat Islamiyah"
                  : santri.jurusan === "ULUM"
                  ? "Kulliyatul Ulum"
                  : null
              }
            />
            <DataItem
              label="Pendidikan Terakhir"
              value={santri.riwayatAkademik === "LAINNYA" ? santri.riwayatAkademikLainnya : santri.riwayatAkademik}
            />
            <DataItem label="Tahun Kelulusan" value={santri.tahunKelulusan} />
          </DataGroup>

          <DataGroup title="3. Paspor" icon={<Globe size={18} />}>
            <DataItem label="Nomor Paspor" value={santri.nomorPaspor} />
            <DataItem label="Kantor Penerbit Paspor" value={santri.kantorPenerbitPaspor} />
            <DataItem label="Tanggal Pembuatan" value={fmtDate(santri.tanggalPembuatanPaspor)} />
            <DataItem label="Tanggal Kadaluarsa" value={fmtDate(santri.tanggalKadaluarsaPaspor)} />
          </DataGroup>

          {santri.isWithdrawn && santri.withdrawnNote && (
            <DataGroup title="4. Catatan Mundur" icon={<User size={18} />}>
              <div className="sm:col-span-2">
                <p className="text-sm font-semibold text-danger bg-danger/10 p-4 rounded-xl italic">
                  &quot;{santri.withdrawnNote}&quot;
                </p>
              </div>
            </DataGroup>
          )}
        </div>

        {/* Profile Card */}
        <div className="order-first md:order-none md:sticky md:top-6">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-primary-light/20 dark:border-gray-800 shadow-xs overflow-hidden p-6 text-center">
            {fotoProfilSrc ? (
              <div className="w-32 h-40 bg-gray-100 dark:bg-gray-800 rounded-xl border border-primary-light/30 dark:border-gray-700 mx-auto mb-4 overflow-hidden shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fotoProfilSrc}
                  alt={`Foto profil ${santri.namaLengkap}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-full bg-primary/10 text-primary dark:text-primary-light flex items-center justify-center mx-auto mb-4 font-heading font-bold text-3xl">
                {santri.namaLengkap?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <h3 className="font-bold text-lg text-text-primary dark:text-gray-100">
              {santri.namaLengkap}
            </h3>
            {santri.namaArab && (
              <p dir="rtl" className="font-arabic text-base text-primary dark:text-primary-light mt-0.5">
                {santri.namaArab}
              </p>
            )}
            <p className="text-xs font-medium text-text-secondary dark:text-gray-400 mt-2">
              {santri.gelombang.periode.nama} • {santri.gelombang.nama}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
