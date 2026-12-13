// src/components/SkeletonDashboard.tsx
'use client';

export function SkeletonMetrics() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Memuat ringkasan statistik">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-[#121622] border border-[#1d2537] rounded-xl p-5 animate-pulse">
          <div className="flex items-center justify-between mb-3">
            <div className="h-3.5 w-28 bg-[#1e273b] rounded" />
            <div className="h-4 w-4 bg-[#1e273b] rounded-full" />
          </div>
          <div className="h-8 w-36 bg-[#1e273b] rounded mb-2" />
          <div className="h-3 w-40 bg-[#182032] rounded" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCardsGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" aria-label="Memuat daftar tontonan">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col animate-pulse">
          <div className="w-full aspect-[16/9] bg-[#121622] border border-[#1d2537] rounded-xl" />
          <div className="pt-2.5 px-0.5 space-y-1.5">
            <div className="h-3.5 w-3/4 bg-[#1e273b] rounded" />
            <div className="h-3 w-1/2 bg-[#161d2d] rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
