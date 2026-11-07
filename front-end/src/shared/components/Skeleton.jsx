export function Skeleton({ className = '', ...props }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200/80 ${className}`}
      {...props}
    />
  )
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      {/* Top Header Skeleton */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>

      {/* Sections Skeleton */}
      {[1, 2, 3].map((idx) => (
        <div key={idx} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
            <Skeleton className="h-6 w-8 rounded-full" />
            <Skeleton className="h-5 w-40" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((fieldIdx) => (
              <div key={fieldIdx} className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function DocumentSkeleton() {
  return (
    <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm space-y-6">
      <div className="text-center space-y-3 pb-6 border-b border-slate-200">
        <Skeleton className="mx-auto h-4 w-60" />
        <Skeleton className="mx-auto h-4 w-44" />
        <Skeleton className="mx-auto h-7 w-80 mt-4" />
      </div>

      <div className="flex justify-between items-start gap-6 py-4">
        <div className="space-y-3 flex-1">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-5 w-2/3" />
        </div>
        <Skeleton className="h-32 w-24 shrink-0 rounded-lg" />
      </div>

      <div className="space-y-4 pt-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
          <Skeleton key={row} className="h-6 w-full" />
        ))}
      </div>
    </div>
  )
}
