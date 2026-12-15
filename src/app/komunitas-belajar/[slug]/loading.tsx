export default function CommunityPublicSubpageLoading() {
  return (
    <div className="min-h-screen bg-[#f4f7fc] px-4 py-10 sm:px-6" aria-busy="true" aria-label="Memuat halaman">
      <div className="mx-auto max-w-[1240px] space-y-5 pt-28">
        <div className="h-6 w-52 animate-pulse rounded bg-[#dbe7f5]" />
        <div className="h-36 animate-pulse rounded-2xl border border-[#dbe7f5] bg-white" />
        <div className="h-12 animate-pulse rounded-xl border border-[#dbe7f5] bg-white" />
        <div className="h-72 animate-pulse rounded-2xl border border-[#dbe7f5] bg-white" />
      </div>
    </div>
  );
}

