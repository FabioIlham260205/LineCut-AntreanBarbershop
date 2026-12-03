# Changelog Kontrak API LineCut

## v1.0 — 2026-12-04 (FINAL)

### Ditambahkan

- Alur **guest booking** tanpa login:
  - `POST /api/bookings/guest`
  - `GET /api/bookings/:code?trackingCode=`
  - `POST /api/bookings/:code/cancel` dengan `{ trackingCode }`
- `trackingCode` sebagai kredensial guest (dikembalikan sekali saat booking dibuat).
- Guest booking langsung membuat booking + antrean (auto check-in, status antrean `MENUNGGU`).
- Paket tipe bersama `@linecut/shared` berisi enum, DTO, schema, dan path endpoint.
- Contract test di `backend/tests/contract.test.ts`.

### Diperjelas

- `BookingStatus` dan `QueueStatus` dipisah (tidak lagi satu enum).
- `GET /api/queues/track/:code` menerima `queueCode`, `trackingCode`, atau `bookingCode`.
- Respons tracking tidak lagi menyertakan `trackingCode`.
- Respons tracking memakai satu bentuk DTO untuk semua pemanggil (`canManage` menandai admin).
- `GET /api/queues/live` menambahkan `nowServing` dan `updatedAt`.

### Deprecated

- `docs/api/customer-booking-queue.md` (usulan awal frontend).

### Rencana v1.1 (additive)

- `POST /api/bookings` untuk customer login.
- `POST /api/bookings/:code/cancel` juga menerima sesi pemilik; `trackingCode` opsional.
- Register customer mengadopsi baris customer guest berdasarkan nomor HP.
