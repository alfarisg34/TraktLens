// src/app/api/top-studios/route.ts
import { NextResponse } from 'next/server';
import { getWatchHistory, getMediaStudioCache, saveMediaStudioCache, CachedStudio } from '@/lib/db';

const TRAKT_CLIENT_ID = '201dc70c5ec6af530f12f079ea1922733f6e1085ad7b02f36d8e011b75bcea7d';
const BATCH_SIZE = 50;
const CONCURRENCY = 10;

// In-memory cache untuk logo studio agar lookup TMDB/Wikidata hanya 1x per studio
const studioLogoMemoryCache = new Map<string, string>();

async function resolveStudioLogo(name: string, slug: string, tmdbId?: number | null): Promise<string | null> {
  if (studioLogoMemoryCache.has(slug)) {
    return studioLogoMemoryCache.get(slug) ?? null;
  }

  let logoUrl: string | null = null;

  // 1. Jika TMDB_API_KEY dikonfigurasi dan tmdbId tersedia, gunakan TMDB Company API
  const tmdbKey = process.env.TMDB_API_KEY;
  if (tmdbKey && tmdbId) {
    try {
      const res = await fetch(`https://api.themoviedb.org/3/company/${tmdbId}?api_key=${encodeURIComponent(tmdbKey)}`, {
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.logo_path) {
          logoUrl = `https://image.tmdb.org/t/p/w500${data.logo_path}`;
        }
      }
    } catch {
      // fallback ke Wikidata
    }
  }

  // 2. Fallback: Wikidata P154 (official logo image) tanpa API key (cek hingga 5 kandidat)
  if (!logoUrl) {
    try {
      const searchRes = await fetch(
        `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(name)}&language=en&format=json&limit=5`,
        { headers: { 'User-Agent': 'TraktLens/1.0' }, signal: AbortSignal.timeout(6000) }
      );
      if (searchRes.ok) {
        const searchData = await searchRes.json();
        const ids: string[] = (searchData?.search || []).map((x: any) => x.id).filter(Boolean);
        if (ids.length > 0) {
          const entityRes = await fetch(
            `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(ids.join('|'))}&props=claims|descriptions&format=json`,
            { headers: { 'User-Agent': 'TraktLens/1.0' }, signal: AbortSignal.timeout(6000) }
          );
          if (entityRes.ok) {
            const entityData = await entityRes.json();
            const entities = entityData?.entities || {};
            // Prioritaskan entitas yang deskripsinya berkaitan dengan film/studio/production/television/animation
            const studioDescRegex = /film|studio|production|television|entertainment|animation|media|company/i;
            let bestFile: string | null = null;
            for (const id of ids) {
              const ent = entities[id];
              const fileName = ent?.claims?.P154?.[0]?.mainsnak?.datavalue?.value;
              if (typeof fileName !== 'string' || !fileName) continue;
              const desc = ent?.descriptions?.en?.value || '';
              if (studioDescRegex.test(desc)) {
                bestFile = fileName;
                break;
              }
              if (!bestFile) bestFile = fileName;
            }
            if (bestFile) {
              logoUrl = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(bestFile)}?width=400`;
            }
          }
        }
      }
    } catch {
      // abaikan error sementara agar tidak men-cache null secara permanen
    }
  }

  if (logoUrl) {
    studioLogoMemoryCache.set(slug, logoUrl);
  }
  return logoUrl;
}

interface UniqueMediaItem {
  key: string;
  type: 'movie' | 'show';
  slug: string;
  title: string;
}

function normalizeLogoUrl(raw?: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `https://${raw.replace(/^\/+/, '')}`;
}

async function fetchTraktStudios(type: 'movie' | 'show', slug: string): Promise<{ ok: boolean; studios: CachedStudio[] }> {
  try {
    const endpoint = type === 'show' ? 'shows' : 'movies';
    const res = await fetch(`https://api.trakt.tv/${endpoint}/${encodeURIComponent(slug)}/studios`, {
      headers: {
        'User-Agent': 'TraktLens/1.0',
        'Content-Type': 'application/json',
        'trakt-api-key': TRAKT_CLIENT_ID,
        'trakt-api-version': '2',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (res.status === 404) {
      return { ok: true, studios: [] };
    }
    if (!res.ok) {
      return { ok: false, studios: [] };
    }

    const data = await res.json();
    const rawStudios = Array.isArray(data) ? data : [];
    const seenSlugs = new Set<string>();
    const studios: CachedStudio[] = [];

    for (const s of rawStudios) {
      if (!s?.name) continue;
      const sSlug = s.ids?.slug || s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (seenSlugs.has(sSlug)) continue;
      seenSlugs.add(sSlug);

      const rawLogo = s.images?.logo?.[0] || null;
      studios.push({
        name: s.name,
        slug: sSlug,
        country: typeof s.country === 'string' && s.country ? s.country.toUpperCase() : null,
        logo: normalizeLogoUrl(rawLogo),
      });
    }

    return { ok: true, studios };
  } catch {
    return { ok: false, studios: [] };
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const type = searchParams.get('type') || undefined;
    const genre = searchParams.get('genre') || undefined;
    const minRuntimeStr = searchParams.get('minRuntime');
    const maxRuntimeStr = searchParams.get('maxRuntime');

    const minRuntime = minRuntimeStr ? parseInt(minRuntimeStr, 10) : undefined;
    const maxRuntime = maxRuntimeStr ? parseInt(maxRuntimeStr, 10) : undefined;

    const data = await getWatchHistory({
      startDate,
      endDate,
      type,
      genre,
      minRuntime,
      maxRuntime,
    });

    // Kumpulkan judul unik: 1 film = 1 judul, 1 serial (show_slug) = 1 judul besar
    const uniqueMediaMap = new Map<string, UniqueMediaItem>();
    for (const it of data.items) {
      if (it.type === 'movie') {
        if (!it.slug) continue;
        const key = `movie:${it.slug}`;
        if (!uniqueMediaMap.has(key)) {
          uniqueMediaMap.set(key, {
            key,
            type: 'movie',
            slug: it.slug,
            title: it.title,
          });
        }
      } else {
        const showSlug = it.show_slug || it.slug;
        if (!showSlug) continue;
        const key = `show:${showSlug}`;
        if (!uniqueMediaMap.has(key)) {
          uniqueMediaMap.set(key, {
            key,
            type: 'show',
            slug: showSlug,
            title: it.show_title || it.title,
          });
        }
      }
    }

    const allMedia = Array.from(uniqueMediaMap.values());
    const allKeys = allMedia.map(m => m.key);
    const studioCache = await getMediaStudioCache(allKeys);

    const missingMedia = allMedia.filter(m => !(m.key in studioCache));
    const batchToFetch = missingMedia.slice(0, BATCH_SIZE);

    if (batchToFetch.length > 0) {
      const newlyFetched: Record<string, CachedStudio[]> = {};

      for (let i = 0; i < batchToFetch.length; i += CONCURRENCY) {
        const chunk = batchToFetch.slice(i, i + CONCURRENCY);
        const results = await Promise.all(
          chunk.map(async m => {
            const res = await fetchTraktStudios(m.type, m.slug);
            return { media: m, res };
          })
        );

        for (const { media, res } of results) {
          if (res.ok) {
            newlyFetched[media.key] = res.studios;
            studioCache[media.key] = res.studios;
          }
        }
      }

      if (Object.keys(newlyFetched).length > 0) {
        await saveMediaStudioCache(newlyFetched);
      }
    }

    interface StudioAccumulator {
      name: string;
      slug: string;
      country: string | null;
      logo: string | null;
      totalTitles: number;
      movieCount: number;
      showCount: number;
      mediaKeys: string[];
      sampleTitles: Array<{ title: string; type: 'movie' | 'show'; slug: string }>;
    }

    const studioMap = new Map<string, StudioAccumulator>();

    for (const media of allMedia) {
      const studioList = studioCache[media.key];
      if (!studioList || studioList.length === 0) continue;

      const seenInTitle = new Set<string>();
      for (const studio of studioList) {
        if (seenInTitle.has(studio.slug)) continue;
        seenInTitle.add(studio.slug);

        let acc = studioMap.get(studio.slug);
        if (!acc) {
          acc = {
            name: studio.name,
            slug: studio.slug,
            country: studio.country,
            logo: studio.logo,
            totalTitles: 0,
            movieCount: 0,
            showCount: 0,
            mediaKeys: [],
            sampleTitles: [],
          };
          studioMap.set(studio.slug, acc);
        }

        if (!acc.logo && studio.logo) acc.logo = studio.logo;
        if (!acc.country && studio.country) acc.country = studio.country;
        acc.totalTitles++;
        acc.mediaKeys.push(media.key);
        if (media.type === 'movie') acc.movieCount++;
        else acc.showCount++;

        if (acc.sampleTitles.length < 5) {
          acc.sampleTitles.push({
            title: media.title,
            type: media.type,
            slug: media.slug,
          });
        }
      }
    }

    const topStudios = Array.from(studioMap.values())
      .sort((a, b) => b.totalTitles - a.totalTitles || b.movieCount - a.movieCount || a.name.localeCompare(b.name))
      .slice(0, 3);

    // Ambil logo resmi untuk Top 3 Studio (TMDB API jika ada key, atau Wikidata P154)
    await Promise.all(
      topStudios.map(async (studio) => {
        if (!studio.logo) {
          studio.logo = await resolveStudioLogo(studio.name, studio.slug);
        }
      })
    );

    const cachedTitles = allMedia.filter(m => m.key in studioCache).length;
    const totalTitles = allMedia.length;
    const remainingMissing = totalTitles - cachedTitles;

    return NextResponse.json({
      success: true,
      topStudios,
      cachedTitles,
      totalTitles,
      isComplete: remainingMissing === 0,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message, topStudios: [] }, { status: 500 });
  }
}
