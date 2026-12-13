// src/components/FlipHighlightCard.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { ExternalLink, MoreVertical, RotateCw, Star } from 'lucide-react';
import { CastMember } from './types';

export interface FlipHighlightCardProps {
  title: string;
  frontBadge: string;
  frontIcon?: 'clock' | 'star' | 'tv' | 'repeat';
  backMeta: string;
  backBadge: string;
  traktUrl: string;
  frontImage?: string | null;
  backImage?: string | null;
  castType?: 'movie' | 'show';
  castSlug?: string | null;
  castList?: CastMember[];
  onLoadCast: (mediaType: 'movie' | 'show', slug?: string | null) => void;
}

export function FlipHighlightCard({
  title,
  frontBadge,
  frontIcon,
  backMeta,
  backBadge,
  traktUrl,
  frontImage,
  backImage,
  castType = 'movie',
  castSlug,
  castList,
  onLoadCast,
}: FlipHighlightCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const frontImg = frontImage || '/placeholder.png';
  const backImg = backImage || frontImage || '/placeholder.png';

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
    if (castSlug) onLoadCast(castType, castSlug);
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
      {/* Cover Portrait 2:3 dengan Animasi 3D Flip (Hanya saat Hover/Focus/Tap pada Cover) */}
      <div
        className="relative w-full aspect-[2/3] perspective-1000 cursor-pointer group/cover"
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
              src={frontImg}
              alt={title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none" />
          </div>

          {/* SISI BELAKANG (Flipped State) */}
          <div className="absolute inset-0 backface-hidden [transform:rotateY(180deg)] rounded-xl overflow-hidden bg-[#09090b] border-2 border-[#8b5cf6] shadow-xl shadow-purple-950/50">
            <img
              src={backImg}
              alt={title}
              className="w-full h-full object-cover object-top opacity-45 grayscale-[35%] scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#09090b] via-[#09090b]/60 to-transparent" />

            <div className="absolute top-2 right-11 flex items-center gap-1 z-10">
              <a
                href={traktUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Buka ${title} di halaman detail`}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-black/75 text-white/85 hover:text-white hover:bg-[#8b5cf6] transition shadow"
                title="Buka halaman detail"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-col items-start gap-1 z-10">
              {castList && castList.length > 0 && (
                <div className="w-full mb-1 space-y-1.5 border-b border-white/10 pb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300 block">
                    Pemeran Utama
                  </span>
                  {castList.map((actor, i) => (
                    <div key={actor.name + i} className="leading-tight">
                      <div className="text-[11px] font-semibold text-white truncate">{actor.name}</div>
                      {actor.character && actor.character !== '-' && (
                        <div className="text-[11px] text-[#94a3b8] truncate">{actor.character}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <span className="text-xs font-medium text-[#cbd5e1] drop-shadow line-clamp-2">
                {backMeta}
              </span>
              <div className="bg-black/90 px-2.5 py-0.5 rounded text-[11px] font-bold text-white border border-white/10 shadow-sm">
                {backBadge}
              </div>
            </div>
          </div>
        </div>

        {/* Tombol Menu Konteks Fungsional */}
        <div ref={menuRef} className="absolute top-1.5 right-1.5 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerCastLoad();
              setMenuOpen((prev) => !prev);
            }}
            aria-label={`Opsi untuk ${title}`}
            aria-expanded={menuOpen}
            className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl transition cursor-pointer ${
              menuOpen
                ? 'bg-white text-[#090c13] shadow-lg'
                : 'bg-transparent text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] hover:bg-white hover:text-[#090c13] hover:shadow-lg hover:drop-shadow-none'
            }`}
          >
            <MoreVertical className="w-3.5 h-3.5" />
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
                <span>Buka Halaman Detail</span>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer Info */}
      <div className="pt-2 px-0.5 flex items-start justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-bold text-white line-clamp-1 group-hover:text-[#a78bfa] transition" title={title}>
            {title}
          </h4>
          <p className="text-[11px] text-[#94a3b8] mt-0.5 line-clamp-1 flex items-center gap-1 tabular-nums">
            {frontIcon === 'star' && <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
            <span>{frontBadge}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
