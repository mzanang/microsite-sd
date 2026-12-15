export function WorkspaceContentSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat konten menu">
      <div className="rounded-2xl border border-[#dbe6f5] bg-white px-5 py-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:px-8">
        <div className="h-3.5 w-32 animate-pulse rounded bg-[#e8f1ff]" />
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2.5">
            <div className="h-8 w-56 animate-pulse rounded-lg bg-[#e1eaf4]" />
            <div className="h-4 w-80 max-w-full animate-pulse rounded bg-[#f1f5f9]" />
          </div>
          <div className="h-8 w-28 animate-pulse rounded-lg bg-[#edf4ff]" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 animate-pulse rounded-xl bg-[#e8f1ff]" />
            <div className="space-y-2">
              <div className="h-5 w-44 animate-pulse rounded bg-[#e1eaf4]" />
              <div className="h-3.5 w-64 max-w-full animate-pulse rounded bg-[#f1f5f9]" />
            </div>
          </div>
          <div className="h-10 w-32 animate-pulse rounded-lg bg-[#edf4ff]" />
        </div>
        <div className="mt-6 space-y-3">
          <div className="h-24 animate-pulse rounded-xl border border-[#e1eaf4] bg-[#f8fbff]" />
          <div className="h-24 animate-pulse rounded-xl border border-[#e1eaf4] bg-[#f8fbff]" />
          <div className="h-24 animate-pulse rounded-xl border border-[#e1eaf4] bg-[#f8fbff]" />
        </div>
      </div>
    </div>
  );
}

export function DashboardPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#f4f7fd]" aria-busy="true" aria-label="Memuat dashboard">
      <aside className="fixed inset-y-0 left-0 hidden w-[282px] flex-col bg-[#09245e] p-5 lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 pb-6">
          <div className="h-12 w-12 animate-pulse rounded-full bg-white/15" />
          <div className="space-y-2">
            <div className="h-3.5 w-36 animate-pulse rounded bg-white/20" />
            <div className="h-3 w-28 animate-pulse rounded bg-white/10" />
          </div>
        </div>
        <div className="mt-6 space-y-2.5">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="h-11 animate-pulse rounded-xl bg-white/10" />
          ))}
        </div>
      </aside>
      <div className="lg:pl-[282px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[#dbe6f5] bg-white/95 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-full bg-[#edf4ff]" />
            <div className="space-y-2">
              <div className="h-4 w-36 animate-pulse rounded bg-[#e1eaf4]" />
              <div className="h-3 w-48 animate-pulse rounded bg-[#f1f5f9]" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-xl bg-[#edf4ff]" />
            <div className="h-10 w-32 animate-pulse rounded-xl bg-[#edf4ff]" />
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6 lg:px-7 xl:px-8">
          <div className="h-44 animate-pulse rounded-2xl bg-[#075bc5]/80" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-2xl bg-white shadow-sm" />
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,.8fr)]">
            <div className="h-72 animate-pulse rounded-2xl border border-[#dbe6f5] bg-white" />
            <div className="h-72 animate-pulse rounded-2xl border border-[#dbe6f5] bg-white" />
          </div>
        </main>
      </div>
    </div>
  );
}

