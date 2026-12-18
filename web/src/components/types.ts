// src/components/types.ts

export interface CastMember {
  name: string;
  character: string;
}

export interface TopPersonStat {
  name: string;
  slug: string;
  gender: 'male' | 'female' | 'unknown';
  headshot: string | null;
  totalTitles: number;
  movieCount: number;
  showCount: number;
  mediaKeys: string[];
  sampleTitles: Array<{
    title: string;
    type: 'movie' | 'show';
    slug: string;
    character?: string | null;
  }>;
}

export interface TopStudioStat {
  name: string;
  slug: string;
  country: string | null;
  logo: string | null;
  totalTitles: number;
  movieCount: number;
  showCount: number;
  mediaKeys: string[];
  sampleTitles: Array<{
    title: string;
    type: 'movie' | 'show';
    slug: string;
  }>;
}

export interface WatchItem {
  id: number | string;
  type: 'movie' | 'episode';
  watched_at: string;
  title: string;
  slug: string;
  show_title?: string;
  show_slug?: string;
  season_number?: number;
  episode_number?: number;
  episode_title?: string;
  runtime_minutes: number;
  poster_url?: string | null;
  thumb_url?: string | null;
  genres?: string[];
  imdb_id?: string | null;
  imdb_rating?: number | null;
  imdb_votes?: number | null;
}

export interface RecapItem {
  key: string;
  type: 'movie' | 'show';
  title: string;
  slug: string;
  show_slug?: string;
  poster_url?: string | null;
  thumb_url?: string | null;
  genres: string[];
  totalMinutes: number;
  formattedHours: string;
  latestWatchedAt: string;
  watchCount: number;
  episodesCount: number;
  seasons: number[];
  episodes: WatchItem[];
  movieItem?: WatchItem;
}

export interface SummaryData {
  totalItems: number;
  movieCount: number;
  episodeCount: number;
  uniqueShowsCount: number;
  totalMinutes: number;
  formattedDuration: string;
  genresBreakdown: [string, number][];
}

export interface FunFactsData {
  longestMovie: {
    title: string;
    slug: string;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    genres?: string[];
  } | null;
  secondLongestMovie?: {
    title: string;
    slug: string;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    genres?: string[];
  } | null;
  shortestMovie: {
    title: string;
    slug: string;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    genres?: string[];
  } | null;
  topLongestMovies?: Array<{
    title: string;
    slug: string;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
  }>;
  topShortestMovies?: Array<{
    title: string;
    slug: string;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
  }>;
  avgMovieRuntime?: number;
  topHighestImdbMovies?: Array<{
    title: string;
    slug: string;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
    imdb_id?: string | null;
    imdb_rating?: number | null;
    imdb_votes?: number | null;
  }>;
  topLowestImdbMovies?: Array<{
    title: string;
    slug: string;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
    imdb_id?: string | null;
    imdb_rating?: number | null;
    imdb_votes?: number | null;
  }>;
  avgImdbRating?: number;
  topShows: Array<{
    title: string;
    slug?: string;
    episodes: number;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
  }>;
  topShowsByEpisodes?: Array<{
    title: string;
    slug?: string;
    episodes: number;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
  }>;
  topShowsByDuration?: Array<{
    title: string;
    slug?: string;
    episodes: number;
    runtimeMinutes: number;
    formattedDuration: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
  }>;
  rewatchedMovies: Array<{
    title: string;
    slug: string;
    count: number;
    runtimeMinutes?: number;
    totalDuration?: string;
    poster_url?: string | null;
    thumb_url?: string | null;
    genres?: string[];
    years?: number[];
  }>;
  totalRewatchCount?: number;
  watchRatio?: {
    movieCount: number;
    episodeCount: number;
    movieMinutes: number;
    episodeMinutes: number;
    movieFormattedHours: string;
    episodeFormattedHours: string;
    moviePercentCount: number;
    episodePercentCount: number;
    moviePercentDuration: number;
    episodePercentDuration: number;
  };
  dayOfWeekStats?: Array<{
    dayIdx: number;
    shortName: string;
    fullName: string;
    count: number;
    percent: number;
    relativeHeight: number;
  }>;
  monthOfYearStats?: Array<{
    monthIdx: number;
    shortName: string;
    fullName: string;
    count: number;
    percent: number;
    relativeHeight: number;
  }>;
  timeOfDayStats?: {
    morning: { label: string; timeRange: string; count: number; percent: number };
    afternoon: { label: string; timeRange: string; count: number; percent: number };
    evening: { label: string; timeRange: string; count: number; percent: number };
    night: { label: string; timeRange: string; count: number; percent: number };
  };
  busiestDay: {
    day: string;
    count: number;
    percent?: number;
  };
  busiestMonth?: {
    month: string;
    count: number;
    percent?: number;
  };
  peakHour: {
    hour: number;
    formatted: string;
    count: number;
    persona: string;
  };
  recordBingeDay: {
    realBinge: {
      date: string;
      formattedDate: string;
      count: number;
      formattedDuration: string;
    } | null;
    runnerUpBingeDays?: Array<{
      date: string;
      formattedDate: string;
      count: number;
      formattedDuration: string;
    }>;
    allTimeMaxDay: {
      date: string;
      formattedDate: string;
      count: number;
      formattedDuration: string;
    } | null;
  } | null;
  timelineMilestone?: {
    firstWatched: (WatchItem & { formattedDate: string }) | null;
    latestWatched: (WatchItem & { formattedDate: string }) | null;
    yearsSpan: number;
  };
}

// Singleton Date/Time Formatters (WIB) untuk performa rendering tinggi
export const WIB_DATE_KEY_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
export const WIB_TIME_FMT = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});
export const WIB_SHORT_DATE_FMT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Jakarta',
});
export const WIB_SHORT_DATE_YEAR_FMT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});
export const WIB_GROUP_DATE_FMT = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Asia/Jakarta',
});

export function formatReadableDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h} j ${m} mnt`;
  if (h > 0) return `${h} j`;
  return `${m} mnt`;
}
