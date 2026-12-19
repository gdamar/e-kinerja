# API Contract Test Cases

Test cases for every operation in [`openapi.yaml`](./openapi.yaml). These are acceptance/integration-test specifications for the planned NestJS API; no NestJS service exists yet. Seed the fixtures below in an isolated test database, mock email delivery and Supabase Storage, and assert both the HTTP status and response body. Unspecified fields may be asserted against their OpenAPI schema.

## Shared response fixtures

Use stable UUID-shaped IDs in test setup:

```json
{
  "PETUGAS": {
    "id": "11111111-1111-4111-8111-111111111111",
    "id_phl": "PHL-001",
    "nama_phl": "Ayu Contoh",
    "jenis_kelamin": "P",
    "nik": "1234567890123456",
    "alamat": "Jl. Contoh 1",
    "no_telp": "081234567890",
    "email": "ayu@example.test",
    "role_id": 1,
    "status_aktif": true,
    "role": { "id": 1, "nama_role": "petugas", "role_code": "petugas" }
  },
  "CURRENT_USER": {
    "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "email": "ayu@example.test",
    "profile": "PETUGAS"
  },
  "AUTH_SESSION": {
    "accessToken": "<signed-access-jwt>",
    "expiresIn": 900,
    "user": "CURRENT_USER"
  },
  "ACCOUNT": {
    "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "email": "ayu@example.test",
    "banned": false,
    "profile": "PETUGAS"
  },
  "TASK": {
    "id": "22222222-2222-4222-8222-222222222222",
    "id_petugas": "11111111-1111-4111-8111-111111111111",
    "judul_tugas": "Perbaikan saluran",
    "alamat": "Jl. Contoh 1",
    "latitude": -6.2,
    "longitude": 106.8,
    "tanggal_tugas": "2026-12-17",
    "status_tugas": "Proses",
    "individual_status": "Proses",
    "kode": "2",
    "sumber_informasi": "Aduan warga",
    "kondisi_lapangan_url": null,
    "created_at": "2026-12-17T01:00:00.000Z",
    "petugas": { "id": "11111111-1111-4111-8111-111111111111", "nama_phl": "Ayu Contoh" }
  },
  "TASK_DETAIL": {
    "task": "TASK fields at the top level",
    "junctionPetugas": ["11111111-1111-4111-8111-111111111111"],
    "allPetugas": [{ "id": "11111111-1111-4111-8111-111111111111", "nama_phl": "Ayu Contoh", "status_tugas": "Proses" }],
    "logs": [{
      "id": "33333333-3333-4333-8333-333333333333",
      "id_tugas": "22222222-2222-4222-8222-222222222222",
      "id_petugas": "11111111-1111-4111-8111-111111111111",
      "tahapan": "Dalam pengerjaan",
      "latitude": -6.2,
      "longitude": 106.8,
      "deskripsi": "Pekerjaan sedang berlangsung",
      "url_foto": ["https://storage.example.test/tugas-foto/log.jpg"],
      "created_at": "2026-12-17T02:00:00.000Z",
      "petugas": { "id": "11111111-1111-4111-8111-111111111111", "nama_phl": "Ayu Contoh" }
    }]
  },
  "TASK_LOG": "The single log object shown in TASK_DETAIL.logs[0]",
  "LEAVE": {
    "id": "44444444-4444-4444-8444-444444444444",
    "id_petugas": "11111111-1111-4111-8111-111111111111",
    "jenis_cuti": "Tahunan",
    "tgl_mulai": "2026-12-21",
    "tgl_selesai": "2026-12-22",
    "alasan": "Keperluan keluarga",
    "lampiran_url": null,
    "status_approval": "Menunggu",
    "approved_by": null,
    "catatan_operator": null,
    "created_at": "2026-12-17T01:00:00.000Z",
    "updated_at": "2026-12-17T01:00:00.000Z",
    "petugas": "PETUGAS"
  },
  "REVIEW": {
    "id": "55555555-5555-4555-8555-555555555555",
    "id_petugas": "11111111-1111-4111-8111-111111111111",
    "id_operator": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    "periode_bulan": 12,
    "periode_tahun": 2026,
    "skor_displin_kehadiran": 80,
    "skor_tanggung_jawab": 85,
    "skor_kepatuhan": 90,
    "total_nilai": 85,
    "catatan": "Kinerja baik",
    "created_at": "2026-12-17T01:00:00.000Z",
    "petugas": { "id": "11111111-1111-4111-8111-111111111111", "nama_phl": "Ayu Contoh", "nik": "1234567890123456" }
  },
  "APPEAL": {
    "id": "66666666-6666-4666-8666-666666666666",
    "id_penilaian": "55555555-5555-4555-8555-555555555555",
    "catatan_petugas": "Saya mengajukan peninjauan terhadap skor tugas ini.",
    "catatan_operator": null,
    "lampiran_url": null,
    "status": "Menunggu",
    "created_at": "2026-12-17T01:00:00.000Z",
    "reviewed_at": null,
    "penilaian": "REVIEW"
  },
  "REPORT": {
    "id": "77777777-7777-4777-8777-777777777777",
    "jenis_laporan": "harian",
    "kelurahan": "Kelurahan Contoh",
    "tanggal_laporan": "2026-12-17",
    "periode_akhir": null,
    "status": "menunggu",
    "id_operator": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    "id_kepala_seksi": null,
    "approved_at": null,
    "created_at": "2026-12-17T03:00:00.000Z",
    "operator": { "id": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "nama_phl": "Operator Contoh", "ttd_url": null },
    "kepala_seksi": null,
    "items": [{
      "id": "88888888-8888-4888-8888-888888888888",
      "id_laporan": "77777777-7777-4777-8777-777777777777",
      "id_tugas": "22222222-2222-4222-8222-222222222222",
      "id_tugas_log": "33333333-3333-4333-8333-333333333333",
      "nomor_urut": 1,
      "foto_proses_url": ["https://storage.example.test/tugas-foto/log.jpg"],
      "keterangan": "Pekerjaan sedang berlangsung",
      "created_at": "2026-12-17T03:00:00.000Z"
    }]
  },
  "REPORT_SUMMARY": "REPORT header and signer fields, without items; include laporan_item:[{count:1}]"
}
```

In the fixtures above, quoted references such as `"PETUGAS"` mean the referenced JSON object is expanded in the actual HTTP response; they are labels for compactness in this document, not literal string values. For `TASK_DETAIL`, expand all task fields from `TASK` at the response root.

## Standard error response examples

Every listed error response uses this JSON structure; assert `details` for validation failures and assert that no password, token, storage key, or stack trace is returned.

| HTTP | Example body |
|---|---|
| 400 | `{"error":{"code":"VALIDATION_ERROR","message":"Request validation failed","details":[{"field":"email","message":"Email tidak valid"}]}}` |
| 401 | `{"error":{"code":"UNAUTHORIZED","message":"Kredensial tidak valid atau sesi kedaluwarsa"}}` |
| 403 | `{"error":{"code":"FORBIDDEN","message":"Akses tidak diizinkan"}}` |
| 404 | `{"error":{"code":"NOT_FOUND","message":"Data tidak ditemukan"}}` |
| 409 | `{"error":{"code":"CONFLICT","message":"Operasi bertentangan dengan status atau data yang sudah ada"}}` |
| 500 | `{"error":{"code":"INTERNAL_ERROR","message":"Terjadi kesalahan internal"}}` |

Unexpected dependency failures must return HTTP 500 with the generic `INTERNAL_ERROR` body, without implementation details. This is cross-cutting; each route's documented 4xx cases below remain independently required.

## Per-operation tests

For each row, the success and error cases are separate tests. The response schema named in the success column refers to the corresponding component in `openapi.yaml`.

| # | Operation | Success test: request → expected response | Error test: request/fault → expected response |
|---:|---|---|---|
| 1 | `POST /auth/sign-in` | Valid credentials → `200 AuthSession` (`AUTH_SESSION`) and `Set-Cookie` refresh token. | Invalid credentials → `401 UNAUTHORIZED`; no token or cookie issued. |
| 2 | `POST /auth/refresh` | Valid refresh cookie → `200 AuthSession` with new access token and rotated `Set-Cookie`; old refresh token is unusable. | Missing/expired/reused refresh cookie → `401 UNAUTHORIZED`; no token issued. |
| 3 | `POST /auth/sign-out` | Valid Bearer token → `204`, empty body, refresh cookie cleared. | Missing/invalid Bearer token → `401 UNAUTHORIZED`. |
| 4 | `GET /auth/me` | Valid token → `200 CurrentUser` (`CURRENT_USER`) with linked profile and role. | Missing/expired token → `401 UNAUTHORIZED`. |
| 5 | `POST /auth/password/forgot` | Known email → `202 {"message":"Jika email terdaftar, link pemulihan akan dikirim."}`; assert SMTP mock receives a Handlebars-rendered message with a reset URL, escaped dynamic values, and no raw token in logs. Unknown email returns the exact same `202` body and sends no email. | Malformed email → `400 VALIDATION_ERROR`. If SMTP is unavailable, still return the same generic `202` to avoid email enumeration; assert a retryable delivery/outbox record and safe operational log are produced, with no reset token or credential leaked. |
| 6 | `POST /auth/password/reset` | Valid one-time token from the rendered email link and matching passwords → `204`, empty body; token becomes unusable. | Missing token/password mismatch → `400 VALIDATION_ERROR`; expired/used token → `401 UNAUTHORIZED`. |
| 7 | `PATCH /auth/password` | Correct current password and matching new password → `204`, empty body. | Wrong current password → `401 UNAUTHORIZED`; invalid/mismatched new password → `400 VALIDATION_ERROR`. |
| 8 | `GET /dashboard/stats` | Authenticated Operator and `tanggal=2026-12-17` → `200 DashboardStats`, e.g. `{"tugasAktif":2,"selesaiHariIni":3,"totalTugas":6,"menunggu":1}`. | Missing/expired token → `401 UNAUTHORIZED`. |
| 9 | `GET /roles` | Authenticated staff → `200 Role[]`, including `{ "id":1,"nama_role":"petugas","role_code":"petugas" }`. | Missing/expired token → `401 UNAUTHORIZED`. |
| 10 | `GET /petugas` | Authorized staff with filters → `200 Petugas[]` (`[PETUGAS]`); soft-deleted profiles excluded. | Petugas role → `403 FORBIDDEN`. |
| 11 | `POST /petugas` | Valid unique payload → `201 Petugas` (`PETUGAS` shape with new ID). | Duplicate NIK/email → `409 CONFLICT`; malformed fields → `400 VALIDATION_ERROR`. |
| 12 | `GET /petugas/{petugasId}` | Existing active profile → `200 Petugas` (`PETUGAS`). | Unknown or soft-deleted ID → `404 NOT_FOUND`. |
| 13 | `PATCH /petugas/{petugasId}` | Valid partial update → `200 Petugas` with changed fields and unchanged omitted fields. | Duplicate NIK/email → `409 CONFLICT`; invalid fields → `400 VALIDATION_ERROR`. |
| 14 | `DELETE /petugas/{petugasId}` | Existing profile → `204`, empty body; profile soft-deleted and linked account disabled. | Unknown/already deleted profile → `404 NOT_FOUND`. |
| 15 | `PUT /petugas/{petugasId}/signature` | Owner uploads allowed image → `200 {"id":"11111111-1111-4111-8111-111111111111","ttd_url":"https://storage.example.test/tanda-tangan/signature.png"}`. | Unsupported/oversized file → `400 VALIDATION_ERROR`; another user's profile → `403 FORBIDDEN`. |
| 16 | `GET /admin/accounts` | Operator filters by role/status → `200 {"users":[ACCOUNT]}`. | Petugas role → `403 FORBIDDEN`. |
| 17 | `POST /admin/accounts` | Valid linked profile and credentials → `201 {"user":{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","email":"ayu@example.test","banned":false}}`; never return password. | Existing account/email link → `409 CONFLICT`; invalid payload → `400 VALIDATION_ERROR`. |
| 18 | `PATCH /admin/accounts/{userId}` | Update email or banned status → `200 {"user":{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","email":"ayu.baru@example.test","banned":false}}`. | Unknown account → `404 NOT_FOUND`; invalid email → `400 VALIDATION_ERROR`. |
| 19 | `DELETE /admin/accounts/{userId}` | Existing account → `204`, empty body. | Unknown account → `404 NOT_FOUND`. |
| 20 | `POST /admin/accounts/{userId}/password-reset` | Operator sets valid new password → `204`, empty body; response/log contains no password. | Unknown account → `404 NOT_FOUND`; invalid password → `400 VALIDATION_ERROR`. |
| 21 | `GET /tasks` | Petugas → `200 TaskSummary[]` containing all primary and junction assignments; staff filters honored. | Missing/expired token → `401 UNAUTHORIZED`. |
| 22 | `POST /tasks` | Kepala Sesi submits valid multipart task and assignments → `201 {"id":"22222222-2222-4222-8222-222222222222"}`; task and assignment rows committed together. | Non-Kepala role → `403 FORBIDDEN`; no assignees/invalid task fields → `400 VALIDATION_ERROR`. |
| 23 | `GET /tasks/{taskId}` | Assigned Petugas or staff → `200 TaskDetail` (`TASK_DETAIL`), including `junctionPetugas`, `allPetugas`, and newest-first logs. | Missing task or Petugas not assigned → `404 NOT_FOUND`. |
| 24 | `PATCH /tasks/{taskId}` | Kepala Sesi updates task and full assignment set → `200 {"id":"22222222-2222-4222-8222-222222222222"}`. | Unknown/deleted task → `404 NOT_FOUND`; invalid payload → `400 VALIDATION_ERROR`. |
| 25 | `DELETE /tasks/{taskId}` | Kepala Sesi deletes active task → `204`, empty body; subsequent active-list query omits it. | Unknown/deleted task → `404 NOT_FOUND`. |
| 26 | `POST /tasks/{taskId}/logs` | Assigned Petugas submits today's task stage, GPS and photo → `201 TaskLog` (`TASK_LOG`); log and progress statuses committed together. | Task is not scheduled today → `409 CONFLICT`; missing/invalid photo or coordinates → `400 VALIDATION_ERROR`. |
| 27 | `GET /leaves` | Petugas receives own requests; staff receives all, filtered and newest-first → `200 Leave[]` (`[LEAVE]`). | Missing/expired token → `401 UNAUTHORIZED`. |
| 28 | `POST /leaves` | Petugas submits valid multipart request → `201 Leave` (`LEAVE`) with `status_approval:"Menunggu"` and caller-derived `id_petugas`. | Annual quota exceeded → `409 CONFLICT`; invalid date range/file → `400 VALIDATION_ERROR`. |
| 29 | `GET /leaves/quota` | Petugas requests current year → `200 {"used":2,"remaining":10,"total":12}`. | Non-Petugas role → `403 FORBIDDEN`. |
| 30 | `GET /leaves/{leaveId}` | Owner or authorized staff → `200 Leave` (`LEAVE`) with petugas relation. | Unknown or invisible request → `404 NOT_FOUND`. |
| 31 | `PATCH /leaves/{leaveId}/decision` | Operator approves with optional note → `200 Leave`, status `Disetujui`, caller ID in `approved_by`. | Non-Operator → `403 FORBIDDEN`; missing rejection note → `400 VALIDATION_ERROR`; already decided → `409 CONFLICT`. |
| 32 | `GET /performance-reviews` | Petugas sees own reviews; staff filters apply → `200 PerformanceReview[]` (`[REVIEW]`) ordered by year/month descending. | Missing/expired token → `401 UNAUTHORIZED`. |
| 33 | `POST /performance-reviews` | Operator submits valid scores → `201 PerformanceReview` (`REVIEW`); `total_nilai` is generated by DB. | Duplicate period → `409 CONFLICT`; score outside 0–100 → `400 VALIDATION_ERROR`. |
| 34 | `PATCH /performance-reviews/{reviewId}` | Operator updates scores/notes → `200 PerformanceReview` with recomputed `total_nilai`. | Unknown review → `404 NOT_FOUND`; invalid score → `400 VALIDATION_ERROR`. |
| 35 | `GET /performance-reviews/{reviewId}/appeals` | Owner or staff requests history → `200 Appeal[]`, newest first (e.g. `[APPEAL]` or `[]`). | Unknown/invisible review → `404 NOT_FOUND`. |
| 36 | `POST /performance-reviews/{reviewId}/appeals` | Review owner submits valid note and optional file → `201 Appeal` (`APPEAL`) with status `Menunggu`. | Pending appeal already exists → `409 CONFLICT`; note too short/file invalid → `400 VALIDATION_ERROR`. |
| 37 | `GET /appeals` | Operator/Kepala Sesi filter by status → `200 Appeal[]` with review and petugas relations (e.g. `[APPEAL]`). | Petugas role → `403 FORBIDDEN`. |
| 38 | `POST /appeals/{appealId}/approve` | Operator submits valid revised scores and note → `200 Appeal` with status `Disetujui`; linked review scores and generated total are updated atomically. | Already reviewed appeal → `409 CONFLICT`; invalid score/note → `400 VALIDATION_ERROR`. |
| 39 | `POST /appeals/{appealId}/reject` | Operator submits rejection note → `200 Appeal` with status `Ditolak` and `catatan_operator`. | Already reviewed appeal → `409 CONFLICT`; note shorter than 5 chars → `400 VALIDATION_ERROR`. |
| 40 | `GET /reports` | Authorized staff filters by type/status → `200 ReportSummary[]` (`[REPORT_SUMMARY]`) newest-first with item count and signer summaries. | Petugas role → `403 FORBIDDEN`. |
| 41 | `POST /reports` | Operator submits valid header/items → `201 Report` (`REPORT`); operator identity is taken from token and all records commit atomically. | Duplicate task item or invalid report fields → `409 CONFLICT` / `400 VALIDATION_ERROR`. |
| 42 | `GET /reports/task-candidates` | Valid daily/trimester filters → `200 TaskCandidate[]`, ordered by task date with assignments and descending logs. | Missing date/range or invalid range → `400 VALIDATION_ERROR`. |
| 43 | `GET /reports/template-config` | Existing config → `200 ReportTemplateConfig`; no config → `200 null`. | Missing/expired token → `401 UNAUTHORIZED`. |
| 44 | `PUT /reports/template-config` | Kepala Sesi saves config → `200 ReportTemplateConfig` with caller-derived `updated_by`. | Operator/Petugas role → `403 FORBIDDEN`; invalid fields → `400 VALIDATION_ERROR`. |
| 45 | `GET /reports/{reportId}` | Authorized staff reads report → `200 Report` (`REPORT`) with items ordered by `nomor_urut`, task, and signer details. | Unknown/deleted/invisible report → `404 NOT_FOUND`. |
| 46 | `PATCH /reports/{reportId}` | Operator replaces pending report and items → `200 Report` with updated items, committed atomically. | Approved/non-editable report → `409 CONFLICT`; invalid item references → `400 VALIDATION_ERROR`. |
| 47 | `DELETE /reports/{reportId}` | Operator soft-deletes pending report → `204`, empty body; subsequent list omits it. | Report is not pending → `409 CONFLICT`; unknown/deleted report → `404 NOT_FOUND`. |
| 48 | `POST /reports/{reportId}/approve` | Kepala Sesi approves pending report → `200 Report` with `status:"disetujui"`, caller ID in `id_kepala_seksi`, and `approved_at`. | Unknown report → `404 NOT_FOUND`; already approved → `409 CONFLICT`; wrong role → `403 FORBIDDEN`. |
| 49 | `GET /reports/{reportId}/pdf` | Authorized staff requests `?disposition=inline` (or `attachment`) → `200 application/pdf`, body begins with `%PDF-`, `Content-Disposition` contains the selected disposition and safe filename, and response is private/no shared cache. Test both daily and trimester reports, with and without available photos/signatures; unavailable images render the documented placeholder instead of failing. | Invalid disposition → `400 VALIDATION_ERROR`; missing/inaccessible report → `404 NOT_FOUND`; authenticated user without report access → `403 FORBIDDEN`; renderer/required storage dependency failure → generic `500 INTERNAL_ERROR` without stack, storage URL credentials, or signed tokens. |

## Cross-cutting assertions

- For every protected endpoint, repeat the error case with no/expired Bearer token and expect `401` with the standard error body.
- For role-restricted endpoints, test a valid token with the wrong role and expect `403`; authorization must not depend on frontend route guards.
- Validation errors return `400` and field-specific `details`; no raw Prisma, Postgres, Supabase, or stack-trace errors escape.
- A `204` response has no JSON body. Upload tests assert only the storage URL/path is returned, never storage credentials.
- Transaction tests inject a failure at each write stage and verify no partial task/assignment, report/item, task-log/progress, or appeal/review update remains.
- SMTP integration tests use a local mock SMTP server to verify TLS/transport configuration, Handlebars HTML/text rendering, safe escaping of recipient/name/URL values, generic response behavior for known and unknown emails, and retry handling on temporary/permanent delivery failures.
- Password-reset tests follow the emailed link through `POST /auth/password/reset`, verify a successful token is one-time/expiring, and verify SMTP credentials, reset token, and full reset URL never appear in HTTP error bodies or application logs.
- PDF integration tests mock Supabase Storage fetches and assert render behavior for image timeouts/unsupported image content, response headers, access control, and bounded image/renderer failures.
- Zod unit tests assert `resetPasswordRequestSchema` rejects a missing token or mismatched passwords; `pdfDispositionSchema` defaults an omitted value to `inline` and rejects values outside `inline|attachment`; `smtpConfigSchema` rejects missing host/invalid port/from/reset URL and requires SMTP username/password together when either is configured.
