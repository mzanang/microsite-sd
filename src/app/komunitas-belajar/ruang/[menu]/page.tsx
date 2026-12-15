import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CommunityWorkspaceLoader } from "@/components/community/role-dashboard";
import { createKbAdminClient, getCurrentKbProfile, getKbDashboardPath } from "@/lib/kb/auth";
import { getPublicCommunityDocuments } from "@/lib/community-data";
import { getRoleDashboardData, getRoleWorkspaceData, type DashboardView } from "@/lib/kb/dashboard-data";
import {
  getAttendanceWorkspaceData,
  getContentWorkspaceData,
  getSubmissionsWorkspaceData,
  type ContentMenuKey,
} from "@/lib/kb/workspace-data";

const menuDefinitions: Record<string, { title: string; permissionKey: string }> = {
  upload_sk: { title: "Upload SK Kombel", permissionKey: "upload_sk" },
  materi: { title: "Materi Kegiatan", permissionKey: "materi" },
  dokumentasi: { title: "Dokumentasi", permissionKey: "dokumentasi" },
  praktik_baik: { title: "Praktik Baik", permissionKey: "praktik_baik" },
  forum: { title: "Forum Diskusi", permissionKey: "forum" },
  memberikan_tugas: { title: "Buat Tugas Kombel", permissionKey: "memberikan_tugas" },
  upload_tugas: { title: "Tugas Masuk", permissionKey: "upload_tugas" },
  tugas_kombel: { title: "Tugas Kombel", permissionKey: "upload_tugas" },
  tugas: { title: "Tugas Kombel", permissionKey: "upload_tugas" },
  pengumpulan_anggota: { title: "Tugas Masuk", permissionKey: "upload_tugas" },
  daftar_hadir: { title: "Daftar Hadir", permissionKey: "daftar_hadir" },
  monitoring: { title: "Monitoring Anggota", permissionKey: "monitoring" },
  verifikasi: { title: "Verifikasi Tugas", permissionKey: "verifikasi" },
  grafik: { title: "Grafik dan Statistik", permissionKey: "grafik" },
  laporan_kegiatan: { title: "Laporan Kegiatan", permissionKey: "monitoring" },
  jadwal_kegiatan: { title: "Jadwal Kegiatan", permissionKey: "daftar_hadir" },
  profil: { title: "Profil Saya", permissionKey: "profil" },
};

const contentMenus = new Set<string>(["materi", "dokumentasi", "praktik_baik", "forum"]);
const requirementMenus = new Set<string>(["memberikan_tugas", "tugas_kombel", "tugas"]);

type PageProps = {
  params: Promise<{ menu: string }>;
  searchParams: Promise<{ session_id?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { menu } = await params;
  return { title: menuDefinitions[menu]?.title ?? "Menu Komunitas Belajar" };
}

export const dynamic = "force-dynamic";

export default async function CommunityWorkspacePage({ params, searchParams }: PageProps) {
  const [{ menu }, query] = await Promise.all([params, searchParams]);
  const definition = menuDefinitions[menu];
  if (!definition) notFound();

  const profile = await getCurrentKbProfile();
  if (!profile) redirect("/komunitas-belajar/login");
  if (profile.must_change_password) redirect("/komunitas-belajar/ganti-password");
  if (profile.role === "super_admin") redirect("/admin/dashboard");

  const view: DashboardView =
    profile.role === "guru"
      ? profile.community_position === "ketua"
        ? "ketua"
        : profile.community_position === "sekretaris"
        ? "sekretaris"
        : "anggota"
      : profile.role === "kepala_sekolah"
      ? "ks"
      : "pengawas";

  const needsFullDashboardData = menu === "grafik" || menu === "laporan_kegiatan";
  const skipRequirements = !needsFullDashboardData && !requirementMenus.has(menu);
  const admin = createKbAdminClient();

  const isPersonalTaskView =
    (menu === "upload_tugas" || menu === "verifikasi") &&
    (view === "anggota" || view === "ketua" || view === "sekretaris");

  const needsSubmissionsData =
    menu === "upload_tugas" ||
    menu === "verifikasi" ||
    menu === "pengumpulan_anggota" ||
    menu === "monitoring";

  const [data, documents, initialContent, initialAttendance, initialSubmissions] = await Promise.all([
    needsFullDashboardData
      ? getRoleDashboardData(profile, view)
      : getRoleWorkspaceData(profile, view, skipRequirements, menu === "memberikan_tugas"),
    definition.permissionKey === "upload_sk" ? getPublicCommunityDocuments() : Promise.resolve([]),
    contentMenus.has(menu)
      ? getContentWorkspaceData(admin, profile, menu as ContentMenuKey, query.session_id ?? null)
      : Promise.resolve(null),
    menu === "daftar_hadir" || menu === "jadwal_kegiatan"
      ? getAttendanceWorkspaceData(admin, profile.id)
      : Promise.resolve(null),
    needsSubmissionsData
      ? getSubmissionsWorkspaceData(admin, profile, isPersonalTaskView ? "mine" : null)
      : Promise.resolve(null),
  ]);

  const permission = data.permissions.find((item) => item.menu_key === definition.permissionKey);
  if (!permission) redirect(getKbDashboardPath(profile));

  const accessLevel = profile.role === "pengawas_dabin" && menu === "verifikasi" ? "lihat" : permission.access_level;

  return (
    <CommunityWorkspaceLoader
      profile={profile}
      view={view}
      menu={menu}
      accessLevel={accessLevel}
      data={data}
      documents={documents}
      initialContent={initialContent}
      initialAttendance={initialAttendance}
      initialSubmissions={initialSubmissions}
    />
  );
}
