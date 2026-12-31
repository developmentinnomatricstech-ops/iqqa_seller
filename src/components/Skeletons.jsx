export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`skeleton rounded-lg ${className}`} />
}

export function LoadingProgressBar({ className = '' }) {
  return <div aria-hidden="true" className={`loading-bar h-0.5 w-full ${className}`} />
}

export function BrandedLoader({ label = 'Loading…' }) {
  return <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-4 px-4 py-6 text-center">
    <div className="relative grid size-14 place-items-center">
      <span aria-hidden="true" className="absolute inset-0 animate-spin rounded-2xl border-2 border-line border-t-accent" />
      <img src="/images/iqqa-logo.png" alt="IQQA" className="size-9 rounded-lg ring-1 ring-line" />
    </div>
    <div className="w-44 space-y-2">
      <p className="text-sm font-semibold text-ink">{label}</p>
      <LoadingProgressBar className="rounded-full" />
    </div>
  </div>
}

export function KpiSkeleton({ count = 4 }) {
  return <div aria-hidden="true" className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, index) => <div key={index} className="panel flex items-start justify-between gap-3 p-5">
      <div className="min-w-0 flex-1 space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-20" />
      </div>
      <Skeleton className="size-10 shrink-0 rounded-xl" />
    </div>)}
  </div>
}

export function ListSkeleton({ rows = 5 }) {
  return <div aria-hidden="true" className="divide-y divide-line">
    {Array.from({ length: rows }).map((_, index) => <div key={index} className="flex items-center justify-between gap-3 px-5 py-3.5">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-6 w-20 rounded-full" />
    </div>)}
  </div>
}

export function TableSkeleton({ columns = 5, rows = 6, label = 'Loading records…' }) {
  return <div role="status" aria-busy="true">
    <span className="sr-only">{label}</span>
    <LoadingProgressBar />
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead className="table-head">
          <tr>
            {Array.from({ length: columns }).map((_, index) => <th key={index} className="px-5 py-3.5">
              <Skeleton className="h-3 w-20" />
            </th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {Array.from({ length: rows }).map((_, rowIndex) => <tr key={rowIndex}>
            {Array.from({ length: columns }).map((_, colIndex) => <td key={colIndex} className="px-5 py-4">
              <Skeleton className={`h-4 ${colIndex === 0 ? 'w-36' : colIndex === columns - 1 ? 'ml-auto w-20 rounded-lg' : 'w-24'}`} />
            </td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
    <div className="flex items-center justify-between border-t border-line bg-canvas/40 px-5 py-3">
      <Skeleton className="h-3 w-28" />
      <div className="flex gap-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-16" />
      </div>
    </div>
  </div>
}

export function OrderListSkeleton({ count = 3, label = 'Loading orders…' }) {
  return <div role="status" aria-busy="true" className="grid gap-4">
    <span className="sr-only">{label}</span>
    {Array.from({ length: count }).map((_, index) => <div key={index} className="panel overflow-hidden">
      <LoadingProgressBar />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/50 px-5 py-3.5">
        <Skeleton className="h-4 w-44" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      </div>
      <div className="divide-y divide-line px-5">
        {[0, 1].map((item) => <div key={item} className="flex items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-4 w-16" />
        </div>)}
      </div>
      <div className="border-t border-line bg-canvas/30 px-5 py-3.5">
        <Skeleton className="h-9 w-32 rounded-lg" />
      </div>
    </div>)}
  </div>
}

export function FormSkeleton({ fields = 4, label = 'Loading…' }) {
  return <div role="status" aria-busy="true" className="space-y-5">
    <span className="sr-only">{label}</span>
    <LoadingProgressBar className="rounded-full" />
    <Skeleton className="h-5 w-36" />
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: fields }).map((_, index) => <div key={index} className="space-y-2">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-9.5 w-full" />
      </div>)}
    </div>
    <div className="flex justify-end border-t border-line pt-4">
      <Skeleton className="h-9 w-32 rounded-lg" />
    </div>
  </div>
}

export function BankSkeleton({ label = 'Loading banking information...' }) {
  return <div role="status" aria-busy="true" className="space-y-4">
    <span className="sr-only">{label}</span>
    <LoadingProgressBar className="rounded-full" />
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-3.5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-lg" />
        <Skeleton className="h-4 w-44" />
      </div>
      <Skeleton className="h-9 w-32 rounded-lg" />
    </div>
    <div className="space-y-2">
      <Skeleton className="h-3 w-28" />
      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {[0, 1, 2].map((row) => <div key={row} className="flex items-center justify-between px-4 py-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>)}
      </div>
    </div>
  </div>
}
