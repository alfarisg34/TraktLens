// src/components/WatchCard.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { ExternalLink, MoreVertical, RotateCw, Trash2 } from 'lucide-react';
import {
  WatchItem,
  CastMember,
  WIB_DATE_KEY_FMT,
  WIB_TIME_FMT,
  WIB_SHORT_DATE_FMT,
  WIB_SHORT_DATE_YEAR_FMT,
} from './types';

interface WatchCardProps {
  item: WatchItem;
  showDate?: boolean;
  wibDayRef: { todayKey: string; yesterdayKey: string; currentYear: number };
  castList?: CastMember[];
  onLoadCast: (mediaType: 'movie' | 'show', slug?: string | null) => void;
  onRequestDelete: (id: string | number, title: string) => void;
}

export function WatchCard({
  item,
  showDate = false,
  wibDayRef,
  castList,
  onLoadCast,
  onRequestDelete,
}: WatchCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isEpisode = item.type === 'episode';
  const watchDate = new Date(item.watched_at);
  const watchTimeStr = WIB_TIME_FMT.format(watchDate);

  const itemKey = WIB_DATE_KEY_FMT.format(watchDate);
  let relativeDayStr = '';
  if (itemKey === wibDayRef.todayKey) {
    relativeDayStr = 'Hari ini';
  } else if (itemKey === wibDayRef.yesterdayKey) {
    relativeDayStr = 'Kemarin';
  } else {
    const itemYear = parseInt(itemKey.slice(0, 4), 10);
    relativeDayStr =
      itemYear === wibDayRef.currentYear
        ? WIB_SHORT_DATE_FMT.format(watchDate)
        : WIB_SHORT_DATE_YEAR_FMT.format(watchDate);
  }

  const primaryGenre =
    item.genres && item.genres.length > 0
      ? item.genres[0].charAt(0).toUpperCase() + item.genres[0].slice(1)
      : isEpisode
        ? 'Serial'
        : 'Film';

  const traktUrl = isEpisode
    ? `https://app.trakt.tv/shows/${item.show_slug}?view=episode&season=${item.season_number}&episode=${item.episode_number}`
    : `https://app.trakt.tv/movies/${item.slug}`;

  const imageUrl = item.thumb_url || item.poster_url || '/placeholder.png';
  const backImageUrl = item.poster_url || item.thumb_url || '/placeholder.png';
  const castSlug = isEpisode ? item.show_slug : item.slug;

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const triggerCastLoad = () => {
    onLoadCast(isEpisode ? 'show' : 'movie', castSlug);
  };

  const handleFlipToggle = () => {
    triggerCastLoad();
    setIsFlipped((prev) => !prev);
  };

  return (
    <div
      onMouseEnter={triggerCastLoad}
      onFocus={triggerCastLoad}
      className="group flex flex-col transition-all duration-200 relative"
    >
      {/* Cover 16:9 dengan Animasi 3D Flip (Hanya saat Hover/Focus/Tap pada Cover) */}
      <div
        className="relative w-full aspect-[16/9] perspective-1000 cursor-pointer group/cover"
        onClick={handleFlipToggle}
      >
        <div
          className={`relative w-full h-full transition-transform duration-500 ease-out preserve-3d group-hover/cover:[transform:rotateY(180deg)] group-focus-within/cover:[transform:rotateY(180deg)] ${
            isFlipped ? '[transform:rotateY(180deg)] card-flipped' : ''
          }`}
        >
          {/* SISI DEPAN */}
          <div className="absolute inset-0 backface-hidden rounded-xl overflow-hidden bg-[#0c101a] border border-[#1c2436] shadow-md shadow-black/40">
            <img
              src={imageUrl}
              alt={item.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 via-black/20 to-transparent pointer-events-none" />

            <div className="absolute bottom-2.5 left-2.5 bg-black/85 px-2.5 py-1 rounded-md text-[11px] font-bold text-white shadow-sm">
              {showDate ? `${relativeDayStr} • ${watchTimeStr}` : relativeDayStr}
            </div>
          </div>

          {/* SISI BELAKANG (Flipped State) */}
          <div className="absolute inset-0 backface-hidden [transform:rotateY(180deg)] rounded-xl overflow-hidden bg-[#09090b] border-2 border-[#8b5cf6] shadow-xl shadow-purple-950/50">
            <img
              src={backImageUrl}
              alt={item.title}
              className="w-full h-full object-cover object-top opacity-45 grayscale-[35%] scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/85 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#09090b] via-[#09090b]/70 to-transparent" />

            {/* Top-Right Action Buttons */}
            <div className="absolute top-2 right-11 flex items-center gap-1 z-20">
              <a
                href={traktUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Buka ${item.title} di Trakt.tv`}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-black/75 text-white/85 hover:text-white hover:bg-[#8b5cf6] transition shadow"
                title="Buka di Trakt.tv"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestDelete(item.id, item.title);
                }}
                aria-label={`Hapus ${item.title} dari riwayat`}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-black/75 text-white/85 hover:text-white hover:bg-[#ef4444] transition shadow cursor-pointer"
                title="Hapus riwayat tontonan"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Konten Sisi Belakang dalam 1 Flex Column agar tidak pernah tumpang tindih */}
            <div className="absolute inset-0 p-2.5 flex flex-col justify-between z-10 pointer-events-none">
              {/* Top-Left Cast List (Top 3 Pemeran) */}
              {castList && castList.length > 0 ? (
                <div className="pr-24 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 block">
                    Pemeran Utama
                  </span>
                  {castList.map((actor, i) => (
                    <div key={actor.name + i} className="leading-[1.15]">
                      <div className="text-[11px] font-semibold text-white truncate">{actor.name}</div>
                      {actor.character && actor.character !== '-' && (
                        <div className="text-[10px] text-[#94a3b8] truncate">{actor.character}</div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div />
              )}

              {/* Bottom Bar Metadata: Waktu + Genre & Durasi sejajar */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                <div className="bg-black/90 px-2 py-0.5 rounded-md text-[11px] font-bold text-white border border-white/10 shadow-sm truncate">
                  {relativeDayStr} pukul {watchTimeStr}
                </div>
                <span className="text-[11px] font-medium text-[#cbd5e1] drop-shadow shrink-0">
                  {primaryGenre}
                  {item.runtime_minutes > 0 ? ` • ${item.runtime_minutes} mnt` : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tombol Menu Konteks Fungsional (Selalu dapat diakses di Front & Back) */}
        <div ref={menuRef} className="absolute top-1.5 right-1.5 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerCastLoad();
              setMenuOpen((prev) => !prev);
            }}
            aria-label={`Opsi untuk ${item.title}`}
            aria-expanded={menuOpen}
            className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl transition cursor-pointer ${
              menuOpen
                ? 'bg-white text-[#090c13] shadow-lg'
                : 'bg-transparent text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] hover:bg-white hover:text-[#090c13] hover:shadow-lg hover:drop-shadow-none'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 mt-1 w-44 bg-[#121622] border border-[#2a354d] rounded-xl shadow-2xl py-1 z-30 text-xs"
            >
              <button
                type="button"
                onClick={() => {
                  handleFlipToggle();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-[#e2e8f0] hover:bg-[#1b2234] flex items-center gap-2 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-purple-400" />
                <span>{isFlipped ? 'Tutup Detail' : 'Lihat Detail & Pemeran'}</span>
              </button>
              <a
                href={traktUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => setMenuOpen(false)}
                className="w-full px-3 py-2 text-left text-[#e2e8f0] hover:bg-[#1b2234] flex items-center gap-2"
              >
                <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                <span>Buka di Trakt.tv</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestDelete(item.id, item.title);
                }}
                className="w-full px-3 py-2 text-left text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus dari Riwayat</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer Info */}
      <div className="pt-2.5 px-0.5 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="text-[13px] font-bold text-white line-clamp-1 group-hover:text-[#a78bfa] transition">
            {item.title}
          </h4>
          {isEpisode ? (
            <p className="text-xs text-[#94a3b8] mt-0.5 line-clamp-1">
              <span className="font-semibold text-[#cbd5e1]">
                M{item.season_number} • E{item.episode_number}
              </span>
              {item.episode_title && <span> - {item.episode_title}</span>}
            </p>
          ) : (
            <p className="text-xs text-[#94a3b8] mt-0.5 line-clamp-1">Film</p>
          )}
        </div>
      </div>
    </div>
  );
}
