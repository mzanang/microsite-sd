-- Non-destructive performance indexes for Komunitas Belajar queries.
-- Safe to apply multiple times via CREATE INDEX IF NOT EXISTS.

create index if not exists kb_profiles_auth_active_idx
  on public.kb_profiles (auth_user_id, is_active);

create index if not exists kb_profiles_role_active_public_idx
  on public.kb_profiles (role, is_active, is_public);

create index if not exists kb_community_entries_menu_pub_order_idx
  on public.kb_community_entries (menu_key, is_published, is_pinned desc, created_at desc);

create index if not exists kb_community_entries_session_idx
  on public.kb_community_entries (session_id)
  where session_id is not null;

create index if not exists kb_forum_replies_entry_created_idx
  on public.kb_forum_replies (entry_id, created_at asc);

create index if not exists kb_document_requirements_active_sort_idx
  on public.kb_document_requirements (is_active, sort_order asc);

create index if not exists kb_submissions_teacher_updated_idx
  on public.kb_submissions (teacher_profile_id, updated_at desc);

create index if not exists kb_submissions_req_status_idx
  on public.kb_submissions (requirement_id, status);

create index if not exists kb_submission_versions_sub_ver_idx
  on public.kb_submission_versions (submission_id, version_no desc);

create index if not exists kb_reviews_sub_role_reviewed_idx
  on public.kb_reviews (submission_id, reviewer_role, reviewed_at desc);

create index if not exists kb_attendance_sessions_event_created_idx
  on public.kb_attendance_sessions (event_date desc, created_at desc);

create index if not exists kb_attendance_sessions_active_window_idx
  on public.kb_attendance_sessions (active_from, active_until);

create index if not exists kb_attendance_records_session_profile_idx
  on public.kb_attendance_records (session_id, profile_id);

create index if not exists kb_attendance_records_profile_idx
  on public.kb_attendance_records (profile_id);

create index if not exists kb_notifications_recipient_avail_created_idx
  on public.kb_notifications (recipient_profile_id, available_at, created_at desc);

create index if not exists kb_notifications_recipient_unread_idx
  on public.kb_notifications (recipient_profile_id, available_at)
  where read_at is null;

create index if not exists kb_menu_permissions_role_active_idx
  on public.kb_menu_permissions (role_key, is_active);

