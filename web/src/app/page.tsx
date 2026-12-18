'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { 
  Film, 
  Tv, 
  Clock, 
  Calendar, 
  Filter, 
  RefreshCw, 
  Sparkles, 
  PlayCircle, 
  ExternalLink, 
  Layers, 
  Database, 
  Search, 
  Star, 
  SlidersHorizontal, 
  X, 
  RotateCcw, 
  Check,
  Trophy,
  Flame,
  Repeat,
  Zap,
  Award,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  BarChart3,
  PieChart,
  Milestone,
  Activity,
  Percent,
  ArrowRight,
  Trash2,
  LayoutGrid,
  AlertTriangle,
  Users,
  Clapperboard
} from 'lucide-react';
import {
  CastMember,
  TopPersonStat,
  TopStudioStat,
  WatchItem,
  RecapItem,
  SummaryData,
  FunFactsData,
  WIB_GROUP_DATE_FMT,
  WIB_DATE_KEY_FMT,
  formatReadableDuration,
} from '@/components/types';
import { WatchCard } from '@/components/WatchCard';
import { FlipHighlightCard } from '@/components/FlipHighlightCard';
import { RecapCard } from '@/components/RecapCard';
import { FilterDrawer } from '@/components/FilterDrawer';
import { SkeletonMetrics, SkeletonCardsGrid } from '@/components/SkeletonDashboard';
import { ConfirmDeleteModal, ToastBanner, ToastMessage } from '@/components/ConfirmToastModal';


export default function Dashboard() {
  const [items, setItems] = useState<WatchItem[]>([]);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [funFacts, setFunFacts] = useState<FunFactsData | null>(null);
  const [showFunFacts, setShowFunFacts] = useState(true);
  const [seriesRankBy, setSeriesRankBy] = useState<'episodes' | 'duration'>('episodes');
  const [refreshingImdb, setRefreshingImdb] = useState(false);
  const [castCache, setCastCache] = useState<Record<string, CastMember[]>>({});
  const castLoadingRef = useRef<Set<string>>(new Set());
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string | number; title: string } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const loadCast = async (mediaType: 'movie' | 'show', slug?: string | null) => {
    if (!slug) return;
    const key = `${mediaType}:${slug}`;
    if (castCache[key] || castLoadingRef.current.has(key)) return;
    castLoadingRef.current.add(key);
    try {
      const res = await fetch(`/api/cast?type=${mediaType}&slug=${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.cast)) {
        setCastCache(prev => ({ ...prev, [key]: data.cast }));
      }
    } catch {
      // ignore
    } finally {
      castLoadingRef.current.delete(key);
    }
  };
  const [user, setUser] = useState<{ username: string; avatar_url?: string } | null>(null);
  const [isNeon, setIsNeon] = useState(false);
  const [loading, setLoading] = useState(true);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [yearlyBreakdown, setYearlyBreakdown] = useState<Array<{ year: number; count: number; movies: number; episodes: number; minutes: number; formattedDuration: string; formattedHours: string }>>([]);

  // Drawer & Filter States
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [preset, setPreset] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'episode'>('all');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | 'short' | 'medium' | 'long'>('all');
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest' | 'runtime_desc' | 'runtime_asc'>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupByDate, setGroupByDate] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'daily' | 'flat' | 'recap'>('daily');
  const [recapTypeFilter, setRecapTypeFilter] = useState<'all' | 'show' | 'movie'>('all');
  const [recapSort, setRecapSort] = useState<'latest' | 'count_desc' | 'duration_desc' | 'title_asc'>('latest');
  const [expandedShowKey, setExpandedShowKey] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState<number>(60);
  const [selectedDayOfWeek, setSelectedDayOfWeek] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedTimeBucket, setSelectedTimeBucket] = useState<'morning' | 'afternoon' | 'evening' | 'night' | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<TopPersonStat | null>(null);
  const [selectedStudio, setSelectedStudio] = useState<TopStudioStat | null>(null);
  const [topActors, setTopActors] = useState<TopPersonStat[]>([]);
  const [topActresses, setTopActresses] = useState<TopPersonStat[]>([]);
  const [topDirectors, setTopDirectors] = useState<TopPersonStat[]>([]);
  const [topStudios, setTopStudios] = useState<TopStudioStat[]>([]);
  const [selectedPersonRole, setSelectedPersonRole] = useState<string | null>(null);
  const [topPeopleProgress, setTopPeopleProgress] = useState<{ cached: number; total: number; isComplete: boolean }>({
    cached: 0,
    total: 0,
    isComplete: true,
  });
  const [topStudiosProgress, setTopStudiosProgress] = useState<{ cached: number; total: number; isComplete: boolean }>({
    cached: 0,
    total: 0,
    isComplete: true,
  });
  const [topPeopleLoading, setTopPeopleLoading] = useState(false);
  const [topStudiosLoading, setTopStudiosLoading] = useState(false);
  const topPeopleGenRef = useRef(0);
  const topStudiosGenRef = useRef(0);
  const mediaSectionRef = useRef<HTMLElement | null>(null);

  const scrollToMediaList = () => {
    setTimeout(() => {
      mediaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const wibDayRef = useMemo(() => {
    const now = new Date();
    const todayKey = WIB_DATE_KEY_FMT.format(now);
    const yesterdayKey = WIB_DATE_KEY_FMT.format(new Date(now.getTime() - 86400000));
    const currentYear = parseInt(todayKey.slice(0, 4), 10);
    return { todayKey, yesterdayKey, currentYear };
  }, []);

  // Restore view mode preference from localStorage
  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('traktlens_view_mode');
      if (savedMode === 'daily' || savedMode === 'flat' || savedMode === 'recap') {
        setViewMode(savedMode);
        setGroupByDate(savedMode === 'daily');
      } else {
        const saved = localStorage.getItem('traktlens_group_by_date');
        if (saved !== null) {
          const isDaily = saved === 'true';
          setGroupByDate(isDaily);
          setViewMode(isDaily ? 'daily' : 'flat');
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSetViewMode = (mode: 'daily' | 'flat' | 'recap') => {
    setViewMode(mode);
    setGroupByDate(mode === 'daily');
    try {
      localStorage.setItem('traktlens_view_mode', mode);
      localStorage.setItem('traktlens_group_by_date', String(mode === 'daily'));
    } catch {
      // ignore
    }
  };

  const handleToggleGrouping = (val: boolean) => {
    handleSetViewMode(val ? 'daily' : 'flat');
  };

  const fetchHistory = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (typeFilter !== 'all') params.append('type', typeFilter);
      if (selectedGenre !== 'all') params.append('genre', selectedGenre);
      if (sortOrder !== 'latest') params.append('sort', sortOrder);

      if (durationFilter === 'short') {
        params.append('maxRuntime', '30');
      } else if (durationFilter === 'medium') {
        params.append('minRuntime', '31');
        params.append('maxRuntime', '90');
      } else if (durationFilter === 'long') {
        params.append('minRuntime', '91');
      }

      const res = await fetch(`/api/history?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Gagal memuat data dari server`);
      }
      const data = await res.json();
      if (data.success) {
        setItems(data.items);
        setSummary(data.summary);
        if (data.funFacts) {
          setFunFacts(data.funFacts);
        }
        setUser(data.user);
        setIsNeon(data.isNeon);
        if (data.availableYears && data.availableYears.length > 0) {
          setAvailableYears(data.availableYears);
        }
        if (data.availableGenres && data.availableGenres.length > 0) {
          setAvailableGenres(data.availableGenres);
        }
        if (data.yearlyBreakdown && data.yearlyBreakdown.length > 0) {
          setYearlyBreakdown(data.yearlyBreakdown);
        }
      } else {
        throw new Error(data.error || 'Terjadi kesalahan saat memproses riwayat');
      }
    } catch (err: any) {
      setFetchError(err?.message || 'Gagal terhubung ke server TraktLens.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [startDate, endDate, typeFilter, selectedGenre, durationFilter, sortOrder]);

  useEffect(() => {
    const gen = ++topPeopleGenRef.current;
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (typeFilter !== 'all') params.append('type', typeFilter);
    if (selectedGenre !== 'all') params.append('genre', selectedGenre);
    if (durationFilter === 'short') {
      params.append('maxRuntime', '30');
    } else if (durationFilter === 'medium') {
      params.append('minRuntime', '31');
      params.append('maxRuntime', '90');
    } else if (durationFilter === 'long') {
      params.append('minRuntime', '91');
    }

    const qs = params.toString();
    let stalledRetries = 0;
    let lastCached = -1;

    const loadBatch = async () => {
      if (gen !== topPeopleGenRef.current) return;
      setTopPeopleLoading(true);
      try {
        const res = await fetch(`/api/top-people?${qs}`);
        if (!res.ok) return;
        const data = await res.json();
        if (gen !== topPeopleGenRef.current || !data.success) return;

        setTopActors(data.topActors || []);
        setTopActresses(data.topActresses || []);
        setTopDirectors(data.topDirectors || []);
        setTopPeopleProgress({
          cached: data.cachedTitles || 0,
          total: data.totalTitles || 0,
          isComplete: Boolean(data.isComplete),
        });

        if (!data.isComplete) {
          if ((data.cachedTitles || 0) > lastCached) {
            lastCached = data.cachedTitles || 0;
            stalledRetries = 0;
            setTimeout(loadBatch, 150);
          } else if (stalledRetries < 2) {
            stalledRetries++;
            setTimeout(loadBatch, 800);
          } else {
            setTopPeopleLoading(false);
          }
        } else {
          setTopPeopleLoading(false);
        }
      } catch {
        if (gen === topPeopleGenRef.current) setTopPeopleLoading(false);
      }
    };

    loadBatch();
  }, [startDate, endDate, typeFilter, selectedGenre, durationFilter]);

  useEffect(() => {
    const gen = ++topStudiosGenRef.current;
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (typeFilter !== 'all') params.append('type', typeFilter);
    if (selectedGenre !== 'all') params.append('genre', selectedGenre);
    if (durationFilter === 'short') {
      params.append('maxRuntime', '30');
    } else if (durationFilter === 'medium') {
      params.append('minRuntime', '31');
      params.append('maxRuntime', '90');
    } else if (durationFilter === 'long') {
      params.append('minRuntime', '91');
    }

    const qs = params.toString();
    let stalledRetries = 0;
    let lastCached = -1;

    const loadBatch = async () => {
      if (gen !== topStudiosGenRef.current) return;
      setTopStudiosLoading(true);
      try {
        const res = await fetch(`/api/top-studios?${qs}`);
        if (!res.ok) return;
        const data = await res.json();
        if (gen !== topStudiosGenRef.current || !data.success) return;

        setTopStudios(data.topStudios || []);
        setTopStudiosProgress({
          cached: data.cachedTitles || 0,
          total: data.totalTitles || 0,
          isComplete: Boolean(data.isComplete),
        });

        if (!data.isComplete) {
          if ((data.cachedTitles || 0) > lastCached) {
            lastCached = data.cachedTitles || 0;
            stalledRetries = 0;
            setTimeout(loadBatch, 150);
          } else if (stalledRetries < 2) {
            stalledRetries++;
            setTimeout(loadBatch, 800);
          } else {
            setTopStudiosLoading(false);
          }
        } else {
          setTopStudiosLoading(false);
        }
      } catch {
        if (gen === topStudiosGenRef.current) setTopStudiosLoading(false);
      }
    };

    loadBatch();
  }, [startDate, endDate, typeFilter, selectedGenre, durationFilter]);

  const handlePreset = (p: 'all' | '7d' | '30d') => {
    setPreset(p);
    const now = new Date();
    if (p === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (p === '7d') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      setStartDate(d.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    } else if (p === '30d') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      setStartDate(d.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    }
  };

  const handleYear = (year: number) => {
    setPreset(`year-${year}`);
    setStartDate(`${year}-01-01`);
    setEndDate(`${year}-12-31`);
  };

  const handleRefreshImdb = async () => {
    if (refreshingImdb) return;
    setRefreshingImdb(true);
    try {
      const res = await fetch('/api/imdb-refresh', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        await fetchHistory();
        showToast('success', `Rating IMDb diperbarui (${data.uniqueMatched || 0} film unik).`);
      } else {
        showToast('error', `Gagal memperbarui rating IMDb: ${data.error || 'Terjadi kesalahan'}`);
      }
    } catch (e: any) {
      showToast('error', `Gagal memperbarui rating IMDb: ${e.message}`);
    } finally {
      setRefreshingImdb(false);
    }
  };

  const handleResetFilters = () => {
    setTypeFilter('all');
    setSelectedGenre('all');
    setDurationFilter('all');
    setSortOrder('latest');
    setStartDate('');
    setEndDate('');
    setPreset('all');
    setSearchQuery('');
    setSelectedDayOfWeek(null);
    setSelectedMonth(null);
    setSelectedTimeBucket(null);
    setSelectedPerson(null);
    setSelectedPersonRole(null);
    setSelectedStudio(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const { id, title } = deleteTarget;
    setDeleteTarget(null);

    try {
      const res = await fetch(`/api/history?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems(prev => prev.filter(it => String(it.id) !== String(id)));
        if (summary) {
          setSummary(prev => prev ? { ...prev, totalItems: Math.max(0, prev.totalItems - 1) } : null);
        }
        showToast('success', `"${title}" dihapus dari riwayat.`);
      } else {
        const err = await res.json();
        showToast('error', `Gagal menghapus: ${err.error || 'Terjadi kesalahan'}`);
      }
    } catch (e: any) {
      showToast('error', `Gagal menghapus: ${e.message}`);
    }
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (typeFilter !== 'all') count++;
    if (selectedGenre !== 'all') count++;
    if (durationFilter !== 'all') count++;
    if (sortOrder !== 'latest') count++;
    if (startDate || endDate) count++;
    if (selectedDayOfWeek !== null) count++;
    if (selectedTimeBucket !== null) count++;
    return count;
  }, [typeFilter, selectedGenre, durationFilter, sortOrder, startDate, endDate, selectedDayOfWeek, selectedTimeBucket]);

  const displayYears = useMemo(() => {
    if (availableYears.length > 0) return availableYears;
    return [new Date().getFullYear()];
  }, [availableYears]);

  const selectedYear = useMemo(() => {
    return preset.startsWith('year-') ? parseInt(preset.replace('year-', ''), 10) : null;
  }, [preset]);

  // Filter items by search query + klik Hari (Ritme 7 Hari) + klik Bulan + klik Jam + klik Pemeran + klik Studio
  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const personKeySet = selectedPerson ? new Set(selectedPerson.mediaKeys || []) : null;
    const studioKeySet = selectedStudio ? new Set(selectedStudio.mediaKeys || []) : null;
    return items.filter(it => {
      if (q) {
        const matchQ =
          it.title?.toLowerCase().includes(q) ||
          it.episode_title?.toLowerCase().includes(q) ||
          it.show_title?.toLowerCase().includes(q);
        if (!matchQ) return false;
      }

      if (personKeySet) {
        const mediaKey = it.type === 'movie' ? `movie:${it.slug}` : `show:${it.show_slug || it.slug}`;
        if (!personKeySet.has(mediaKey)) return false;
      }

      if (studioKeySet) {
        const mediaKey = it.type === 'movie' ? `movie:${it.slug}` : `show:${it.show_slug || it.slug}`;
        if (!studioKeySet.has(mediaKey)) return false;
      }

      if (selectedDayOfWeek !== null || selectedMonth !== null || selectedTimeBucket !== null) {
        const d = new Date(it.watched_at);
        if (isNaN(d.getTime())) return false;
        const wibDate = new Date(d.getTime() + 7 * 3600 * 1000);
        if (selectedDayOfWeek !== null && wibDate.getUTCDay() !== selectedDayOfWeek) {
          return false;
        }
        if (selectedMonth !== null && wibDate.getUTCMonth() !== selectedMonth) {
          return false;
        }
        if (selectedTimeBucket !== null) {
          const hour = wibDate.getUTCHours();
          if (selectedTimeBucket === 'morning' && !(hour >= 5 && hour < 12)) return false;
          if (selectedTimeBucket === 'afternoon' && !(hour >= 12 && hour < 18)) return false;
          if (selectedTimeBucket === 'evening' && !(hour >= 18 && hour <= 23)) return false;
          if (selectedTimeBucket === 'night' && !(hour >= 0 && hour < 5)) return false;
        }
      }

      return true;
    });
  }, [items, searchQuery, selectedDayOfWeek, selectedMonth, selectedTimeBucket, selectedPerson, selectedStudio]);

  // Reset visibleLimit saat filter / mode berubah agar rendering tetap ringan
  useEffect(() => {
    setVisibleLimit(60);
  }, [filteredItems, viewMode, recapTypeFilter, recapSort]);

  const visibleItems = useMemo(() => {
    return filteredItems.slice(0, visibleLimit);
  }, [filteredItems, visibleLimit]);

  // Group visible items by local Date (WIB)
  const groupedByDate = useMemo(() => {
    const groups: { [dateStr: string]: WatchItem[] } = {};
    visibleItems.forEach(it => {
      const d = new Date(it.watched_at);
      const dateKey = WIB_GROUP_DATE_FMT.format(d);
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(it);
    });

    return groups;
  }, [visibleItems]);

  // Label periode aktif untuk judul Highlight & Rekap
  const activePeriodLabel = useMemo(() => {
    if (preset === '7d') return '7 Hari Terakhir';
    if (preset === '30d') return '30 Hari Terakhir';
    if (preset.startsWith('year-')) return `Tahun ${preset.replace('year-', '')}`;
    if (startDate || endDate) {
      if (startDate && endDate) return `${startDate} s/d ${endDate}`;
      if (startDate) return `Sejak ${startDate}`;
      return `Hingga ${endDate}`;
    }
    return 'Sepanjang Waktu (Semua)';
  }, [preset, startDate, endDate]);

  // Agregasi item untuk Highlight & Rekap: Series menjadi 1 card per judul, Film normal
  const recapData = useMemo(() => {
    const map: { [key: string]: RecapItem } = {};
    let totalEpisodes = 0;
    let totalMovieCount = 0;
    let totalSeriesCount = 0;

    filteredItems.forEach(it => {
      if (it.type === 'episode') {
        totalEpisodes++;
        const showKey = (it.show_slug || it.show_title || it.title || 'unknown-show').toLowerCase();
        if (!map[showKey]) {
          totalSeriesCount++;
          map[showKey] = {
            key: showKey,
            type: 'show',
            title: it.show_title || it.title,
            slug: it.show_slug || it.slug,
            show_slug: it.show_slug || it.slug,
            poster_url: it.poster_url || it.thumb_url,
            thumb_url: it.thumb_url || it.poster_url,
            genres: it.genres ? [...it.genres] : [],
            totalMinutes: 0,
            formattedHours: '',
            latestWatchedAt: it.watched_at,
            watchCount: 0,
            episodesCount: 0,
            seasons: [],
            episodes: [],
          };
        }

        const entry = map[showKey];
        entry.episodesCount += 1;
        entry.totalMinutes += (it.runtime_minutes || 0);
        entry.episodes.push(it);

        if (it.season_number && !entry.seasons.includes(it.season_number)) {
          entry.seasons.push(it.season_number);
        }

        if (new Date(it.watched_at).getTime() > new Date(entry.latestWatchedAt).getTime()) {
          entry.latestWatchedAt = it.watched_at;
          if (it.poster_url) entry.poster_url = it.poster_url;
          if (it.thumb_url) entry.thumb_url = it.thumb_url;
        }

        if (it.genres) {
          it.genres.forEach(g => {
            if (!entry.genres.includes(g)) entry.genres.push(g);
          });
        }
      } else {
        totalMovieCount++;
        const movieKey = (it.slug || it.title || String(it.id)).toLowerCase();
        if (!map[movieKey]) {
          map[movieKey] = {
            key: movieKey,
            type: 'movie',
            title: it.title,
            slug: it.slug,
            poster_url: it.poster_url || it.thumb_url,
            thumb_url: it.thumb_url || it.poster_url,
            genres: it.genres ? [...it.genres] : [],
            totalMinutes: 0,
            formattedHours: '',
            latestWatchedAt: it.watched_at,
            watchCount: 0,
            episodesCount: 0,
            seasons: [],
            episodes: [],
            movieItem: it,
          };
        }

        const entry = map[movieKey];
        entry.watchCount += 1;
        entry.totalMinutes += (it.runtime_minutes || 0);
        if (new Date(it.watched_at).getTime() > new Date(entry.latestWatchedAt).getTime()) {
          entry.latestWatchedAt = it.watched_at;
          entry.movieItem = it;
        }
        if (it.genres) {
          it.genres.forEach(g => {
            if (!entry.genres.includes(g)) entry.genres.push(g);
          });
        }
      }
    });

    const list = Object.values(map).map(item => {
      if (item.episodes.length > 0) {
        item.episodes.sort((a, b) => new Date(b.watched_at).getTime() - new Date(a.watched_at).getTime());
      }
      const hrs = Math.floor(item.totalMinutes / 60);
      const mins = item.totalMinutes % 60;
      item.formattedHours = hrs > 0 ? `${hrs}j ${mins}m` : `${mins}m`;
      return item;
    });

    return {
      items: list,
      totalShows: totalSeriesCount,
      totalMovies: Object.values(map).filter(x => x.type === 'movie').length,
      totalEpisodes,
    };
  }, [filteredItems]);

  // Filter & sort list pada tampilan Highlight & Rekap
  const filteredAndSortedRecap = useMemo(() => {
    let list = [...recapData.items];

    if (recapTypeFilter === 'show') {
      list = list.filter(it => it.type === 'show');
    } else if (recapTypeFilter === 'movie') {
      list = list.filter(it => it.type === 'movie');
    }

    if (recapSort === 'latest') {
      list.sort((a, b) => new Date(b.latestWatchedAt).getTime() - new Date(a.latestWatchedAt).getTime());
    } else if (recapSort === 'count_desc') {
      list.sort((a, b) => {
        const countA = a.type === 'show' ? a.episodesCount : a.watchCount;
        const countB = b.type === 'show' ? b.episodesCount : b.watchCount;
        return countB - countA;
      });
    } else if (recapSort === 'duration_desc') {
      list.sort((a, b) => b.totalMinutes - a.totalMinutes);
    } else if (recapSort === 'title_asc') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }, [recapData, recapTypeFilter, recapSort]);

  const renderWatchCard = (item: WatchItem, showDate: boolean = false) => (
    <WatchCard
      key={item.id}
      item={item}
      showDate={showDate}
      wibDayRef={wibDayRef}
      castList={castCache[`${item.type === 'episode' ? 'show' : 'movie'}:${item.type === 'episode' ? item.show_slug : item.slug}`]}
      onLoadCast={loadCast}
      onRequestDelete={(id, title) => setDeleteTarget({ id, title })}
    />
  );

  const renderFlipHighlightCard = (opts: {
    key: string;
    title: string;
    subtitle?: string;
    frontBadge: string;
    frontIcon?: 'clock' | 'star' | 'tv' | 'repeat';
    backMeta: string;
    backBadge: string;
    traktUrl: string;
    frontImage?: string | null;
    backImage?: string | null;
    rankBadge?: string;
    rankColorClass?: string;
    castType?: 'movie' | 'show';
    castSlug?: string | null;
  }) => {
    const castKey = opts.castSlug ? `${opts.castType || 'movie'}:${opts.castSlug}` : '';
    return (
      <FlipHighlightCard
        key={opts.key}
        title={opts.title}
        frontBadge={opts.frontBadge}
        frontIcon={opts.frontIcon}
        backMeta={opts.backMeta}
        backBadge={opts.backBadge}
        traktUrl={opts.traktUrl}
        frontImage={opts.frontImage}
        backImage={opts.backImage}
        castType={opts.castType}
        castSlug={opts.castSlug}
        castList={castKey ? castCache[castKey] : undefined}
        onLoadCast={loadCast}
      />
    );
  };

  const renderRecapCard = (item: RecapItem) => {
    const isShow = item.type === 'show';
    const castSlug = isShow ? (item.show_slug || item.slug) : item.slug;
    const castKey = castSlug ? `${isShow ? 'show' : 'movie'}:${castSlug}` : '';
    return (
      <RecapCard
        key={item.key}
        item={item}
        isExpanded={expandedShowKey === item.key}
        onToggleExpand={() => setExpandedShowKey(expandedShowKey === item.key ? null : item.key)}
        castList={castKey ? castCache[castKey] : undefined}
        onLoadCast={loadCast}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[#090c13] text-[#f0f3f8] antialiased relative">
      {/* Top Header Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#1b2234] bg-[#0c101a]/95 backdrop-blur-md px-4 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="/logo.svg" 
              alt="TraktLens" 
              className="w-8 h-8 rounded-lg shadow-md shadow-[#ed1c24]/40 shrink-0" 
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm lg:text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                  <span className="text-white">Trakt</span>
                  <span className="text-[#ed1c24]">Lens</span>
                </h1>
                <Link
                  href="/changelog"
                  className="text-[11px] font-semibold bg-[#1a2130] text-[#8e9cae] hover:text-[#ed1c24] hover:border-[#ed1c24]/50 border border-[#27324a] px-2 py-0.5 rounded-full transition flex items-center gap-1"
                  title="Lihat Catatan Rilis & Log Versi"
                >
                  v0.6.0
                </Link>
              </div>
              <p className="text-[11px] text-[#94a3b8]">Personal Watch History & Analytics</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border ${
              isNeon 
                ? 'bg-[#00e599]/10 text-[#00e599] border-[#00e599]/30' 
                : 'bg-[#3b82f6]/10 text-[#60a5fa] border-[#3b82f6]/30'
            }`}>
              <Database className="w-3.5 h-3.5" />
              <span>{isNeon ? 'NeonDB Connected' : 'Local Storage Mode'}</span>
            </div>

            {user && (
              <div className="flex items-center gap-2 bg-[#121622] border border-[#1f2739] px-3 py-1 rounded-full text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="font-semibold text-white">@{user.username}</span>
              </div>
            )}

            <button 
              type="button"
              onClick={fetchHistory}
              title="Refresh Data"
              aria-label="Refresh data riwayat tontonan"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#141a27] hover:bg-[#1e273b] border border-[#232d42] text-[#94a3b8] hover:text-white transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
        {/* Metric Cards (Trakt Style) */}
        {loading && items.length === 0 ? (
          <SkeletonMetrics />
        ) : (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#121622] border border-[#1d2537] rounded-xl p-5 hover:border-[#ed1c24]/50 transition relative overflow-hidden group shadow-lg shadow-black/20">
            <div className="absolute top-0 right-0 p-4 text-[#ed1c24]/10 group-hover:text-[#ed1c24]/20 transition">
              <Clock className="w-12 h-12" />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">Lama Menonton</p>
            <h3 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              {summary ? summary.formattedDuration : '0m'}
            </h3>
            <p className="text-xs text-[#94a3b8] mt-2 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#ed1c24]" />
              <span>{summary ? `${summary.totalMinutes.toLocaleString()} menit total` : '0'}</span>
            </p>
          </div>

          <div className="bg-[#121622] border border-[#1d2537] rounded-xl p-5 hover:border-emerald-500/50 transition relative overflow-hidden group shadow-lg shadow-black/20">
            <div className="absolute top-0 right-0 p-4 text-emerald-500/10 group-hover:text-emerald-500/20 transition">
              <Film className="w-12 h-12" />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">Film Ditonton</p>
            <h3 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              {summary ? summary.movieCount : 0}
            </h3>
            <p className="text-xs text-[#94a3b8] mt-2">Judul Film Selesai</p>
          </div>

          <div className="bg-[#121622] border border-[#1d2537] rounded-xl p-5 hover:border-indigo-500/50 transition relative overflow-hidden group shadow-lg shadow-black/20">
            <div className="absolute top-0 right-0 p-4 text-indigo-500/10 group-hover:text-indigo-500/20 transition">
              <Tv className="w-12 h-12" />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">Episode Ditonton</p>
            <h3 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              {summary ? summary.episodeCount : 0}
            </h3>
            <p className="text-xs text-[#94a3b8] mt-2">
              dari {summary ? summary.uniqueShowsCount : 0} Serial TV
            </p>
          </div>

          <div className="bg-[#121622] border border-[#1d2537] rounded-xl p-5 hover:border-amber-500/50 transition relative overflow-hidden group shadow-lg shadow-black/20">
            <div className="absolute top-0 right-0 p-4 text-amber-500/10 group-hover:text-amber-500/20 transition">
              <Layers className="w-12 h-12" />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8]">Total Tontonan</p>
            <h3 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              {summary ? summary.totalItems : 0}
            </h3>
            <p className="text-xs text-[#94a3b8] mt-2">Aktivitas Terarsip</p>
          </div>
        </section>
        )}

        {/* Fun Facts & Records Bento Grid */}
        {funFacts && (
          <section className="bg-[#10141f] border border-[#1c2436] rounded-2xl p-5 lg:p-6 space-y-4 shadow-xl shadow-black/30">
            {/* Header with Title & Year Toggle Pills */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1b2234] pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#ed1c24]/10 border border-[#ed1c24]/30 text-[#ed1c24]">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                      <span>Fakta Unik & Rekor Tontonan</span>
                    </h2>
                    {selectedYear ? (
                      <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#ed1c24]/20 text-[#ed1c24] border border-[#ed1c24]/40 uppercase tracking-wider flex items-center gap-1 shadow-sm shadow-[#ed1c24]/20 animate-pulse">
                        <Calendar className="w-3 h-3" />
                        <span>Tahun {selectedYear} • Year in Review</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#1c2538] text-[#8e9cae] border border-[#2b374e] uppercase tracking-wider">
                        Sepanjang Masa (All-Time)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#94a3b8] mt-0.5">
                    {selectedYear 
                      ? `Statistik superlatif dan rekor tontonan personal Anda khusus sepanjang tahun ${selectedYear}`
                      : 'Statistik superlatif film terpanjang, serial terfavorit, rewatch, dan kebiasaan menonton Anda'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowFunFacts(!showFunFacts)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141a27] hover:bg-[#1e273b] border border-[#232d42] text-xs font-semibold text-[#8e9cae] hover:text-white transition cursor-pointer"
                >
                  <span>{showFunFacts ? 'Sembunyikan' : 'Tampilkan'}</span>
                  {showFunFacts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Quick Year Selector Tabs directly inside Fakta Unik */}
            {showFunFacts && (
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2 pt-1 pb-1 border-b border-[#161d2d]">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-thin">
                    <span className="text-[11px] font-bold text-[#94a3b8] uppercase tracking-wider mr-1 flex items-center gap-1 shrink-0">
                      <Calendar className="w-3.5 h-3.5 text-[#ed1c24]" />
                      <span>Rekor Tahun:</span>
                    </span>

                    {/* All-time pill */}
                    <button
                      onClick={() => handlePreset('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        !selectedYear
                          ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30'
                          : 'bg-[#141a27] text-[#8e9cae] hover:text-white hover:bg-[#1e273b] border border-[#222c3f]'
                      }`}
                    >
                      <span>Semua Waktu</span>
                    </button>

                    {/* Available Years Pills */}
                    {displayYears.map(yr => {
                      const isSelected = selectedYear === yr;
                      const yrData = yearlyBreakdown.find(y => y.year === yr);
                      return (
                        <button
                          key={yr}
                          onClick={() => handleYear(yr)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30'
                              : 'bg-[#141a27] text-[#8e9cae] hover:text-white hover:bg-[#1e273b] border border-[#222c3f]'
                          }`}
                        >
                          <span>{yr}</span>
                          {yrData && (
                            <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold ${isSelected ? 'bg-white/20 text-white' : 'bg-[#1e273b] text-[#94a3b8]'}`}>
                              {yrData.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedYear && (
                    <button
                      onClick={() => handlePreset('all')}
                      className="text-xs text-[#ed1c24] hover:text-[#ff3b42] flex items-center gap-1 font-semibold cursor-pointer shrink-0 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset ke Rekor Semua Waktu</span>
                    </button>
                  )}
                </div>

                {/* If selected year, show a highlight banner */}
                {selectedYear && (
                  <div className="bg-gradient-to-r from-[#ed1c24]/15 via-[#161c2b] to-[#121622] p-3 rounded-xl border border-[#ed1c24]/30 flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#ed1c24] shrink-0" />
                      <span className="text-xs text-[#d0dbe9]">
                        Menampilkan rekor tontonan terpanjang, serial terfavorit, rewatch, dan kebiasaan menonton Anda di <strong>Tahun {selectedYear}</strong> ({summary ? `${summary.totalItems} tontonan` : '0 tontonan'}).
                      </span>
                    </div>
                    <span className="text-xs font-extrabold text-white bg-[#ed1c24]/20 border border-[#ed1c24]/40 px-3 py-1 rounded-full">
                      {summary ? summary.formattedDuration : '0m'} total tontonan di {selectedYear}
                    </span>
                  </div>
                )}
              </div>
            )}

            {showFunFacts && (
              <div className="space-y-4 pt-1">
                {/* Baris 1: Top 3 Film Terpanjang & Top 3 Film Terpendek berdampingan */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {/* Showcase 1: Top 3 Film Terpanjang */}
                  <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 shadow-lg shadow-black/20">
                    <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <Film className="w-3.5 h-3.5 text-[#ed1c24]" />
                        <span>Top 3 Film Terpanjang</span>
                      </span>
                      {funFacts.avgMovieRuntime ? (
                        <span className="text-[11px] text-[#8e9cae] font-medium bg-[#161c29] px-2 py-0.5 rounded border border-[#242f44]">
                          Rata-rata: <strong className="text-white">{funFacts.avgMovieRuntime}m</strong>
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#8e9cae] font-medium">Durasi Maksimal</span>
                      )}
                    </div>

                    {funFacts.topLongestMovies && funFacts.topLongestMovies.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {funFacts.topLongestMovies.map((movie, idx) => {
                          const rankColors = [
                            'bg-black/85 text-[#ed1c24] border-[#ed1c24]/40',
                            'bg-black/85 text-amber-400 border-amber-500/30',
                            'bg-black/85 text-orange-400 border-orange-500/30',
                          ];
                          const primaryGenre = movie.genres && movie.genres.length > 0
                            ? movie.genres[0].charAt(0).toUpperCase() + movie.genres[0].slice(1)
                            : 'Film';
                        return renderFlipHighlightCard({
                          key: `longest-${movie.slug || movie.title}-${idx}`,
                          title: movie.title,
                          subtitle: `${movie.runtimeMinutes} mnt • ${movie.genres?.slice(0, 2).join(', ') || 'Film'}`,
                          frontBadge: formatReadableDuration(movie.runtimeMinutes),
                          frontIcon: 'clock',
                          backMeta: movie.genres?.slice(0, 2).map(g => g.charAt(0).toUpperCase() + g.slice(1)).join(' • ') || primaryGenre,
                          backBadge: `#${idx + 1} Terpanjang`,
                          traktUrl: `https://app.trakt.tv/movies/${movie.slug}`,
                          frontImage: movie.poster_url || movie.thumb_url,
                          backImage: movie.poster_url || movie.thumb_url,
                          rankBadge: `#${idx + 1}`,
                          rankColorClass: rankColors[idx] || rankColors[2],
                          castType: 'movie',
                          castSlug: movie.slug,
                        });
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#8e9cae] py-6 text-center">Belum ada data film di rentang ini</p>
                    )}
                  </div>

                  {/* Showcase 2: Top 3 Film Terpendek */}
                  <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 shadow-lg shadow-black/20">
                    <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Top 3 Film Terpendek</span>
                      </span>
                      <span className="text-[11px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        Paling Singkat
                      </span>
                    </div>

                    {funFacts.topShortestMovies && funFacts.topShortestMovies.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {funFacts.topShortestMovies.map((movie, idx) => {
                          const rankColors = [
                            'bg-black/85 text-emerald-400 border-emerald-500/40',
                            'bg-black/85 text-teal-400 border-teal-500/30',
                            'bg-black/85 text-cyan-400 border-cyan-500/30',
                          ];
                          const primaryGenre = movie.genres && movie.genres.length > 0
                            ? movie.genres[0].charAt(0).toUpperCase() + movie.genres[0].slice(1)
                            : 'Film Pendek';
                          return renderFlipHighlightCard({
                            key: `shortest-${movie.slug || movie.title}-${idx}`,
                            title: movie.title,
                            subtitle: `${movie.runtimeMinutes} mnt • ${movie.genres?.slice(0, 2).join(', ') || 'Film Pendek'}`,
                            frontBadge: formatReadableDuration(movie.runtimeMinutes),
                            frontIcon: 'clock',
                            backMeta: movie.genres?.slice(0, 2).map(g => g.charAt(0).toUpperCase() + g.slice(1)).join(' • ') || primaryGenre,
                            backBadge: `#${idx + 1} Terpendek`,
                            traktUrl: `https://app.trakt.tv/movies/${movie.slug}`,
                            frontImage: movie.poster_url || movie.thumb_url,
                            backImage: movie.poster_url || movie.thumb_url,
                            rankBadge: `#${idx + 1}`,
                            rankColorClass: rankColors[idx] || rankColors[2],
                            castType: 'movie',
                            castSlug: movie.slug,
                          });
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#8e9cae] py-6 text-center">Belum ada data film di rentang ini</p>
                    )}
                  </div>
                </div>

                {/* Baris 1b: Top 3 Film Rating IMDb Tertinggi & Terendah berdampingan */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {/* Showcase IMDb Tertinggi */}
                  <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 shadow-lg shadow-black/20">
                    <div className="flex items-center justify-between gap-2 border-b border-[#1b2234] pb-2.5 mb-3.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span>Top 3 Film Rating IMDb Tertinggi</span>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {funFacts.avgImdbRating ? (
                          <span className="text-[11px] text-[#8e9cae] font-medium bg-[#161c29] px-2 py-0.5 rounded border border-[#242f44]">
                            Rata-rata: <strong className="text-amber-400">★ {funFacts.avgImdbRating}</strong>
                          </span>
                        ) : null}
                        <button
                          onClick={handleRefreshImdb}
                          disabled={refreshingImdb}
                          className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/25 transition cursor-pointer disabled:opacity-50"
                          title="Perbarui seluruh rating IMDb dari dataset resmi IMDb"
                        >
                          <RefreshCw className={`w-3 h-3 ${refreshingImdb ? 'animate-spin' : ''}`} />
                          <span>{refreshingImdb ? 'Updating...' : 'Update IMDb'}</span>
                        </button>
                      </div>
                    </div>

                    {funFacts.topHighestImdbMovies && funFacts.topHighestImdbMovies.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {funFacts.topHighestImdbMovies.map((movie, idx) => {
                          const rankColors = [
                            'bg-black/85 text-amber-400 border-amber-500/40',
                            'bg-black/85 text-yellow-300 border-yellow-500/30',
                            'bg-black/85 text-orange-300 border-orange-500/30',
                          ];
                          const primaryGenre = movie.genres && movie.genres.length > 0
                            ? movie.genres[0].charAt(0).toUpperCase() + movie.genres[0].slice(1)
                            : 'Film';
                          const ratingStr = movie.imdb_rating ? movie.imdb_rating.toFixed(1) : '-';
                          return renderFlipHighlightCard({
                            key: `imdb-high-${movie.slug || movie.title}-${idx}`,
                            title: movie.title,
                            subtitle: `IMDb ★ ${ratingStr} • ${movie.genres?.slice(0, 2).join(', ') || 'Film'}`,
                            frontBadge: ratingStr,
                            frontIcon: 'star',
                            backMeta: movie.genres?.slice(0, 2).map(g => g.charAt(0).toUpperCase() + g.slice(1)).join(' • ') || primaryGenre,
                            backBadge: `IMDb ${ratingStr}/10`,
                            traktUrl: movie.imdb_id ? `https://www.imdb.com/title/${movie.imdb_id}/` : `https://app.trakt.tv/movies/${movie.slug}`,
                            frontImage: movie.poster_url || movie.thumb_url,
                            backImage: movie.poster_url || movie.thumb_url,
                            rankBadge: `#${idx + 1}`,
                            rankColorClass: rankColors[idx] || rankColors[2],
                            castType: 'movie',
                            castSlug: movie.slug,
                          });
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#8e9cae] py-6 text-center">Belum ada data rating IMDb di rentang ini</p>
                    )}
                  </div>

                  {/* Showcase IMDb Terendah */}
                  <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 shadow-lg shadow-black/20">
                    <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 text-rose-400" />
                        <span>Top 3 Film Rating IMDb Terendah</span>
                      </span>
                      <span className="text-[11px] text-rose-400 font-medium bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                        Rating Terendah
                      </span>
                    </div>

                    {funFacts.topLowestImdbMovies && funFacts.topLowestImdbMovies.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {funFacts.topLowestImdbMovies.map((movie, idx) => {
                          const rankColors = [
                            'bg-black/85 text-rose-400 border-rose-500/40',
                            'bg-black/85 text-pink-400 border-pink-500/30',
                            'bg-black/85 text-red-300 border-red-500/30',
                          ];
                          const primaryGenre = movie.genres && movie.genres.length > 0
                            ? movie.genres[0].charAt(0).toUpperCase() + movie.genres[0].slice(1)
                            : 'Film';
                          const ratingStr = movie.imdb_rating ? movie.imdb_rating.toFixed(1) : '-';
                          return renderFlipHighlightCard({
                            key: `imdb-low-${movie.slug || movie.title}-${idx}`,
                            title: movie.title,
                            subtitle: `IMDb ★ ${ratingStr} • ${movie.genres?.slice(0, 2).join(', ') || 'Film'}`,
                            frontBadge: ratingStr,
                            frontIcon: 'star',
                            backMeta: movie.genres?.slice(0, 2).map(g => g.charAt(0).toUpperCase() + g.slice(1)).join(' • ') || primaryGenre,
                            backBadge: `IMDb ${ratingStr}/10`,
                            traktUrl: movie.imdb_id ? `https://www.imdb.com/title/${movie.imdb_id}/` : `https://app.trakt.tv/movies/${movie.slug}`,
                            frontImage: movie.poster_url || movie.thumb_url,
                            backImage: movie.poster_url || movie.thumb_url,
                            rankBadge: `#${idx + 1}`,
                            rankColorClass: rankColors[idx] || rankColors[2],
                            castType: 'movie',
                            castSlug: movie.slug,
                          });
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#8e9cae] py-6 text-center">Belum ada data rating IMDb di rentang ini</p>
                    )}
                  </div>
                </div>

                {/* Baris 2: Serial Terfavorit (Top 3) & Ditonton Lebih Dari Sekali */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                  {/* Showcase 3: Serial Terfavorit (Top 3 Series) */}
                  <div className="xl:col-span-5 bg-[#121622] border border-[#1e273b] rounded-xl p-4 shadow-lg shadow-black/20">
                    <div className="flex items-center justify-between gap-2 border-b border-[#1b2234] pb-2.5 mb-3.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <Tv className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Serial Terfavorit</span>
                      </span>
                      <div className="flex items-center bg-[#0a0d14] p-0.5 rounded-lg border border-[#1e273b] shrink-0">
                        <button
                          onClick={() => setSeriesRankBy('episodes')}
                          className={`px-2 py-0.5 text-[11px] font-bold rounded transition cursor-pointer whitespace-nowrap ${
                            seriesRankBy === 'episodes'
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-[#94a3b8] hover:text-[#94a3b8]'
                          }`}
                          title="Urutkan berdasarkan jumlah episode terbanyak"
                        >
                          Jumlah Eps
                        </button>
                        <button
                          onClick={() => setSeriesRankBy('duration')}
                          className={`px-2 py-0.5 text-[11px] font-bold rounded transition cursor-pointer whitespace-nowrap ${
                            seriesRankBy === 'duration'
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-[#94a3b8] hover:text-[#94a3b8]'
                          }`}
                          title="Urutkan berdasarkan total waktu tonton terlama"
                        >
                          Waktu Terlama
                        </button>
                      </div>
                    </div>

                    {(() => {
                      const activeShows = (seriesRankBy === 'episodes'
                        ? (funFacts.topShowsByEpisodes && funFacts.topShowsByEpisodes.length > 0 ? funFacts.topShowsByEpisodes : funFacts.topShows)
                        : (funFacts.topShowsByDuration && funFacts.topShowsByDuration.length > 0 ? funFacts.topShowsByDuration : funFacts.topShows)) || [];

                      if (!activeShows || activeShows.length === 0) {
                        return <p className="text-xs text-[#8e9cae] py-6 text-center">Belum ada serial di rentang ini</p>;
                      }

                      const isEp = seriesRankBy === 'episodes';
                      const rankColors = [
                        'bg-black/85 text-amber-400 border-amber-500/40',
                        'bg-black/85 text-indigo-300 border-indigo-500/30',
                        'bg-black/85 text-purple-300 border-purple-500/30',
                      ];

                      return (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {activeShows.slice(0, 3).map((show, idx) => {
                            const primaryGenre = show.genres && show.genres.length > 0
                              ? show.genres[0].charAt(0).toUpperCase() + show.genres[0].slice(1)
                              : 'Serial TV';
                            return renderFlipHighlightCard({
                              key: `topshow-${seriesRankBy}-${show.title}-${idx}`,
                              title: show.title,
                              subtitle: isEp
                                ? `${show.episodes} ep • ${show.formattedDuration}`
                                : `${show.formattedDuration} • ${show.episodes} ep`,
                              frontBadge: isEp ? `${show.episodes} Episode` : formatReadableDuration(show.runtimeMinutes),
                              frontIcon: isEp ? 'tv' : 'clock',
                              backMeta: show.genres?.slice(0, 2).map(g => g.charAt(0).toUpperCase() + g.slice(1)).join(' • ') || primaryGenre,
                              backBadge: `${show.episodes} Episode`,
                              traktUrl: `https://app.trakt.tv/shows/${show.slug || ''}`,
                              frontImage: show.poster_url || show.thumb_url,
                              backImage: show.poster_url || show.thumb_url,
                              rankBadge: idx === 0 ? '#1 JUARA' : `#${idx + 1}`,
                              rankColorClass: rankColors[idx] || rankColors[2],
                              castType: 'show',
                              castSlug: show.slug,
                            });
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Showcase 4: Film yang Ditonton Lebih Dari Sekali (Rewatch) */}
                  <div className="xl:col-span-7 bg-[#121622] border border-[#1e273b] rounded-xl p-4 shadow-lg shadow-black/20">
                    <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <Repeat className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Ditonton Lebih dari Sekali</span>
                      </span>
                      <span className="text-[11px] text-emerald-400/80 font-medium bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        Total: {funFacts.totalRewatchCount || 0}x Rewatch
                      </span>
                    </div>

                    {funFacts.rewatchedMovies && funFacts.rewatchedMovies.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {funFacts.rewatchedMovies.map((movie, idx) => {
                          const rankColors = [
                            'bg-black/85 text-amber-300 border-amber-500/40',
                            'bg-black/85 text-slate-300 border-slate-400/40',
                            'bg-black/85 text-amber-500 border-amber-700/40',
                            'bg-black/85 text-emerald-300 border-emerald-500/30',
                          ];
                          const yearsLabel = movie.years && movie.years.length > 0 ? movie.years.join(', ') : '';
                          const primaryGenre = movie.genres && movie.genres.length > 0
                            ? movie.genres[0].charAt(0).toUpperCase() + movie.genres[0].slice(1)
                            : 'Film';

                          return renderFlipHighlightCard({
                            key: `rewatch-${movie.slug || movie.title}-${idx}`,
                            title: movie.title,
                            subtitle: yearsLabel ? `${yearsLabel}` : 'Film diputar berulang',
                            frontBadge: `${movie.count}x Ditonton`,
                            frontIcon: 'repeat',
                            backMeta: movie.genres?.slice(0, 2).map(g => g.charAt(0).toUpperCase() + g.slice(1)).join(' • ') || primaryGenre,
                            backBadge: yearsLabel ? `${yearsLabel}` : `${movie.count}x Ditonton`,
                            traktUrl: `https://app.trakt.tv/movies/${movie.slug}`,
                            frontImage: movie.poster_url || movie.thumb_url,
                            backImage: movie.poster_url || movie.thumb_url,
                            rankBadge: `#${idx + 1}`,
                            rankColorClass: rankColors[idx] || rankColors[3],
                            castType: 'movie',
                            castSlug: movie.slug,
                          });
                        })}
                      </div>
                    ) : (
                      <div className="bg-[#0a0d14] p-4 rounded-lg border border-[#1a2233] text-center">
                        <Repeat className="w-6 h-6 text-[#354359] mx-auto mb-1.5" />
                        <p className="text-xs text-[#8e9cae] font-medium">Belum Ada Rewatch</p>
                        <p className="text-[11px] text-[#8e9cae] mt-0.5">Semua judul film di rentang ini baru ditonton 1 kali.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bento Grid Metrik Analitik (6 Kartu: 2 Baris x 3 Kolom) */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

                {/* 4. Rasio Format Tontonan (Film vs Serial) */}
                <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-cyan-500/50 transition shadow-lg shadow-black/20 group">
                  <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                      <PieChart className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Rasio Film vs Serial</span>
                    </span>
                    <span className="text-[11px] text-cyan-400 font-medium">Volume & Jam</span>
                  </div>

                  {funFacts.watchRatio ? (
                    <div className="space-y-3 flex-1 flex flex-col justify-between">
                      {/* Dual Progress Bar */}
                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-xs font-bold text-[#ed1c24] flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-[#ed1c24]"></span>
                            <span>Film ({funFacts.watchRatio.moviePercentCount}%)</span>
                          </span>
                          <span className="text-xs font-bold text-indigo-400 flex items-center gap-1">
                            <span>Episode Serial ({funFacts.watchRatio.episodePercentCount}%)</span>
                            <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                          </span>
                        </div>
                        <div className="w-full h-3 bg-[#0a0d14] rounded-full overflow-hidden flex p-0.5 border border-[#1a2233]">
                          <div 
                            className="h-full bg-gradient-to-r from-red-600 to-[#ed1c24] rounded-l-full transition-all duration-700" 
                            style={{ width: `${funFacts.watchRatio.moviePercentCount}%` }}
                          />
                          <div 
                            className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-r-full transition-all duration-700" 
                            style={{ width: `${funFacts.watchRatio.episodePercentCount}%` }}
                          />
                        </div>
                      </div>

                      {/* 2 Comparison Cards */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-[#0a0d14] p-2.5 rounded-lg border border-[#ed1c24]/20">
                          <span className="text-[11px] font-bold text-[#94a3b8] uppercase tracking-wider block">Film</span>
                          <div className="text-base font-extrabold text-white mt-0.5">{funFacts.watchRatio.movieCount.toLocaleString()}</div>
                          <span className="text-[11px] text-[#ed1c24] font-medium block mt-0.5">
                            {funFacts.watchRatio.movieFormattedHours} ({funFacts.watchRatio.moviePercentDuration}% durasi)
                          </span>
                        </div>

                        <div className="bg-[#0a0d14] p-2.5 rounded-lg border border-indigo-500/20">
                          <span className="text-[11px] font-bold text-[#94a3b8] uppercase tracking-wider block">Episode TV</span>
                          <div className="text-base font-extrabold text-white mt-0.5">{funFacts.watchRatio.episodeCount.toLocaleString()}</div>
                          <span className="text-[11px] text-indigo-400 font-medium block mt-0.5">
                            {funFacts.watchRatio.episodeFormattedHours} ({funFacts.watchRatio.episodePercentDuration}% durasi)
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] text-[#94a3b8] bg-[#0a0d14] p-2 rounded-lg border border-[#182030] text-center">
                        Rasio rata-rata: <strong className="text-white">1 film</strong> untuk setiap <strong className="text-indigo-400">~{Math.round(funFacts.watchRatio.episodeCount / (funFacts.watchRatio.movieCount || 1))} episode serial</strong>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* 5. Ritme Menonton Mingguan (Senin - Minggu Chart) */}
                <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-purple-500/50 transition shadow-lg shadow-black/20 group">
                  <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                      <BarChart3 className="w-3.5 h-3.5 text-purple-400" />
                      <span>Ritme Menonton 7 Hari</span>
                    </span>
                    <span className="text-[11px] text-purple-300 font-medium bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                      Puncak: {funFacts.busiestDay.day} ({funFacts.busiestDay.percent ?? 0}%)
                    </span>
                  </div>

                  {funFacts.dayOfWeekStats && funFacts.dayOfWeekStats.length > 0 ? (
                    <div className="space-y-3 flex-1 flex flex-col justify-between">
                      {/* Mini Bar Chart (Klik salah satu hari untuk filter) */}
                      <div className="flex items-end justify-between gap-1.5 h-28 pt-4 px-1">
                        {funFacts.dayOfWeekStats.map((d) => {
                          const isPeak = d.fullName === funFacts.busiestDay.day;
                          const isSelected = selectedDayOfWeek === d.dayIdx;
                          return (
                            <button
                              key={d.shortName}
                              type="button"
                              aria-pressed={isSelected}
                              title={`Klik untuk tampilkan tontonan hari ${d.fullName} (${d.count})`}
                              onClick={() => {
                                const next = isSelected ? null : d.dayIdx;
                                setSelectedDayOfWeek(next);
                                if (next !== null) scrollToMediaList();
                              }}
                              className={`flex-1 flex flex-col items-center gap-1.5 h-full justify-end group/bar cursor-pointer rounded-lg px-0.5 py-1 transition ${
                                isSelected ? 'bg-purple-500/15 ring-1 ring-purple-400' : 'hover:bg-[#161d2d]'
                              }`}
                            >
                              <span className={`text-[11px] font-bold ${isSelected || isPeak ? 'text-purple-300' : 'text-[#8e9cae]'} group-hover/bar:text-white transition`}>
                                {d.count}
                              </span>
                              <div className="w-full bg-[#0a0d14] rounded-t-md overflow-hidden flex flex-col justify-end h-28 sm:h-36 border border-[#182030]">
                                <div 
                                  className={`w-full rounded-t transition-all duration-700 ${
                                    isSelected
                                      ? 'bg-gradient-to-t from-[#ed1c24] to-purple-500 shadow-md shadow-[#ed1c24]/40'
                                      : isPeak 
                                        ? 'bg-gradient-to-t from-purple-600 to-indigo-400 shadow-md shadow-purple-500/40' 
                                        : 'bg-gradient-to-t from-[#1b2234] to-[#2b374e] group-hover/bar:from-purple-900 group-hover/bar:to-purple-500'
                                  }`}
                                  style={{ height: `${d.relativeHeight}%` }}
                                />
                              </div>
                              <span className={`text-[11px] font-semibold ${isSelected ? 'text-white font-bold' : isPeak ? 'text-purple-400 font-bold' : 'text-[#94a3b8]'}`}>
                                {d.shortName}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="text-[11px] text-[#94a3b8] bg-[#0a0d14] p-2 rounded-lg border border-[#182030] text-center flex items-center justify-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Hari <strong>{funFacts.busiestDay.day}</strong> menyumbang tontonan terbanyak ({funFacts.busiestDay.count.toLocaleString()} aktivitas).</span>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* 6. Jam Emas Menonton (4 Kuadran Waktu) */}
                <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-amber-500/50 transition shadow-lg shadow-black/20 group">
                  <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Jam Emas Menonton (WIB)</span>
                    </span>
                    <span className="text-[11px] text-amber-300 font-medium bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      Puncak: {funFacts.peakHour.formatted}
                    </span>
                  </div>

                  {funFacts.timeOfDayStats ? (
                    <div className="space-y-2.5 flex-1 flex flex-col justify-between">
                      {/* 4 Quadrants Grid (Klik untuk filter berdasarkan jam tonton WIB) */}
                      <div className="grid grid-cols-2 gap-2">
                        {/* Pagi */}
                        <button
                          type="button"
                          aria-pressed={selectedTimeBucket === 'morning'}
                          onClick={() => {
                            const next = selectedTimeBucket === 'morning' ? null : 'morning';
                            setSelectedTimeBucket(next);
                            if (next !== null) scrollToMediaList();
                          }}
                          title="Klik untuk tampilkan tontonan Pagi (05:00 - 11:59 WIB)"
                          className={`bg-[#0a0d14] p-2.5 rounded-lg border flex flex-col justify-between text-left transition cursor-pointer ${
                            selectedTimeBucket === 'morning'
                              ? 'border-amber-400 ring-1 ring-amber-400/60 bg-amber-500/10'
                              : 'border-[#182030] hover:border-amber-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[11px] font-bold text-[#94a3b8] flex items-center gap-1">
                              <Sun className="w-3 h-3 text-amber-400" />
                              <span>Pagi (05-12)</span>
                            </span>
                            <span className="text-[11px] font-extrabold text-amber-400">{funFacts.timeOfDayStats.morning.percent}%</span>
                          </div>
                          <span className="text-[11px] font-bold text-white mt-1.5">{funFacts.timeOfDayStats.morning.count.toLocaleString()} tontonan</span>
                        </button>

                        {/* Siang */}
                        <button
                          type="button"
                          aria-pressed={selectedTimeBucket === 'afternoon'}
                          onClick={() => {
                            const next = selectedTimeBucket === 'afternoon' ? null : 'afternoon';
                            setSelectedTimeBucket(next);
                            if (next !== null) scrollToMediaList();
                          }}
                          title="Klik untuk tampilkan tontonan Siang (12:00 - 17:59 WIB)"
                          className={`bg-[#0a0d14] p-2.5 rounded-lg border flex flex-col justify-between text-left transition cursor-pointer ${
                            selectedTimeBucket === 'afternoon'
                              ? 'border-orange-400 ring-1 ring-orange-400/60 bg-orange-500/10'
                              : 'border-[#182030] hover:border-orange-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[11px] font-bold text-[#94a3b8] flex items-center gap-1">
                              <Sun className="w-3 h-3 text-orange-400" />
                              <span>Siang (12-18)</span>
                            </span>
                            <span className="text-[11px] font-extrabold text-orange-400">{funFacts.timeOfDayStats.afternoon.percent}%</span>
                          </div>
                          <span className="text-[11px] font-bold text-white mt-1.5">{funFacts.timeOfDayStats.afternoon.count.toLocaleString()} tontonan</span>
                        </button>

                        {/* Malam / Prime Time (Leader) */}
                        <button
                          type="button"
                          aria-pressed={selectedTimeBucket === 'evening'}
                          onClick={() => {
                            const next = selectedTimeBucket === 'evening' ? null : 'evening';
                            setSelectedTimeBucket(next);
                            if (next !== null) scrollToMediaList();
                          }}
                          title="Klik untuk tampilkan tontonan Malam (18:00 - 23:59 WIB)"
                          className={`bg-[#0a0d14] p-2.5 rounded-lg border flex flex-col justify-between text-left relative overflow-hidden transition cursor-pointer ${
                            selectedTimeBucket === 'evening'
                              ? 'border-purple-400 ring-1 ring-purple-400/70 bg-purple-500/15'
                              : 'border-purple-500/30 hover:border-purple-400/60'
                          }`}
                        >
                          <div className="absolute right-0 top-0 bottom-0 w-1 bg-purple-500"></div>
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[11px] font-bold text-purple-300 flex items-center gap-1">
                              <Moon className="w-3 h-3 text-purple-400" />
                              <span>Malam (18-24)</span>
                            </span>
                            <span className="text-[11px] font-black text-purple-400">{funFacts.timeOfDayStats.evening.percent}% 🔥</span>
                          </div>
                          <span className="text-[11px] font-extrabold text-white mt-1.5">{funFacts.timeOfDayStats.evening.count.toLocaleString()} tontonan</span>
                        </button>

                        {/* Begadang */}
                        <button
                          type="button"
                          aria-pressed={selectedTimeBucket === 'night'}
                          onClick={() => {
                            const next = selectedTimeBucket === 'night' ? null : 'night';
                            setSelectedTimeBucket(next);
                            if (next !== null) scrollToMediaList();
                          }}
                          title="Klik untuk tampilkan tontonan Begadang (00:00 - 04:59 WIB)"
                          className={`bg-[#0a0d14] p-2.5 rounded-lg border flex flex-col justify-between text-left transition cursor-pointer ${
                            selectedTimeBucket === 'night'
                              ? 'border-indigo-400 ring-1 ring-indigo-400/60 bg-indigo-500/10'
                              : 'border-[#182030] hover:border-indigo-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[11px] font-bold text-[#94a3b8] flex items-center gap-1">
                              <Clock className="w-3 h-3 text-indigo-400" />
                              <span>Begadang (00-05)</span>
                            </span>
                            <span className="text-[11px] font-extrabold text-indigo-400">{funFacts.timeOfDayStats.night.percent}%</span>
                          </div>
                          <span className="text-[11px] font-bold text-white mt-1.5">{funFacts.timeOfDayStats.night.count.toLocaleString()} tontonan</span>
                        </button>
                      </div>

                      <div className="bg-[#0a0d14] p-2 rounded-lg border border-[#182030] flex items-center justify-between text-xs">
                        <span className="text-[#8e9cae]">Persona Nonton:</span>
                        <span className="font-extrabold text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                          {funFacts.peakHour.persona}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* 6b. Ritme Menonton Bulanan (Januari - Desember Chart) */}
                {funFacts.monthOfYearStats && funFacts.monthOfYearStats.length > 0 && funFacts.busiestMonth && (
                  <div className="md:col-span-2 lg:col-span-3 bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-purple-500/50 transition shadow-lg shadow-black/20 group">
                    <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <BarChart3 className="w-3.5 h-3.5 text-purple-400" />
                        <span>Ritme Menonton 12 Bulan</span>
                      </span>
                      <span className="text-[11px] text-purple-300 font-medium bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                        Puncak: {funFacts.busiestMonth.month} ({funFacts.busiestMonth.percent ?? 0}%)
                      </span>
                    </div>

                    <div className="space-y-3 flex-1 flex flex-col justify-between">
                      {/* Mini Bar Chart 12 Bulan (Klik salah satu bulan untuk filter) */}
                      <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 sm:gap-2 h-auto sm:h-52 pt-3 px-1">
                        {funFacts.monthOfYearStats.map((m) => {
                          const isPeak = m.fullName === funFacts.busiestMonth?.month && m.count > 0;
                          const isSelected = selectedMonth === m.monthIdx;
                          return (
                            <button
                              key={m.shortName}
                              type="button"
                              aria-pressed={isSelected}
                              title={`Klik untuk tampilkan tontonan bulan ${m.fullName} (${m.count})`}
                              onClick={() => {
                                const next = isSelected ? null : m.monthIdx;
                                setSelectedMonth(next);
                                if (next !== null) scrollToMediaList();
                              }}
                              className={`flex flex-col items-center gap-1.5 h-full justify-end group/bar cursor-pointer rounded-lg px-1 py-1 transition ${
                                isSelected ? 'bg-purple-500/15 ring-1 ring-purple-400' : 'hover:bg-[#161d2d]'
                              }`}
                            >
                              <span className={`text-[11px] font-bold ${isSelected || isPeak ? 'text-purple-300' : 'text-[#8e9cae]'} group-hover/bar:text-white transition`}>
                                {m.count}
                              </span>
                              <div className="w-full bg-[#0a0d14] rounded-t-md overflow-hidden flex flex-col justify-end h-28 sm:h-36 border border-[#182030]">
                                <div
                                  className={`w-full rounded-t transition-all duration-700 ${
                                    isSelected
                                      ? 'bg-gradient-to-t from-[#ed1c24] to-purple-500 shadow-md shadow-[#ed1c24]/40'
                                      : isPeak
                                        ? 'bg-gradient-to-t from-purple-600 to-indigo-400 shadow-md shadow-purple-500/40'
                                        : 'bg-gradient-to-t from-[#1b2234] to-[#2b374e] group-hover/bar:from-purple-900 group-hover/bar:to-purple-500'
                                  }`}
                                  style={{ height: `${m.count > 0 ? m.relativeHeight : 4}%` }}
                                />
                              </div>
                              <span className={`text-[11px] font-semibold ${isSelected ? 'text-white font-bold' : isPeak ? 'text-purple-400 font-bold' : 'text-[#94a3b8]'}`}>
                                {m.shortName}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="text-[11px] text-[#94a3b8] bg-[#0a0d14] p-2 rounded-lg border border-[#182030] text-center flex items-center justify-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Bulan <strong>{funFacts.busiestMonth.month}</strong> menyumbang tontonan terbanyak ({funFacts.busiestMonth.count.toLocaleString()} aktivitas).</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6c. Top 3 Actor, Top 3 Actress, & Top 3 Sutradara (1 Serial = 1 Judul Besar) */}
                <div className="md:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      key: 'actor',
                      title: 'Top 3 Actor',
                      emptyText: 'Belum ada data aktor di rentang ini.',
                      accentText: 'text-sky-400',
                      accentBorder: 'hover:border-sky-500/50',
                      badgeClass: 'text-sky-300 bg-sky-500/10 border-sky-500/20',
                      list: topActors,
                    },
                    {
                      key: 'actress',
                      title: 'Top 3 Actress',
                      emptyText: 'Belum ada data aktris di rentang ini.',
                      accentText: 'text-pink-400',
                      accentBorder: 'hover:border-pink-500/50',
                      badgeClass: 'text-pink-300 bg-pink-500/10 border-pink-500/20',
                      list: topActresses,
                    },
                    {
                      key: 'director',
                      title: 'Top 3 Sutradara',
                      emptyText: 'Belum ada data sutradara di rentang ini.',
                      accentText: 'text-amber-400',
                      accentBorder: 'hover:border-amber-500/50',
                      badgeClass: 'text-amber-300 bg-amber-500/10 border-amber-500/20',
                      list: topDirectors,
                    },
                  ].map((section) => (
                    <div
                      key={section.key}
                      className={`bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col ${section.accentBorder} transition shadow-lg shadow-black/20`}
                    >
                      <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3 gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                          <Users className={`w-3.5 h-3.5 ${section.accentText}`} />
                          <span>{section.title}</span>
                        </span>
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${section.badgeClass}`}>
                          {!topPeopleProgress.isComplete && topPeopleProgress.total > 0
                            ? `Indeks ${topPeopleProgress.cached}/${topPeopleProgress.total}`
                            : '1 Serial = 1 Judul'}
                        </span>
                      </div>

                      {section.list.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {section.list.map((person, idx) => {
                            const initials = person.name
                              .split(' ')
                              .slice(0, 2)
                              .map((w) => w[0] || '')
                              .join('')
                              .toUpperCase();
                            const rankColors = [
                              'bg-black/85 text-amber-400 border-amber-500/40',
                              'bg-black/85 text-sky-300 border-sky-500/30',
                              'bg-black/85 text-purple-300 border-purple-500/30',
                            ];
                            const isPersonSelected = selectedPerson?.slug === person.slug && selectedPersonRole === section.key;
                            return (
                              <div
                                key={`${section.key}-${person.slug}`}
                                className="group/person flex flex-col"
                              >
                                {/* Portrait 2:3 dengan Animasi 3D Flip saat Hover/Focus & Klik untuk Filter */}
                                <div
                                  role="button"
                                  tabIndex={0}
                                  aria-pressed={isPersonSelected}
                                  title={`Klik untuk tampilkan ${person.totalTitles} judul bersama ${person.name}`}
                                  onClick={() => {
                                    const next = isPersonSelected ? null : person;
                                    setSelectedPerson(next);
                                    setSelectedPersonRole(next ? section.key : null);
                                    if (next !== null) scrollToMediaList();
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      const next = isPersonSelected ? null : person;
                                      setSelectedPerson(next);
                                      setSelectedPersonRole(next ? section.key : null);
                                      if (next !== null) scrollToMediaList();
                                    }
                                  }}
                                  className={`relative aspect-[2/3] w-full perspective-1000 group/cover cursor-pointer rounded-xl ${
                                    isPersonSelected ? 'ring-2 ring-[#ed1c24] ring-offset-2 ring-offset-[#121622]' : ''
                                  }`}
                                >
                                  <div className="relative w-full h-full transition-transform duration-500 ease-out preserve-3d group-hover/cover:[transform:rotateY(180deg)] group-focus-within/cover:[transform:rotateY(180deg)]">
                                    {/* SISI DEPAN */}
                                    <div className="absolute inset-0 backface-hidden rounded-xl overflow-hidden bg-[#0a0d14] border border-[#1e273b] shadow-md shadow-black/30">
                                      {person.headshot ? (
                                        <img
                                          src={person.headshot}
                                          alt={person.name}
                                          loading="lazy"
                                          className="w-full h-full object-cover object-top"
                                        />
                                      ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-[#161e2e] to-[#0a0d14] flex items-center justify-center text-xl font-black text-[#64748b]">
                                          {initials}
                                        </div>
                                      )}
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />

                                      {/* Rank Badge */}
                                      <span className={`absolute top-2 left-2 text-[10px] font-extrabold px-2 py-0.5 rounded-md border backdrop-blur-sm ${rankColors[idx] || rankColors[2]}`}>
                                        #{idx + 1}
                                      </span>

                                      {/* Bottom Badge: Judul Count */}
                                      <div className="absolute bottom-2 left-2 right-2">
                                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border backdrop-blur-sm ${section.badgeClass}`}>
                                          {person.totalTitles} Judul
                                        </span>
                                      </div>
                                    </div>

                                    {/* SISI BELAKANG (Flipped State) */}
                                    <div className="absolute inset-0 backface-hidden [transform:rotateY(180deg)] rounded-xl overflow-hidden bg-[#09090b] border-2 border-[#8b5cf6] shadow-xl shadow-purple-950/50 flex flex-col justify-between p-2.5">
                                      {person.headshot && (
                                        <img
                                          src={person.headshot}
                                          alt={person.name}
                                          loading="lazy"
                                          className="absolute inset-0 w-full h-full object-cover object-top opacity-25 grayscale-[45%] scale-105 pointer-events-none"
                                        />
                                      )}
                                      <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/80 to-[#09090b]/55 pointer-events-none" />

                                      {/* Header Sisi Belakang */}
                                      <div className="relative z-10 flex items-center justify-between gap-1">
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                                          Tampil di:
                                        </span>
                                        <a
                                          href={`https://app.trakt.tv/people/${person.slug}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => e.stopPropagation()}
                                          title={`Buka profil ${person.name} di Trakt`}
                                          aria-label={`Buka profil ${person.name} di Trakt`}
                                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-black/75 text-white/85 hover:text-white hover:bg-[#8b5cf6] transition border border-white/10"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                      </div>

                                      {/* Daftar Film & Peran */}
                                      <div className="relative z-10 space-y-1 my-auto overflow-hidden py-0.5">
                                        {person.sampleTitles.slice(0, 5).map((t, tIdx) => (
                                          <div key={`${t.slug}-${tIdx}`} className="text-[10px] leading-tight">
                                            <div className="font-bold text-white truncate">{t.title}</div>
                                            {t.character && (
                                              <div className="text-[#94a3b8] truncate">
                                                sbg. <span className="text-sky-300">{t.character}</span>
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                      </div>

                                      {/* Footer Sisi Belakang */}
                                      <div className="relative z-10 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px]">
                                        <span className="text-[#cbd5e1] font-semibold">
                                          {person.movieCount} Film • {person.showCount} Serial
                                        </span>
                                        <span className={`font-bold px-1.5 py-0.5 rounded border ${section.badgeClass}`}>
                                          {person.totalTitles} Judul
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="mt-2 px-0.5">
                                  <a
                                    href={`https://app.trakt.tv/people/${person.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block text-[13px] font-extrabold text-white hover:text-[#ed1c24] transition truncate"
                                  >
                                    {person.name}
                                  </a>
                                  <p className="text-[11px] text-[#94a3b8] truncate mt-0.5">
                                    {person.movieCount} Film • {person.showCount} Serial
                                  </p>
                                  {person.sampleTitles.find((t) => t.character)?.character && (
                                    <p className="text-[10px] text-[#78889c] truncate mt-0.5">
                                      sbg. <span className="text-[#cbd5e1]">{person.sampleTitles.find((t) => t.character)?.character}</span>
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-8 text-center my-auto text-xs text-[#8e9cae]">
                          {topPeopleLoading ? 'Memuat data pemeran dari Trakt...' : section.emptyText}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Top 3 Studio (1 Serial = 1 Judul Besar) */}
                  <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-emerald-500/50 transition shadow-lg shadow-black/20">
                    <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3 gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                        <Clapperboard className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Top 3 Studio</span>
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded border text-emerald-300 bg-emerald-500/10 border-emerald-500/20">
                        {!topStudiosProgress.isComplete && topStudiosProgress.total > 0
                          ? `Indeks ${topStudiosProgress.cached}/${topStudiosProgress.total}`
                          : '1 Serial = 1 Judul'}
                      </span>
                    </div>

                    {topStudios.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {topStudios.map((studio, idx) => {
                          const initials = studio.name
                            .replace(/[^a-zA-Z0-9\s]/g, ' ')
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 3)
                            .map((w) => w[0] || '')
                            .join('')
                            .toUpperCase() || 'ST';
                          const rankColors = [
                            'bg-black/85 text-amber-400 border-amber-500/40',
                            'bg-black/85 text-emerald-300 border-emerald-500/30',
                            'bg-black/85 text-purple-300 border-purple-500/30',
                          ];
                          const bgGradients = [
                            'from-emerald-950/80 via-[#0d1422] to-[#0a0d14]',
                            'from-cyan-950/70 via-[#0d1422] to-[#0a0d14]',
                            'from-indigo-950/70 via-[#0d1422] to-[#0a0d14]',
                          ];
                          const isStudioSelected = selectedStudio?.slug === studio.slug;
                          return (
                            <div key={studio.slug} className="group/person flex flex-col">
                              {/* Portrait 2:3 Studio Card dengan 3D Flip & Klik untuk Filter */}
                              <div
                                role="button"
                                tabIndex={0}
                                aria-pressed={isStudioSelected}
                                title={`Klik untuk tampilkan ${studio.totalTitles} judul dari ${studio.name}`}
                                onClick={() => {
                                  const next = isStudioSelected ? null : studio;
                                  setSelectedStudio(next);
                                  if (next !== null) scrollToMediaList();
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    const next = isStudioSelected ? null : studio;
                                    setSelectedStudio(next);
                                    if (next !== null) scrollToMediaList();
                                  }
                                }}
                                className={`relative aspect-[2/3] w-full perspective-1000 group/cover cursor-pointer rounded-xl ${
                                  isStudioSelected ? 'ring-2 ring-[#ed1c24] ring-offset-2 ring-offset-[#121622]' : ''
                                }`}
                              >
                                <div className="relative w-full h-full transition-transform duration-500 ease-out preserve-3d group-hover/cover:[transform:rotateY(180deg)] group-focus-within/cover:[transform:rotateY(180deg)]">
                                  {/* SISI DEPAN */}
                                  <div className={`absolute inset-0 backface-hidden rounded-xl overflow-hidden bg-gradient-to-br ${bgGradients[idx] || bgGradients[2]} border border-[#1e273b] shadow-md shadow-black/30 flex flex-col items-center justify-center p-3 text-center`}>
                                    <Clapperboard className="w-16 h-16 text-emerald-400/10 absolute -bottom-2 -right-2 pointer-events-none" />
                                    {studio.logo ? (
                                      <div className="flex flex-col items-center gap-2.5 w-full">
                                        <div className="w-[82%] h-20 rounded-xl bg-white/95 p-2.5 flex items-center justify-center shadow-lg shadow-black/40 border border-white/20">
                                          <img
                                            src={studio.logo}
                                            alt={studio.name}
                                            className="max-w-full max-h-full object-contain"
                                            onError={(e) => {
                                              e.currentTarget.style.display = 'none';
                                            }}
                                          />
                                        </div>
                                        <span className="text-[11px] font-bold text-white/90 line-clamp-2 leading-snug px-1">
                                          {studio.name}
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="flex flex-col items-center gap-2">
                                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-lg font-black tracking-tight text-emerald-300 shadow-inner">
                                          {initials}
                                        </div>
                                        <span className="text-xs font-extrabold text-white/95 line-clamp-2 leading-snug px-1">
                                          {studio.name}
                                        </span>
                                      </div>
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />

                                    {/* Rank Badge */}
                                    <span className={`absolute top-2 left-2 text-[10px] font-extrabold px-2 py-0.5 rounded-md border backdrop-blur-sm ${rankColors[idx] || rankColors[2]}`}>
                                      #{idx + 1}
                                    </span>

                                    {/* Country Badge */}
                                    {studio.country && (
                                      <span className="absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/60 text-[#94a3b8] border border-white/10">
                                        {studio.country}
                                      </span>
                                    )}

                                    {/* Bottom Badge: Judul Count */}
                                    <div className="absolute bottom-2 left-2 right-2 text-left">
                                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded border backdrop-blur-sm text-emerald-300 bg-emerald-500/15 border-emerald-500/30">
                                        {studio.totalTitles} Judul
                                      </span>
                                    </div>
                                  </div>

                                  {/* SISI BELAKANG (Flipped State) */}
                                  <div className="absolute inset-0 backface-hidden [transform:rotateY(180deg)] rounded-xl overflow-hidden bg-[#09090b] border-2 border-[#8b5cf6] shadow-xl shadow-purple-950/50 flex flex-col justify-between p-2.5">
                                    <div className="relative z-10 flex items-center justify-between gap-1">
                                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                                        Produksi:
                                      </span>
                                      {studio.country && (
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/5 text-[#cbd5e1] border border-white/10">
                                          {studio.country}
                                        </span>
                                      )}
                                    </div>

                                    <div className="relative z-10 space-y-1 my-auto overflow-hidden py-0.5">
                                      {studio.sampleTitles.slice(0, 5).map((t, tIdx) => (
                                        <div key={`${t.slug}-${tIdx}`} className="text-[10px] leading-tight">
                                          <div className="font-bold text-white truncate">{t.title}</div>
                                          <div className="text-[#94a3b8] truncate">
                                            {t.type === 'show' ? 'Serial TV' : 'Film'}
                                          </div>
                                        </div>
                                      ))}
                                    </div>

                                    <div className="relative z-10 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px]">
                                      <span className="text-[#cbd5e1] font-semibold">
                                        {studio.movieCount} Film • {studio.showCount} Serial
                                      </span>
                                      <span className="font-bold px-1.5 py-0.5 rounded border text-emerald-300 bg-emerald-500/10 border-emerald-500/20">
                                        {studio.totalTitles} Judul
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-2 px-0.5">
                                <h4 className="text-[13px] font-extrabold text-white group-hover/person:text-emerald-400 transition truncate">
                                  {studio.name}
                                </h4>
                                <p className="text-[11px] text-[#94a3b8] truncate mt-0.5">
                                  {studio.movieCount} Film • {studio.showCount} Serial
                                </p>
                                <p className="text-[10px] text-[#78889c] truncate mt-0.5">
                                  {studio.country ? `Studio (${studio.country})` : 'Production Studio'}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-8 text-center my-auto text-xs text-[#8e9cae]">
                        {topStudiosLoading ? 'Memuat data studio dari Trakt...' : 'Belum ada data studio di rentang ini.'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="md:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 7. Rekor Maraton Tergila (Single-Day Binge) */}
                <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-amber-500/50 transition shadow-lg shadow-black/20 group">
                  <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>Rekor Maraton 24 Jam</span>
                    </span>
                    <span className="text-[11px] text-amber-300 font-medium bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      Nonstop Binge
                    </span>
                  </div>

                  {funFacts.recordBingeDay && funFacts.recordBingeDay.realBinge ? (
                    <div className="space-y-2 flex-1 flex flex-col justify-between">
                      <div className="bg-[#0a0d14] p-3 rounded-lg border border-amber-500/20 relative overflow-hidden group/binge">
                        <div className="absolute top-0 right-0 p-2 text-amber-500/10 group-hover/binge:text-amber-500/20 transition">
                          <Flame className="w-14 h-14" />
                        </div>
                        <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
                          Tontonan Terbanyak dalam 1 Hari Realistis
                        </span>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="text-2xl lg:text-3xl font-black text-white">{funFacts.recordBingeDay.realBinge.count}</span>
                          <span className="text-xs font-semibold text-[#8e9cae]">episode / film selesai</span>
                        </div>
                        <div className="mt-2 pt-2 border-t border-[#1a2233] flex items-center justify-between text-xs">
                          <span className="text-[#a0afc2] font-semibold">{funFacts.recordBingeDay.realBinge.formattedDate}</span>
                          <span className="text-amber-400 font-bold">{funFacts.recordBingeDay.realBinge.formattedDuration} total</span>
                        </div>
                      </div>

                      {funFacts.recordBingeDay.runnerUpBingeDays && funFacts.recordBingeDay.runnerUpBingeDays.length > 0 && (
                        <div className="space-y-1.5">
                          {funFacts.recordBingeDay.runnerUpBingeDays.map((day, idx) => (
                            <div
                              key={day.date}
                              className="text-[11px] bg-[#0a0d14] px-3 py-2 rounded-lg border border-[#182030] flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-bold text-amber-400/90 shrink-0">#{idx + 2}</span>
                                <span className="text-[#cbd5e1] font-medium truncate">{day.formattedDate}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-bold text-white">{day.count} item</span>
                                <span className="text-[#94a3b8]">({day.formattedDuration})</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {funFacts.recordBingeDay.allTimeMaxDay && (
                        <div className="text-[11px] text-[#94a3b8] bg-[#0a0d14] p-2 rounded-lg border border-[#182030] flex items-center justify-between">
                          <span>📦 Rekor Impor/Sinkron Akun:</span>
                          <strong className="text-white">{funFacts.recordBingeDay.allTimeMaxDay.count} item ({funFacts.recordBingeDay.allTimeMaxDay.formattedDate})</strong>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#8e9cae] py-8 text-center my-auto">Belum ada rekor maraton</p>
                  )}
                </div>

                {/* 8. Top Genre Leaderboard */}
                <div className="bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-sky-500/50 transition shadow-lg shadow-black/20 group">
                  <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-sky-400" />
                      <span>Genre Paling Mendominasi</span>
                    </span>
                    <span className="text-[11px] text-[#8e9cae] font-medium">Top Categories</span>
                  </div>

                  {summary && summary.genresBreakdown.length > 0 ? (
                    <div className="space-y-2 flex-1 flex flex-col justify-between">
                      {summary.genresBreakdown.slice(0, 5).map(([genreName, count], idx) => {
                        const topCount = summary.genresBreakdown[0][1] || 1;
                        const pct = Math.round((count / topCount) * 100);
                        const colors = [
                          'from-red-500 to-amber-500',
                          'from-sky-500 to-indigo-500',
                          'from-purple-500 to-pink-500',
                          'from-emerald-500 to-teal-500',
                          'from-amber-500 to-orange-500'
                        ];
                        const barColor = colors[idx % colors.length];
                        return (
                          <div key={genreName} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-white flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-[#5c6e88]">#{idx + 1}</span>
                                <span className="capitalize">{genreName}</span>
                              </span>
                              <span className="text-[11px] font-bold text-sky-300">{count.toLocaleString()} item</span>
                            </div>
                            <div className="w-full h-1.5 bg-[#0a0d14] rounded-full overflow-hidden border border-[#1b2234]">
                              <div 
                                className={`h-full bg-gradient-to-r ${barColor} rounded-full transition-all duration-500`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#8e9cae] py-8 text-center my-auto">Belum ada kategori tontonan</p>
                  )}
                </div>
                </div>

                {/* 9. Milestone & Jejak Akun Trakt (Full-width row with 16:9 3D Flip Cards) */}
                <div className="md:col-span-2 lg:col-span-3 bg-[#121622] border border-[#1e273b] rounded-xl p-4 flex flex-col hover:border-rose-500/50 transition shadow-lg shadow-black/20">
                  <div className="flex items-center justify-between border-b border-[#1b2234] pb-2.5 mb-3.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8e9cae] flex items-center gap-1.5">
                      <Milestone className="w-3.5 h-3.5 text-rose-400" />
                      <span>Jejak & Milestone Akun</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#94a3b8] hidden sm:inline">
                        Total <strong className="text-white">{summary ? summary.totalItems.toLocaleString() : '0'}</strong> tontonan terarsip
                      </span>
                      <span className="text-[11px] text-rose-300 font-medium bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                        {funFacts.timelineMilestone?.yearsSpan ? `${funFacts.timelineMilestone.yearsSpan}+ Tahun Jejak` : 'Timeline'}
                      </span>
                    </div>
                  </div>

                  {funFacts.timelineMilestone ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* First Item */}
                      {funFacts.timelineMilestone.firstWatched && (
                        <div className="bg-[#0a0d14] p-3.5 rounded-xl border border-[#1a2233] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                              <span>🏁</span>
                              <span>Tontonan Terlama Tercatat</span>
                            </span>
                            <span className="text-[11px] text-[#94a3b8]">
                              {funFacts.timelineMilestone.firstWatched.formattedDate}
                            </span>
                          </div>
                          {renderWatchCard(funFacts.timelineMilestone.firstWatched, true)}
                        </div>
                      )}

                      {/* Latest Item */}
                      {funFacts.timelineMilestone.latestWatched && (
                        <div className="bg-[#0a0d14] p-3.5 rounded-xl border border-[#1a2233] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#ed1c24] uppercase tracking-wider flex items-center gap-1.5">
                              <span>📍</span>
                              <span>Tontonan Paling Baru</span>
                            </span>
                            <span className="text-[11px] text-[#94a3b8]">
                              {funFacts.timelineMilestone.latestWatched.formattedDate}
                            </span>
                          </div>
                          {renderWatchCard(funFacts.timelineMilestone.latestWatched, true)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#8e9cae] py-8 text-center my-auto">Belum ada jejak tontonan</p>
                  )}
                </div>
              </div>
              </div>
            )}
          </section>
        )}

        {/* Filter Bar & Controls */}
        <section className="bg-[#121622] border border-[#1d2537] rounded-xl p-4 lg:p-5 space-y-4 shadow-lg shadow-black/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#a0afc2] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#ed1c24]" />
                <span>Rentang Waktu</span>
              </span>
            </div>

            {/* Presets Bar */}
            <div className="flex items-center gap-1.5 bg-[#0a0d14] p-1.5 rounded-xl border border-[#1e273b] max-w-full overflow-x-auto">
              {/* Group 1: Quick Ranges */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handlePreset('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    preset === 'all' 
                      ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30' 
                      : 'text-[#8291a4] hover:text-white hover:bg-[#151c2a]'
                  }`}
                >
                  Semua
                </button>
                <button
                  onClick={() => handlePreset('7d')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    preset === '7d' 
                      ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30' 
                      : 'text-[#8291a4] hover:text-white hover:bg-[#151c2a]'
                  }`}
                >
                  7 Hari
                </button>
                <button
                  onClick={() => handlePreset('30d')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    preset === '30d' 
                      ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30' 
                      : 'text-[#8291a4] hover:text-white hover:bg-[#151c2a]'
                  }`}
                >
                  30 Hari
                </button>
              </div>

              {/* Subtle Divider */}
              <div className="h-4 w-px bg-[#20293d] mx-1 shrink-0" />

              {/* Group 2: Dynamic Years */}
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#8e9cae] pl-1 pr-1.5 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#8e9cae]" />
                  <span className="hidden sm:inline">Tahun:</span>
                </span>
                {displayYears.map((year) => (
                  <button
                    key={year}
                    onClick={() => handleYear(year)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      preset === `year-${year}`
                        ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30 font-bold' 
                        : 'text-[#8291a4] hover:text-white hover:bg-[#151c2a]'
                    }`}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Search Bar + View Mode Toggle + Drawer Trigger */}
          <div className="pt-3 border-t border-[#1b2234] flex flex-wrap sm:flex-nowrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#8e9cae]" />
              <input
                type="text"
                placeholder="Cari judul film, serial, atau episode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2 bg-[#090c13] border border-[#1f283d] rounded-xl text-xs text-white placeholder-[#8e9cae] focus:border-[#ed1c24] outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-1.5 top-1 min-w-[32px] min-h-[32px] flex items-center justify-center text-[#94a3b8] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* View Mode Toggle: Harian vs Log vs Rekap */}
            <div className="flex items-center bg-[#090c13] border border-[#1f283d] rounded-xl p-1 shrink-0">
              <button
                type="button"
                aria-pressed={viewMode === 'daily'}
                onClick={() => handleSetViewMode('daily')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'daily'
                    ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30'
                    : 'text-[#94a3b8] hover:text-white hover:bg-[#151c2a]'
                }`}
                title="Tampilkan riwayat log dipisah per hari"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span className="sm:hidden">Harian</span>
                <span className="hidden sm:inline">Per Hari</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'flat'}
                onClick={() => handleSetViewMode('flat')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'flat'
                    ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30'
                    : 'text-[#94a3b8] hover:text-white hover:bg-[#151c2a]'
                }`}
                title="Tampilkan semua log tanpa dipisah per hari"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="sm:hidden">Log</span>
                <span className="hidden sm:inline">Semua Log</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'recap'}
                onClick={() => handleSetViewMode('recap')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'recap'
                    ? 'bg-[#ed1c24] text-white shadow-md shadow-[#ed1c24]/30 font-bold'
                    : 'text-[#94a3b8] hover:text-white hover:bg-[#151c2a]'
                }`}
                title="Highlight & Rekap Judul: Serial terkelompok jadi 1 kartu per judul + Film normal"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span className="sm:hidden font-bold">Rekap</span>
                <span className="hidden sm:inline font-bold">Rekap Judul</span>
              </button>
            </div>

            {/* Trakt Filter Drawer Trigger Button */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer border shrink-0 ${
                activeFilterCount > 0
                  ? 'bg-[#ed1c24] text-white border-[#ed1c24] shadow-md shadow-[#ed1c24]/30'
                  : 'bg-[#151c2a] text-[#8e9cae] hover:text-white border-[#222c42] hover:bg-[#1e273a]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-white text-[#ed1c24] text-[11px] font-black flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </section>

        {/* Media Grid & Recap Section */}
        <section ref={mediaSectionRef} className="space-y-6 scroll-mt-20">
          {/* Active Day / Month / Time Bucket / Person / Studio Filter Banner */}
          {(selectedDayOfWeek !== null || selectedMonth !== null || selectedTimeBucket !== null || selectedPerson !== null || selectedStudio !== null) && (
            <div className="bg-purple-500/10 border border-purple-500/35 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="font-bold text-purple-300">Filter Aktif:</span>
                {selectedDayOfWeek !== null && (
                  <span className="px-2.5 py-1 rounded-lg bg-purple-600/25 border border-purple-400/40 text-white font-semibold">
                    Hari {['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][selectedDayOfWeek]}
                  </span>
                )}
                {selectedMonth !== null && (
                  <span className="px-2.5 py-1 rounded-lg bg-purple-600/25 border border-purple-400/40 text-white font-semibold">
                    Bulan {['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][selectedMonth]}
                  </span>
                )}
                {selectedTimeBucket !== null && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-semibold">
                    {selectedTimeBucket === 'morning' && 'Pagi (05.00 - 11.59 WIB)'}
                    {selectedTimeBucket === 'afternoon' && 'Siang (12.00 - 17.59 WIB)'}
                    {selectedTimeBucket === 'evening' && 'Malam (18.00 - 23.59 WIB)'}
                    {selectedTimeBucket === 'night' && 'Begadang (00.00 - 04.59 WIB)'}
                  </span>
                )}
                {selectedPerson !== null && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 font-semibold">
                    {selectedPersonRole === 'director' ? 'Sutradara' : 'Pemeran'}: {selectedPerson.name} ({selectedPerson.totalTitles} judul)
                  </span>
                )}
                {selectedStudio !== null && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-semibold">
                    Studio: {selectedStudio.name} ({selectedStudio.totalTitles} judul)
                  </span>
                )}
                <span className="text-[#cbd5e1] font-medium">
                  • Ditemukan <strong className="text-white">{filteredItems.length}</strong> tontonan
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDayOfWeek(null);
                  setSelectedMonth(null);
                  setSelectedTimeBucket(null);
                  setSelectedPerson(null);
                  setSelectedPersonRole(null);
                  setSelectedStudio(null);
                }}
                className="text-xs font-bold text-purple-200 hover:text-white bg-purple-600/30 hover:bg-purple-600/50 px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Hapus Filter Ritme</span>
              </button>
            </div>
          )}
          {/* Quick Banner to switch to Recap when viewing Daily or Flat */}
          {viewMode !== 'recap' && filteredItems.length > 0 && recapData.items.length > 0 && (
            <div className="bg-[#101522] border border-[#1e273b] hover:border-[#ed1c24]/40 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 transition shadow-md shadow-black/20">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#ed1c24]/10 text-[#ed1c24] border border-[#ed1c24]/20 shrink-0">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold text-white">
                      Highlight Rekap: {recapData.items.length} Judul Tontonan
                    </h3>
                    <span className="text-[11px] text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20 font-semibold">
                      {recapData.totalShows} Series ({recapData.totalEpisodes} Eps) • {recapData.totalMovies} Film
                    </span>
                  </div>
                  <p className="text-[11px] text-[#78889c] mt-0.5">
                    Ingin melihat ringkasan di mana series digabung menjadi 1 kartu per judul?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSetViewMode('recap')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#ed1c24] text-white hover:bg-[#d0141c] transition shadow-md shadow-[#ed1c24]/30 cursor-pointer shrink-0"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Buka Rekap Judul</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {fetchError ? (
            <div className="bg-[#1c1115] border border-red-500/40 rounded-xl p-8 text-center shadow-lg">
              <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">Gagal Memuat Data</h3>
              <p className="text-xs text-red-200/80 max-w-md mx-auto mt-1">{fetchError}</p>
              <button
                type="button"
                onClick={fetchHistory}
                className="mt-4 px-4 py-2 rounded-lg bg-[#ed1c24] hover:bg-[#ff2b33] text-xs font-bold text-white transition cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : loading && items.length === 0 ? (
            <SkeletonCardsGrid count={8} />
          ) : filteredItems.length === 0 ? (
            <div className="bg-[#121622] border border-[#1d2537] rounded-xl p-12 text-center shadow-lg shadow-black/20">
              <PlayCircle className="w-12 h-12 text-[#8593a6] mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">Tidak Ada Data Tontonan</h3>
              <p className="text-xs text-[#94a3b8] max-w-md mx-auto mt-1">
                Tidak ada riwayat tontonan yang sesuai dengan filter. Coba ubah rentang tanggal atau setel ulang filter.
              </p>
              {(activeFilterCount > 0 || searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ed1c24] hover:bg-[#ff2b33] text-xs font-bold text-white transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Semua Filter</span>
                </button>
              )}
            </div>
          ) : viewMode === 'recap' ? (
            /* Tampilan Highlight & Rekap Judul */
            <div className="space-y-6">
              {/* Header Bar Rekap */}
              <div className="bg-[#121622] border border-[#1d2537] rounded-xl p-4 lg:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg shadow-black/20">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#ed1c24]" />
                      <span>Highlight & Rekap Judul</span>
                    </h2>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ed1c24]/10 text-[#ed1c24] border border-[#ed1c24]/30">
                      {activePeriodLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#94a3b8] mt-1">
                    Ringkasan tontonan terkelompok: <strong className="text-white">{recapData.totalShows} Series</strong> ({recapData.totalEpisodes} episode) dan <strong className="text-white">{recapData.totalMovies} Film</strong>.
                  </p>
                </div>

                {/* Sub-Filter Tabs & Sort */}
                <div className="flex items-center flex-wrap gap-2.5">
                  <div className="flex items-center bg-[#090c13] border border-[#1e273b] p-1 rounded-xl">
                    <button
                      onClick={() => setRecapTypeFilter('all')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        recapTypeFilter === 'all'
                          ? 'bg-[#ed1c24] text-white shadow-sm shadow-[#ed1c24]/30'
                          : 'text-[#7e8d9f] hover:text-white'
                      }`}
                    >
                      Semua ({recapData.items.length})
                    </button>
                    <button
                      onClick={() => setRecapTypeFilter('show')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        recapTypeFilter === 'show'
                          ? 'bg-[#ed1c24] text-white shadow-sm shadow-[#ed1c24]/30'
                          : 'text-[#7e8d9f] hover:text-white'
                      }`}
                    >
                      <Tv className="w-3.5 h-3.5" />
                      <span>Series ({recapData.totalShows})</span>
                    </button>
                    <button
                      onClick={() => setRecapTypeFilter('movie')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        recapTypeFilter === 'movie'
                          ? 'bg-[#ed1c24] text-white shadow-sm shadow-[#ed1c24]/30'
                          : 'text-[#7e8d9f] hover:text-white'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Film ({recapData.totalMovies})</span>
                    </button>
                  </div>

                  <select
                    value={recapSort}
                    onChange={(e) => setRecapSort(e.target.value as any)}
                    className="px-3 py-1.5 bg-[#090c13] border border-[#1e273b] rounded-xl text-xs text-[#a0afc2] focus:border-[#ed1c24] outline-none cursor-pointer"
                  >
                    <option value="latest">Terbaru Ditonton</option>
                    <option value="count_desc">Episode / Tontonan Terbanyak</option>
                    <option value="duration_desc">Durasi Terlama</option>
                    <option value="title_asc">Judul (A - Z)</option>
                  </select>
                </div>
              </div>

              {/* Grid of Recap Cards */}
              {filteredAndSortedRecap.length === 0 ? (
                <div className="bg-[#121622] border border-[#1d2537] rounded-xl p-12 text-center shadow-lg shadow-black/20">
                  <PlayCircle className="w-12 h-12 text-[#3b475e] mx-auto mb-3" />
                  <h3 className="text-base font-bold text-white">Tidak Ada Judul Ditemukan</h3>
                  <p className="text-xs text-[#94a3b8] max-w-md mx-auto mt-1">
                    Tidak ada judul dalam kategori ini pada rentang waktu yang dipilih.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                    {filteredAndSortedRecap.slice(0, visibleLimit).map(item => renderRecapCard(item))}
                  </div>
                  {filteredAndSortedRecap.length > visibleLimit && (
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                      <button
                        onClick={() => setVisibleLimit(prev => prev + 60)}
                        className="px-5 py-2.5 rounded-xl bg-[#141a27] hover:bg-[#1e273b] border border-[#2a364f] text-xs font-bold text-white transition cursor-pointer shadow-lg"
                      >
                        Muat Lebih Banyak (+{Math.min(60, filteredAndSortedRecap.length - visibleLimit)} dari {filteredAndSortedRecap.length - visibleLimit} tersisa)
                      </button>
                      <button
                        onClick={() => setVisibleLimit(filteredAndSortedRecap.length)}
                        className="px-4 py-2.5 rounded-xl bg-transparent hover:bg-[#141a27] border border-[#1e273b] text-xs font-semibold text-[#8e9cae] hover:text-white transition cursor-pointer"
                      >
                        Tampilkan Semua ({filteredAndSortedRecap.length})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : viewMode === 'daily' ? (
            /* Mode Per Hari */
            <>
              {Object.entries(groupedByDate).map(([dateLabel, groupItems]) => (
                <div key={dateLabel} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1b2234] pb-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#ed1c24]" />
                      <h2 className="text-sm font-bold text-white capitalize tracking-wide">{dateLabel}</h2>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#171d2b] border border-[#222c42] text-[#8796a8]">
                      {groupItems.length} Item
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {groupItems.map((item) => renderWatchCard(item, false))}
                  </div>
                </div>
              ))}
              {filteredItems.length > visibleLimit && (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                  <button
                    onClick={() => setVisibleLimit(prev => prev + 60)}
                    className="px-5 py-2.5 rounded-xl bg-[#141a27] hover:bg-[#1e273b] border border-[#2a364f] text-xs font-bold text-white transition cursor-pointer shadow-lg"
                  >
                    Muat Lebih Banyak (+{Math.min(60, filteredItems.length - visibleLimit)} dari {filteredItems.length - visibleLimit} tersisa)
                  </button>
                  <button
                    onClick={() => setVisibleLimit(filteredItems.length)}
                    className="px-4 py-2.5 rounded-xl bg-transparent hover:bg-[#141a27] border border-[#1e273b] text-xs font-semibold text-[#8e9cae] hover:text-white transition cursor-pointer"
                  >
                    Tampilkan Semua ({filteredItems.length})
                  </button>
                </div>
              )}
            </>
          ) : (
            /* Mode Semua Log (Tanpa Hari) */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#1b2234] pb-2">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-[#ed1c24]" />
                  <h2 className="text-sm font-bold text-white tracking-wide">Semua Log (Tanpa Dipisah Hari)</h2>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#171d2b] border border-[#222c42] text-[#8796a8]">
                  {visibleItems.length} / {filteredItems.length} Item
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {visibleItems.map((item) => renderWatchCard(item, true))}
              </div>

              {filteredItems.length > visibleLimit && (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                  <button
                    onClick={() => setVisibleLimit(prev => prev + 60)}
                    className="px-5 py-2.5 rounded-xl bg-[#141a27] hover:bg-[#1e273b] border border-[#2a364f] text-xs font-bold text-white transition cursor-pointer shadow-lg"
                  >
                    Muat Lebih Banyak (+{Math.min(60, filteredItems.length - visibleLimit)} dari {filteredItems.length - visibleLimit} tersisa)
                  </button>
                  <button
                    onClick={() => setVisibleLimit(filteredItems.length)}
                    className="px-4 py-2.5 rounded-xl bg-transparent hover:bg-[#141a27] border border-[#1e273b] text-xs font-semibold text-[#8e9cae] hover:text-white transition cursor-pointer"
                  >
                    Tampilkan Semua ({filteredItems.length})
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Slide-over Filter Drawer */}
      <FilterDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onReset={handleResetFilters}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        durationFilter={durationFilter}
        setDurationFilter={setDurationFilter}
        selectedGenre={selectedGenre}
        setSelectedGenre={setSelectedGenre}
        availableGenres={availableGenres}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        setPreset={setPreset}
      />

      {/* Modal Konfirmasi Hapus & Toast Feedback */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.title || ''}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      {/* Footer */}
      <footer className="mt-20 border-t border-[#171d2b] py-8 text-center text-xs text-[#8e9cae] space-y-1">
        <p className="font-medium text-[#94a3b8]">
          <span className="text-white font-semibold">Trakt</span>
          <span className="text-[#ed1c24] font-semibold">Lens</span> • Didesain dengan estetika Trakt.tv
        </p>
        <p>Ditenagai oleh Next.js, Vercel & Neon Database</p>
        <p className="pt-2">
          <Link href="/changelog" className="text-[#7e8d9f] hover:text-[#ed1c24] transition underline underline-offset-4">
            Lihat Catatan Rilis & Aturan Versi (Changelog) →
          </Link>
        </p>
      </footer>
    </div>
  );
}
