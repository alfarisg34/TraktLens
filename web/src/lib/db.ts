// src/lib/db.ts
import { neon, NeonQueryFunction } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';

export interface WatchItem {
  id: number | string;
  user_id: string;
  type: 'movie' | 'episode';
  watched_at: string;
  action: string;
  title: string;
  slug: string;
  trakt_id?: number | null;
  imdb_id?: string | null;
  imdb_rating?: number | null;
  imdb_votes?: number | null;
  tmdb_id?: number | null;
  show_title?: string | null;
  show_slug?: string | null;
  season_number?: number | null;
  episode_number?: number | null;
  episode_title?: string | null;
  runtime_minutes: number;
  poster_url?: string | null;
  thumb_url?: string | null;
  genres?: string[];
  created_at?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  avatar_url?: string | null;
  updated_at?: string;
}

const LOCAL_DATA_DIR = path.join(process.cwd(), '.data');
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, 'history.json');

function ensureLocalFile() {
  if (!fs.existsSync(LOCAL_DATA_DIR)) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_DATA_FILE)) {
    fs.writeFileSync(LOCAL_DATA_FILE, JSON.stringify({ user: null, items: [] }), 'utf-8');
  }
}

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

async function safeWriteLocalFile(content: string, maxAttempts = 15): Promise<void> {
  ensureLocalFile();
  const tempFile = path.join(LOCAL_DATA_DIR, `.tmp_${Date.now()}_${Math.random().toString(36).slice(2)}.json`);

  // Step 1: Write to temp file first (never collides with watchers of history.json)
  fs.writeFileSync(tempFile, content, 'utf-8');

  // Step 2: Atomic copy/replace with generous retry loop for Windows file handles
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      fs.copyFileSync(tempFile, LOCAL_DATA_FILE);
      try {
        fs.unlinkSync(tempFile);
      } catch {}
      return;
    } catch (err: any) {
      if (attempt === maxAttempts - 1) {
        try {
          fs.unlinkSync(tempFile);
        } catch {}
        try {
          fs.writeFileSync(LOCAL_DATA_FILE, content, 'utf-8');
          return;
        } catch {
          throw err;
        }
      }
      await sleep(100 + attempt * 50);
    }
  }
}

function readLocalData(): { user: UserProfile | null; items: WatchItem[] } {
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      ensureLocalFile();
      const raw = fs.readFileSync(LOCAL_DATA_FILE, 'utf-8');
      if (raw && raw.trim().length > 0) {
        return JSON.parse(raw);
      }
    } catch {
      if (attempt === 9) return { user: null, items: [] };
      const start = Date.now();
      while (Date.now() - start < 30) {}
    }
  }
  return { user: null, items: [] };
}

function writeLocalData(data: { user: UserProfile | null; items: WatchItem[] }) {
  ensureLocalFile();
  try {
    fs.writeFileSync(LOCAL_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    safeWriteLocalFile(JSON.stringify(data, null, 2)).catch(console.error);
  }
}

let localWriteQueue: Promise<any> = Promise.resolve();

let sqlClient: NeonQueryFunction<false, false> | null = null;

export function getDb() {
  const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (dbUrl && !sqlClient) {
    sqlClient = neon(dbUrl);
  }
  return sqlClient;
}

export async function initDbSchema() {
  const sql = getDb();
  if (!sql) return;

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) PRIMARY KEY,
      username VARCHAR(100) NOT NULL,
      avatar_url TEXT,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS watch_history (
      id BIGINT PRIMARY KEY,
      user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(20) NOT NULL,
      watched_at TIMESTAMP WITH TIME ZONE NOT NULL,
      action VARCHAR(20) DEFAULT 'watch',
      title TEXT NOT NULL,
      slug TEXT NOT NULL,
      trakt_id INTEGER,
      imdb_id VARCHAR(30),
      tmdb_id INTEGER,
      show_title TEXT,
      show_slug TEXT,
      season_number INTEGER,
      episode_number INTEGER,
      episode_title TEXT,
      runtime_minutes INTEGER DEFAULT 0,
      poster_url TEXT,
      thumb_url TEXT,
      genres JSONB DEFAULT '[]'::jsonb,
      imdb_rating NUMERIC(3,1),
      imdb_votes INTEGER,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;

  await sql`ALTER TABLE watch_history ADD COLUMN IF NOT EXISTS imdb_rating NUMERIC(3,1);`;
  await sql`ALTER TABLE watch_history ADD COLUMN IF NOT EXISTS imdb_votes INTEGER;`;
}

export async function saveSyncData(user: UserProfile, items: WatchItem[]) {
  const sql = getDb();

  if (sql) {
    await initDbSchema();
    // Upsert User
    await sql`
      INSERT INTO users (id, username, avatar_url, updated_at)
      VALUES (${user.id}, ${user.username}, ${user.avatar_url || null}, NOW())
      ON CONFLICT (id) DO UPDATE SET
        username = EXCLUDED.username,
        avatar_url = EXCLUDED.avatar_url,
        updated_at = NOW();
    `;

    // Upsert Items with batch concurrency to stay well within serverless timeouts
    const BATCH_CONCURRENCY = 25;
    for (let i = 0; i < items.length; i += BATCH_CONCURRENCY) {
      const batch = items.slice(i, i + BATCH_CONCURRENCY);
      await Promise.all(batch.map(item => sql`
        INSERT INTO watch_history (
          id, user_id, type, watched_at, action,
          title, slug, trakt_id, imdb_id, tmdb_id,
          show_title, show_slug, season_number, episode_number, episode_title,
          runtime_minutes, poster_url, thumb_url, genres, imdb_rating, imdb_votes
        ) VALUES (
          ${item.id}, ${user.id}, ${item.type}, ${item.watched_at || new Date().toISOString()}, ${item.action || 'watch'},
          ${item.title}, ${item.slug}, ${item.trakt_id || null}, ${item.imdb_id || null}, ${item.tmdb_id || null},
          ${item.show_title || null}, ${item.show_slug || null}, ${item.season_number || null}, ${item.episode_number || null}, ${item.episode_title || null},
          ${item.runtime_minutes || 0}, ${item.poster_url || null}, ${item.thumb_url || null}, ${JSON.stringify(item.genres || [])},
          ${item.imdb_rating ?? null}, ${item.imdb_votes ?? null}
        )
        ON CONFLICT (id) DO UPDATE SET
          watched_at = EXCLUDED.watched_at,
          runtime_minutes = EXCLUDED.runtime_minutes,
          poster_url = EXCLUDED.poster_url,
          thumb_url = EXCLUDED.thumb_url,
          imdb_rating = COALESCE(EXCLUDED.imdb_rating, watch_history.imdb_rating),
          imdb_votes = COALESCE(EXCLUDED.imdb_votes, watch_history.imdb_votes);
      `));
    }

    return { mode: 'neon', count: items.length };
  } else {
    // Local File Fallback with sequential queue to prevent Windows file locking issues
    const operation = localWriteQueue.then(async () => {
      let current = readLocalData();
      const itemMap = new Map<string, WatchItem>();
      
      current.items.forEach(it => itemMap.set(String(it.id), it));
      items.forEach(it => {
        const existing = itemMap.get(String(it.id));
        itemMap.set(String(it.id), {
          ...it,
          imdb_rating: it.imdb_rating ?? existing?.imdb_rating ?? null,
          imdb_votes: it.imdb_votes ?? existing?.imdb_votes ?? null,
        });
      });

      const updatedItems = Array.from(itemMap.values()).sort(
        (a, b) => new Date(b.watched_at).getTime() - new Date(a.watched_at).getTime()
      );

      const content = JSON.stringify({ user, items: updatedItems }, null, 2);

      // Safe atomic write with backoff queue
      await safeWriteLocalFile(content);

      return { mode: 'local', count: items.length, total: updatedItems.length };
    });

    localWriteQueue = operation.catch(() => {});
    return await operation;
  }
}

export interface HistoryFilters {
  startDate?: string;
  endDate?: string;
  type?: string;
  genre?: string;
  minRuntime?: number;
  maxRuntime?: number;
  sort?: string;
}

export async function getWatchHistory(filters?: HistoryFilters) {
  const sql = getDb();

  if (sql) {
    await initDbSchema();
    const startDateParam = filters?.startDate ? new Date(filters.startDate).toISOString() : null;
    const endDateParam = filters?.endDate ? new Date(filters.endDate).toISOString() : null;
    const typeParam = filters?.type && filters.type !== 'all' ? filters.type : null;
    const genreParam = filters?.genre && filters.genre !== 'all' ? filters.genre : null;
    const minRuntimeParam = typeof filters?.minRuntime === 'number' ? filters.minRuntime : null;
    const maxRuntimeParam = typeof filters?.maxRuntime === 'number' ? filters.maxRuntime : null;

    const userRows = await sql`SELECT * FROM users LIMIT 1`;
    const yearRows = await sql`
      SELECT DISTINCT EXTRACT(YEAR FROM watched_at)::integer AS year
      FROM watch_history
      ORDER BY year DESC
    `;
    const availableYears = yearRows.map((r: any) => r.year).filter((y: any) => typeof y === 'number' && !isNaN(y));

    // Dynamic sorting
    let orderBy = sql`ORDER BY watched_at DESC`;
    if (filters?.sort === 'oldest') {
      orderBy = sql`ORDER BY watched_at ASC`;
    } else if (filters?.sort === 'runtime_desc') {
      orderBy = sql`ORDER BY runtime_minutes DESC, watched_at DESC`;
    } else if (filters?.sort === 'runtime_asc') {
      orderBy = sql`ORDER BY runtime_minutes ASC, watched_at DESC`;
    }

    const items = (await sql`
      SELECT * FROM watch_history
      WHERE (${startDateParam}::timestamptz IS NULL OR watched_at >= ${startDateParam}::timestamptz)
        AND (${endDateParam}::timestamptz IS NULL OR watched_at <= ${endDateParam}::timestamptz)
        AND (${typeParam}::text IS NULL OR type = ${typeParam}::text)
        AND (${genreParam}::text IS NULL OR genres::text ILIKE '%' || ${genreParam} || '%')
        AND (${minRuntimeParam}::integer IS NULL OR runtime_minutes >= ${minRuntimeParam}::integer)
        AND (${maxRuntimeParam}::integer IS NULL OR runtime_minutes <= ${maxRuntimeParam}::integer)
      ${orderBy}
    `) as WatchItem[];

    // Extract available genres from full dataset
    const genreRows = await sql`
      SELECT DISTINCT jsonb_array_elements_text(genres) as genre
      FROM watch_history
      WHERE genres IS NOT NULL AND jsonb_array_length(genres) > 0
      ORDER BY genre ASC
    `;
    const availableGenres = genreRows.map((r: any) => r.genre).filter(Boolean);

    return {
      user: userRows[0] || null,
      items,
      availableYears,
      availableGenres,
      isNeon: true
    };
  } else {
    const data = readLocalData();
    const availableYears = Array.from(
      new Set(data.items.map(it => new Date(it.watched_at).getFullYear()))
    ).filter(y => typeof y === 'number' && !isNaN(y)).sort((a, b) => b - a);

    const genreSet = new Set<string>();
    data.items.forEach(it => {
      if (Array.isArray(it.genres)) it.genres.forEach(g => genreSet.add(g));
    });
    const availableGenres = Array.from(genreSet).sort();

    let items = data.items;

    if (filters?.startDate) {
      const start = new Date(filters.startDate).getTime();
      items = items.filter(it => new Date(it.watched_at).getTime() >= start);
    }
    if (filters?.endDate) {
      const end = new Date(filters.endDate).getTime();
      items = items.filter(it => new Date(it.watched_at).getTime() <= end);
    }
    if (filters?.type && filters.type !== 'all') {
      items = items.filter(it => it.type === filters.type);
    }
    if (filters?.genre && filters.genre !== 'all') {
      items = items.filter(it => Array.isArray(it.genres) && it.genres.includes(filters.genre!));
    }
    if (typeof filters?.minRuntime === 'number') {
      items = items.filter(it => (it.runtime_minutes || 0) >= filters.minRuntime!);
    }
    if (typeof filters?.maxRuntime === 'number') {
      items = items.filter(it => (it.runtime_minutes || 0) <= filters.maxRuntime!);
    }

    if (filters?.sort === 'oldest') {
      items.sort((a, b) => new Date(a.watched_at).getTime() - new Date(b.watched_at).getTime());
    } else if (filters?.sort === 'runtime_desc') {
      items.sort((a, b) => (b.runtime_minutes || 0) - (a.runtime_minutes || 0));
    } else if (filters?.sort === 'runtime_asc') {
      items.sort((a, b) => (a.runtime_minutes || 0) - (b.runtime_minutes || 0));
    } else {
      items.sort((a, b) => new Date(b.watched_at).getTime() - new Date(a.watched_at).getTime());
    }

    return {
      user: data.user,
      items,
      availableYears,
      availableGenres,
      isNeon: false
    };
  }
}

export async function deleteHistoryItem(id: string | number) {
  const sql = getDb();
  if (sql) {
    await initDbSchema();
    await sql`DELETE FROM watch_history WHERE id = ${id}`;
    return { mode: 'neon', success: true, deletedId: id };
  } else {
    const operation = localWriteQueue.then(async () => {
      let current = readLocalData();
      current.items = current.items.filter(it => String(it.id) !== String(id));
      const content = JSON.stringify(current, null, 2);
      await safeWriteLocalFile(content);
      return { mode: 'local', success: true, deletedId: id, total: current.items.length };
    });

    localWriteQueue = operation.catch(() => {});
    return await operation;
  }
}

export async function updateImdbRatings(ratingsMap: Record<string, { rating: number; votes: number }>) {
  const entries = Object.entries(ratingsMap);
  const sql = getDb();

  if (sql) {
    await initDbSchema();
    const BATCH_CONCURRENCY = 25;
    for (let i = 0; i < entries.length; i += BATCH_CONCURRENCY) {
      const batch = entries.slice(i, i + BATCH_CONCURRENCY);
      await Promise.all(
        batch.map(([imdbId, info]) => sql`
          UPDATE watch_history
          SET imdb_rating = ${info.rating}, imdb_votes = ${info.votes}
          WHERE imdb_id = ${imdbId};
        `)
      );
    }
    return { mode: 'neon', uniqueMatched: entries.length, updatedCount: entries.length };
  } else {
    const operation = localWriteQueue.then(async () => {
      const current = readLocalData();
      let updatedCount = 0;
      current.items = current.items.map(it => {
        if (it.imdb_id && ratingsMap[it.imdb_id]) {
          updatedCount++;
          return {
            ...it,
            imdb_rating: ratingsMap[it.imdb_id].rating,
            imdb_votes: ratingsMap[it.imdb_id].votes,
          };
        }
        return it;
      });
      await safeWriteLocalFile(JSON.stringify(current, null, 2));
      return { mode: 'local', uniqueMatched: entries.length, updatedCount };
    });

    localWriteQueue = operation.catch(() => {});
    return await operation;
  }
}

export interface CachedCastPerson {
  name: string;
  slug: string;
  gender: 'male' | 'female' | 'unknown';
  headshot: string | null;
  character?: string | null;
  role?: 'cast' | 'director';
}

const LOCAL_PEOPLE_CACHE_FILE = path.join(LOCAL_DATA_DIR, 'people-cache.json');
let peopleCacheWriteQueue: Promise<any> = Promise.resolve();

function readLocalPeopleCache(): Record<string, CachedCastPerson[]> {
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_PEOPLE_CACHE_FILE)) return {};
    const raw = fs.readFileSync(LOCAL_PEOPLE_CACHE_FILE, 'utf-8');
    return raw && raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function writeLocalPeopleCache(cacheMap: Record<string, CachedCastPerson[]>): Promise<void> {
  if (!fs.existsSync(LOCAL_DATA_DIR)) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  }
  const tempFile = path.join(LOCAL_DATA_DIR, `.tmp_people_${Date.now()}_${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(tempFile, JSON.stringify(cacheMap), 'utf-8');
  try {
    fs.copyFileSync(tempFile, LOCAL_PEOPLE_CACHE_FILE);
    try { fs.unlinkSync(tempFile); } catch {}
  } catch {
    try { fs.unlinkSync(tempFile); } catch {}
    fs.writeFileSync(LOCAL_PEOPLE_CACHE_FILE, JSON.stringify(cacheMap), 'utf-8');
  }
}

let castSchemaInitialized = false;
async function ensureCastCacheSchema(sql: NeonQueryFunction<false, false>) {
  if (castSchemaInitialized) return;
  await sql`
    CREATE TABLE IF NOT EXISTS media_cast_cache (
      media_key TEXT PRIMARY KEY,
      cast_json JSONB NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  castSchemaInitialized = true;
}

export async function getMediaCastCache(keys: string[]): Promise<Record<string, CachedCastPerson[]>> {
  if (keys.length === 0) return {};
  const sql = getDb();
  if (sql) {
    await ensureCastCacheSchema(sql);
    const result: Record<string, CachedCastPerson[]> = {};
    const CHUNK = 400;
    for (let i = 0; i < keys.length; i += CHUNK) {
      const slice = keys.slice(i, i + CHUNK);
      const rows = await sql`
        SELECT media_key, cast_json
        FROM media_cast_cache
        WHERE media_key = ANY(${slice})
      `;
      for (const row of rows) {
        result[row.media_key] = Array.isArray(row.cast_json) ? row.cast_json : [];
      }
    }
    return result;
  } else {
    const all = readLocalPeopleCache();
    const result: Record<string, CachedCastPerson[]> = {};
    for (const k of keys) {
      if (all[k]) result[k] = all[k];
    }
    return result;
  }
}

export async function saveMediaCastCache(entries: Record<string, CachedCastPerson[]>): Promise<void> {
  const pairs = Object.entries(entries);
  if (pairs.length === 0) return;
  const sql = getDb();
  if (sql) {
    await ensureCastCacheSchema(sql);
    const CONCURRENCY = 20;
    for (let i = 0; i < pairs.length; i += CONCURRENCY) {
      const batch = pairs.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(([mediaKey, castList]) => sql`
          INSERT INTO media_cast_cache (media_key, cast_json, updated_at)
          VALUES (${mediaKey}, ${JSON.stringify(castList)}::jsonb, NOW())
          ON CONFLICT (media_key) DO UPDATE SET
            cast_json = EXCLUDED.cast_json,
            updated_at = NOW();
        `)
      );
    }
  } else {
    const operation = peopleCacheWriteQueue.then(async () => {
      const current = readLocalPeopleCache();
      Object.assign(current, entries);
      await writeLocalPeopleCache(current);
    });
    peopleCacheWriteQueue = operation.catch(() => {});
    await operation;
  }
}

export interface CachedStudio {
  name: string;
  slug: string;
  country: string | null;
  logo: string | null;
}

const LOCAL_STUDIO_CACHE_FILE = path.join(LOCAL_DATA_DIR, 'studio-cache.json');
let studioCacheWriteQueue: Promise<any> = Promise.resolve();

function readLocalStudioCache(): Record<string, CachedStudio[]> {
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_STUDIO_CACHE_FILE)) return {};
    const raw = fs.readFileSync(LOCAL_STUDIO_CACHE_FILE, 'utf-8');
    return raw && raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function writeLocalStudioCache(cacheMap: Record<string, CachedStudio[]>): Promise<void> {
  if (!fs.existsSync(LOCAL_DATA_DIR)) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  }
  const tempFile = path.join(LOCAL_DATA_DIR, `.tmp_studio_${Date.now()}_${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(tempFile, JSON.stringify(cacheMap), 'utf-8');
  try {
    fs.copyFileSync(tempFile, LOCAL_STUDIO_CACHE_FILE);
    try { fs.unlinkSync(tempFile); } catch {}
  } catch {
    try { fs.unlinkSync(tempFile); } catch {}
    fs.writeFileSync(LOCAL_STUDIO_CACHE_FILE, JSON.stringify(cacheMap), 'utf-8');
  }
}

let studioSchemaInitialized = false;
async function ensureStudioCacheSchema(sql: NeonQueryFunction<false, false>) {
  if (studioSchemaInitialized) return;
  await sql`
    CREATE TABLE IF NOT EXISTS media_studio_cache (
      media_key TEXT PRIMARY KEY,
      studios_json JSONB NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  studioSchemaInitialized = true;
}

export async function getMediaStudioCache(keys: string[]): Promise<Record<string, CachedStudio[]>> {
  if (keys.length === 0) return {};
  const sql = getDb();
  if (sql) {
    await ensureStudioCacheSchema(sql);
    const result: Record<string, CachedStudio[]> = {};
    const CHUNK = 400;
    for (let i = 0; i < keys.length; i += CHUNK) {
      const slice = keys.slice(i, i + CHUNK);
      const rows = await sql`
        SELECT media_key, studios_json
        FROM media_studio_cache
        WHERE media_key = ANY(${slice})
      `;
      for (const row of rows) {
        result[row.media_key] = Array.isArray(row.studios_json) ? row.studios_json : [];
      }
    }
    return result;
  } else {
    const all = readLocalStudioCache();
    const result: Record<string, CachedStudio[]> = {};
    for (const k of keys) {
      if (all[k]) result[k] = all[k];
    }
    return result;
  }
}

export async function saveMediaStudioCache(entries: Record<string, CachedStudio[]>): Promise<void> {
  const pairs = Object.entries(entries);
  if (pairs.length === 0) return;
  const sql = getDb();
  if (sql) {
    await ensureStudioCacheSchema(sql);
    const CONCURRENCY = 20;
    for (let i = 0; i < pairs.length; i += CONCURRENCY) {
      const batch = pairs.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(([mediaKey, studioList]) => sql`
          INSERT INTO media_studio_cache (media_key, studios_json, updated_at)
          VALUES (${mediaKey}, ${JSON.stringify(studioList)}::jsonb, NOW())
          ON CONFLICT (media_key) DO UPDATE SET
            studios_json = EXCLUDED.studios_json,
            updated_at = NOW();
        `)
      );
    }
  } else {
    const operation = studioCacheWriteQueue.then(async () => {
      const current = readLocalStudioCache();
      Object.assign(current, entries);
      await writeLocalStudioCache(current);
    });
    studioCacheWriteQueue = operation.catch(() => {});
    await operation;
  }
}
