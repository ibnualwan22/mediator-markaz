"use client";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import { useRouter } from "next/navigation";
import { useTheme } from "./ThemeProvider";
import { BarChart3 } from "lucide-react";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler
);

interface DataPoint {
  name: string;
  count: number;
}

interface DashboardChartsProps {
  gelombangData: DataPoint[];
  globalData: DataPoint[];
  periodes: { id: string; nama: string }[];
  selectedPeriodeId: string;
  selectedPeriodeName: string;
}

export default function DashboardCharts({
  gelombangData,
  globalData,
  periodes,
  selectedPeriodeId,
  selectedPeriodeName,
}: DashboardChartsProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const handlePeriodeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPeriodeId = e.target.value;
    const params = new URLSearchParams(window.location.search);
    if (newPeriodeId) {
      params.set("periodeId", newPeriodeId);
      document.cookie = `admin_active_periode=${newPeriodeId}; path=/; max-age=31536000`;
    } else {
      params.delete("periodeId");
    }
    router.push(`/admin?${params.toString()}`);
  };

  const barChartData = {
    labels: gelombangData.map((d) => d.name),
    datasets: [
      {
        label: "Jumlah Camaba",
        data: gelombangData.map((d) => d.count),
        backgroundColor: isDark ? "rgba(196, 163, 90, 0.85)" : "rgba(139, 105, 20, 0.85)",
        hoverBackgroundColor: isDark ? "rgba(212, 165, 116, 1)" : "rgba(110, 82, 14, 1)",
        borderRadius: 8,
        maxBarThickness: 56,
      },
    ],
  };

  const lineChartData = {
    labels: globalData.map((d) => d.name),
    datasets: [
      {
        fill: true,
        label: "Total Camaba",
        data: globalData.map((d) => d.count),
        borderColor: isDark ? "#68A67D" : "#4A7C59",
        backgroundColor: isDark ? "rgba(104, 166, 125, 0.18)" : "rgba(74, 124, 89, 0.14)",
        tension: 0.35,
        pointBackgroundColor: isDark ? "#68A67D" : "#4A7C59",
        pointBorderColor: isDark ? "#111827" : "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const tickColor = isDark ? "#9CA3AF" : "#6B5B4A";
  const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(45, 36, 22, 0.07)";

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: isDark ? "rgba(17, 24, 39, 0.96)" : "rgba(45, 36, 22, 0.92)",
        titleColor: "#F9FAFB",
        bodyColor: "#F9FAFB",
        borderColor: isDark ? "rgba(196, 163, 90, 0.3)" : "transparent",
        borderWidth: 1,
        padding: 12,
        titleFont: { size: 13, family: "'Inter', sans-serif" },
        bodyFont: { size: 13, family: "'Inter', sans-serif" },
        cornerRadius: 8,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { precision: 0, color: tickColor },
        grid: { color: gridColor },
      },
      x: {
        ticks: { color: tickColor },
        grid: { display: false },
      },
    },
  };

  return (
    <section aria-label="Statistik Visual" className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-heading font-bold text-text-primary dark:text-gray-100">
            Statistik Visual
          </h2>
          <p className="text-xs text-text-secondary dark:text-gray-400">
            Ringkasan angka dan grafik gelombang mengikuti periode yang dipilih.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <label
            htmlFor="dashboard-periode-filter"
            className="text-sm font-medium text-text-secondary dark:text-gray-400 whitespace-nowrap"
          >
            Periode:
          </label>
          <select
            id="dashboard-periode-filter"
            value={selectedPeriodeId}
            onChange={handlePeriodeChange}
            className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl border border-primary-light/30 dark:border-gray-700 text-sm outline-none bg-white dark:bg-gray-900 font-semibold text-primary dark:text-primary-light focus:border-primary shadow-xs"
          >
            {periodes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
        {/* Chart 1 */}
        <div className="bg-white dark:bg-gray-900 p-4 sm:p-6 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 flex flex-col h-[310px] sm:h-[360px]">
          <h3 className="font-heading font-bold text-text-primary dark:text-gray-100 text-lg leading-tight">
            Sebaran Camaba per Gelombang
          </h3>
          <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-400 mb-4 mt-0.5">
            Periode {selectedPeriodeName || "-"}
          </p>
          <div className="flex-1 min-h-0 relative">
            {gelombangData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-text-secondary dark:text-gray-400 gap-2">
                <BarChart3 size={28} className="opacity-40" />
                <p className="text-sm">Belum ada data gelombang pada periode ini.</p>
              </div>
            ) : (
              <Bar data={barChartData} options={commonOptions} />
            )}
          </div>
        </div>

        {/* Chart 2 */}
        <div className="bg-white dark:bg-gray-900 p-4 sm:p-6 rounded-2xl shadow-xs border border-primary-light/20 dark:border-gray-800 flex flex-col h-[310px] sm:h-[360px]">
          <h3 className="font-heading font-bold text-text-primary dark:text-gray-100 text-lg leading-tight">
            Tren Pendaftaran Global
          </h3>
          <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-400 mb-4 mt-0.5">
            Akumulasi seluruh periode pendaftaran
          </p>
          <div className="flex-1 min-h-0 relative">
            {globalData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-text-secondary dark:text-gray-400 gap-2">
                <BarChart3 size={28} className="opacity-40" />
                <p className="text-sm">Belum ada data periode tersedia.</p>
              </div>
            ) : (
              <Line data={lineChartData} options={commonOptions} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
