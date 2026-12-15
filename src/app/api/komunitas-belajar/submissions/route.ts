import { NextResponse } from "next/server";
import { getCurrentKbProfile, createKbAdminClient } from "@/lib/kb/auth";
import { notifyReviewersAboutSubmission } from "@/lib/kb/notifications";
import { getSubmissionsWorkspaceData } from "@/lib/kb/workspace-data";

const maxFileSize = 100 * 1024 * 1024;
const mimeExtensions: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export async function GET(request: Request) {
  const profile = await getCurrentKbProfile();
  if (!profile) return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 401 });
  const admin = createKbAdminClient();
  const scope = new URL(request.url).searchParams.get("scope");
  const result = await getSubmissionsWorkspaceData(admin, profile, scope);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 503 });
  }
  return NextResponse.json({
    requirements: result.requirements,
    participants: result.participants,
    submissions: result.submissions,
  });
}

export async function POST(request: Request) {
  const profile = await getCurrentKbProfile();
  if (!profile) return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 401 });
  if (profile.role !== "guru") {
    return NextResponse.json({ error: "Hanya guru yang dapat mengumpulkan tugas miliknya sendiri." }, { status: 403 });
  }

  const form = await request.formData();
  const requirementId = String(form.get("requirement_id") ?? "");
  const method = String(form.get("collection_method") ?? "");

  if (!requirementId || !["file", "link"].includes(method)) {
    return NextResponse.json({ error: "Persyaratan dan metode pengumpulan wajib dipilih." }, { status: 400 });
  }

  const admin = createKbAdminClient();
  const { data: requirement, error: requirementError } = await admin
    .from("kb_document_requirements")
    .select("id, name, collection_method, max_file_size_bytes, allowed_mime_types, allowed_link_domains, is_active")
    .eq("id", requirementId)
    .eq("is_active", true)
    .maybeSingle();

  if (requirementError || !requirement) {
    return NextResponse.json({ error: "Persyaratan tugas tidak ditemukan atau sudah tidak aktif." }, { status: 404 });
  }

  if (requirement.collection_method !== "both" && requirement.collection_method !== method) {
    return NextResponse.json({ error: "Metode pengumpulan ini tidak diizinkan untuk tugas ini." }, { status: 400 });
  }

  const { data: existing } = await admin
    .from("kb_submissions")
    .select("id, current_version_no, status")
    .eq("requirement_id", requirementId)
    .eq("teacher_profile_id", profile.id)
    .maybeSingle();

  if (existing?.status === "lengkap") {
    return NextResponse.json({ error: "Tugas sudah dinyatakan lengkap oleh Kepala Sekolah dan terkunci dari perubahan." }, { status: 409 });
  }

  let storagePath: string | null = null;
  let versionData: Record<string, unknown>;

  if (method === "file") {
    const file = form.get("file");
    if (!(file instanceof File) || file.size <= 0) {
      return NextResponse.json({ error: "Pilih file dokumen terlebih dahulu." }, { status: 400 });
    }
    if (file.size > Math.min(Number(requirement.max_file_size_bytes ?? maxFileSize), maxFileSize)) {
      return NextResponse.json({ error: "Ukuran file melebihi batas yang diizinkan." }, { status: 400 });
    }

    const allowedMimes = Array.isArray(requirement.allowed_mime_types) && requirement.allowed_mime_types.length
      ? requirement.allowed_mime_types
      : Object.keys(mimeExtensions);

    if (!allowedMimes.includes(file.type) || !mimeExtensions[file.type]) {
      return NextResponse.json({ error: "Format file tidak diizinkan. Gunakan PDF, DOCX, XLSX, JPG, atau PNG." }, { status: 400 });
    }

    storagePath = `submissions/${profile.id}/${requirementId}/${crypto.randomUUID()}.${mimeExtensions[file.type]}`;
    const upload = await admin.storage
      .from("kb-administrasi")
      .upload(storagePath, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: false });

    if (upload.error) {
      return NextResponse.json({ error: "File dokumen gagal diunggah ke storage." }, { status: 500 });
    }

    versionData = {
      collection_method: "file",
      storage_path: storagePath,
      original_name: file.name.slice(0, 180),
      mime_type: file.type,
      file_size: file.size,
      external_url: null,
    };
  } else {
    let externalUrl = String(form.get("external_url") ?? "").trim();
    if (!externalUrl) {
      return NextResponse.json({ error: "Link dokumen wajib diisi." }, { status: 400 });
    }

    if (!externalUrl.startsWith("http://") && !externalUrl.startsWith("https://")) {
      externalUrl = `https://${externalUrl}`;
    }

    try {
      const parsedUrl = new URL(externalUrl);
      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        throw new Error();
      }
      if (!parsedUrl.hostname || !parsedUrl.hostname.includes(".")) {
        throw new Error();
      }
    } catch {
      return NextResponse.json({ error: "Link dokumen tidak valid. Pastikan format URL benar (contoh: https://...)." }, { status: 400 });
    }

    versionData = {
      collection_method: "link",
      storage_path: null,
      original_name: null,
      mime_type: null,
      file_size: null,
      external_url: externalUrl,
    };
  }

  const now = new Date().toISOString();
  const isRevision = Boolean(existing);
  const versionNo = Number(existing?.current_version_no ?? 0) + 1;
  const newStatus = isRevision ? "menunggu_verifikasi_ulang" : "menunggu_pemeriksaan";

  const { data: submission, error: submissionError } = existing
    ? await admin
        .from("kb_submissions")
        .update({
          status: newStatus,
          current_version_no: versionNo,
          submitted_at: now,
          updated_at: now,
        })
        .eq("id", existing.id)
        .select("id, requirement_id, status, current_version_no, submitted_at, updated_at")
        .single()
    : await admin
        .from("kb_submissions")
        .insert({
          requirement_id: requirementId,
          teacher_profile_id: profile.id,
          status: newStatus,
          current_version_no: versionNo,
          submitted_at: now,
          updated_at: now,
        })
        .select("id, requirement_id, status, current_version_no, submitted_at, updated_at")
        .single();

  if (submissionError || !submission) {
    if (storagePath) await admin.storage.from("kb-administrasi").remove([storagePath]);
    return NextResponse.json({ error: "Pengumpulan tugas gagal disimpan ke database." }, { status: 500 });
  }

  const { error: versionError } = await admin
    .from("kb_submission_versions")
    .insert({
      submission_id: submission.id,
      version_no: versionNo,
      submitted_by: profile.id,
      ...versionData,
    });

  if (versionError) {
    if (storagePath) await admin.storage.from("kb-administrasi").remove([storagePath]);
    return NextResponse.json({ error: "Versi dokumen pengumpulan gagal disimpan." }, { status: 500 });
  }

  // NOTE: We DO NOT delete previous kb_reviews rows! This preserves revision history.
  // Instead, the new submission timestamp and versionNo indicate that a revision is waiting for KS re-check.

  await notifyReviewersAboutSubmission(admin, {
    id: submission.id,
    taskName: requirement.name,
    teacherName: profile.full_name,
    versionNo,
  });

  return NextResponse.json({ ok: true, submission }, { status: 201 });
}

export async function DELETE(request: Request) {
  const profile = await getCurrentKbProfile();
  if (!profile) return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 401 });
  if (profile.role !== "guru") {
    return NextResponse.json({ error: "Hanya guru yang dapat membatalkan pengumpulan miliknya." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { submission_id?: unknown } | null;
  if (!body || typeof body.submission_id !== "string") {
    return NextResponse.json({ error: "Pengumpulan tugas tidak valid." }, { status: 400 });
  }

  const admin = createKbAdminClient();
  const { data: submission } = await admin
    .from("kb_submissions")
    .select("id, teacher_profile_id, status")
    .eq("id", body.submission_id)
    .maybeSingle();

  if (!submission || submission.teacher_profile_id !== profile.id) {
    return NextResponse.json({ error: "Pengumpulan tidak ditemukan." }, { status: 404 });
  }

  if (submission.status === "lengkap") {
    return NextResponse.json({ error: "Tugas sudah diverifikasi Lengkap oleh Kepala Sekolah dan tidak dapat dibatalkan." }, { status: 409 });
  }

  const { data: versions } = await admin
    .from("kb_submission_versions")
    .select("storage_path")
    .eq("submission_id", submission.id);

  const paths = (versions ?? []).map((version) => version.storage_path).filter((path): path is string => Boolean(path));

  const { error } = await admin
    .from("kb_submissions")
    .delete()
    .eq("id", submission.id)
    .eq("teacher_profile_id", profile.id);

  if (error) return NextResponse.json({ error: "Pengumpulan gagal dibatalkan." }, { status: 503 });

  if (paths.length) await admin.storage.from("kb-administrasi").remove(paths);
  return NextResponse.json({ ok: true });
}
