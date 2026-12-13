// src/components/FilterDrawer.tsx
'use client';

import { useEffect } from 'react';
import { SlidersHorizontal, RotateCcw, X, Check } from 'lucide-react';

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onReset: () => void;
  typeFilter: 'all' | 'movie' | 'episode';
  setTypeFilter: (val: 'all' | 'movie' | 'episode') => void;
  durationFilter: 'all' | 'short' | 'medium' | 'long';
  setDurationFilter: (val: 'all' | 'short' | 'medium' | 'long') => void;
  selectedGenre: string;
  setSelectedGenre: (val: string) => void;
  availableGenres: string[];
  sortOrder: 'latest' | 'oldest' | 'runtime_desc' | 'runtime_asc';
  setSortOrder: (val: 'latest' | 'oldest' | 'runtime_desc' | 'runtime_asc') => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  setPreset: (val: string) => void;
}

export function FilterDrawer({
  isOpen,
  onClose,
  onReset,
  typeFilter,
  setTypeFilter,
  durationFilter,
  setDurationFilter,
  selectedGenre,
  setSelectedGenre,
  availableGenres,
  sortOrder,
  setSortOrder,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  setPreset,
}: FilterDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end transition-opacity duration-300 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
      aria-labelledby="filter-drawer-title"
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        className={`relative w-full max-w-md bg-[#10141f] border-l border-[#1f293d] h-full shadow-2xl flex flex-col z-10 transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#1b2336]">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#ed1c24]" />
            <h3 id="filter-drawer-title" className="text-base font-bold text-white">
              Filter & Pengurutan Lanjutan
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReset}
              className="text-xs text-[#94a3b8] hover:text-[#ed1c24] flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#1a2233] transition cursor-pointer min-h-[36px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel filter"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94a3b8] hover:text-white hover:bg-[#1a2233] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* 1. Jenis Media */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#94a3b8] block mb-2.5">
              Jenis Media
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'movie', label: 'Film' },
                { id: 'episode', label: 'Serial TV' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={typeFilter === t.id}
                  onClick={() => setTypeFilter(t.id as 'all' | 'movie' | 'episode')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    typeFilter === t.id
                      ? 'bg-[#ed1c24]/15 border-[#ed1c24] text-white'
                      : 'bg-[#161c29] border-[#212b40] text-[#94a3b8] hover:border-[#34425e]'
                  }`}
                >
                  {typeFilter === t.id && <Check className="w-3.5 h-3.5 text-[#ed1c24]" />}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Durasi Menonton */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#94a3b8] block mb-2.5">
              Rentang Durasi Tontonan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'all', label: 'Semua Durasi' },
                { id: 'short', label: 'Pendek (≤ 30 mnt)' },
                { id: 'medium', label: 'Sedang (31 - 90 mnt)' },
                { id: 'long', label: 'Panjang (> 90 mnt)' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={durationFilter === d.id}
                  onClick={() => setDurationFilter(d.id as 'all' | 'short' | 'medium' | 'long')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer text-left flex items-center justify-between ${
                    durationFilter === d.id
                      ? 'bg-[#ed1c24]/15 border-[#ed1c24] text-white'
                      : 'bg-[#161c29] border-[#212b40] text-[#94a3b8] hover:border-[#34425e]'
                  }`}
                >
                  <span>{d.label}</span>
                  {durationFilter === d.id && <Check className="w-3.5 h-3.5 text-[#ed1c24]" />}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Genre */}
          <div>
            <label htmlFor="drawer-genre-select" className="text-xs font-bold uppercase tracking-wider text-[#94a3b8] block mb-2.5">
              Kategori / Genre
            </label>
            <select
              id="drawer-genre-select"
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#161c29] border border-[#212b40] rounded-lg text-xs text-white focus:border-[#ed1c24] outline-none capitalize cursor-pointer"
            >
              <option value="all">Semua Genre ({availableGenres.length})</option>
              {availableGenres.map((g) => (
                <option key={g} value={g} className="capitalize">
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Urutan (Sort) */}
          <div>
            <label htmlFor="drawer-sort-select" className="text-xs font-bold uppercase tracking-wider text-[#94a3b8] block mb-2.5">
              Urutkan Berdasarkan
            </label>
            <select
              id="drawer-sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'latest' | 'oldest' | 'runtime_desc' | 'runtime_asc')}
              className="w-full px-3 py-2.5 bg-[#161c29] border border-[#212b40] rounded-lg text-xs text-white focus:border-[#ed1c24] outline-none cursor-pointer"
            >
              <option value="latest">Terbaru Ditonton</option>
              <option value="oldest">Terlama Ditonton</option>
              <option value="runtime_desc">Durasi Terpanjang ke Terpendek</option>
              <option value="runtime_asc">Durasi Terpendek ke Terpanjang</option>
            </select>
          </div>

          {/* 5. Kustom Rentang Tanggal */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#94a3b8] block mb-2.5">
              Rentang Tanggal Kustom
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="drawer-start-date" className="text-[11px] text-[#94a3b8] block mb-1">
                  Mulai Dari
                </label>
                <input
                  id="drawer-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setPreset('custom');
                    setStartDate(e.target.value);
                  }}
                  className="w-full px-3 py-2 bg-[#161c29] border border-[#212b40] rounded-lg text-xs text-white focus:border-[#ed1c24] outline-none"
                />
              </div>
              <div>
                <label htmlFor="drawer-end-date" className="text-[11px] text-[#94a3b8] block mb-1">
                  Sampai Dengan
                </label>
                <input
                  id="drawer-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setPreset('custom');
                    setEndDate(e.target.value);
                  }}
                  className="w-full px-3 py-2 bg-[#161c29] border border-[#212b40] rounded-lg text-xs text-white focus:border-[#ed1c24] outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-[#1b2336] bg-[#0c101a]">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 bg-[#ed1c24] hover:bg-[#ff2b33] text-white font-bold text-xs rounded-xl transition cursor-pointer shadow-lg shadow-[#ed1c24]/25"
          >
            Terapkan & Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
