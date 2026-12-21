# LineCut Frontend

Frontend PWA LineCut Antrean Barbershop — React + TypeScript + Vite.

## Kebutuhan

- Node.js **22.12+** (disarankan 24 LTS).
- npm 10+.
- Backend LineCut berjalan (lihat [`../backend/README.md`](../backend/README.md)).

## Menjalankan

Install dependency dari **root repo** (npm workspaces), lalu jalankan frontend:

```bash
cd frontend
copy .env.example .env.local   # Windows PowerShell
npm run dev
```

Buka `http://localhost:5173`. Dari root repo bisa juga memakai `npm run dev:frontend`.
Semua request `/api` diproksikan ke backend di `http://localhost:3001`; tidak ada mode mock.

## Environment

| Variabel | Default | Keterangan |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL API yang dipanggil browser. |
| `VITE_API_PROXY_TARGET` | `http://localhost:3001` | Target proxy `/api` saat `npm run dev`. |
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
| `/my/notifications` | Notifikasi customer + toggle Web Push |
| `*` | Halaman 404 |

## Web Push

- Service worker dibuat oleh `vite-plugin-pwa` saat build.
- Handler `push` dan `notificationclick` ada di `public/push-sw.js` dan diimpor lewat
  `workbox.importScripts` di `vite.config.ts`.
- Halaman Notifikasi customer meminta izin `Notification`, membuat `PushSubscription` dengan
  VAPID public key dari backend, lalu menyimpannya lewat API backend.
- Web Push membutuhkan HTTPS atau `localhost`. Mode dev Vite sengaja tidak mengaktifkan
  service worker (`devOptions.enabled: false`), jadi uji push lewat
  `npm run build && npm run preview`.

## PWA

- Manifest: `public/manifest.json`
- Ikon: `public/icons/`
- API tidak di-cache (`NetworkOnly`); app shell tersedia offline.
- Untuk mencoba install PWA, jalankan `npm run build && npm run preview` lalu buka lewat
  `localhost`.

## Kontrak API

Lihat [`../docs/api/contract.md`](../docs/api/contract.md). Semua tipe/enum/path berasal dari
`@linecut/shared` (`packages/shared`).

## Catatan integrasi

- Semua format tanggal/jam memakai zona `Asia/Jakarta`.
- Kode booking disimpan di `localStorage` (`linecut:lastBookingCode`).
- `trackingCode` disimpan per kode booking di `localStorage` (`linecut:trackingCodes`). Kode ini wajib untuk membuka detail dan membatalkan booking guest.
- Nama status mengikuti backend: booking `MENUNGGU_KONFIRMASI`/`TERKONFIRMASI`/`CHECK_IN`/`SELESAI`/`DIBATALKAN`/`NO_SHOW`, antrean `MENUNGGU`/`DIPANGGIL`/`DILAYANI`/`SELESAI`/`DIBATALKAN`/`NO_SHOW`.
- Polling berhenti otomatis saat status final (`SELESAI`, `DIBATALKAN`, `NO_SHOW`).
- Logout customer melepaskan langganan Web Push perangkat dari backend.
