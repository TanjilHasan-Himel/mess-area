export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="animate-fade-up flex flex-col items-center justify-center py-14 text-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#141413]" />
      <p className="mt-3 text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}

export function SeatGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-2.5">
          <div className="aspect-square animate-pulse rounded-xl bg-slate-200" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
          />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-slate-100" />
    </div>
  );
}

export function DetailsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="h-7 w-72 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="aspect-[16/10] animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        </div>
        <div className="lg:col-span-5">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
