import { defaultConfig } from "@/lib/default-config";
import { createKbAdminClient } from "@/lib/kb/auth";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export type PublicCommunityProfile = {
  name: string;
  teacher_type: string;
  title: string;
  community_position: "ketua" | "sekretaris" | "anggota" | null;
};

export type PublicTeamMember = {
  id: string;
  name: string;
  role: "kepala_sekolah" | "pengawas_dabin" | "guru";
  teacher_type: string | null;
  teaching_subject: string | null;
  teaching_grade: number | null;
  community_position: "ketua" | "sekretaris" | "anggota" | null;
  display_role: string;
  grade_or_subject: string;
};

export type PublicCommunityData = {
  school: {
    name: string;
    description: string;
    address: string;
    logo_url: string;
  };
  principal: PublicCommunityProfile | null;
  teachers: PublicCommunityProfile[];
  teamMembers: PublicTeamMember[];
};

export type PublicCommunityDocument = { id: string; title: string; description: string; original_name: string; public_url: string; created_at: string };
export type PublicCommunityForumReply = { id: string; body: string; created_at: string; author_name: string; author_role: string };
export type PublicCommunityEntry = { id: string; menu_key: "materi" | "dokumentasi" | "praktik_baik" | "forum"; title: string; body: string; external_url: string | null; event_date: string | null; meeting_number: number | null; category: string; attachments: Array<{ path: string; name: string; size: number; mime_type: string; url: string | null }>; created_by: string | null; author_name: string; replies: PublicCommunityForumReply[]; created_at: string };
export type PublicCommunityTask = { id: string; name: string; description: string; collection_method: "file" | "link" | "both"; due_at: string | null; created_at: string; completed_count: number; pending_count: number };
export type PublicCommunityAttendanceCounts = { hadir: number; sakit: number; izin: number; tanpaKeterangan: number; belumIsi: number };
export type PublicCommunityAttendance = { id: string; title: string; event_date: string; location: string; notes: string; active_from: string | null; active_until: string | null; material_title: string; counts: PublicCommunityAttendanceCounts };
export type PublicCommunityContent = { documents: PublicCommunityDocument[]; entries: PublicCommunityEntry[]; tasks: PublicCommunityTask[]; attendance: PublicCommunityAttendance[] };

const fallbackData: PublicCommunityData = {
  school: {
    name: defaultConfig.microsite.title,
    description: "Portal informasi dan kegiatan Komunitas Belajar Guru SD Negeri Dukuhwaru 01.",
    address: defaultConfig.microsite.address,
    logo_url: "/logo.png",
  },
  principal: null,
  teachers: [],
  teamMembers: [],
};

function parseProfile(value: unknown): PublicCommunityProfile | null {
  if (!value || typeof value !== "object") return null;
  const profile = value as Record<string, unknown>;
  const name = typeof profile.name === "string" ? profile.name.trim() : "";
  if (!name) return null;
  return {
    name,
    teacher_type: typeof profile.teacher_type === "string" && profile.teacher_type.trim() ? profile.teacher_type : "Guru",
    title: typeof profile.title === "string" ? profile.title : "",
    community_position: ["ketua", "sekretaris", "anggota"].includes(String(profile.community_position)) ? profile.community_position as PublicCommunityProfile["community_position"] : null,
  };
}

function parseOverview(value: unknown): PublicCommunityData | null {
  if (!value || typeof value !== "object") return null;
  const overview = value as Record<string, unknown>;
  const schoolValue = overview.school && typeof overview.school === "object" ? overview.school as Record<string, unknown> : null;
  const schoolName = typeof schoolValue?.name === "string" && schoolValue.name.trim() ? schoolValue.name : fallbackData.school.name;
  const teachers = Array.isArray(overview.teachers) ? overview.teachers.map(parseProfile).filter((profile): profile is PublicCommunityProfile => Boolean(profile)).sort((a, b) => Number(b.community_position === "ketua") - Number(a.community_position === "ketua") || Number(b.community_position === "sekretaris") - Number(a.community_position === "sekretaris") || a.name.localeCompare(b.name, "id")) : [];
  return {
    school: {
      name: schoolName,
      description: typeof schoolValue?.description === "string" && schoolValue.description.trim() ? schoolValue.description : fallbackData.school.description,
      address: typeof schoolValue?.address === "string" ? schoolValue.address : fallbackData.school.address,
      logo_url: typeof schoolValue?.logo_url === "string" && schoolValue.logo_url.trim() ? schoolValue.logo_url : fallbackData.school.logo_url,
    },
    principal: parseProfile(overview.principal),
    teachers,
    teamMembers: [],
  };
}

export async function getPublicCommunityData(): Promise<PublicCommunityData> {
  if (!supabaseConfigured()) return { ...fallbackData, teamMembers: [] };
  try {
    const admin = createKbAdminClient();
    const supabase = await createClient();

    // Fetch public overview for school data and db profiles concurrently
    const [{ data: overviewData }, { data: dbProfiles }] = await Promise.all([
      supabase.rpc("get_kb_public_overview"),
      admin
        .from("kb_profiles")
        .select("id, full_name, role, teacher_type, teaching_subject, teaching_grade, community_position, is_active, is_public")
        .eq("is_active", true)
        .eq("is_public", true)
        .neq("role", "super_admin"),
    ]);

    const overview = parseOverview(overviewData) ?? fallbackData;

    let teamMembers: PublicTeamMember[] = [];
    if (dbProfiles && dbProfiles.length > 0) {
      teamMembers = dbProfiles.map((p) => {
        let display_role = "Anggota";
        if (p.role === "kepala_sekolah") display_role = "Kepala Sekolah";
        else if (p.role === "pengawas_dabin") display_role = "Pengawas Dabin";
        else if (p.community_position === "ketua") display_role = "Ketua";
        else if (p.community_position === "sekretaris") display_role = "Sekretaris";

        let grade_or_subject = "-";
        if (p.role === "guru") {
          if (p.teacher_type === "Guru Mapel") {
            grade_or_subject = p.teaching_subject || "Mata Pelajaran";
          } else if (p.teacher_type === "Guru Kelas") {
            grade_or_subject = p.teaching_grade ? `Kelas ${p.teaching_grade}` : "Guru Kelas";
          } else {
            grade_or_subject = p.teaching_subject || (p.teaching_grade ? `Kelas ${p.teaching_grade}` : "-");
          }
        }

        return {
          id: p.id,
          name: p.full_name,
          role: p.role,
          teacher_type: p.role === "guru" ? (p.teacher_type || "Guru Kelas") : "-",
          teaching_subject: p.teaching_subject,
          teaching_grade: p.teaching_grade,
          community_position: p.community_position,
          display_role,
          grade_or_subject,
        };
      });

      // Strict role sorting priority: Pengawas, Kepala Sekolah, Ketua, Sekretaris, Anggota.
      teamMembers.sort((a, b) => {
        const priority = (m: PublicTeamMember) => {
          if (m.role === "pengawas_dabin") return 1;
          if (m.role === "kepala_sekolah") return 2;
          if (m.community_position === "ketua") return 3;
          if (m.community_position === "sekretaris") return 4;
          return 5;
        };
        const diff = priority(a) - priority(b);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, "id");
      });
    } else {
      teamMembers = overview.teachers.map((t, idx) => ({
        id: String(idx),
        name: t.name,
        role: "guru",
        teacher_type: t.teacher_type,
        teaching_subject: null,
        teaching_grade: null,
        community_position: t.community_position,
        display_role: t.community_position === "ketua" ? "Ketua" : t.community_position === "sekretaris" ? "Sekretaris" : "Anggota",
        grade_or_subject: t.title || "-",
      }));
    }

    const principalProfile = teamMembers.find((m) => m.role === "kepala_sekolah");
    const principal = principalProfile
      ? {
          name: principalProfile.name,
          teacher_type: "Kepala Sekolah",
          title: "Kepala Sekolah",
          community_position: null,
        }
      : overview.principal;

    return {
      ...overview,
      principal,
      teamMembers,
    };
  } catch {
    return { ...fallbackData, teamMembers: [] };
  }
}

export async function getPublicSchoolInfo(): Promise<{ name: string; logo_url: string }> {
  if (!supabaseConfigured()) return { name: fallbackData.school.name, logo_url: fallbackData.school.logo_url };
  try {
    const admin = createKbAdminClient();
    const { data } = await admin
      .from("kb_school")
      .select("name, logo_url")
      .eq("is_published", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    return {
      name: typeof data?.name === "string" && data.name.trim() ? data.name : fallbackData.school.name,
      logo_url: typeof data?.logo_url === "string" && data.logo_url.trim() ? data.logo_url : fallbackData.school.logo_url,
    };
  } catch {
    return { name: fallbackData.school.name, logo_url: fallbackData.school.logo_url };
  }
}

export async function getPublicCommunityDocuments(): Promise<PublicCommunityDocument[]> {
  if (!supabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("kb_public_documents").select("id, title, description, original_name, storage_path, created_at").eq("is_published", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    if (error || !data) return [];
    return data.map((item) => ({ id: item.id, title: item.title, description: item.description, original_name: item.original_name, public_url: supabase.storage.from("kb-public-documents").getPublicUrl(item.storage_path).data.publicUrl, created_at: item.created_at }));
  } catch {
    return [];
  }
}

export async function getPublicCommunityContent(slug?: string): Promise<PublicCommunityContent> {
  if (!supabaseConfigured()) return { documents: [], entries: [], tasks: [], attendance: [] };
  try {
    const admin = createKbAdminClient();

    if (slug === "sk-komunitas-belajar") {
      const documents = await getPublicCommunityDocuments();
      return { documents, entries: [], tasks: [], attendance: [] };
    }

    if (slug === "upload-tugas-kombel") {
      const [{ data: tasks, error: tasksError }, { data: activeTeachers }] = await Promise.all([
        admin.from("kb_document_requirements").select("id, name, description, collection_method, due_at, created_at").eq("is_active", true).order("created_at", { ascending: false }),
        admin.from("kb_profiles").select("id").eq("is_active", true).eq("role", "guru"),
      ]);
      if (tasksError) return { documents: [], entries: [], tasks: [], attendance: [] };
      const taskIds = (tasks ?? []).map((task) => task.id);
      const { data: taskSubmissions } = taskIds.length
        ? await admin.from("kb_submissions").select("requirement_id").in("requirement_id", taskIds)
        : { data: [] as Array<{ requirement_id: string }> };
      const taskParticipantCount = (activeTeachers ?? []).length;
      const taskCompleted = new Map<string, number>();
      for (const submission of taskSubmissions ?? []) {
        taskCompleted.set(submission.requirement_id, (taskCompleted.get(submission.requirement_id) ?? 0) + 1);
      }
      return {
        documents: [],
        entries: [],
        tasks: (tasks ?? []).map((task) => ({
          ...task,
          completed_count: taskCompleted.get(task.id) ?? 0,
          pending_count: Math.max(taskParticipantCount - (taskCompleted.get(task.id) ?? 0), 0),
        })) as PublicCommunityTask[],
        attendance: [],
      };
    }

    if (slug === "daftar-hadir") {
      const [{ data: sessions, error: sessionsError }, { data: materiEntries }, { data: activeParticipants }] = await Promise.all([
        admin.from("kb_attendance_sessions").select("id, title, event_date, location, notes, active_from, active_until, material_entry_id").order("event_date", { ascending: false }).order("created_at", { ascending: false }),
        admin.from("kb_community_entries").select("id, title").eq("is_published", true).eq("menu_key", "materi"),
        admin.from("kb_profiles").select("id, role, community_position").eq("is_active", true).neq("role", "super_admin"),
      ]);
      if (sessionsError) return { documents: [], entries: [], tasks: [], attendance: [] };
      const sessionIds = (sessions ?? []).map((session) => session.id);
      const { data: attendanceRecords } = sessionIds.length
        ? await admin.from("kb_attendance_records").select("session_id, profile_id, status").in("session_id", sessionIds)
        : { data: [] as Array<{ session_id: string; profile_id: string; status: string }> };

      const requiredParticipants = (activeParticipants ?? []).filter(
        (participant) =>
          participant.role === "pengawas_dabin" ||
          participant.role === "kepala_sekolah" ||
          (participant.role === "guru" && ["ketua", "sekretaris", "anggota"].includes(participant.community_position ?? ""))
      );
      const participantIds = new Set(requiredParticipants.map((participant) => participant.id));
      const participantCount = requiredParticipants.length;
      const materialTitles = new Map((materiEntries ?? []).map((m) => [m.id, m.title]));
      const attendanceCounts = new Map<string, PublicCommunityAttendanceCounts>();
      for (const sessionId of sessionIds) {
        attendanceCounts.set(sessionId, { hadir: 0, sakit: 0, izin: 0, tanpaKeterangan: 0, belumIsi: participantCount });
      }
      for (const record of attendanceRecords ?? []) {
        const counts = attendanceCounts.get(record.session_id);
        if (!counts || !participantIds.has(record.profile_id)) continue;
        if (record.status === "hadir") counts.hadir += 1;
        else if (record.status === "sakit") counts.sakit += 1;
        else if (record.status === "izin") counts.izin += 1;
        else if (record.status === "alpa") counts.tanpaKeterangan += 1;
        else continue;
        counts.belumIsi = Math.max(participantCount - counts.hadir - counts.sakit - counts.izin - counts.tanpaKeterangan, 0);
      }

      return {
        documents: [],
        entries: [],
        tasks: [],
        attendance: (sessions ?? []).map((session) => ({
          ...session,
          material_title: (session.material_entry_id ? materialTitles.get(session.material_entry_id) : null) ?? "Materi kegiatan",
          counts: attendanceCounts.get(session.id) ?? { hadir: 0, sakit: 0, izin: 0, tanpaKeterangan: 0, belumIsi: participantCount },
        })) as PublicCommunityAttendance[],
      };
    }

    const menuBySlug: Record<string, PublicCommunityEntry["menu_key"]> = {
      "materi-kegiatan": "materi",
      "dokumentasi-kegiatan": "dokumentasi",
      "praktik-baik-guru": "praktik_baik",
      "forum-diskusi-guru": "forum",
    };
    const scopedMenu = slug ? menuBySlug[slug] : undefined;

    if (scopedMenu) {
      const { data: entries, error: entriesError } = await admin
        .from("kb_community_entries")
        .select("id, menu_key, title, body, external_url, event_date, meeting_number, category, attachments, created_by, created_at")
        .eq("is_published", true)
        .eq("menu_key", scopedMenu)
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (entriesError) return { documents: [], entries: [], tasks: [], attendance: [] };

      const entryRows = (entries ?? []) as Array<Record<string, unknown>>;
      const isForum = scopedMenu === "forum";
      const forumEntryIds = isForum ? entryRows.map((entry) => String(entry.id)) : [];
      const forumCreatorIds = isForum
        ? [...new Set(entryRows.filter((entry) => typeof entry.created_by === "string").map((entry) => String(entry.created_by)))]
        : [];
      const paths = [
        ...new Set(
          entryRows.flatMap((entry) =>
            Array.isArray(entry.attachments)
              ? entry.attachments.flatMap((attachment) =>
                  attachment && typeof attachment === "object" && "path" in attachment && typeof attachment.path === "string"
                    ? [attachment.path]
                    : []
                )
              : []
          )
        ),
      ];

      const signedUrls = new Map<string, string>();
      const [{ data: forumAuthors }, { data: forumReplies }] = await Promise.all([
        forumCreatorIds.length ? admin.from("kb_profiles").select("id, full_name, role").in("id", forumCreatorIds) : Promise.resolve({ data: [] }),
        forumEntryIds.length ? admin.from("kb_forum_replies").select("id, entry_id, body, created_by, created_at").in("entry_id", forumEntryIds).order("created_at", { ascending: true }) : Promise.resolve({ data: [] }),
        Promise.all(
          paths.map(async (path) => {
            const result = await admin.storage.from("kb-administrasi").createSignedUrl(path, 3600);
            if (result.data?.signedUrl) signedUrls.set(path, result.data.signedUrl);
          })
        ),
      ]);

      const replyCreatorIds = [...new Set((forumReplies ?? []).map((reply) => reply.created_by).filter(Boolean))] as string[];
      const { data: replyAuthors } = replyCreatorIds.length ? await admin.from("kb_profiles").select("id, full_name, role").in("id", replyCreatorIds) : { data: [] };
      const authorById = new Map((forumAuthors ?? []).map((author) => [author.id, author]));
      const replyAuthorById = new Map((replyAuthors ?? []).map((author) => [author.id, author]));
      const repliesByEntry = new Map<string, PublicCommunityForumReply[]>();
      for (const reply of forumReplies ?? []) {
        const author = replyAuthorById.get(reply.created_by ?? "");
        const current = repliesByEntry.get(reply.entry_id) ?? [];
        current.push({
          id: reply.id,
          body: reply.body,
          created_at: reply.created_at,
          author_name: author?.full_name ?? "Anggota komunitas",
          author_role: author?.role ?? "guru",
        });
        repliesByEntry.set(reply.entry_id, current);
      }

      const normalizedEntries = entryRows.map((entry) => ({
        id: String(entry.id),
        menu_key: entry.menu_key as PublicCommunityEntry["menu_key"],
        title: String(entry.title ?? ""),
        body: String(entry.body ?? ""),
        external_url: typeof entry.external_url === "string" ? entry.external_url : null,
        event_date: typeof entry.event_date === "string" ? entry.event_date : null,
        meeting_number: typeof entry.meeting_number === "number" ? entry.meeting_number : null,
        category: String(entry.category ?? ""),
        created_by: typeof entry.created_by === "string" ? entry.created_by : null,
        author_name: authorById.get(String(entry.created_by ?? ""))?.full_name ?? "Pengelola komunitas",
        replies: repliesByEntry.get(String(entry.id)) ?? [],
        attachments: Array.isArray(entry.attachments)
          ? entry.attachments.flatMap((attachment) => {
              if (!attachment || typeof attachment !== "object") return [];
              const item = attachment as Record<string, unknown>;
              if (typeof item.path !== "string" || typeof item.name !== "string") return [];
              return [{ path: item.path, name: item.name, size: Number(item.size ?? 0), mime_type: String(item.mime_type ?? ""), url: signedUrls.get(item.path) ?? null }];
            })
          : [],
        created_at: String(entry.created_at ?? ""),
      }));

      return { documents: [], entries: normalizedEntries, tasks: [], attendance: [] };
    }

    const documents = await getPublicCommunityDocuments();
    const [{ data: entries, error: entriesError }, { data: tasks, error: tasksError }, { data: sessions, error: sessionsError }] = await Promise.all([
      admin.from("kb_community_entries").select("id, menu_key, title, body, external_url, event_date, meeting_number, category, attachments, created_by, created_at").eq("is_published", true).in("menu_key", ["materi", "dokumentasi", "praktik_baik", "forum"]).order("is_pinned", { ascending: false }).order("created_at", { ascending: false }),
      admin.from("kb_document_requirements").select("id, name, description, collection_method, due_at, created_at").eq("is_active", true).order("created_at", { ascending: false }),
      admin.from("kb_attendance_sessions").select("id, title, event_date, location, notes, active_from, active_until, material_entry_id").order("event_date", { ascending: false }).order("created_at", { ascending: false }),
    ]);
    if (entriesError || tasksError || sessionsError) return { documents, entries: [], tasks: [], attendance: [] };
    const entryRows = (entries ?? []) as Array<Record<string, unknown>>;
    const forumEntryIds = entryRows.filter((entry) => entry.menu_key === "forum").map((entry) => String(entry.id));
    const forumCreatorIds = entryRows.filter((entry) => entry.menu_key === "forum" && typeof entry.created_by === "string").map((entry) => String(entry.created_by));
    const [{ data: forumAuthors }, { data: forumReplies }] = await Promise.all([
      forumCreatorIds.length ? admin.from("kb_profiles").select("id, full_name, role").in("id", forumCreatorIds) : Promise.resolve({ data: [] }),
      forumEntryIds.length ? admin.from("kb_forum_replies").select("id, entry_id, body, created_by, created_at").in("entry_id", forumEntryIds).order("created_at", { ascending: true }) : Promise.resolve({ data: [] }),
    ]);
    const replyCreatorIds = [...new Set((forumReplies ?? []).map((reply) => reply.created_by).filter(Boolean))] as string[];
    const { data: replyAuthors } = replyCreatorIds.length ? await admin.from("kb_profiles").select("id, full_name, role").in("id", replyCreatorIds) : { data: [] };
    const authorById = new Map((forumAuthors ?? []).map((author) => [author.id, author]));
    const replyAuthorById = new Map((replyAuthors ?? []).map((author) => [author.id, author]));
    const repliesByEntry = new Map<string, PublicCommunityForumReply[]>();
    for (const reply of forumReplies ?? []) {
      const author = replyAuthorById.get(reply.created_by ?? "");
      const current = repliesByEntry.get(reply.entry_id) ?? [];
      current.push({ id: reply.id, body: reply.body, created_at: reply.created_at, author_name: author?.full_name ?? "Anggota komunitas", author_role: author?.role ?? "guru" });
      repliesByEntry.set(reply.entry_id, current);
    }
    const paths = [...new Set(entryRows.flatMap((entry) => Array.isArray(entry.attachments) ? entry.attachments.flatMap((attachment) => attachment && typeof attachment === "object" && "path" in attachment && typeof attachment.path === "string" ? [attachment.path] : []) : []))];
    const signedUrls = new Map<string, string>();
    await Promise.all(paths.map(async (path) => { const result = await admin.storage.from("kb-administrasi").createSignedUrl(path, 3600); if (result.data?.signedUrl) signedUrls.set(path, result.data.signedUrl); }));
    const normalizedEntries = entryRows.map((entry) => ({
      id: String(entry.id),
      menu_key: entry.menu_key as PublicCommunityEntry["menu_key"],
      title: String(entry.title ?? ""),
      body: String(entry.body ?? ""),
      external_url: typeof entry.external_url === "string" ? entry.external_url : null,
      event_date: typeof entry.event_date === "string" ? entry.event_date : null,
      meeting_number: typeof entry.meeting_number === "number" ? entry.meeting_number : null,
      category: String(entry.category ?? ""),
      created_by: typeof entry.created_by === "string" ? entry.created_by : null,
      author_name: authorById.get(String(entry.created_by ?? ""))?.full_name ?? "Pengelola komunitas",
      replies: repliesByEntry.get(String(entry.id)) ?? [],
      attachments: Array.isArray(entry.attachments) ? entry.attachments.flatMap((attachment) => {
        if (!attachment || typeof attachment !== "object") return [];
        const item = attachment as Record<string, unknown>;
        if (typeof item.path !== "string" || typeof item.name !== "string") return [];
        return [{ path: item.path, name: item.name, size: Number(item.size ?? 0), mime_type: String(item.mime_type ?? ""), url: signedUrls.get(item.path) ?? null }];
      }) : [],
      created_at: String(entry.created_at ?? ""),
    }));
    const materialTitles = new Map(normalizedEntries.filter((entry) => entry.menu_key === "materi").map((entry) => [entry.id, entry.title]));
    const taskIds = (tasks ?? []).map((task) => task.id);
    const { data: taskSubmissions } = taskIds.length
      ? await admin.from("kb_submissions").select("requirement_id, teacher_profile_id").in("requirement_id", taskIds)
      : { data: [] as Array<{ requirement_id: string; teacher_profile_id: string }> };
    const { data: activeParticipants } = await admin.from("kb_profiles").select("id, role, community_position").eq("is_active", true).neq("role", "super_admin");
    const requiredParticipants = (activeParticipants ?? []).filter((participant) => participant.role === "pengawas_dabin" || participant.role === "kepala_sekolah" || (participant.role === "guru" && ["ketua", "sekretaris", "anggota"].includes(participant.community_position ?? "")));
    const participantIds = new Set(requiredParticipants.map((participant) => participant.id));
    const participantCount = requiredParticipants.length;
    const taskParticipantCount = (activeParticipants ?? []).filter((participant) => participant.role === "guru").length;
    const taskCompleted = new Map<string, number>();
    for (const submission of taskSubmissions ?? []) taskCompleted.set(submission.requirement_id, (taskCompleted.get(submission.requirement_id) ?? 0) + 1);
    const sessionIds = (sessions ?? []).map((session) => session.id);
    const { data: attendanceRecords } = sessionIds.length
      ? await admin.from("kb_attendance_records").select("session_id, profile_id, status").in("session_id", sessionIds)
      : { data: [] as Array<{ session_id: string; profile_id: string; status: string }> };
    const attendanceCounts = new Map<string, PublicCommunityAttendanceCounts>();
    for (const sessionId of sessionIds) attendanceCounts.set(sessionId, { hadir: 0, sakit: 0, izin: 0, tanpaKeterangan: 0, belumIsi: participantCount });
    for (const record of attendanceRecords ?? []) {
      const counts = attendanceCounts.get(record.session_id);
      if (!counts || !participantIds.has(record.profile_id)) continue;
      if (record.status === "hadir") counts.hadir += 1;
      else if (record.status === "sakit") counts.sakit += 1;
      else if (record.status === "izin") counts.izin += 1;
      else if (record.status === "alpa") counts.tanpaKeterangan += 1;
      else continue;
      counts.belumIsi = Math.max(participantCount - counts.hadir - counts.sakit - counts.izin - counts.tanpaKeterangan, 0);
    }
    return {
      documents,
      entries: normalizedEntries,
      tasks: (tasks ?? []).map((task) => ({ ...task, completed_count: taskCompleted.get(task.id) ?? 0, pending_count: Math.max(taskParticipantCount - (taskCompleted.get(task.id) ?? 0), 0) })) as PublicCommunityTask[],
      attendance: (sessions ?? []).map((session) => ({ ...session, material_title: materialTitles.get(session.material_entry_id) ?? "Materi kegiatan", counts: attendanceCounts.get(session.id) ?? { hadir: 0, sakit: 0, izin: 0, tanpaKeterangan: 0, belumIsi: participantCount } })) as PublicCommunityAttendance[],
    };
  } catch {
    return { documents: [], entries: [], tasks: [], attendance: [] };
  }
}
