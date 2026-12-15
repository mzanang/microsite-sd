"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function CommunityError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f7fd] px-4 py-12">
      <section
        role="alert"
        className="w-full max-w-md rounded-2xl border border-[#dbe6f5] bg-white p-7 text-center shadow-sm"
      >
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <AlertCircle size={24} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-[#102d62]">Halaman gagal dimuat</h1>
        <p className="mt-2 text-sm leading-6 text-[#6683a6]">
          Terjadi gangguan koneksi saat mengakses portal Komunitas Belajar. Silakan muat ulang halaman.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1264c5] px-5 text-sm font-bold text-white hover:bg-[#0d4e9b]"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Muat ulang
          </button>
          <Link
            href="/komunitas-belajar"
            className="inline-flex min-h-11 items-center rounded-xl border border-[#bfd2e8] px-4 text-sm font-bold text-[#1264c5] hover:bg-[#edf4ff]"
          >
            Ke Beranda
          </Link>
        </div>
      </section>
    </main>
  );
}

