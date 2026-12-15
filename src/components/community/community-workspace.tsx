"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, BarChart3, BookOpen, CheckCircle2, ClipboardCheck, FileText, Image as ImageIcon, Lock, MessageCircle, Plus, RefreshCw, UserRound, type LucideIcon } from "lucide-react";
import type { KbProfile } from "@/lib/kb/auth";
import type { DashboardRequirement, DashboardView, RoleDashboardData } from "@/lib/kb/dashboard-data";
import type {
  AttendanceWorkspacePayload,
  ForumReplyItem,
  HydratedCommunityEntry,
  SubmissionsWorkspacePayload,
} from "@/lib/kb/workspace-data";

function WorkspaceModuleSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-sm sm:p-8" aria-busy="true">
      <div className="h-6 w-48 animate-pulse rounded-lg bg-[#e8f1ff]" />
      <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-[#f1f5f9]" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-xl bg-[#f8fbff]" />
        <div className="h-28 animate-pulse rounded-xl bg-[#f8fbff]" />
      </div>
    </div>
  );
}

const LazyReviewManager = dynamic(
  () => import("@/components/community/review-manager").then((m) => m.ReviewManager),
  { loading: () => <WorkspaceModuleSkeleton /> }
);
const LazySkManagement = dynamic(
  () => import("@/components/community/sk-management").then((m) => m.SkManagement),
  { loading: () => <WorkspaceModuleSkeleton /> }
);
const LazySubmissionManager = dynamic(
  () => import("@/components/community/submission-manager").then((m) => m.SubmissionManager),
  { loading: () => <WorkspaceModuleSkeleton /> }
);
const LazySubmissionOverviewV2 = dynamic(
  () => import("@/components/community/submission-overview").then((m) => m.SubmissionOverviewV2),
  { loading: () => <WorkspaceModuleSkeleton /> }
);
const LazyAttendanceWorkspaceV2 = dynamic(
  () => import("@/components/community/attendance-workspace").then((m) => m.AttendanceWorkspace),
  { loading: () => <WorkspaceModuleSkeleton /> }
);
const LazyStatusPieChart = dynamic(
  () => import("@/components/community/dashboard-charts").then((m) => m.StatusPieChart),
  { loading: () => <div className="mt-4 h-48 animate-pulse rounded-xl bg-[#f8fbff]" /> }
);
const LazyAccountSecurityDialog = dynamic(
  () => import("@/components/community/account-security").then((m) => m.AccountSecurityDialog),
  { ssr: false }
);

export type PublicDocument = { id: string; title: string; description: string; original_name: string; public_url: string; created_at: string };
type CommunityEntry = { id: string; menu_key: string; title: string; body: string; external_url: string | null; session_id: string | null; meeting_number: number | null; event_date: string | null; category: string; attachments: Array<{ path: string; name: string; size: number; mime_type: string; url?: string | null }>; is_published: boolean; is_pinned: boolean; created_by: string | null; created_at: string; replies?: ForumReplyItem[] };
type CommunitySession = { id: string; title: string; event_date: string; material_entry_id: string | null; material_title: string };
type TaskSession = { id: string; meeting_number: number; material_title: string; event_date: string };

export type InitialContentPayload = { error: string | null; entries: HydratedCommunityEntry[] } | null;
export type InitialAttendancePayload = AttendanceWorkspacePayload | null;
export type InitialSubmissionsPayload = SubmissionsWorkspacePayload | null;

export type WorkspaceProps = {
  profile: KbProfile;
  view: DashboardView;
  menu: string;
  accessLevel: "lihat" | "kelola" | "monitoring";
  data: RoleDashboardData;
  documents: PublicDocument[];
  initialContent?: InitialContentPayload;
  initialAttendance?: InitialAttendancePayload;
  initialSubmissions?: InitialSubmissionsPayload;
};

const resourceMap: Record<string, { title: string; description: string; publicHref: string; icon: LucideIcon }> = {
  materi: { title: "Materi kegiatan", description: "Baca bahan kegiatan yang sudah dipublikasikan untuk komunitas.", publicHref: "/komunitas-belajar/materi-kegiatan", icon: BookOpen },
  dokumentasi: { title: "Dokumentasi kegiatan", description: "Ruang dokumentasi kegiatan komunitas. Konten publik tampil setelah pengelola menambahkannya.", publicHref: "/komunitas-belajar/dokumentasi-kegiatan", icon: ImageIcon },
  praktik_baik: { title: "Praktik baik guru", description: "Kumpulan pengalaman pembelajaran yang dibagikan oleh anggota komunitas.", publicHref: "/komunitas-belajar/praktik-baik-guru", icon: CheckCircle2 },
  forum: { title: "Forum diskusi", description: "Ruang untuk bertukar pertanyaan dan pengalaman pembelajaran.", publicHref: "/komunitas-belajar/forum-diskusi-guru", icon: MessageCircle },
};

export function CommunityWorkspace({ profile, view, menu, accessLevel, data, documents, initialContent, initialAttendance, initialSubmissions }: WorkspaceProps) {
  if (menu === "upload_sk") return <WorkspaceFrame eyebrow="Arsip komunitas" title="Upload SK Kombel" description="Kelola atau baca dokumen keputusan komunitas sesuai kewenangan akun." accessLevel={accessLevel}><section className="rounded-2xl border border-[#dbe6f5] bg-white p-5 sm:p-7">{accessLevel === "kelola" ? <LazySkManagement /> : <DocumentArchive documents={documents} />}</section></WorkspaceFrame>;
  if (resourceMap[menu]) { const resource = resourceMap[menu]; return <WorkspaceFrame eyebrow="Kegiatan komunitas" title={resource.title} description={resource.description} accessLevel={accessLevel}><ResourceWorkspaceRouter profile={profile} resource={resource} menu={menu} canManage={accessLevel === "kelola"} initialContent={initialContent} /></WorkspaceFrame>; }
  if (menu === "memberikan_tugas") return <WorkspaceFrame eyebrow="Manajemen tugas" title="Buat tugas Kombel" description="Tambahkan persyaratan administrasi yang akan dikerjakan oleh anggota." accessLevel={accessLevel}><TaskManager initialRequirements={data.requirements} /></WorkspaceFrame>;
  if (menu === "tugas_kombel") return <WorkspaceFrame eyebrow="Kegiatan komunitas" title="Tugas Kombel" description="Lihat persyaratan yang perlu diselesaikan dan buka ruang pengumpulan." accessLevel={accessLevel}><TaskList requirements={data.requirements} /></WorkspaceFrame>;
  if (menu === "tugas") return <WorkspaceFrame eyebrow="Kumpulkan tugas" title="Tugas & Administrasi" description="Kelola pengumpulan dan pantau hasil verifikasi Kepala Sekolah." accessLevel={accessLevel}><LazySubmissionManager initialData={initialSubmissions} /></WorkspaceFrame>;
  if (menu === "upload_tugas" || menu === "verifikasi") {
    const isPersonalTaskView = view === "anggota" || view === "ketua" || view === "sekretaris";
    if (isPersonalTaskView) {
      return <WorkspaceFrame eyebrow="Kumpulkan tugas" title="Kumpulkan Tugas" description="Kirim dokumen atau link tugas yang diminta Ketua Kombel." accessLevel={accessLevel}><LazySubmissionManager initialData={initialSubmissions} /></WorkspaceFrame>;
    }
    return <LazyReviewManager canReview={view === "ks"} initialData={initialSubmissions} />;
  }
  if (menu === "pengumpulan_anggota") return <WorkspaceFrame eyebrow="Manajemen tugas" title="Tugas Masuk" description="Pantau nama pengirim, peran, dan tanggal pengumpulan tugas anggota." accessLevel={accessLevel}><LazySubmissionOverviewV2 pageTitle="Tugas Masuk Anggota" pageDescription="Pantau nama pengirim, peran, status verifikasi Kepala Sekolah, dan catatan pemeriksaan." initialData={initialSubmissions} /></WorkspaceFrame>;
  if (menu === "monitoring") return <WorkspaceFrame eyebrow="Monitoring" title="Monitoring anggota" description="Lihat status pengumpulan anggota tanpa mengubah data mereka." accessLevel={accessLevel}><LazySubmissionOverviewV2 initialData={initialSubmissions} /></WorkspaceFrame>;
  if (menu === "grafik") return <WorkspaceFrame eyebrow="Monitoring" title="Grafik dan statistik" description="Baca ringkasan data pengumpulan yang tersedia untuk akun Anda." accessLevel={accessLevel}><ChartWorkspace data={data} /></WorkspaceFrame>;
  if (menu === "laporan_kegiatan") return <WorkspaceFrame eyebrow="Monitoring" title="Laporan kegiatan" description="Unduh ringkasan pengumpulan komunitas berdasarkan data yang tersedia." accessLevel={accessLevel}><ReportWorkspace data={data} /></WorkspaceFrame>;
  if (menu === "daftar_hadir" || menu === "jadwal_kegiatan") return <WorkspaceFrame eyebrow={menu === "jadwal_kegiatan" ? "Informasi" : "Monitoring"} title={menu === "jadwal_kegiatan" ? "Jadwal kegiatan" : "Daftar hadir"} description={view === "pengawas" ? "Pantau jadwal sesi kegiatan, rekap kehadiran, dan isi kehadiran komunitas." : "Ruang untuk mencatat dan membaca kehadiran kegiatan komunitas."} accessLevel={accessLevel}><LazyAttendanceWorkspaceV2 canCreate={accessLevel === "kelola" && (view === "ketua" || view === "sekretaris")} canMark={view === "ketua" || view === "sekretaris" || view === "anggota" || view === "ks" || view === "pengawas"} canExport={view !== "anggota"} canSeeDetails={view !== "anggota"} canManage={view === "ketua" || view === "sekretaris"} initialData={initialAttendance} /></WorkspaceFrame>;
  return <WorkspaceFrame eyebrow="Profil" title="Profil saya" description="Periksa identitas akun dan pengaturan akses Anda." accessLevel={accessLevel}><ProfileWorkspace profile={profile} view={view} data={data} /></WorkspaceFrame>;
}

function WorkspaceFrame({ eyebrow, title, description, accessLevel, children }: { eyebrow: string; title: string; description: string; accessLevel: string; children: React.ReactNode }) {
  return <><header className="rounded-2xl border border-[#dbe6f5] bg-white px-5 py-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:px-8"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#1970d2]">{eyebrow}</p><div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-2xl font-extrabold tracking-tight text-[#102d62] sm:text-3xl">{title}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6683a6]">{description}</p></div><span className="w-fit rounded-lg bg-[#edf4ff] px-3 py-2 text-xs font-bold text-[#1264c5]">Akses: {accessLabel(accessLevel)}</span></div></header><div className="space-y-5">{children}</div></>;
}

function accessLabel(level: string) { return level === "kelola" ? "Kelola" : level === "monitoring" ? "Monitoring" : "Lihat"; }

type ContentMode = "materi" | "dokumentasi" | "praktik_baik" | "forum";

function ResourceWorkspaceRouter({ profile, resource, menu, canManage, initialContent }: { profile: KbProfile; resource: (typeof resourceMap)[string]; menu: string; canManage: boolean; initialContent?: InitialContentPayload }) {
  if (menu === "forum") return <div className="space-y-3"><div className="flex justify-end"><button type="button" onClick={() => window.dispatchEvent(new CustomEvent("kb-forum-refresh"))} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#bfd2e8] px-4 text-sm font-bold text-[#1264c5] hover:bg-[#edf4ff]"><RefreshCw size={16} aria-hidden="true" />Refresh forum</button></div><ContentManager profile={profile} resource={resource} mode={menu} canManage={canManage} initialContent={initialContent} /></div>;
  if (menu === "materi" || menu === "dokumentasi" || menu === "praktik_baik") return <ContentManager profile={profile} resource={resource} mode={menu} canManage={canManage} initialContent={initialContent} />;
  return <ResourceWorkspace resource={resource} menu={menu} canManage={canManage} />;
}

function ContentManager({ profile, resource, mode, canManage, initialContent }: { profile: KbProfile; resource: (typeof resourceMap)[string]; mode: ContentMode; canManage: boolean; initialContent?: InitialContentPayload }) {
  const Icon = resource.icon;
  const canCreate = canManage || mode === "forum";
  const [entries, setEntries] = useState<CommunityEntry[]>(() => initialContent?.entries ?? []);
  const [sessions, setSessions] = useState<CommunitySession[]>([]);
  const [loading, setLoading] = useState(!initialContent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(() => initialContent?.error ?? "");
  const [message, setMessage] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [meetingNumber, setMeetingNumber] = useState(() =>
    mode === "materi" && initialContent?.entries?.length
      ? Math.max(0, ...initialContent.entries.map((entry) => entry.meeting_number ?? 0)) + 1
      : 1
  );
  const [sessionId, setSessionId] = useState("");
  const [sessionSearch, setSessionSearch] = useState("");
  const [category, setCategory] = useState("");
  const [background, setBackground] = useState("");
  const [action, setAction] = useState("");
  const [impact, setImpact] = useState("");
  const [conclusion, setConclusion] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [openAttendance, setOpenAttendance] = useState(false);
  const [activeFrom, setActiveFrom] = useState("");
  const [activeUntil, setActiveUntil] = useState("");
  const [attendanceLocation, setAttendanceLocation] = useState("");
  const [attendanceNotes, setAttendanceNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const contentResponse = await fetch("/api/komunitas-belajar/content?menu=" + mode, { cache: "no-store" });
      const contentResult = await contentResponse.json().catch(() => ({}));
      if (!contentResponse.ok) {
        setError(contentResult.error ?? "Konten gagal dimuat.");
      } else {
        const nextEntries = contentResult.entries ?? [];
        setEntries(nextEntries);
        setError("");
        if (mode === "materi") setMeetingNumber(Math.max(0, ...nextEntries.map((entry: CommunityEntry) => entry.meeting_number ?? 0)) + 1);
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    if (initialContent) return;
    void load();
  }, [initialContent, load]);
  useEffect(() => {
    if (mode !== "forum") return;
    const refresh = () => void load();
    window.addEventListener("kb-forum-refresh", refresh);
    return () => window.removeEventListener("kb-forum-refresh", refresh);
  }, [load, mode]);

  async function ensureSessionsLoaded() {
    if (sessions.length) return;
    const res = await fetch("/api/komunitas-belajar/attendance", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      setSessions(data.sessions ?? []);
    }
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setBody("");
    setEventDate(new Date().toISOString().slice(0, 10));
    setMeetingNumber(Math.max(0, ...entries.map((entry) => entry.meeting_number ?? 0)) + 1);
    setSessionId("");
    setSessionSearch("");
    setCategory("");
    setBackground("");
    setAction("");
    setImpact("");
    setConclusion("");
    setExternalUrl("");
    setSelectedFiles([]);
    setOpenAttendance(false);
    setActiveFrom("");
    setActiveUntil("");
    setAttendanceLocation("");
    setAttendanceNotes("");
  }

  function openCreate() {
    resetForm();
    void ensureSessionsLoaded();
    setModalOpen(true);
  }

  function editEntry(entry: CommunityEntry) {
    void ensureSessionsLoaded();
    setEditingId(entry.id);
    setTitle(entry.title);
    setBody(entry.body);
    setEventDate(entry.event_date ?? "");
    setMeetingNumber(entry.meeting_number ?? 1);
    setSessionId(entry.session_id ?? "");
    setCategory(entry.category ?? "");
    setExternalUrl(entry.external_url ?? "");
    setSelectedFiles([]);
    setModalOpen(true);
  }

  async function uploadAttachments() {
    if (!selectedFiles.length) return [];
    const form = new FormData();
    selectedFiles.forEach((file) => form.append("files", file));
    const response = await fetch("/api/komunitas-belajar/content/attachments", { method: "POST", body: form });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error ?? "Lampiran gagal diunggah.");
    return result.attachments ?? [];
  }

  async function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const attachments = editingId ? [] : await uploadAttachments();
      const contentBody = mode === "praktik_baik" ? ["A. Latar belakang masalah", background, "", "B. Aksi / langkah penyelesaian", action, "", "C. Hasil dan dampak nyata", impact, "", "D. Kesimpulan dan pembelajaran", conclusion].join("\n") : body;
      const payload = { menu_key: mode, title, body: contentBody, event_date: eventDate || null, meeting_number: mode === "materi" ? meetingNumber : null, session_id: sessionId || null, category, external_url: mode === "materi" ? "" : externalUrl, attachments };
      const response = await fetch("/api/komunitas-belajar/content", { method: editingId ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(editingId ? { ...payload, id: editingId } : payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Konten gagal disimpan.");
      if (mode === "materi" && openAttendance && !editingId) {
        const startDate = new Date(activeFrom);
        const endDate = new Date(activeUntil);
        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
          throw new Error("Materi tersimpan, tetapi waktu Mulai aktif / Batas pengisian daftar hadir belum valid.");
        }
        const attendanceResponse = await fetch("/api/komunitas-belajar/attendance", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "create_session", material_entry_id: result.entry.id, event_date: eventDate, active_from: startDate.toISOString(), active_until: endDate.toISOString(), location: attendanceLocation, notes: attendanceNotes }) });
        const attendanceResult = await attendanceResponse.json().catch(() => ({}));
        if (!attendanceResponse.ok) throw new Error("Materi tersimpan, tetapi daftar hadir gagal dibuat: " + (attendanceResult.error ?? "coba lagi dari menu Daftar Hadir."));
      }
      setMessage(editingId ? "Konten berhasil diperbarui." : "Konten berhasil ditambahkan.");
      setModalOpen(false);
      resetForm();
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Konten gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function removeEntry(id: string) {
    if (!window.confirm("Hapus konten ini?")) return;
    setBusy(true);
    const response = await fetch("/api/komunitas-belajar/content", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setError(result.error ?? "Konten gagal dihapus.");
    else setEntries((current) => current.filter((entry) => entry.id !== id));
    setBusy(false);
  }

  const filteredSessions = sessions.filter((session) => session.title.toLowerCase().includes(sessionSearch.toLowerCase()) || session.material_title.toLowerCase().includes(sessionSearch.toLowerCase()));
  const titleMap: Record<ContentMode, string> = { materi: "Materi kegiatan", dokumentasi: "Dokumentasi", praktik_baik: "Praktik baik", forum: "Forum diskusi" };
  const descriptionMap: Record<ContentMode, string> = { materi: "Buat pertemuan dengan tanggal, isi materi, dan pilihan membuka daftar hadir otomatis.", dokumentasi: "Simpan dokumentasi yang terhubung dengan kegiatan dan maksimal lima foto.", praktik_baik: "Bagikan pengalaman pembelajaran yang dapat dibaca dan dikomentari anggota.", forum: "Buat topik dan saling memberi balasan, masukan, serta solusi." };
  return <section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#1264c5]"><Icon size={23} aria-hidden="true" /></span><div><h3 className="text-xl font-extrabold text-[#102d62]">Ruang {titleMap[mode].toLowerCase()}</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6683a6]">{descriptionMap[mode]}</p></div></div>{canCreate && <button type="button" onClick={openCreate} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1264c5] px-4 text-sm font-bold text-white hover:bg-[#0d4e9b]"><Plus size={17} aria-hidden="true" />Tambah {titleMap[mode]}</button>}</div>{error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}{message && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">{message}</p>}{loading ? <div className="mt-6"><StatePanel title="Memuat konten" description="Data sedang dimuat dari server." /></div> : entries.length ? <div className="mt-6 grid gap-4">{entries.map((entry) => <article key={entry.id} className="rounded-xl border border-[#e1eaf4] p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h4 className="text-lg font-extrabold text-[#173f70]">{entry.title}</h4>{entry.meeting_number && <span className="rounded-md bg-[#edf4ff] px-2 py-1 text-[11px] font-bold text-[#1264c5]">Pertemuan {entry.meeting_number}</span>}{entry.category && <span className="rounded-md bg-[#f4f8ff] px-2 py-1 text-[11px] font-bold text-[#536f92]">{entry.category}</span>}</div><p className="mt-1 text-xs text-[#6683a6]">{entry.event_date ? new Date(entry.event_date + "T00:00:00").toLocaleDateString("id-ID", { dateStyle: "medium" }) : "Dipublikasikan " + new Date(entry.created_at).toLocaleDateString("id-ID")}</p>{entry.session_id && <p className="mt-1 text-xs font-semibold text-[#536f92]">Pertemuan terkait: {sessions.find((session) => session.id === entry.session_id)?.title ?? "Pertemuan terkait"}</p>}</div>{(canManage || (mode === "forum" && entry.created_by === profile.id)) && <div className="flex gap-2"><button type="button" onClick={() => editEntry(entry)} className="min-h-10 rounded-lg border border-[#bfd2e8] px-3 text-xs font-bold text-[#1264c5] hover:bg-[#edf4ff]">Edit</button><button type="button" disabled={busy} onClick={() => void removeEntry(entry.id)} className="min-h-10 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-700 hover:bg-red-50">Hapus</button></div>}</div>{entry.body && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#536f92]">{entry.body}</p>}{entry.attachments?.length > 0 && <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">{entry.attachments.map((attachment) => attachment.url ? <a key={attachment.path} href={attachment.url} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-lg border border-[#e1eaf4]"><img src={attachment.url} alt={attachment.name} loading="lazy" decoding="async" className="aspect-square w-full object-cover transition group-hover:scale-105" /></a> : null)}</div>}{mode === "forum" || mode === "praktik_baik" ? <ForumReplies entryId={entry.id} initialReplies={entry.replies} /> : null}</article>)}</div> : <EmptyState title={"Belum ada " + titleMap[mode].toLowerCase()} description={canCreate ? "Klik tombol tambah untuk membuat data pertama." : "Konten akan muncul setelah Ketua Kombel menerbitkannya."} />}{modalOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#071d45]/55 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}><div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8" role="dialog" aria-modal="true" aria-labelledby="content-modal-title"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#1970d2]">{editingId ? "Edit" : "Tambah"} {titleMap[mode]}</p><h4 id="content-modal-title" className="mt-1 text-2xl font-extrabold text-[#102d62]">{titleMap[mode]}</h4></div><button type="button" onClick={() => setModalOpen(false)} className="min-h-10 rounded-lg border border-[#bfd2e8] px-3 text-sm font-bold text-[#536f92]">Tutup</button></div><form onSubmit={saveEntry} className="mt-6 grid gap-4 sm:grid-cols-2">{mode === "materi" && <><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Pertemuan</span><input value={"Pertemuan " + meetingNumber} readOnly className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-[#f8fbff] px-3 text-sm" /></label><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Tanggal pelaksanaan</span><input required type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] px-3 text-sm" /></label></>}{mode !== "materi" && <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">Kegiatan / pertemuan terkait</span><input value={sessionSearch} onChange={(event) => setSessionSearch(event.target.value)} className="mb-2 h-10 w-full rounded-lg border border-[#bfd2e8] px-3 text-sm" placeholder="Cari kegiatan..." /><select value={sessionId} onChange={(event) => setSessionId(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm"><option value="">Tidak ditautkan</option>{filteredSessions.map((session) => <option key={session.id} value={session.id}>{session.material_title} · {new Date(session.event_date + "T00:00:00").toLocaleDateString("id-ID")}</option>)}</select></label>}<label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">{mode === "dokumentasi" ? "Judul kegiatan" : mode === "forum" ? "Judul diskusi" : mode === "praktik_baik" ? "Judul praktik baik" : "Judul materi"}</span><input required value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} className="h-11 w-full rounded-lg border border-[#bfd2e8] px-3 text-sm" placeholder="Tulis judul yang jelas" /></label>{(mode === "praktik_baik" || mode === "forum") && <label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Kategori topik</span><select value={category} onChange={(event) => setCategory(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm"><option value="">Pilih kategori</option><option>Literasi</option><option>Numerasi</option><option>Pembelajaran Berdiferensiasi</option><option>Profil Pelajar Pancasila</option><option>Manajemen Kelas</option><option>Kendala Pembelajaran di Kelas</option><option>Berbagi Inspirasi dan Tips</option><option>Pengumuman dan Informasi Umum</option></select></label>}{mode === "praktik_baik" ? <><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">A. Latar belakang masalah</span><textarea required value={background} onChange={(event) => setBackground(event.target.value)} rows={3} className="w-full rounded-lg border border-[#bfd2e8] px-3 py-3 text-sm" /></label><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">B. Aksi / langkah penyelesaian</span><textarea required value={action} onChange={(event) => setAction(event.target.value)} rows={3} className="w-full rounded-lg border border-[#bfd2e8] px-3 py-3 text-sm" /></label><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">C. Hasil dan dampak nyata</span><textarea required value={impact} onChange={(event) => setImpact(event.target.value)} rows={3} className="w-full rounded-lg border border-[#bfd2e8] px-3 py-3 text-sm" /></label><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">D. Kesimpulan dan pembelajaran</span><textarea required value={conclusion} onChange={(event) => setConclusion(event.target.value)} rows={3} className="w-full rounded-lg border border-[#bfd2e8] px-3 py-3 text-sm" /></label></> : <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">{mode === "dokumentasi" ? "Deskripsi dokumentasi" : mode === "forum" ? "Isi pesan / pertanyaan" : "Isi materi / Notulen"}</span><textarea required value={body} onChange={(event) => setBody(event.target.value)} rows={5} className="w-full rounded-lg border border-[#bfd2e8] px-3 py-3 text-sm" /></label>}{(mode === "dokumentasi" || mode === "praktik_baik") && <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">Foto lampiran (maksimal 5 file, masing-masing 1 MB)</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setSelectedFiles(Array.from(event.target.files ?? []).slice(0, 5))} className="block w-full rounded-lg border border-dashed border-[#bfd2e8] p-3 text-sm" /><span className="mt-1 block text-xs text-[#6683a6]">{selectedFiles.length} foto dipilih. Foto baru menggantikan lampiran saat membuat data baru.</span></label>}{(mode === "dokumentasi" || mode === "praktik_baik" || mode === "forum") && <label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Tautan HTTPS, opsional</span><input type="url" value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] px-3 text-sm" placeholder="https://..." /></label>}{mode === "materi" && !editingId && <div className="rounded-xl border border-[#bfd2e8] bg-[#f8fbff] p-4 sm:col-span-2"><label className="flex items-start gap-3 text-sm font-bold text-[#34577f]"><input type="checkbox" checked={openAttendance} onChange={(event) => setOpenAttendance(event.target.checked)} className="mt-1 h-4 w-4 accent-[#1264c5]" /> <span>Buka Daftar Hadir setelah materi disimpan</span></label>{openAttendance && <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">Tempat</span><input value={attendanceLocation} onChange={(event) => setAttendanceLocation(event.target.value)} maxLength={180} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm" placeholder="Ruang pertemuan" /></label><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Mulai aktif</span><input required type="datetime-local" value={activeFrom} onChange={(event) => setActiveFrom(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm" /></label><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Batas pengisian</span><input required type="datetime-local" value={activeUntil} onChange={(event) => setActiveUntil(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm" /></label><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">Catatan kegiatan</span><textarea value={attendanceNotes} onChange={(event) => setAttendanceNotes(event.target.value)} maxLength={1000} rows={3} className="w-full rounded-lg border border-[#bfd2e8] bg-white px-3 py-3 text-sm" placeholder="Agenda atau catatan singkat" /></label></div>}</div>}<div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setModalOpen(false)} className="min-h-11 rounded-lg border border-[#bfd2e8] px-4 text-sm font-bold text-[#536f92]">Batal</button><button type="submit" disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1264c5] px-5 text-sm font-bold text-white hover:bg-[#0d4e9b] disabled:opacity-60"><Plus size={17} aria-hidden="true" />{busy ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Simpan " + titleMap[mode]}</button></div></form></div></div>}</section>;
}

function TaskManager({ initialRequirements }: { initialRequirements: DashboardRequirement[] }) {
  const [requirements, setRequirements] = useState(initialRequirements);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [method, setMethod] = useState<"file" | "link" | "both">("file");
  const [dueAt, setDueAt] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessions, setSessions] = useState<TaskSession[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadTasks() {
    const taskResponse = await fetch("/api/komunitas-belajar/tasks", { cache: "no-store" });
    const body = await taskResponse.json().catch(() => ({}));
    if (taskResponse.ok) setRequirements(body.requirements ?? []);
  }

  async function ensureSessionsLoaded() {
    if (sessions.length) return;
    const res = await fetch("/api/komunitas-belajar/attendance", { cache: "no-store" });
    if (res.ok) {
      const body = await res.json().catch(() => ({}));
      setSessions(body.sessions ?? []);
    }
  }

  useEffect(() => {
    setRequirements(initialRequirements);
  }, [initialRequirements]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const response = await fetch("/api/komunitas-belajar/tasks", { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(editingId ? { id: editingId } : {}), name, description, collection_method: method, due_at: dueAt, attendance_session_id: sessionId || null }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) setError(body.error ?? "Tugas gagal disimpan.");
    else { setName(""); setDescription(""); setMethod("file"); setDueAt(""); setSessionId(""); setEditingId(null); setOpen(false); await loadTasks(); }
    setBusy(false);
  }

  function edit(requirement: DashboardRequirement) {
    void ensureSessionsLoaded();
    setEditingId(requirement.id);
    setName(requirement.name);
    setDescription(requirement.description);
    setMethod(requirement.collection_method);
    setDueAt(requirement.due_at ? new Date(requirement.due_at).toISOString().slice(0, 16) : "");
    setSessionId(requirement.attendance_session_id ?? "");
    setOpen(true);
  }

  async function toggle(requirement: DashboardRequirement) {
    const response = await fetch("/api/komunitas-belajar/tasks", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: requirement.id, is_active: !requirement.is_active }) });
    if (response.ok) await loadTasks();
  }

  async function remove(requirement: DashboardRequirement) {
    if (!window.confirm(`Hapus tugas ${requirement.name}?`)) return;
    const response = await fetch("/api/komunitas-belajar/tasks", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: requirement.id }) });
    const body = await response.json().catch(() => ({})) as { error?: string };
    if (response.ok) setRequirements((current) => current.filter((item) => item.id !== requirement.id));
    else setError(body.error ?? "Tugas gagal dihapus.");
  }

  return <section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#1970d2]">Manajemen tugas</p><h3 className="mt-2 text-2xl font-extrabold text-[#102d62]">Daftar tugas Kombel</h3><p className="mt-2 text-sm text-[#6683a6]">Atur tugas, metode pengumpulan, dan batas waktunya.</p></div><button type="button" onClick={() => { void ensureSessionsLoaded(); setOpen(true); }} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#1264c5] px-4 text-xs font-bold text-white hover:bg-[#0d4e9b]"><Plus size={16} aria-hidden="true" />Tambah tugas</button></div>
    {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
    <TaskTable requirements={requirements} onEdit={edit} onToggle={toggle} onRemove={remove} />
    <div className="mt-6 grid gap-3">{requirements.length ? requirements.map((requirement) => <article key={requirement.id} className="rounded-xl border border-[#e1eaf4] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="font-bold text-[#173f70]">{requirement.name}</h4><p className="mt-1 text-sm text-[#6683a6]">{requirement.description || "Tidak ada keterangan tambahan."}</p><p className="mt-2 text-xs font-semibold text-[#536f92]">Metode: {requirement.collection_method === "both" ? "File atau link" : requirement.collection_method === "file" ? "File" : "Link"} · Batas: {requirement.due_at ? new Date(requirement.due_at).toLocaleString("id-ID") : "Tidak dibatasi"}</p></div><button type="button" onClick={() => void toggle(requirement)} className={`rounded-lg px-3 py-2 text-xs font-bold ${requirement.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{requirement.is_active ? "Aktif" : "Nonaktif"}</button></div></article>) : <EmptyState title="Belum ada tugas" description="Tambahkan tugas pertama untuk anggota Kombel." />}</div>
    {open && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#071d45]/55 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8" role="dialog" aria-modal="true" aria-labelledby="task-modal-title"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#1970d2]">Manajemen tugas</p><h4 id="task-modal-title" className="mt-1 text-2xl font-extrabold text-[#102d62]">Tambah tugas</h4></div><button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-lg border border-[#bfd2e8] px-3 text-sm font-bold text-[#536f92]">Tutup</button></div><form onSubmit={save} className="mt-6 grid gap-4"><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Nama tugas</span><input required value={name} onChange={(event) => setName(event.target.value)} maxLength={160} className="h-11 w-full rounded-lg border border-[#bfd2e8] px-3 text-sm" placeholder="Contoh: Rencana kegiatan komunitas" /></label><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Keterangan</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} rows={4} className="w-full rounded-lg border border-[#bfd2e8] px-3 py-3 text-sm" placeholder="Jelaskan dokumen yang perlu dikirim." /></label><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Pertemuan terkait</span><select value={sessionId} onChange={(event) => setSessionId(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm"><option value="">Tidak ditautkan</option>{sessions.map((session) => <option key={session.id} value={session.id}>Pertemuan ke-{session.meeting_number} - {session.material_title}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Metode pengumpulan</span><select value={method} onChange={(event) => setMethod(event.target.value as "file" | "link" | "both")} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm"><option value="file">File</option><option value="link">Link</option><option value="both">File atau link</option></select></label><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Batas waktu</span><input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] px-3 text-sm" /></label></div><button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-[#1264c5] px-4 text-sm font-bold text-white disabled:opacity-60">{busy ? "Menyimpan..." : "Simpan tugas"}</button></form></div></div>}
  </section>;
}

function TaskTable({
  requirements,
  onEdit,
  onToggle,
  onRemove,
}: {
  requirements: DashboardRequirement[];
  onEdit: (requirement: DashboardRequirement) => void;
  onToggle: (requirement: DashboardRequirement) => Promise<void>;
  onRemove: (requirement: DashboardRequirement) => Promise<void>;
}) {
  return requirements.length ? (
    <div className="mt-6 overflow-x-auto rounded-xl border border-[#e1eaf4]">
      <table className="w-full min-w-[840px] text-left text-sm border-collapse">
        <caption className="sr-only">Daftar tugas Kombel</caption>
        <thead className="bg-[#f8fbff] text-xs font-bold uppercase tracking-[.08em] text-[#536f92] border-b border-[#e1eaf4]">
          <tr>
            <th scope="col" className="px-4 py-3">Nama Tugas</th>
            <th scope="col" className="px-4 py-3">Pertemuan & Materi</th>
            <th scope="col" className="px-4 py-3">Metode</th>
            <th scope="col" className="px-4 py-3">Batas Waktu</th>
            <th scope="col" className="px-4 py-3 text-center">Status</th>
            <th scope="col" className="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#edf2f8]">
          {requirements.map((requirement) => (
            <tr key={requirement.id} className="align-top hover:bg-[#fbfdff] transition-colors">
              <td className="px-4 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-[#173f70]">{requirement.name}</p>
                  {requirement.is_locked && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                      <Lock size={10} /> Terkunci (Diverifikasi KS)
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-5 text-[#6683a6]">
                  {requirement.description || "Tidak ada keterangan tambahan."}
                </p>
              </td>
              <td className="px-4 py-4 text-xs">
                {requirement.meeting_number ? (
                  <div>
                    <span className="font-bold text-[#102d62]">Pertemuan ke-{requirement.meeting_number}</span>
                    <p className="mt-0.5 text-[#536f92] max-w-xs truncate">{requirement.material_title ?? "-"}</p>
                  </div>
                ) : (
                  <span className="text-[#8ba2bd] italic">Tidak ditautkan</span>
                )}
              </td>
              <td className="px-4 py-4 text-xs font-medium text-[#536f92]">
                {requirement.collection_method === "both"
                  ? "File atau link"
                  : requirement.collection_method === "file"
                  ? "File"
                  : "Link"}
              </td>
              <td className="px-4 py-4 text-xs text-[#536f92] whitespace-nowrap">
                {requirement.due_at ? new Date(requirement.due_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "Tidak dibatasi"}
              </td>
              <td className="px-4 py-4 text-center">
                <button
                  type="button"
                  disabled={requirement.is_locked}
                  onClick={() => void onToggle(requirement)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    requirement.is_active
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600 border border-slate-200"
                  } disabled:opacity-60 disabled:cursor-not-allowed`}
                  title={requirement.is_locked ? "Tugas terkunci karena telah diverifikasi Kepala Sekolah." : undefined}
                >
                  {requirement.is_active ? "Aktif" : "Nonaktif"}
                </button>
              </td>
              <td className="px-4 py-4 text-right">
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={requirement.is_locked}
                    onClick={() => onEdit(requirement)}
                    className="min-h-9 rounded-lg border border-[#bfd2e8] px-3 text-xs font-bold text-[#1264c5] hover:bg-[#edf4ff] transition disabled:opacity-40 disabled:cursor-not-allowed"
                    title={requirement.is_locked ? "Tugas telah diverifikasi Kepala Sekolah sehingga tidak dapat diubah." : "Ubah data tugas"}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={requirement.is_locked}
                    onClick={() => void onRemove(requirement)}
                    className="min-h-9 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-700 hover:bg-red-50 transition disabled:opacity-40 disabled:cursor-not-allowed"
                    title={requirement.is_locked ? "Tugas telah diverifikasi Kepala Sekolah sehingga tidak dapat dihapus." : "Hapus tugas"}
                  >
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState title="Belum ada tugas" description="Tambahkan tugas pertama untuk anggota Kombel." />
  );
}

function TaskList({ requirements }: { requirements: DashboardRequirement[] }) {
  const active = requirements.filter((requirement) => requirement.is_active);
  return (
    <section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-sm sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-[#1970d2]">Manajemen tugas</p>
      <h3 className="mt-2 text-2xl font-extrabold text-[#102d62]">Tugas Kombel</h3>
      <p className="mt-2 text-sm text-[#6683a6]">Pilih tugas untuk membuka ruang pengumpulan.</p>
      <div className="mt-6 grid gap-3">
        {active.length ? (
          active.map((requirement) => {
            const locked = requirement.submission_status === "lengkap";
            const content = (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-[#1970d2]">
                      {requirement.meeting_number ? `Pertemuan ke-${requirement.meeting_number}` : "Tugas Kombel"}
                      {requirement.material_title ? ` · ${requirement.material_title}` : ""}
                    </span>
                    <h4 className="mt-0.5 font-bold text-[#173f70]">{requirement.name}</h4>
                    <p className="mt-2 text-sm leading-6 text-[#6683a6]">
                      {requirement.description || "Tidak ada keterangan tambahan."}
                    </p>
                    <p className="mt-3 text-xs font-semibold text-[#536f92]">
                      Batas waktu:{" "}
                      {requirement.due_at
                        ? new Date(requirement.due_at).toLocaleString("id-ID")
                        : "Tidak dibatasi"}
                    </p>
                  </div>
                  <ArrowUpRight
                    size={17}
                    className={locked ? "shrink-0 text-[#94a3b8]" : "shrink-0 text-[#1264c5]"}
                    aria-hidden="true"
                  />
                </div>
                <span className={`mt-4 inline-flex text-xs font-bold ${locked ? "text-[#64748b]" : "text-[#1264c5]"}`}>
                  {locked ? "Lihat tugas dan status" : "Buka pengumpulan"}
                </span>
              </>
            );
            return <Link
              key={requirement.id}
              href={`/komunitas-belajar/ruang/upload_tugas?requirement_id=${requirement.id}`}
              className={`block rounded-xl border border-[#e1eaf4] p-4 transition hover:border-[#1264c5] hover:bg-[#f8fbff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1264c5] ${locked ? "bg-[#f8fafc]" : ""}`}
            >
              {content}
            </Link>;
          })
        ) : (
          <EmptyState title="Belum ada tugas aktif" description="Ketua Kombel belum menambahkan tugas untuk Anda." />
        )}
      </div>
    </section>
  );
}



function ResourceWorkspace({ resource, menu, canManage }: { resource: (typeof resourceMap)[string]; menu: string; canManage: boolean }) {
  const Icon = resource.icon;
  const [entries, setEntries] = useState<CommunityEntry[]>([]);
  const [sessions] = useState<CommunitySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    const requestedSessionId = new URLSearchParams(window.location.search).get("session_id") ?? "";
    setSessionId(requestedSessionId);
    fetch(`/api/komunitas-belajar/content?menu=${menu}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error);
        setEntries(result.entries ?? []);
      })
      .catch((reason: Error) => setError(reason.message || "Konten gagal dimuat."))
      .finally(() => setLoading(false));
  }, [menu]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setBody("");
    setExternalUrl("");
    setSessionId(new URLSearchParams(window.location.search).get("session_id") ?? "");
  }

  async function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const payload = { menu_key: menu, title, body, external_url: externalUrl, session_id: sessionId || null };
    const response = await fetch("/api/komunitas-belajar/content", {
      method: editingId ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(editingId ? { ...payload, id: editingId } : payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setError(result.error ?? "Konten gagal disimpan.");
    else {
      setEntries((current) => editingId ? current.map((entry) => entry.id === editingId ? result.entry : entry) : [result.entry, ...current]);
      setMessage(editingId ? "Konten diperbarui." : "Konten ditambahkan.");
      resetForm();
    }
    setBusy(false);
  }

  async function removeEntry(id: string) {
    if (!window.confirm("Hapus konten ini?")) return;
    setBusy(true);
    setError("");
    const response = await fetch("/api/komunitas-belajar/content", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setError(result.error ?? "Konten gagal dihapus.");
    else setEntries((current) => current.filter((entry) => entry.id !== id));
    setBusy(false);
  }

  return <section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8"><div className="flex items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#1264c5]"><Icon size={23} aria-hidden="true" /></span><div><h3 className="text-xl font-extrabold text-[#102d62]">Ruang {resource.title.toLowerCase()}</h3><p className="mt-2 text-sm leading-6 text-[#6683a6]">{canManage ? "Tambahkan materi, dokumentasi, praktik baik, atau topik forum untuk anggota." : "Baca konten yang sudah dipublikasikan untuk komunitas."}</p></div></div>{canManage && <form onSubmit={saveEntry} className="mt-6 grid gap-4 rounded-xl bg-[#f8fbff] p-5 sm:grid-cols-2"><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">Pertemuan terkait</span><select value={sessionId} onChange={(event) => setSessionId(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm"><option value="">Tidak ditautkan ke pertemuan</option>{sessions.map((session) => <option key={session.id} value={session.id}>{session.title} · {new Date(`${session.event_date}T00:00:00`).toLocaleDateString("id-ID")}</option>)}</select></label><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">Judul</span><input required value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm focus:border-[#1264c5] focus:outline-none" placeholder="Judul konten" /></label><label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold text-[#34577f]">Isi konten</span><textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} rows={4} className="w-full rounded-lg border border-[#bfd2e8] bg-white px-3 py-3 text-sm focus:border-[#1264c5] focus:outline-none" placeholder="Tulis informasi yang perlu dibaca anggota." /></label><label className="block"><span className="mb-2 block text-sm font-bold text-[#34577f]">Link HTTPS, opsional</span><input type="url" value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} className="h-11 w-full rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm focus:border-[#1264c5] focus:outline-none" placeholder="https://..." /></label><div className="flex items-end gap-2"><button type="submit" disabled={busy} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1264c5] px-4 text-sm font-bold text-white hover:bg-[#0d4e9b] disabled:cursor-not-allowed disabled:opacity-60"><Plus size={17} aria-hidden="true" />{busy ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Tambah konten"}</button>{editingId && <button type="button" onClick={resetForm} className="min-h-11 rounded-lg border border-[#bfd2e8] px-3 text-sm font-bold text-[#34577f] hover:bg-white">Batal</button>}</div>{error && <p role="alert" className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}{message && <p role="status" className="sm:col-span-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">{message}</p>}</form>}{!canManage && error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}{loading ? <StatePanel title="Memuat konten" description="Konten sedang dimuat dari server." /> : entries.length ? <div className="mt-6 grid gap-4">{entries.map((entry) => <article key={entry.id} className="rounded-xl border border-[#e1eaf4] p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h4 className="text-lg font-extrabold text-[#173f70]">{entry.title}</h4><p className="mt-1 text-xs text-[#6683a6]">Diterbitkan {new Date(entry.created_at).toLocaleDateString("id-ID")}</p>{entry.session_id && <p className="mt-1 text-xs font-semibold text-[#536f92]">Pertemuan: {sessions.find((session) => session.id === entry.session_id)?.title ?? "Pertemuan terkait"}</p>}</div>{canManage && <div className="flex gap-2"><button type="button" onClick={() => { setEditingId(entry.id); setTitle(entry.title); setBody(entry.body); setExternalUrl(entry.external_url ?? ""); setSessionId(entry.session_id ?? ""); }} className="min-h-10 rounded-lg border border-[#bfd2e8] px-3 text-xs font-bold text-[#1264c5] hover:bg-[#edf4ff]">Edit</button><button type="button" disabled={busy} onClick={() => void removeEntry(entry.id)} className="min-h-10 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed">Hapus</button></div>}</div>{entry.body && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#536f92]">{entry.body}</p>}{menu === "materi" && sessions.some((session) => session.material_entry_id === entry.id) && <Link href={"/komunitas-belajar/ruang/daftar_hadir?session_id=" + (sessions.find((session) => session.material_entry_id === entry.id)?.id ?? "")} className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-[#bfd2e8] px-3 text-xs font-bold text-[#1264c5] hover:bg-[#edf4ff]">Buka daftar hadir terkait</Link>}{menu === "forum" && <ForumReplies entryId={entry.id} />}{entry.external_url && <a href={entry.external_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-[#1264c5] hover:underline">Buka tautan <ArrowUpRight size={15} aria-hidden="true" /></a>}</article>)}</div> : <div className="mt-6 rounded-xl border border-dashed border-[#bfd2e8] bg-[#f8fbff] px-5 py-8 text-center"><p className="text-sm font-bold text-[#34577f]">Konten belum tersedia</p><p className="mt-2 text-xs leading-5 text-[#6683a6]">{canManage ? "Gunakan formulir untuk menambahkan konten pertama." : "Konten akan muncul setelah Ketua Kombel menerbitkannya."}</p><Link href={resource.publicHref} className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#1264c5] px-4 text-sm font-bold text-[#1264c5] hover:bg-[#edf4ff]">Buka halaman publik <ArrowUpRight size={16} aria-hidden="true" /></Link></div>}</section>;
}
function ForumReplies({ entryId, initialReplies }: { entryId: string; initialReplies?: ForumReplyItem[] }) {
  type Reply = { id: string; body: string; created_at: string; author?: { full_name: string; role: string; teacher_type: string | null } | null };
  const [replies, setReplies] = useState<Reply[]>(() => initialReplies ?? []);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialReplies !== undefined) return;
    void fetch(`/api/komunitas-belajar/forum-replies?entry_id=${entryId}`, { cache: "no-store" }).then(async (response) => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error);
      setReplies(result.replies ?? []);
    }).catch((reason: Error) => setError(reason.message || "Balasan gagal dimuat."));
  }, [entryId, initialReplies]);

  async function submitReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError("");
    const response = await fetch("/api/komunitas-belajar/forum-replies", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entry_id: entryId, body }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) setError(result.error ?? "Balasan gagal disimpan.");
    else {
      setReplies((current) => [...current, result.reply]);
      setBody("");
    }
    setBusy(false);
  }

  return <div className="mt-5 rounded-xl bg-[#f8fbff] p-4"><p className="text-xs font-bold uppercase tracking-[.12em] text-[#1970d2]">Balasan diskusi</p>{replies.length ? <div className="mt-3 space-y-3">{replies.map((reply) => <div key={reply.id} className="rounded-lg border border-[#e1eaf4] bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-[#173f70]">{reply.author?.full_name ?? "Anggota komunitas"}</p><time className="text-[11px] text-[#6683a6]">{new Date(reply.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</time></div><p className="mt-2 whitespace-pre-wrap text-sm leading-5 text-[#536f92]">{reply.body}</p></div>)}</div> : <p className="mt-3 text-xs text-[#6683a6]">Belum ada balasan. Mulai diskusi dari topik ini.</p>}<form onSubmit={submitReply} className="mt-4 flex flex-col gap-2 sm:flex-row"><label className="sr-only" htmlFor={`reply-${entryId}`}>Tulis balasan</label><input id={`reply-${entryId}`} value={body} onChange={(event) => setBody(event.target.value)} maxLength={3000} className="h-10 min-w-0 flex-1 rounded-lg border border-[#bfd2e8] bg-white px-3 text-sm focus:border-[#1264c5] focus:outline-none" placeholder="Tulis balasan atau pengalaman Anda" /><button type="submit" disabled={busy || !body.trim()} className="min-h-10 rounded-lg bg-[#1264c5] px-4 text-xs font-bold text-white hover:bg-[#0d4e9b] disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Mengirim..." : "Kirim balasan"}</button></form>{error && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{error}</p>}</div>;
}

function DocumentArchive({ documents }: { documents: PublicDocument[] }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <FileText size={22} className="text-[#1264c5]" aria-hidden="true" />
        <div>
          <h3 className="text-xl font-extrabold text-[#102d62]">Arsip SK publik</h3>
          <p className="mt-1 text-sm text-[#6683a6]">Dokumen yang dapat dibaca oleh warga komunitas.</p>
        </div>
      </div>
      {documents.length ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {documents.map((document) => (
            <a key={document.id} href={document.public_url} target="_blank" rel="noreferrer" className="flex min-h-24 items-center gap-3 rounded-xl border border-[#dbe6f5] p-4 hover:border-[#1264c5] hover:bg-[#f8fbff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1264c5]">
              <FileText size={19} className="shrink-0 text-[#1264c5]" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate font-bold text-[#173f70]">{document.original_name}</span>
                <span className="mt-1 block text-xs text-[#6683a6]">Diterbitkan {new Date(document.created_at).toLocaleDateString("id-ID", { dateStyle: "medium" })}</span>
              </span>
            </a>
          ))}
        </div>
      ) : (
        <EmptyState title="Belum ada dokumen" description="Arsip SK akan tampil setelah Ketua mengunggah dokumen." />
      )}
    </div>
  );
}
function ChartWorkspace({ data }: { data: RoleDashboardData }) {
  return <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(260px,.8fr)]"><section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8"><div className="flex items-center gap-3"><BarChart3 size={22} className="text-[#1264c5]" aria-hidden="true" /><div><h3 className="text-xl font-extrabold text-[#102d62]">Status pengumpulan</h3><p className="mt-1 text-sm text-[#6683a6]">Ringkasan status sesuai cakupan akses Anda.</p></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2">{data.status.map((item) => <div key={item.name} className="rounded-xl border border-[#e1eaf4] p-4"><p className="text-xs font-semibold text-[#6683a6]">{item.name}</p><p className="mt-2 text-2xl font-extrabold text-[#102d62]">{item.value}</p></div>)}</div></section><section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8"><h3 className="text-xl font-extrabold text-[#102d62]">Proporsi data</h3><LazyStatusPieChart status={data.status} /><p className="text-center text-xs text-[#6683a6]">Grafik mengikuti data aktual yang tersedia.</p></section></div>;
}

function ReportWorkspace({ data }: { data: RoleDashboardData }) {
  function downloadReport() { const rows = [["Status", "Jumlah"], ...data.status.map((item) => [item.name, String(item.value)])]; const blob = new Blob([rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "laporan-kegiatan-kombel.csv"; anchor.click(); URL.revokeObjectURL(url); }
  return <section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8"><div className="flex items-start gap-4"><FileText size={22} className="mt-1 text-[#1264c5]" aria-hidden="true" /><div><h3 className="text-xl font-extrabold text-[#102d62]">Ringkasan laporan</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6683a6]">Laporan berisi status pengumpulan yang dihitung dari data komunitas saat ini.</p></div></div><div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{data.status.map((item) => <div key={item.name} className="rounded-xl bg-[#f8fbff] p-4"><p className="text-xs text-[#6683a6]">{item.name}</p><p className="mt-2 text-2xl font-extrabold text-[#102d62]">{item.value}</p></div>)}</div><button type="button" onClick={downloadReport} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1264c5] px-4 text-sm font-bold text-white hover:bg-[#0d4e9b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1264c5]">Unduh CSV laporan <ArrowUpRight size={16} aria-hidden="true" /></button></section>;
}

function ProfileWorkspace({ profile, view, data }: { profile: KbProfile; view: DashboardView; data: RoleDashboardData }) {
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const maskedIdentity = profile.login_identifier ? `${profile.login_identifier.slice(0, 4)}${"X".repeat(Math.max(profile.login_identifier.length - 4, 0))}` : "Belum diatur";
  const roleSpecific = profile.role === "guru" ? [["Guru Kelas / Mapel", profile.teacher_type ?? "Belum diatur"], ...(profile.teacher_type === "Guru Mapel" ? [["Mata pelajaran", profile.teaching_subject ?? "PAIBP"], ["Kelas", "Kelas 1–6"]] : [["Kelas", profile.teaching_grade ? `Kelas ${profile.teaching_grade}` : "Belum diatur"]])] : [];

  return (
    <>
      <section className="rounded-2xl border border-[#dbe6f5] bg-white p-6 shadow-[0_8px_22px_rgba(23,83,158,.05)] sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#1264c5]"><UserRound size={23} aria-hidden="true" /></span>
          <div>
            <h3 className="text-xl font-extrabold text-[#102d62]">{profile.full_name}</h3>
            <p className="mt-1 text-sm text-[#6683a6]">{roleLabel(view)}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[["NIP/NIK", maskedIdentity], ...roleSpecific, ["Status", profile.is_active ? "Aktif" : "Nonaktif"]].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[#e1eaf4] p-4">
              <p className="text-xs text-[#6683a6]">{label}</p>
              <p className="mt-2 font-bold text-[#173f70]">{value}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setSecurityModalOpen(true)}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#1264c5] px-4 text-sm font-bold text-[#1264c5] hover:bg-[#edf4ff]"
        >
          <Lock size={16} aria-hidden="true" /> Ganti password
        </button>
      </section>
      {securityModalOpen && (
        <LazyAccountSecurityDialog
          profile={profile}
          open={securityModalOpen}
          onOpenChange={setSecurityModalOpen}
          initialTab="password"
        />
      )}
    </>
  );
}

function roleLabel(view: DashboardView) { return view === "ketua" ? "Ketua Kombel" : view === "sekretaris" ? "Sekretaris Kombel" : view === "anggota" ? "Anggota Kombel" : view === "ks" ? "Kepala Sekolah" : "Pengawas Dabin"; }
function StatePanel({ title, description, tone = "normal" }: { title: string; description: string; tone?: "normal" | "error" }) { return <div className={`rounded-xl border px-5 py-10 text-center ${tone === "error" ? "border-red-200 bg-red-50" : "border-dashed border-[#bfd2e8] bg-[#f8fbff]"}`}><p className={`text-sm font-bold ${tone === "error" ? "text-red-800" : "text-[#34577f]"}`}>{title}</p><p className={`mt-2 text-xs leading-5 ${tone === "error" ? "text-red-700" : "text-[#6683a6]"}`}>{description}</p></div>; }
function EmptyState({ title, description, href, action }: { title: string; description: string; href?: string; action?: string }) { return <div className="mt-5 rounded-xl border border-dashed border-[#bfd2e8] bg-[#f8fbff] px-5 py-8 text-center"><p className="text-sm font-bold text-[#34577f]">{title}</p><p className="mt-2 text-xs leading-5 text-[#6683a6]">{description}</p>{href && action && <Link href={href} className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#1264c5] px-4 text-xs font-bold text-[#1264c5] hover:bg-[#edf4ff]">{action} <ArrowUpRight size={15} aria-hidden="true" /></Link>}</div>; }






























