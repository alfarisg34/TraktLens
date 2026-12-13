// src/app/api/imdb-refresh/route.ts
import { NextResponse } from 'next/server';
import https from 'https';
import zlib from 'zlib';
import readline from 'readline';
import { getWatchHistory, updateImdbRatings } from '@/lib/db';

export const maxDuration = 60;

async function fetchOfficialImdbRatingsForIds(neededIds: Set<string>): Promise<Record<string, { rating: number; votes: number }>> {
  return new Promise((resolve, reject) => {
    const ratings: Record<string, { rating: number; votes: number }> = {};

    const req = https.get('https://datasets.imdbws.com/title.ratings.tsv.gz', (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Gagal mengunduh dataset IMDb (HTTP ${res.statusCode})`));
        res.resume();
        return;
      }

      const gunzip = zlib.createGunzip();
      const rl = readline.createInterface({ input: res.pipe(gunzip) });

      rl.on('line', (line) => {
        const parts = line.split('\t');
        if (parts.length < 3) return;
        const [id, ratingStr, votesStr] = parts;
        if (neededIds.has(id)) {
          const rating = parseFloat(ratingStr);
          const votes = parseInt(votesStr, 10);
          if (!isNaN(rating)) {
            ratings[id] = { rating, votes: isNaN(votes) ? 0 : votes };
          }
        }
      });

      rl.on('close', () => {
        resolve(ratings);
      });

      gunzip.on('error', reject);
      res.on('error', reject);
    });

    req.on('error', reject);
  });
}

export async function POST() {
  try {
    const data = await getWatchHistory({ sort: 'latest' });
    const neededIds = new Set<string>();

    data.items.forEach((it) => {
      if (it.type === 'movie' && it.imdb_id) {
        neededIds.add(it.imdb_id);
      }
    });

    if (neededIds.size === 0) {
      return NextResponse.json({
        success: true,
        uniqueMatched: 0,
        updatedCount: 0,
        message: 'Tidak ada film dengan imdb_id untuk diperbarui.',
      });
    }

    const ratingsMap = await fetchOfficialImdbRatingsForIds(neededIds);
    const result = await updateImdbRatings(ratingsMap);

    return NextResponse.json({
      success: true,
      ...result,
      totalUniqueMovies: neededIds.size,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Gagal memperbarui rating IMDb' },
      { status: 500 }
    );
  }
}
