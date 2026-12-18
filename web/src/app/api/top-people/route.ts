// src/app/api/top-people/route.ts
import { NextResponse } from 'next/server';
import { getWatchHistory, getMediaCastCache, saveMediaCastCache, CachedCastPerson } from '@/lib/db';

const TRAKT_CLIENT_ID = '201dc70c5ec6af530f12f079ea1922733f6e1085ad7b02f36d8e011b75bcea7d';
const MAX_CAST_PER_TITLE = 10;
const BATCH_SIZE = 40;
const CONCURRENCY = 8;

interface UniqueMediaItem {
  key: string;
  type: 'movie' | 'show';
  slug: string;
  title: string;
}

function normalizeHeadshotUrl(raw?: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `https://${raw.replace(/^\/+/, '')}`;
}

async function fetchTraktCast(type: 'movie' | 'show', slug: string): Promise<{ ok: boolean; notFound?: boolean; cast: CachedCastPerson[] }> {
  try {
    const endpoint = type === 'show' ? 'shows' : 'movies';
    const res = await fetch(`https://api.trakt.tv/${endpoint}/${encodeURIComponent(slug)}/people?extended=full`, {
      headers: {
        'User-Agent': 'TraktLens/1.0',
        'Content-Type': 'application/json',
        'trakt-api-key': TRAKT_CLIENT_ID,
        'trakt-api-version': '2',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (res.status === 404) {
      return { ok: true, notFound: true, cast: [] };
    }
    if (!res.ok) {
      return { ok: false, cast: [] };
    }

    const data = await res.json();
    const rawCast = Array.isArray(data?.cast) ? data.cast : [];
    const seenCastSlugs = new Set<string>();
    const cast: CachedCastPerson[] = [];

    for (const c of rawCast.slice(0, MAX_CAST_PER_TITLE)) {
      const person = c?.person;
      if (!person?.name) continue;
      const pSlug = person.ids?.slug || person.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (seenCastSlugs.has(pSlug)) continue;
      seenCastSlugs.add(pSlug);

      const rawGender = person.gender;
      const gender: 'male' | 'female' | 'unknown' =
        rawGender === 'male' ? 'male' : rawGender === 'female' ? 'female' : 'unknown';

      const rawHeadshot = c.images?.headshot?.[0] || person.images?.headshot?.[0] || null;
      const rawCharacter = c.character || (Array.isArray(c.characters) ? c.characters[0] : '') || null;

      cast.push({
        name: person.name,
        slug: pSlug,
        gender,
        headshot: normalizeHeadshotUrl(rawHeadshot),
        character: rawCharacter,
        role: 'cast',
      });
    }

    const rawDirecting = Array.isArray(data?.crew?.directing) ? data.crew.directing : [];
    const seenDirectorSlugs = new Set<string>();
    for (const c of rawDirecting) {
      const isDirector =
        c?.job === 'Director' || (Array.isArray(c?.jobs) && c.jobs.includes('Director'));
      if (!isDirector) continue;
      const person = c?.person;
      if (!person?.name) continue;
      const pSlug = person.ids?.slug || person.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (seenDirectorSlugs.has(pSlug)) continue;
      seenDirectorSlugs.add(pSlug);

      const rawGender = person.gender;
      const gender: 'male' | 'female' | 'unknown' =
        rawGender === 'male' ? 'male' : rawGender === 'female' ? 'female' : 'unknown';

      const rawHeadshot = c.images?.headshot?.[0] || person.images?.headshot?.[0] || null;

      cast.push({
        name: person.name,
        slug: pSlug,
        gender,
        headshot: normalizeHeadshotUrl(rawHeadshot),
        character: 'Sutradara',
        role: 'director',
      });
    }

    return { ok: true, cast };
  } catch {
    return { ok: false, cast: [] };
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
    const castCache = await getMediaCastCache(allKeys);

    const missingMedia = allMedia.filter(m => {
      if (!(m.key in castCache)) return true;
      const cachedList = castCache[m.key];
      return Array.isArray(cachedList) && cachedList.some(p => !('character' in p) || !('role' in p));
    });
    const batchToFetch = missingMedia.slice(0, BATCH_SIZE);

    if (batchToFetch.length > 0) {
      const newlyFetched: Record<string, CachedCastPerson[]> = {};

      for (let i = 0; i < batchToFetch.length; i += CONCURRENCY) {
        const chunk = batchToFetch.slice(i, i + CONCURRENCY);
        const results = await Promise.all(
          chunk.map(async m => {
            const res = await fetchTraktCast(m.type, m.slug);
            return { media: m, res };
          })
        );

        for (const { media, res } of results) {
          if (res.ok) {
            newlyFetched[media.key] = res.cast;
            castCache[media.key] = res.cast;
          }
        }
      }

      if (Object.keys(newlyFetched).length > 0) {
        await saveMediaCastCache(newlyFetched);
      }
    }

    // Hitung jumlah judul per aktor/aktris berdasarkan gender, dan sutradara berdasarkan role
    interface PersonAccumulator {
      name: string;
      slug: string;
      gender: 'male' | 'female' | 'unknown';
      headshot: string | null;
      totalTitles: number;
      movieCount: number;
      showCount: number;
      mediaKeys: string[];
      sampleTitles: Array<{ title: string; type: 'movie' | 'show'; slug: string; character?: string | null }>;
    }

    const peopleMap = new Map<string, PersonAccumulator>();
    const directorsMap = new Map<string, PersonAccumulator>();

    for (const media of allMedia) {
      const castList = castCache[media.key];
      if (!castList || castList.length === 0) continue;

      const seenCastInTitle = new Set<string>();
      const seenDirectorInTitle = new Set<string>();

      for (const person of castList) {
        if (person.role === 'director') {
          if (seenDirectorInTitle.has(person.slug)) continue;
          seenDirectorInTitle.add(person.slug);

          let acc = directorsMap.get(person.slug);
          if (!acc) {
            acc = {
              name: person.name,
              slug: person.slug,
              gender: person.gender,
              headshot: person.headshot,
              totalTitles: 0,
              movieCount: 0,
              showCount: 0,
              mediaKeys: [],
              sampleTitles: [],
            };
            directorsMap.set(person.slug, acc);
          }

          if (!acc.headshot && person.headshot) {
            acc.headshot = person.headshot;
          }
          acc.totalTitles++;
          acc.mediaKeys.push(media.key);
          if (media.type === 'movie') acc.movieCount++;
          else acc.showCount++;

          if (acc.sampleTitles.length < 5) {
            acc.sampleTitles.push({
              title: media.title,
              type: media.type,
              slug: media.slug,
              character: 'Sutradara',
            });
          }
          continue;
        }

        if (person.gender !== 'male' && person.gender !== 'female') continue;
        const pKey = `${person.gender}:${person.slug}`;
        if (seenCastInTitle.has(pKey)) continue;
        seenCastInTitle.add(pKey);

        let acc = peopleMap.get(pKey);
        if (!acc) {
          acc = {
            name: person.name,
            slug: person.slug,
            gender: person.gender,
            headshot: person.headshot,
            totalTitles: 0,
            movieCount: 0,
            showCount: 0,
            mediaKeys: [],
            sampleTitles: [],
          };
          peopleMap.set(pKey, acc);
        }

        if (!acc.headshot && person.headshot) {
          acc.headshot = person.headshot;
        }
        acc.totalTitles++;
        acc.mediaKeys.push(media.key);
        if (media.type === 'movie') acc.movieCount++;
        else acc.showCount++;

        if (acc.sampleTitles.length < 5) {
          acc.sampleTitles.push({
            title: media.title,
            type: media.type,
            slug: media.slug,
            character: person.character || null,
          });
        }
      }
    }

    const allPeople = Array.from(peopleMap.values());
    const sortPeople = (a: PersonAccumulator, b: PersonAccumulator) =>
      b.totalTitles - a.totalTitles || b.movieCount - a.movieCount || a.name.localeCompare(b.name);

    const topActors = allPeople
      .filter(p => p.gender === 'male')
      .sort(sortPeople)
      .slice(0, 3);

    const topActresses = allPeople
      .filter(p => p.gender === 'female')
      .sort(sortPeople)
      .slice(0, 3);

    const topDirectors = Array.from(directorsMap.values())
      .sort(sortPeople)
      .slice(0, 3);

    const hasFullCache = (m: UniqueMediaItem) => {
      if (!(m.key in castCache)) return false;
      const list = castCache[m.key];
      return !Array.isArray(list) || !list.some(p => !('character' in p) || !('role' in p));
    };
    const cachedTitles = allMedia.filter(hasFullCache).length;
    const totalTitles = allMedia.length;
    const remainingMissing = totalTitles - cachedTitles;

    return NextResponse.json({
      success: true,
      topActors,
      topActresses,
      topDirectors,
      cachedTitles,
      totalTitles,
      isComplete: remainingMissing === 0,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message, topActors: [], topActresses: [], topDirectors: [] }, { status: 500 });
  }
}
