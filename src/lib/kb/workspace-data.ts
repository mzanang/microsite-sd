import "server-only";

import { createKbAdminClient, type KbProfile } from "@/lib/kb/auth";
import { getLinkedSessionMap } from "@/lib/kb/linked-session-data";

type AdminClient = ReturnType<typeof createKbAdminClient>;

export type ContentMenuKey = "materi" | "dokumentasi" | "praktik_baik" | "forum";

export type HydratedAttachment = {
  path: string;
  name: string;
  size: number;
  mime_type: string;
  url: string | null;
};

export type ForumReplyItem = {
  id: string;
  entry_id: string;
  body: string;
  created_by: string | null;
  created_at: string;
  updated_at?: string;
  author: {
    full_name: string;
    role: string;
    teacher_type: string | null;
  } | null;
};

export type HydratedCommunityEntry = {
  id: string;
  menu_key: string;
  title: string;
  body: string;
  external_url: string | null;
  session_id: string | null;
  meeting_number: number | null;
  event_date: string | null;
  category: string;
  attachments: HydratedAttachment[];
  is_published: boolean;
  is_pinned: boolean;
  created_by: string | null;
  created_at: string;
  updated_at?: string;
  replies?: ForumReplyItem[];
};

export function canManageKbContent(profile: Pick<KbProfile, "role" | "community_position">) {
  return Boolean(
    profile.role === "super_admin" ||
      (profile.role === "guru" && ["ketua", "sekretaris"].includes(profile.community_position ?? ""))
  );
}

/**
 * Signs attachment paths once per unique path and attaches resolved URLs to entries.
 */
export async function hydrateCommunityEntries(
  admin: AdminClient,
  entries: Array<Record<string, unknown>>
): Promise<HydratedCommunityEntry[]> {
  const uniquePaths = [
    ...new Set(
      entries.flatMap((entry) =>
        Array.isArray(entry.attachments)
          ? entry.attachments.flatMap((item) =>
              item && typeof item === "object" && "path" in item && typeof item.path === "string" ? [item.path] : []
            )
          : []
      )
    ),
  ];

  const signedUrls = new Map<string, string>();
  if (uniquePaths.length) {
    await Promise.all(
      uniquePaths.map(async (path) => {
        const result = await admin.storage.from("kb-administrasi").createSignedUrl(path, 3600);
        if (result.data?.signedUrl) signedUrls.set(path, result.data.signedUrl);
      })
    );
  }

  return entries.map((entry) => ({
    ...(entry as unknown as HydratedCommunityEntry),
    attachments: Array.isArray(entry.attachments)
      ? entry.attachments.map((item) => ({
          ...(item as HydratedAttachment),
          url: item && typeof item === "object" && "path" in item ? signedUrls.get(String(item.path)) ?? null : null,
        }))
      : [],
  }));
}

/**
 * Fetches community entries for a content menu together with batched forum replies
 * so client components do not trigger N+1 reply requests on mount.
 */
export async function getContentWorkspaceData(
  admin: AdminClient,
  profile: Pick<KbProfile, "role" | "community_position">,
  menu: ContentMenuKey,
  sessionId?: string | null
) {
  let query = admin
    .from("kb_community_entries")
    .select(
      "id, menu_key, title, body, external_url, session_id, meeting_number, event_date, category, attachments, is_published, is_pinned, created_by, created_at, updated_at"
    )
    .eq("menu_key", menu)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });

  if (sessionId) query = query.eq("session_id", sessionId);
  if (!canManageKbContent(profile)) query = query.eq("is_published", true);

  const { data, error } = await query;
  if (error) return { error: "Konten belum dapat dimuat. Terapkan migrasi menu komunitas terlebih dahulu.", entries: [] as HydratedCommunityEntry[] };

  const rawEntries = (data ?? []) as Array<Record<string, unknown>>;
  const entryIds = rawEntries.map((entry) => String(entry.id));
  const needsReplies = (menu === "forum" || menu === "praktik_baik") && entryIds.length > 0;

  const [hydratedEntries, replyRows] = await Promise.all([
    hydrateCommunityEntries(admin, rawEntries),
    needsReplies
      ? admin
          .from("kb_forum_replies")
          .select("id, entry_id, body, created_by, created_at, updated_at")
          .in("entry_id", entryIds)
          .order("created_at", { ascending: true })
          .then((res) => res.data ?? [])
      : Promise.resolve([] as Array<{ id: string; entry_id: string; body: string; created_by: string | null; created_at: string; updated_at?: string }>),
  ]);

  if (!needsReplies) {
    return { error: null, entries: hydratedEntries };
  }

  const authorIds = [...new Set(replyRows.map((reply) => reply.created_by).filter(Boolean))] as string[];
  const { data: authors } = authorIds.length
    ? await admin.from("kb_profiles").select("id, full_name, role, teacher_type").in("id", authorIds)
    : { data: [] as Array<{ id: string; full_name: string; role: string; teacher_type: string | null }> };

  const authorMap = new Map((authors ?? []).map((author) => [author.id, author]));
  const repliesByEntry = new Map<string, ForumReplyItem[]>();

  for (const reply of replyRows) {
    const author = reply.created_by ? authorMap.get(reply.created_by) ?? null : null;
    const list = repliesByEntry.get(reply.entry_id) ?? [];
    list.push({
      ...reply,
      author: author
        ? { full_name: author.full_name, role: author.role, teacher_type: author.teacher_type }
        : null,
    });
    repliesByEntry.set(reply.entry_id, list);
  }

  return {
    error: null,
    entries: hydratedEntries.map((entry) => ({
      ...entry,
      replies: repliesByEntry.get(entry.id) ?? [],
    })),
  };
}

export type WorkspaceAttendanceProfile = {
  id: string;
  full_name: string;
  login_identifier: string | null;
  teacher_type: string | null;
  teaching_grade: number | null;
  role: string;
  community_position: string | null;
};

export type WorkspaceAttendanceRecord = {
  id: string;
  session_id: string;
  profile_id: string;
  status: string;
  note: string;
  marked_at: string;
  profile: WorkspaceAttendanceProfile | null;
  profile_name: string;
};

export type WorkspaceAttendanceSession = {
  id: string;
  title: string;
  meeting_number: number;
  event_date: string;
  location: string;
  notes: string;
  material_entry_id: string | null;
  material_title: string;
  active_from: string | null;
  active_until: string | null;
  attendance_file_name: string | null;
  attendance_file_mime_type: string | null;
  attendance_file_url: string | null;
  records: WorkspaceAttendanceRecord[];
};

export type WorkspaceAttendanceMaterial = {
  id: string;
  title: string;
  body: string;
  created_at: string;
};

export type AttendanceWorkspacePayload = {
  error: string | null;
  materials: WorkspaceAttendanceMaterial[];
  participants: WorkspaceAttendanceProfile[];
  sessions: WorkspaceAttendanceSession[];
  current_profile_id: string;
};

export type WorkspaceRequirement = {
  id: string;
  name: string;
  description: string;
  collection_method: "file" | "link" | "both";
  is_required: boolean;
  due_at: string | null;
  category_id: string | null;
  period_id: string | null;
  attendance_session_id: string | null;
  created_at: string;
  meeting_number: number | null;
  material_title: string | null;
  event_date: string | null;
};

export type WorkspaceSubmissionTeacher = {
  id: string;
  full_name: string;
  login_identifier: string | null;
  role: string;
  teacher_type: string | null;
  teaching_grade: number | null;
  teaching_subject: string | null;
  community_position: string | null;
};

export type WorkspaceSubmissionReview = {
  id: string;
  submission_id: string;
  reviewer_profile_id: string;
  reviewer_role: string;
  reviewer_name: string;
  status: string;
  notes: string;
  reviewed_at: string;
  updated_at?: string;
};

export type WorkspaceSubmissionVersion = {
  id: string;
  submission_id: string;
  version_no: number;
  collection_method: string;
  original_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  external_url: string | null;
  created_at: string;
};

export type WorkspaceSubmissionItem = {
  id: string;
  requirement_id: string;
  teacher_profile_id: string;
  status: string;
  raw_status: string;
  current_version_no: number;
  submitted_at: string | null;
  updated_at: string;
  created_at: string;
  teacher: WorkspaceSubmissionTeacher | null;
  latest_version: WorkspaceSubmissionVersion | null;
  reviews: WorkspaceSubmissionReview[];
  latest_review: WorkspaceSubmissionReview | null;
};

export type SubmissionsWorkspacePayload = {
  error: string | null;
  requirements: WorkspaceRequirement[];
  participants: WorkspaceSubmissionTeacher[];
  submissions: WorkspaceSubmissionItem[];
};

/**
 * Fetches attendance sessions, materials, participants, records, and signed file URLs
 * in minimized parallel batches without redundant kb_profiles lookups.
 */
export async function getAttendanceWorkspaceData(
  admin: AdminClient,
  currentProfileId: string
): Promise<AttendanceWorkspacePayload> {
  const [{ data: sessions, error }, { data: materials }, { data: participants }] = await Promise.all([
    admin
      .from("kb_attendance_sessions")
      .select(
        "id, title, meeting_number, event_date, location, notes, material_entry_id, active_from, active_until, created_by, created_at, attendance_file_path, attendance_file_name, attendance_file_mime_type"
      )
      .order("event_date", { ascending: false })
      .order("created_at", { ascending: false }),
    admin
      .from("kb_community_entries")
      .select("id, title, body, created_at")
      .eq("menu_key", "materi")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
    admin
      .from("kb_profiles")
      .select("id, full_name, login_identifier, teacher_type, teaching_grade, role, community_position")
      .in("role", ["guru", "kepala_sekolah", "pengawas_dabin"])
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
  ]);

  if (error) {
    return {
      error: "Data kehadiran belum dapat dimuat. Terapkan migrasi menu komunitas terlebih dahulu.",
      materials: [],
      participants: [],
      sessions: [],
      current_profile_id: currentProfileId,
    };
  }

  const sessionRows = sessions ?? [];
  const ids = sessionRows.map((session) => session.id);
  const sessionsWithFiles = sessionRows.filter((s) => Boolean(s.attendance_file_path));

  const [{ data: records }, fileUrlEntries] = await Promise.all([
    ids.length
      ? admin.from("kb_attendance_records").select("id, session_id, profile_id, status, note, marked_at").in("session_id", ids)
      : Promise.resolve({ data: [] }),
    sessionsWithFiles.length
      ? Promise.all(
          sessionsWithFiles.map(async (s) => {
            if (!s.attendance_file_path) return [null, null] as const;
            const result = await admin.storage.from("kb-administrasi").createSignedUrl(s.attendance_file_path, 3600);
            return [s.attendance_file_path, result.data?.signedUrl ?? null] as const;
          })
        )
      : Promise.resolve([] as ReadonlyArray<readonly [string | null, string | null]>),
  ]);

  const participantList = participants ?? [];
  const profileMap = new Map(participantList.map((p) => [p.id, p]));
  const missingProfileIds = [
    ...new Set((records ?? []).map((record) => record.profile_id).filter((id) => Boolean(id) && !profileMap.has(id))),
  ];

  if (missingProfileIds.length) {
    const { data: extraProfiles } = await admin
      .from("kb_profiles")
      .select("id, full_name, login_identifier, teacher_type, teaching_grade, role, community_position")
      .in("id", missingProfileIds);
    for (const extra of extraProfiles ?? []) profileMap.set(extra.id, extra);
  }

  const materialMap = new Map((materials ?? []).map((m) => [m.id, m.title]));
  const fileUrlMap = new Map<string, string>();
  for (const [path, url] of fileUrlEntries) {
    if (path && url) fileUrlMap.set(path, url);
  }

  const recordsBySession = new Map<string, WorkspaceAttendanceRecord[]>();

  for (const record of records ?? []) {
    const list = recordsBySession.get(record.session_id) ?? [];
    const prof = (profileMap.get(record.profile_id) ?? null) as WorkspaceAttendanceProfile | null;
    list.push({
      ...record,
      note: record.note ?? "",
      profile: prof,
      profile_name: prof?.full_name ?? "Anggota",
    });
    recordsBySession.set(record.session_id, list);
  }

  const hydratedSessions: WorkspaceAttendanceSession[] = sessionRows.map((session) => ({
    id: session.id,
    title: session.title,
    meeting_number: Number(session.meeting_number ?? 0),
    event_date: session.event_date,
    location: session.location ?? "",
    notes: session.notes ?? "",
    material_entry_id: session.material_entry_id ?? null,
    active_from: session.active_from ?? null,
    active_until: session.active_until ?? null,
    attendance_file_name: session.attendance_file_name ?? null,
    attendance_file_mime_type: session.attendance_file_mime_type ?? null,
    attendance_file_url: session.attendance_file_path ? fileUrlMap.get(session.attendance_file_path) ?? null : null,
    material_title: (session.material_entry_id ? materialMap.get(session.material_entry_id) : null) ?? "Materi kegiatan",
    records: recordsBySession.get(session.id) ?? [],
  }));

  return {
    error: null,
    materials: (materials ?? []) as WorkspaceAttendanceMaterial[],
    participants: participantList as WorkspaceAttendanceProfile[],
    sessions: hydratedSessions,
    current_profile_id: currentProfileId,
  };
}

/**
 * Fetches task requirements, participant list, submissions, latest versions, and reviews
 * in parallel batches while avoiding duplicate kb_profiles queries.
 */
export async function getSubmissionsWorkspaceData(
  admin: AdminClient,
  profile: Pick<KbProfile, "id" | "role" | "community_position">,
  scope: string | null = null
): Promise<SubmissionsWorkspacePayload> {
  const canSeeAllSubmissions =
    scope !== "mine" &&
    (profile.role !== "guru" || ["ketua", "sekretaris"].includes(profile.community_position ?? ""));

  const [{ data: requirements, error: requirementError }, { data: submissions, error: submissionError }, { data: participants }] =
    await Promise.all([
      admin
        .from("kb_document_requirements")
        .select(
          "id, name, description, collection_method, is_required, due_at, category_id, period_id, attendance_session_id, created_at"
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      canSeeAllSubmissions
        ? admin
            .from("kb_submissions")
            .select("id, requirement_id, teacher_profile_id, status, current_version_no, submitted_at, updated_at, created_at")
            .order("updated_at", { ascending: false })
        : admin
            .from("kb_submissions")
            .select("id, requirement_id, teacher_profile_id, status, current_version_no, submitted_at, updated_at, created_at")
            .eq("teacher_profile_id", profile.id)
            .order("updated_at", { ascending: false }),
      canSeeAllSubmissions
        ? admin
            .from("kb_profiles")
            .select("id, full_name, login_identifier, role, teacher_type, teaching_grade, teaching_subject, community_position")
            .eq("role", "guru")
            .eq("is_active", true)
            .order("full_name", { ascending: true })
        : admin
            .from("kb_profiles")
            .select("id, full_name, login_identifier, role, teacher_type, teaching_grade, teaching_subject, community_position")
            .eq("id", profile.id)
            .eq("role", "guru")
            .eq("is_active", true),
    ]);

  if (requirementError || submissionError) {
    return {
      error: "Data administrasi belum dapat dimuat.",
      requirements: [],
      participants: [],
      submissions: [],
    };
  }

  const submissionRows = submissions ?? [];
  const ids = submissionRows.map((submission) => submission.id);
  const participantList = participants ?? [];
  const teacherMap = new Map(participantList.map((p) => [p.id, p]));
  const missingTeacherIds = [
    ...new Set(
      submissionRows
        .map((submission) => submission.teacher_profile_id)
        .filter((id): id is string => Boolean(id) && !teacherMap.has(id))
    ),
  ];
  const linkedSessionIds = [
    ...new Set((requirements ?? []).map((requirement) => requirement.attendance_session_id).filter(Boolean)),
  ] as string[];

  const [{ data: versions }, { data: reviews }, { data: extraTeachers }, linkedSessionMap] = await Promise.all([
    ids.length
      ? admin
          .from("kb_submission_versions")
          .select("id, submission_id, version_no, collection_method, original_name, mime_type, file_size, external_url, created_at")
          .in("submission_id", ids)
          .order("version_no", { ascending: false })
      : Promise.resolve({ data: [] }),
    ids.length
      ? admin
          .from("kb_reviews")
          .select("id, submission_id, reviewer_profile_id, reviewer_role, status, notes, reviewed_at, updated_at")
          .in("submission_id", ids)
          .order("reviewed_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    missingTeacherIds.length
      ? admin
          .from("kb_profiles")
          .select("id, full_name, login_identifier, role, teacher_type, teaching_grade, teaching_subject, community_position")
          .in("id", missingTeacherIds)
      : Promise.resolve({ data: [] }),
    getLinkedSessionMap(admin, linkedSessionIds),
  ]);

  for (const teacher of extraTeachers ?? []) teacherMap.set(teacher.id, teacher);

  const reviewerMap = new Map<string, { id: string; full_name: string; role: string }>();
  for (const p of teacherMap.values()) reviewerMap.set(p.id, { id: p.id, full_name: p.full_name, role: p.role });

  const missingReviewerIds = [
    ...new Set(
      (reviews ?? [])
        .map((r) => r.reviewer_profile_id)
        .filter((id): id is string => Boolean(id) && !reviewerMap.has(id))
    ),
  ];

  if (missingReviewerIds.length) {
    const { data: reviewerProfiles } = await admin
      .from("kb_profiles")
      .select("id, full_name, role")
      .in("id", missingReviewerIds);
    for (const rp of reviewerProfiles ?? []) reviewerMap.set(rp.id, rp);
  }

  const latestVersions = new Map<string, NonNullable<typeof versions>[number]>();
  for (const version of versions ?? []) {
    if (!latestVersions.has(version.submission_id)) {
      latestVersions.set(version.submission_id, version);
    }
  }

  const reviewBySubmission = new Map<string, WorkspaceSubmissionReview>();
  const reviewsBySubmission = new Map<string, WorkspaceSubmissionReview[]>();

  for (const review of reviews ?? []) {
    const enrichedReview: WorkspaceSubmissionReview = {
      ...review,
      notes: review.notes ?? "",
      reviewed_at: review.reviewed_at ?? "",
      reviewer_name:
        reviewerMap.get(review.reviewer_profile_id)?.full_name ??
        (review.reviewer_role === "kepala_sekolah" ? "Kepala Sekolah" : "Pengawas Dabin"),
    };
    const list = reviewsBySubmission.get(review.submission_id) ?? [];
    list.push(enrichedReview);
    reviewsBySubmission.set(review.submission_id, list);

    if (review.reviewer_role === "kepala_sekolah" && !reviewBySubmission.has(review.submission_id)) {
      reviewBySubmission.set(review.submission_id, enrichedReview);
    }
  }

  const requirementRows: WorkspaceRequirement[] = (requirements ?? []).map((requirement) => {
    const session = requirement.attendance_session_id ? linkedSessionMap.get(requirement.attendance_session_id) : null;
    const method = requirement.collection_method;
    return {
      ...requirement,
      description: requirement.description ?? "",
      collection_method: method === "link" || method === "both" ? method : "file",
      meeting_number: session?.meeting_number ?? null,
      material_title: session?.material_title ?? null,
      event_date: session?.event_date ?? null,
    };
  });

  const enrichedSubmissions: WorkspaceSubmissionItem[] = submissionRows.map((submission) => {
    const latestReview = reviewBySubmission.get(submission.id) ?? null;
    const teacherId = submission.teacher_profile_id ? String(submission.teacher_profile_id) : "";

    let effectiveStatus = submission.status;
    if (latestReview) {
      const reviewedAt = typeof latestReview.reviewed_at === "string" ? latestReview.reviewed_at : null;
      const isRevisionSubmittedAfterReview = Boolean(
        submission.submitted_at &&
          reviewedAt &&
          new Date(submission.submitted_at).getTime() > new Date(reviewedAt).getTime()
      );

      if (isRevisionSubmittedAfterReview) {
        effectiveStatus = "menunggu_verifikasi_ulang";
      } else {
        effectiveStatus = String(latestReview.status ?? submission.status);
      }
    } else if (submission.current_version_no > 1) {
      effectiveStatus = "menunggu_verifikasi_ulang";
    } else if (!effectiveStatus || effectiveStatus === "belum_diunggah") {
      effectiveStatus = "menunggu_pemeriksaan";
    }

    return {
      ...submission,
      status: effectiveStatus,
      raw_status: submission.status,
      latest_version: latestVersions.get(submission.id) ?? null,
      reviews: reviewsBySubmission.get(submission.id) ?? [],
      latest_review: latestReview,
      teacher: teacherMap.get(teacherId) ?? null,
    };
  });

  return {
    error: null,
    requirements: requirementRows,
    participants: participantList,
    submissions: enrichedSubmissions,
  };
}

