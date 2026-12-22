# LineCut

LineCut adalah aplikasi booking dan antrean untuk **Imam Babershop - Probolinggo**,
Jl. A.A Maramis No 72, telepon 089666831352.

Pelanggan bisa booking, mengambil antrean, memantau giliran, melihat riwayat di
halaman akun, dan menerima notifikasi. Admin mengelola antrean, booking, pelanggan,
barber, notifikasi, dan laporan. Super admin mengatur akun admin, monitoring, dan
pengaturan toko.

Semua data diambil langsung dari backend dan PostgreSQL. Frontend tidak punya mode
mock atau data demo. Notifikasi yang tersedia hanya in-app dan Web Push, sedangkan
email hanya dipakai untuk reset password pelanggan.

## Yang sudah berjalan

- Booking dan antrean pelanggan, termasuk cek antrean lewat kode.
- Login customer, admin, dan super admin dengan pembatasan role.
- Halaman notifikasi customer, status baca, dan toggle Web Push.
- Pengiriman Web Push lewat VAPID dan service worker.
- Admin bisa melihat notifikasi pelanggan dan mengirim ulang notifikasi yang gagal.
- Reset password customer lewat SMTP.
- Manajemen antrean, booking, customer, barber, dan laporan di konsol admin.
- Pengaturan toko, jam operasional, dan channel notifikasi di konsol super admin.
- PWA yang bisa dipasang di perangkat.

## Teknologi

- Frontend: React, TypeScript, Vite, React Router, TanStack Query, `vite-plugin-pwa`
- Backend: Next.js App Router, TypeScript, Drizzle ORM, Zod
- Database: PostgreSQL (Neon)
- Auth: JWT di cookie HttpOnly
- Web Push: `web-push` + VAPID
- Email: Nodemailer + SMTP
- Test: Node test runner untuk backend, Vitest + Testing Library untuk frontend

## Struktur repo

```text
linecut/
├── frontend/                 # PWA React/Vite
│   ├── public/               # manifest, ikon, push-sw.js
│   ├── src/                  # halaman, komponen, hooks, API client
│   └── tests/                # unit test
├── backend/                  # REST API Next.js
│   ├── app/api/              # route handler
│   ├── db/                   # schema Drizzle dan seed
│   ├── drizzle/              # file migrasi SQL
│   ├── lib/                  # auth, settings, web push, mail
│   └── services/             # logika bisnis
├── packages/shared/          # tipe dan kontrak bersama
└── docs/                     # dokumentasi API, keamanan, testing
```

## Menjalankan di lokal

Butuh Node.js 22.12+ dan npm. Install dependency dari root repo karena memakai
npm workspaces.

```bash
npm install
```

Siapkan environment backend:

```bash
cd backend
copy .env.example .env.local
```

Di macOS/Linux pakai `cp .env.example .env.local`. Isi minimal:

- `DATABASE_URL` dan `DIRECT_URL` dari Neon
- `JWT_SECRET`
- `FRONTEND_ORIGIN=http://localhost:5173`
- `COOKIE_SAMESITE=lax`

Untuk Web Push tambahkan `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, dan
`VAPID_SUBJECT`. Kunci bisa dibuat dengan:

```bash
npx web-push generate-vapid-keys
```

Untuk reset password lewat email, isi `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`,
`SMTP_USER`, `SMTP_PASS`, dan `MAIL_FROM`. Kalau SMTP belum diisi, endpoint lupa
password akan mengembalikan `CONFIG_ERROR` dan tidak membuat token palsu.

Siapkan environment frontend:

```bash
cd frontend
copy .env.example .env.local
```

Default lokal:

```env
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:3001
VITE_QUEUE_POLL_INTERVAL=15000
```

Jalankan migrasi, seed, lalu kedua service dari root repo:

```bash
npm run db:migrate --workspace backend
npm run db:seed --workspace backend
npm run dev
```

Atau jalankan terpisah:

```bash
npm run dev:backend    # http://localhost:3001
npm run dev:frontend   # http://localhost:5173
```

Request `/api` dari frontend diteruskan ke backend lewat proxy Vite.

## Web Push di lokal

Web Push butuh HTTPS atau `localhost`, dan service worker baru aktif setelah build.
Mode dev Vite tidak mengaktifkan service worker, jadi untuk mencoba notifikasi
browser jalankan:

```bash
npm run build:frontend
npm run preview --workspace frontend
```

Setelah itu buka halaman Notifikasi sebagai customer dan aktifkan notifikasi browser.

## Script dari root

| Script | Fungsi |
|---|---|
| `npm run dev` | Jalankan backend dan frontend sekaligus |
| `npm run dev:backend` | Jalankan backend saja |
| `npm run dev:frontend` | Jalankan frontend saja |
| `npm run build:frontend` | Build frontend |
| `npm run build:backend` | Build backend |
| `npm run typecheck` | Typecheck semua workspace |
| `npm run test` | Jalankan unit test frontend dan backend |
| `npm run lint` | Lint frontend |

## Akun seed development

| Peran | Email | Password |
|---|---|---|
| Super Admin | `owner@linecut.id` | `SuperAdmin123!` |
| Admin | `andi.admin@linecut.id` | `Admin123!` |
| Admin | `nadia.admin@linecut.id` | `Admin123!` |
| Customer | `rizky.pratama@email.com` | `Customer123!` |

Akun di atas hanya untuk development. Jangan dipakai apa adanya di production.

## Deploy ke Vercel

Repo ini dideploy sebagai dua project Vercel dari repo yang sama.

### Backend

- Root Directory: `backend`, framework Next.js.
- Isi environment: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN`,
  `COOKIE_SAMESITE=lax`, `CRON_SECRET`, `VAPID_*`, dan `SMTP_*`.
- Isi `FRONTEND_ORIGIN` dengan domain frontend production.
- Jalankan migrasi database, termasuk `backend/drizzle/0003_cheerful_selene.sql`.

### Frontend

- Root Directory: `frontend`, framework Vite, build `npm run build`, output `dist`.
- Isi environment: `VITE_API_BASE_URL=/api` dan `BACKEND_URL=https://domain-backend-kamu.vercel.app`
  (origin backend tanpa garis miring di akhir).
- `frontend/vercel.json` meneruskan `/api/*` ke backend lewat `BACKEND_URL` dan
  mengembalikan route SPA lain ke `index.html`, jadi cookie login tetap same-origin.
- Setelah mengubah environment di Vercel, redeploy project terkait.

### Setelah deploy

- Web Push hanya berjalan di HTTPS.
- Cek menu **Super Admin → Pengaturan** dan pastikan nama, alamat, serta telepon
  toko sudah sesuai data asli.
- Kalau memakai domain custom, sesuaikan `FRONTEND_ORIGIN` di backend dan
  `BACKEND_URL` di frontend.

## Dokumentasi lain

- [`frontend/README.md`](frontend/README.md) — setup frontend, route, PWA, Web Push
- [`backend/README.md`](backend/README.md) — setup API, database, endpoint, environment
- [`docs/api/contract.md`](docs/api/contract.md) — kontrak API
- [`docs/ui-ux/customer-flow.md`](docs/ui-ux/customer-flow.md) — alur customer
- [`docs/testing/frontend-customer.md`](docs/testing/frontend-customer.md) — skenario testing
- [`docs/security/unit-test-security.md`](docs/security/unit-test-security.md) — unit test keamanan

Kontrak tipe bersama ada di [`packages/shared`](packages/shared) dan dipakai oleh
frontend maupun backend.
