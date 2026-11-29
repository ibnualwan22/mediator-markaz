"use client";

import { useTheme } from "./ThemeProvider";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export default function ThemeToggle({
  collapsed = false,
  compact = false,
}: {
  collapsed?: boolean;
  compact?: boolean;
}) {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={
          compact
            ? "h-9 w-9 rounded-lg"
            : "h-10 w-full rounded-xl"
        }
      />
    );
  }

  const label = theme === "dark" ? "Mode Terang" : "Mode Gelap";

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        title={label}
        className="w-9 h-9 flex items-center justify-center rounded-lg text-text-secondary dark:text-gray-300 hover:bg-primary/10 hover:text-primary dark:hover:bg-gray-700 transition-colors"
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`flex items-center gap-3 px-3 py-2.5 w-full text-sm text-text-secondary dark:text-gray-300 rounded-xl hover:bg-primary/10 hover:text-primary dark:hover:bg-gray-700 dark:hover:text-gray-100 transition-colors font-medium ${
        collapsed ? "justify-center px-2" : ""
      }`}
    >
      {theme === "dark" ? <Sun size={18} className="shrink-0" /> : <Moon size={18} className="shrink-0" />}
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  );
}
