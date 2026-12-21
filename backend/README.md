# LineCut Backend

REST API LineCut Barbershop — Next.js App Router, TypeScript, Drizzle ORM, PostgreSQL (Neon).

## Stack

- Next.js 16 (Route Handlers, tanpa UI)
- TypeScript
- Drizzle ORM + drizzle-kit
- `@neondatabase/serverless` (transaksi memakai `neon-serverless` + WebSocket Pool)
- Zod untuk validasi
- bcryptjs untuk hash password
- JWT `jose` di cookie HttpOnly
- `web-push` (VAPID) untuk Web Push
- `nodemailer` untuk email reset password via SMTP

## Setup

Install dependency dari **root repo** (npm workspaces), lalu masuk ke backend:

```bash
# dari root repo
npm install

cd backend
# macOS/Linux
cp .env.example .env.local
# Windows PowerShell
# Copy-Item .env.example .env.local
```

Isi `.env.local`:

- `DATABASE_URL` — connection string **pooled** Neon (`-pooler`).
- `DIRECT_URL` — connection string **direct** Neon untuk migrasi.
- `JWT_SECRET` — minimal 32 karakter acak.
- `FRONTEND_ORIGIN` — origin frontend, mis. `http://localhost:3000`.
- `COOKIE_SAMESITE` — `lax` untuk dev/proxy, `none` untuk cross-site HTTPS.
- `CRON_SECRET` — opsional, untuk endpoint cron.
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` — kunci Web Push; generate dengan `npx web-push generate-vapid-keys`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` — SMTP untuk email reset password. Tanpa konfigurasi ini endpoint lupa password mengembalikan `CONFIG_ERROR`.

Lalu:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

API berjalan di `http://localhost:3001`.

## Akun seed

| Peran | Email | Password |
| --- | --- | --- |
| Super Admin | `owner@linecut.id` | `SuperAdmin123!` |
| Admin | `andi.admin@linecut.id` | `Admin123!` |
| Admin | `nadia.admin@linecut.id` | `Admin123!` |
| Customer | `rizky.pratama@email.com` | `Customer123!` |

Ganti password seed sebelum production.

## Perintah database

```bash
npm run db:generate   # generate SQL dari db/schema
npm run db:migrate    # apply migrasi ke Neon (DIRECT_URL)
npm run db:studio     # Drizzle Studio
npm run db:seed       # data awal
npm run db:check      # cek konsistensi migrasi
```

Migrasi custom ada di `drizzle/0001_custom_constraints.sql` dan berisi:

- ekstensi `btree_gist`;
- exclusion constraint agar jadwal barber tidak tumpang tindih;
- trigger `updated_at`;
- index tambahan untuk nomor antrean.

Jangan edit database production secara manual. Perubahan skema harus lewat `drizzle-kit generate` lalu `drizzle-kit migrate`.

## Skema

| Tabel | Isi |
| --- | --- |
| `profiles` | Admin, Super Admin, dan Staff operasional |
| `customers` | Akun pelanggan dan pelanggan walk-in tanpa akun |
| `barbers` | Profil barber, kursi, rating, jadwal, cuti |
| `services` | Layanan, durasi, harga |
| `bookings` | Booking dengan snapshot layanan/harga |
| `queues` | Antrean booking/walk-in |
| `notifications` | Notifikasi in-app dan Web Push (kanal + status kirim) |
| `push_subscriptions` | Langganan Web Push per customer/perangkat |
| `system_settings` | Pengaturan barbershop, jam, aturan antrean, notifikasi |
| `audit_logs` | Audit trail dan monitoring Super Admin |
| `counters` | Counter kode booking dan nomor antrean harian |
| `password_reset_tokens` | Token reset password pelanggan |

## Aturan penting

- Zona waktu operasional `Asia/Jakarta`; timestamp disimpan dalam UTC.
- Antrean dibuat saat check-in booking atau saat walk-in. Khusus **guest booking (v1.0)**, booking dan antrean dibuat sekaligus (auto check-in) agar customer langsung menerima nomor antrean.
- Nomor antrean harian: `A-001`, `A-002`, dst.
- `trackingCode` (mis. `TRK-ABCDEF123456`) dikembalikan sekali saat booking guest dibuat dan menjadi kredensial untuk detail/pembatalan. Jangan pernah mengembalikannya di endpoint tracking publik.
- Kode booking: `LC-2026-084`.
- Booking login (v1.1) berstatus `MENUNGGU_KONFIRMASI`; admin mengonfirmasi menjadi `TERKONFIRMASI`.
- Booking guest (v1.0) langsung berstatus `CHECK_IN` dan membuat antrean `MENUNGGU`.
- Status antrean: `MENUNGGU → DIPANGGIL → DILAYANI → SELESAI`, plus `DIBATALKAN`/`NO_SHOW`.
- `DIPANGGIL` otomatis menjadi `NO_SHOW` setelah 10 menit jika cron dijalankan.
- Satu barber hanya boleh punya satu antrean `DILAYANI`.
- Pembatalan booking oleh customer maksimal 120 menit sebelum jadwal.
- Semua perubahan status dan aksi admin dicatat ke `audit_logs`.

## Endpoint

### Publik

| Method | Path |
| --- | --- |
| GET | `/api` |
| GET | `/api/health` |
| GET | `/api/barbershop` |
| GET | `/api/services` |
| GET | `/api/barbers` |
| GET | `/api/slots?date=&barberId=&serviceId=` |
| GET | `/api/queues/live` |
| GET | `/api/queues/track/:code` |
| POST | `/api/bookings/guest` |
| GET | `/api/bookings/:code?trackingCode=` |
| POST | `/api/bookings/:code/cancel` |
| POST | `/api/auth/customer/register` |
| POST | `/api/auth/customer/login` |
| POST | `/api/auth/customer/forgot-password` |
| POST | `/api/auth/customer/reset-password` |
| POST | `/api/auth/admin/login` |
| POST | `/api/auth/logout` |
| GET | `/api/auth/me` |

### Customer (login)

| Method | Path |
| --- | --- |
| GET | `/api/customer/dashboard` |
| GET/PATCH | `/api/customer/profile` |
| POST | `/api/customer/change-password` |
| GET/POST | `/api/bookings` (login, v1.1) |
| GET | `/api/bookings/:code` (guest: `?trackingCode=`) |
| POST | `/api/bookings/:code/cancel` (guest: `{ trackingCode }`) |
| POST | `/api/queues/walk-in` |
| POST | `/api/queues/:id/cancel` |
| GET | `/api/notifications` |
| PATCH | `/api/notifications/:id/read` |
| GET | `/api/notifications/push/key` |
| POST/DELETE | `/api/notifications/push/subscribe` |
| GET | `/api/history` |

### Admin

| Method | Path |
| --- | --- |
| GET | `/api/admin/dashboard` |
| GET | `/api/admin/queues` |
| GET | `/api/admin/queues/:id` |
| POST | `/api/admin/queues/:id/call` |
| POST | `/api/admin/queues/:id/start` |
| POST | `/api/admin/queues/:id/finish` |
| POST | `/api/admin/queues/:id/no-show` |
| POST | `/api/admin/queues/:id/cancel` |
| POST | `/api/admin/queues/:id/notify` |
| GET | `/api/admin/bookings` |
| GET | `/api/admin/bookings/:code` |
| POST | `/api/admin/bookings/:code/confirm` |
| POST | `/api/admin/bookings/:code/check-in` |
| POST | `/api/admin/bookings/:code/cancel` |
| GET | `/api/admin/customers` |
| GET | `/api/admin/customers/:id` |
| GET/POST | `/api/admin/barbers` |
| PATCH | `/api/admin/barbers/:id` |
| GET/POST | `/api/admin/staff` |
| PATCH | `/api/admin/staff/:id` |
| GET | `/api/admin/notifications` |
| POST | `/api/admin/notifications/:id/resend` |
| GET | `/api/admin/reports` |
| GET | `/api/admin/reports/export` |

### Super Admin

| Method | Path |
| --- | --- |
| GET | `/api/super-admin/dashboard` |
| GET/POST | `/api/super-admin/admins` |
| GET/PATCH | `/api/super-admin/admins/:id` |
| PATCH | `/api/super-admin/admins/:id/status` |
| GET | `/api/super-admin/monitoring` |
| GET/PUT | `/api/super-admin/settings` |
| GET | `/api/super-admin/reports` |

### Cron

| Method | Path |
| --- | --- |
| GET/POST | `/api/cron/expire-queues` |

Kirim `Authorization: Bearer <CRON_SECRET>` atau `?secret=<CRON_SECRET>`.

## Respons

Sukses (satu objek):

```json
{ "data": {} }
```

Sukses (daftar berpaginasi, mis. `GET /api/admin/queues`):

```json
{ "data": [], "meta": { "page": 1, "pageSize": 20, "total": 0, "totalPages": 1 } }
```

Sukses (daftar sederhana, mis. `GET /api/services`):

```json
{ "data": [] }
```

Error:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": null } }
```

## Catatan integrasi frontend

- Backend dev berjalan di `http://localhost:3001` (bukan 3000).
- Frontend Vite dev berjalan di `http://localhost:5173`; arahkan proxy `/api` ke `http://localhost:3001`.
- Isi `FRONTEND_ORIGIN="http://localhost:5173"` di `.env.local`. Browser tetap mengirim `Origin` pada POST meski lewat proxy, jadi origin yang tidak terdaftar akan ditolak `403 ORIGIN_NOT_ALLOWED`.
- Kontrak API lengkap (endpoint, payload, enum, error): [`docs/api/contract.md`](../docs/api/contract.md).
- Kontrak tipe bersama: `packages/shared` (`@linecut/shared`). Jalankan `npm run test` di `backend/` untuk contract test.
- Frontend sebaiknya memakai rewrite `/api/*` ke backend agar cookie sesi same-origin.
- Jika domain berbeda, set `COOKIE_SAMESITE=none`, gunakan HTTPS, dan isi `FRONTEND_ORIGIN`.
- Realtime SSE belum tersedia. Tracking customer dan admin queue memakai polling 5–10 detik.
- Notifikasi in-app dan Web Push sudah berfungsi. `createNotification` membaca `notification_settings` (toggle tipe + kanal), menyimpan baris `WEB_PUSH` hanya jika customer punya langganan, lalu mengirim push setelah respons lewat `after()`. Endpoint push yang kedaluwarsa (404/410) dihapus otomatis. Kanal WhatsApp tidak lagi didukung.
- Lupa password mengirim email lewat SMTP (`MAIL_FROM` + `SMTP_*`) berisi tautan `FRONTEND_ORIGIN/reset-password?token=...`; respons selalu `{ "sent": true }` agar tidak membocorkan email terdaftar.
- Cron NO_SHOW bisa dipanggil dari Vercel Cron atau scheduler eksternal setiap menit.
