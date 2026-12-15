"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function RuangMenuError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section
      role="alert"
      className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
    >
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
        <AlertCircle size={24} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-extrabold text-[#102d62]">Gagal memuat halaman menu</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#6683a6]">
        Terjadi kendala sementara saat mengambil data dari server. Silakan coba muat ulang bagian ini.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1264c5] px-5 text-sm font-bold text-white hover:bg-[#0d4e9b]"
      >
        <RefreshCw size={16} aria-hidden="true" />
        Coba lagi
      </button>
    </section>
  );
}

