"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { searchSantriGlobal } from "@/app/admin/(dashboard)/progres/actions";
import { Search, Loader2, X } from "lucide-react";

type SearchResult = {
  id: string;
  namaLengkap: string;
  nis: string | null;
  gelombangId: string;
  paketPembayaranId: string | null;
  gelombangNama: string;
};

export default function SearchAutocomplete({
  periodeId,
  currentQuery,
}: {
  periodeId: string;
  currentQuery: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [query, setQuery] = useState(currentQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Keep input synced with URL query so admin always sees active filter
  useEffect(() => {
    setQuery(currentQuery);
  }, [currentQuery]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search
  useEffect(() => {
    const trimmed = query.trim();
    // Don't reopen dropdown if query already matches applied URL filter
    if (!trimmed || trimmed.length < 2 || trimmed === currentQuery.trim()) {
      setResults([]);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const matches = await searchSantriGlobal(trimmed, periodeId);
        setResults(matches);
        setActiveIndex(-1);
        setIsOpen(true);
      } catch (err) {
        console.error("Search error:", err);
        setError("Gagal mencari data. Coba lagi.");
        setIsOpen(true);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, periodeId, currentQuery]);

  const handleSelect = (santri: SearchResult) => {
    setQuery(santri.namaLengkap);
    setIsOpen(false);
    setActiveIndex(-1);

    const params = new URLSearchParams(searchParams.toString());
    params.set("q", santri.namaLengkap);
    params.set("gelombangId", santri.gelombangId);
    if (santri.paketPembayaranId) {
      params.set("paketId", santri.paketPembayaranId);
    }

    router.push(`${pathname}?${params.toString()}`);
  };

  const handleSubmit = () => {
    setIsOpen(false);
    setActiveIndex(-1);
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = query.trim();
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setActiveIndex(-1);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (e.key === "ArrowDown" && isOpen && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
      return;
    }
    if (e.key === "ArrowUp" && isOpen && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (isOpen && activeIndex >= 0 && results[activeIndex]) {
        handleSelect(results[activeIndex]);
      } else {
        handleSubmit();
      }
    }
  };

  return (
    <div className="relative flex-1 w-full min-w-0 sm:min-w-[210px] sm:max-w-sm" ref={dropdownRef}>
      <div className="relative flex">
        <input
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-label="Cari camaba berdasarkan NIC atau Nama"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          placeholder="Cari NIC atau Nama..."
          className="w-full min-w-0 pl-3.5 pr-9 py-2 bg-white dark:bg-gray-900 text-text-primary dark:text-gray-100 placeholder:text-text-secondary/60 dark:placeholder:text-gray-500 border border-primary-light/30 dark:border-gray-700 outline-none focus:border-primary text-sm transition-colors rounded-l-lg border-r-0"
        />

        {loading ? (
          <Loader2
            className="absolute right-12 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-400 animate-spin pointer-events-none"
            size={15}
          />
        ) : (query || currentQuery) ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Hapus pencarian"
            title="Reset pencarian"
            className="absolute right-11 top-1/2 -translate-y-1/2 p-1 rounded-md text-text-secondary dark:text-gray-400 hover:text-danger hover:bg-danger/10 transition-colors"
          >
            <X size={14} />
          </button>
        ) : null}

        <button
          type="button"
          onClick={handleSubmit}
          aria-label="Jalankan pencarian"
          title="Cari"
          className="px-3 bg-primary text-white hover:bg-primary-dark transition-colors flex items-center justify-center shrink-0 rounded-r-lg border border-primary"
        >
          <Search size={16} />
        </button>
      </div>

      {isOpen && (results.length > 0 || error) && (
        <div
          role="listbox"
          className="absolute z-50 left-0 right-0 sm:min-w-[260px] mt-1 bg-white dark:bg-gray-800 border border-primary-light/30 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden max-h-64 overflow-y-auto custom-scrollbar"
        >
          {error ? (
            <div className="p-3 text-sm text-danger text-center">{error}</div>
          ) : (
            <ul>
              {results.map((santri, idx) => (
                <li
                  key={santri.id}
                  role="option"
                  aria-selected={idx === activeIndex}
                  onClick={() => handleSelect(santri)}
                  className={`px-3.5 py-2.5 cursor-pointer border-b border-primary-light/10 dark:border-gray-700/60 last:border-0 transition-colors ${
                    idx === activeIndex
                      ? "bg-primary/10 dark:bg-primary/20"
                      : "hover:bg-bg-cream dark:hover:bg-gray-700/60"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-text-primary dark:text-gray-100 whitespace-normal break-words leading-snug">
                        {santri.namaLengkap}
                      </div>
                      {santri.nis && (
                        <div className="text-xs text-text-secondary dark:text-gray-400 font-mono mt-0.5">
                          {santri.nis}
                        </div>
                      )}
                    </div>
                    <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light">
                      {santri.gelombangNama}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
