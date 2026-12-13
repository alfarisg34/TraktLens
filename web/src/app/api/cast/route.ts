// src/app/api/cast/route.ts
import { NextResponse } from 'next/server';

export interface CastMember {
  name: string;
  character: string;
}

const TRAKT_CLIENT_ID = '201dc70c5ec6af530f12f079ea1922733f6e1085ad7b02f36d8e011b75bcea7d';

// Cache in-memory agar tidak memanggil Trakt API berulang kali untuk judul yang sama
const castMemoryCache = new Map<string, CastMember[]>();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') === 'show' ? 'show' : 'movie';
    const slug = searchParams.get('slug')?.trim();

    if (!slug) {
      return NextResponse.json({ success: false, cast: [], error: 'Slug diperlukan' }, { status: 400 });
    }

    const cacheKey = `${type}:${slug}`;
    if (castMemoryCache.has(cacheKey)) {
      return NextResponse.json({
        success: true,
        cached: true,
        cast: castMemoryCache.get(cacheKey),
      });
    }

    const endpoint = type === 'show' ? 'shows' : 'movies';
    const res = await fetch(`https://api.trakt.tv/${endpoint}/${encodeURIComponent(slug)}/people`, {
      headers: {
        'User-Agent': 'TraktLens/1.0',
        'Content-Type': 'application/json',
        'trakt-api-key': TRAKT_CLIENT_ID,
        'trakt-api-version': '2',
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      return NextResponse.json({ success: false, cast: [], error: `Trakt HTTP ${res.status}` }, { status: 200 });
    }

    const data = await res.json();
    const rawCast = Array.isArray(data?.cast) ? data.cast : [];
    const top3: CastMember[] = rawCast.slice(0, 3).map((c: any) => ({
      name: c.person?.name || 'Unknown',
      character: c.character || (Array.isArray(c.characters) ? c.characters[0] : '') || '-',
    }));

    castMemoryCache.set(cacheKey, top3);

    return NextResponse.json({
      success: true,
      cached: false,
      cast: top3,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, cast: [], error: err.message }, { status: 200 });
  }
}
