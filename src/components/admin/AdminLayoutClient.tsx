"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "./ThemeProvider";
import ThemeToggle from "./ThemeToggle";
import {
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  CalendarDays,
  Users,
  CreditCard,
  FolderCheck,
  LineChart,
  BookOpen,
  UserPlus,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import Image from "next/image";

const MENU_ITEMS = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Periode & Gelombang", href: "/admin/periode", icon: CalendarDays },
  { name: "Pendaftaran Camaba", href: "/admin/pendaftaran", icon: UserPlus },
  { name: "Data Camaba", href: "/admin/santri", icon: Users },
  { name: "Pembayaran", href: "/admin/pembayaran", icon: CreditCard },
  { name: "Pemberkasan", href: "/admin/pemberkasan", icon: FolderCheck },
  { name: "Dauroh Lughoh", href: "/admin/darul-lughoh", icon: BookOpen },
  { name: "Progres Camaba", href: "/admin/progres", icon: LineChart },
];

export default function AdminLayoutClient({
  children,
  user,
}: {
  children: React.ReactNode;
  user: any;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("admin-sidebar-collapsed");
      if (saved === "true") setIsCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("admin-sidebar-collapsed", String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Close mobile drawer on Escape & lock scroll while open
  useEffect(() => {
    if (!isSidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSidebarOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isSidebarOpen]);

  const isMenuActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const activeMenu = MENU_ITEMS.find((item) => isMenuActive(item.href));

  return (
    <ThemeProvider>
      <div className="min-h-screen w-full bg-bg-cream bg-islamic-pattern-subtle dark:bg-gray-950 flex text-text-primary dark:text-gray-100 transition-colors overflow-x-clip">
        {/* Mobile Backdrop */}
        {isSidebarOpen && (
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          aria-label="Navigasi Admin"
          className={`fixed inset-y-0 left-0 z-50 bg-white dark:bg-gray-900 border-r border-primary-light/20 dark:border-gray-800 flex flex-col transition-all duration-200 w-64 ${
            isCollapsed ? "lg:w-[76px]" : "lg:w-64"
          } ${isSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"} lg:translate-x-0 lg:shadow-none`}
        >
          {/* Sidebar Header */}
          <div
            className={`h-16 flex items-center border-b border-primary-light/20 dark:border-gray-800 shrink-0 px-4 ${
              isCollapsed ? "lg:justify-center lg:px-2" : "justify-between"
            }`}
          >
            <Link
              href="/admin"
              onClick={() => setIsSidebarOpen(false)}
              className="flex items-center gap-2.5 min-w-0"
              title="Markaz Admin"
            >
              <Image
                src="/logo-mediator.png"
                alt="Logo Markaz Arabiyah"
                width={30}
                height={30}
                className="rounded-full shrink-0"
              />
              {!isCollapsed && (
                <div className="font-heading font-bold text-xl text-primary dark:text-primary-light truncate">
                  Markaz Admin
                </div>
              )}
            </Link>

            <button
              type="button"
              aria-label="Tutup menu navigasi"
              className="lg:hidden p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-primary dark:hover:text-primary-light transition-colors"
              onClick={() => setIsSidebarOpen(false)}
            >
              <X size={20} />
            </button>

            {!isCollapsed && (
              <button
                type="button"
                onClick={toggleCollapse}
                aria-label="Perkecil sidebar"
                title="Perkecil sidebar (lebih luas untuk tabel)"
                className="hidden lg:flex p-1.5 rounded-lg text-text-secondary dark:text-gray-400 hover:bg-primary/10 hover:text-primary dark:hover:bg-gray-800 dark:hover:text-gray-100 transition-colors"
              >
                <PanelLeftClose size={18} />
              </button>
            )}
          </div>

          {isCollapsed && (
            <div className="hidden lg:flex justify-center pt-3 pb-1 shrink-0">
              <button
                type="button"
                onClick={toggleCollapse}
                aria-label="Perlebar sidebar"
                title="Perlebar sidebar"
                className="p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:bg-primary/10 hover:text-primary dark:hover:bg-gray-800 dark:hover:text-gray-100 transition-colors"
              >
                <PanelLeftOpen size={18} />
              </button>
            </div>
          )}

          {/* Menu Navigation */}
          <div className="flex-1 overflow-y-auto py-3 custom-scrollbar">
            <nav aria-label="Menu utama admin" className="space-y-1 px-2.5">
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isMenuActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    title={isCollapsed ? item.name : undefined}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-sm font-medium ${
                      isCollapsed ? "lg:justify-center lg:px-2" : ""
                    } ${
                      active
                        ? "bg-primary/12 text-primary dark:bg-primary/20 dark:text-primary-light font-semibold"
                        : "text-text-secondary dark:text-gray-400 hover:bg-primary/5 hover:text-primary dark:hover:bg-gray-800 dark:hover:text-gray-200"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary dark:bg-primary-light"
                      />
                    )}
                    <Icon size={19} className="shrink-0" />
                    <span className={`truncate ${isCollapsed ? "lg:hidden" : ""}`}>
                      {item.name}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="p-3 border-t border-primary-light/20 dark:border-gray-800 shrink-0 space-y-2">
            <ThemeToggle collapsed={isCollapsed} />

            <div
              className={`flex items-center gap-3 px-2 py-1.5 ${
                isCollapsed ? "lg:justify-center lg:px-0" : ""
              }`}
              title={isCollapsed ? `${user?.name || "Admin"} (${user?.role || ""})` : undefined}
            >
              <div className="w-8 h-8 rounded-full bg-primary/15 dark:bg-primary-light/20 flex items-center justify-center text-primary dark:text-primary-light font-bold text-sm shrink-0">
                {user?.name?.[0]?.toUpperCase() || "A"}
              </div>
              <div className={`overflow-hidden min-w-0 ${isCollapsed ? "lg:hidden" : ""}`}>
                <p className="text-sm font-semibold text-text-primary dark:text-gray-100 truncate">
                  {user?.name || "Admin"}
                </p>
                <p className="text-xs text-text-secondary dark:text-gray-400 truncate">
                  {user?.role || "Administrator"}
                </p>
              </div>
            </div>

            <Link
              href="/api/auth/signout"
              title={isCollapsed ? "Keluar" : undefined}
              className={`flex items-center gap-2.5 text-danger hover:bg-danger/10 w-full px-3 py-2 rounded-xl transition-colors text-sm font-medium ${
                isCollapsed ? "lg:justify-center lg:px-2" : ""
              }`}
            >
              <LogOut size={18} className="shrink-0" />
              <span className={isCollapsed ? "lg:hidden" : ""}>Keluar</span>
            </Link>
          </div>
        </aside>

        {/* Main Content Wrapper (uses div so RootLayout's <main> isn't nested) */}
        <div
          className={`flex-1 flex flex-col min-w-0 w-full transition-[padding] duration-200 ${
            isCollapsed ? "lg:pl-[76px]" : "lg:pl-64"
          }`}
        >
          {/* Mobile Header */}
          <header className="lg:hidden h-14 flex items-center justify-between border-b border-primary-light/20 dark:border-gray-800 px-3 sm:px-4 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm shrink-0 sticky top-0 z-30 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                aria-label="Buka menu navigasi"
                aria-expanded={isSidebarOpen}
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 -ml-1 rounded-lg text-text-secondary dark:text-gray-300 hover:bg-primary/10 hover:text-primary dark:hover:bg-gray-800 transition-colors"
              >
                <Menu size={22} />
              </button>
              <Image
                src="/logo-mediator.png"
                alt="Logo"
                width={24}
                height={24}
                className="rounded-full shrink-0"
              />
              <span className="font-heading font-bold text-base sm:text-lg text-primary dark:text-primary-light truncate">
                {activeMenu?.name || "Markaz Admin"}
              </span>
            </div>
            <ThemeToggle compact />
          </header>

          <div className="flex-1 min-w-0 w-full p-3 sm:p-5 lg:p-6">
            {children}
          </div>
        </div>
      </div>
    </ThemeProvider>
  );
}
