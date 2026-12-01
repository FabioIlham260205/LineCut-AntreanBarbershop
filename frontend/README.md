# LineCut Frontend

Frontend PWA LineCut Antrean Barbershop — React + TypeScript + Vite.

Bagian customer (Fabio): landing, booking, detail booking, status antrean, pembatalan
antrean, dashboard customer, PWA, dan UI/UX customer. Bagian admin/barber (Tio) ditambahkan
di struktur yang sama.

## Kebutuhan

- Node.js **22.12+** (disarankan 24 LTS, dibutuhkan MSW 3 dan Vite 8).
- npm 10+.

## Menjalankan

```bash
cd frontend
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Buka `http://localhost:5173`.

Secara default `.env.example` memakai mode mock (`VITE_USE_MOCK=true`), jadi frontend bisa
dicoba tanpa backend. Mock akan di-reset setiap halaman di-reload.

### Akun & data demo

| Data | Nilai |
|---|---|
| Kode booking demo | `LC-DEMO1` (status sedang dilayani) |
| Kode booking demo lain | `LC-DEMO2`, `LC-DEMO3`, `LC-DEMO4` |
| Slot yang sengaja penuh | `10:00` (untuk menguji error 409) |

## Environment

| Variabel | Default | Keterangan |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL API yang dipanggil browser. |
| `VITE_API_PROXY_TARGET` | `http://localhost:3000` | Target proxy `/api` saat `npm run dev`. |
| `VITE_USE_MOCK` | `true` di `.env.example` | `true` = MSW, `false` = backend sungguhan. |
| `VITE_QUEUE_POLL_INTERVAL` | `15000` | Interval polling antrean (ms). |

> `VITE_API_PROXY_TARGET` hanya dibaca oleh Vite (server), bukan oleh browser.

## Script

| Script | Fungsi |
|---|---|
| `npm run dev` | Jalankan dev server. |
| `npm run build` | Typecheck + build produksi. |
| `npm run preview` | Preview hasil build. |
| `npm run typecheck` | TypeScript saja. |
| `npm run lint` | Oxlint. |
| `npm run test` | Vitest mode watch. |
| `npm run test:run` | Vitest sekali jalan. |

## Route customer

| Route | Halaman |
|---|---|
| `/` | Landing page |
| `/booking` | Form booking |
| `/booking/:code` | Detail booking + pembatalan |
| `/queue` | Cek antrean (memakai kode terakhir) |
| `/queue/:code` | Cek antrean berdasarkan kode |
| `/my` | Ringkasan antrean terakhir |
| `*` | Halaman 404 |

## Struktur

```text
src/
├── app/                    # router, providers, layout customer
├── components/
│   ├── layout/             # Header, Footer
│   ├── shared/             # PageHeader, StatusBadge, toast, error boundary
│   └── ui/                 # Button, Input, Select, Card, Modal, dll.
├── config/env.ts
├── features/
│   ├── landing/
│   ├── booking/            # halaman, form, API, hook
│   ├── queue/              # halaman, kartu status, progress, API
│   └── dashboard/customer/
├── hooks/useQueueStatus.ts
├── lib/
│   ├── api/                # axios client + endpoint
│   ├── validators/         # zod schema booking
│   ├── date.ts             # format & slot Asia/Jakarta
│   └── storage.ts          # kode booking terakhir
├── mocks/                  # MSW handlers + data
├── types/
├── App.tsx
├── index.css               # reset + design token
└── main.tsx
```

Folder `features/auth`, `features/dashboard/admin`, `features/reports`, `features/settings`,
dan sejenisnya disiapkan untuk bagian Tio. Jangan diisi dari branch customer.

## Kontrak API

Lihat [`../docs/api/customer-booking-queue.md`](../docs/api/customer-booking-queue.md).

Ringkas:

- `POST /api/bookings`
- `GET /api/bookings/:code`
- `POST /api/bookings/:code/cancel`
- `GET /api/queue/:code`
- `GET /api/queue/today`

Mock MSW memakai kontrak yang sama, jadi ketika backend siap cukup set
`VITE_USE_MOCK=false`.

## PWA

- Manifest: `public/manifest.json`
- Ikon: `public/icons/`
- Service worker digenerate `vite-plugin-pwa` saat build.
- API tidak di-cache; app shell tetap tersedia offline.

Untuk mencoba install PWA, jalankan `npm run build && npm run preview`, lalu buka lewat
`localhost`.

## Catatan integrasi

- Semua format tanggal/jam memakai zona `Asia/Jakarta`.
- Kode booking disimpan di `localStorage` (`linecut:lastBookingCode`).
- Pembatalan hanya muncul saat status `WAITING`.
- Polling berhenti otomatis saat status final (`COMPLETED`, `CANCELLED`, `NO_SHOW`).
- Mock hanya untuk development; build produksi tetap memakai backend asli.
