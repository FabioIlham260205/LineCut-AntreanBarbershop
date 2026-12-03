# Kontrak API Customer — Booking & Antrean

> **DEPRECATED.** Dokumen ini adalah usulan awal frontend dan **tidak berlaku**.
> Acuan resmi: [`contract.md`](./contract.md) dan `packages/shared` (`@linecut/shared`).

Base URL: `/api`. Semua request/response JSON. Tanggal memakai format `YYYY-MM-DD`, jam
`HH:mm`, dan waktu server sebaiknya ISO 8601.

## Status booking

```text
WAITING | CALLED | IN_SERVICE | COMPLETED | CANCELLED | NO_SHOW
```

Aturan:

- `WAITING` boleh dibatalkan customer.
- `CALLED`, `IN_SERVICE`, `COMPLETED`, `NO_SHOW` tidak boleh dibatalkan customer.
- `CANCELLED` adalah status final.

## 1. Buat booking

`POST /api/bookings`

```json
{
  "customerName": "Budi Santoso",
  "phone": "6281234567890",
  "visitDate": "2026-12-03",
  "timeSlot": "14:30"
}
```

Respons `201`:

```json
{
  "code": "LC-7F3A2",
  "queueNumber": 12,
  "status": "WAITING",
  "position": 4,
  "estimatedWaitMinutes": 80,
  "customerName": "Budi Santoso",
  "phone": "6281234567890",
  "visitDate": "2026-12-03",
  "timeSlot": "14:30",
  "createdAt": "2026-12-02T08:15:00.000Z",
  "updatedAt": "2026-12-02T08:15:00.000Z"
}
```

Error:

| Status | Kode | Kapan |
|---|---|---|
| 400 | `INVALID_BODY` | Field tidak lengkap/format salah. |
| 409 | `SLOT_FULL` | Slot tanggal + jam sudah penuh. |
| 500 | `INTERNAL_ERROR` | Gagal menyimpan booking. |

## 2. Detail booking

`GET /api/bookings/:code`

- `200` → objek booking (bentuk sama dengan respons create).
- `404` → `{ "code": "BOOKING_NOT_FOUND", "message": "Kode booking tidak ditemukan." }`

Kode tidak case-sensitive; frontend mengirim uppercase.

## 3. Batalkan booking

`POST /api/bookings/:code/cancel`

Respons `200`:

```json
{
  "code": "LC-7F3A2",
  "status": "CANCELLED",
  "cancelledAt": "2026-12-02T09:00:00.000Z"
}
```

Error:

| Status | Kode | Kapan |
|---|---|---|
| 404 | `BOOKING_NOT_FOUND` | Kode tidak ada. |
| 409 | `NOT_CANCELLABLE` | Status bukan `WAITING`. |

Catatan: kalau backend lebih suka `DELETE /api/bookings/:code`, cukup sesuaikan
`src/lib/api/endpoints.ts`.

## 4. Status antrean

`GET /api/queue/:code`

```json
{
  "code": "LC-7F3A2",
  "queueNumber": 12,
  "position": 4,
  "waitingCount": 7,
  "estimatedWaitMinutes": 80,
  "status": "WAITING",
  "nowServing": 8,
  "updatedAt": "2026-12-02T08:20:00.000Z"
}
```

- `position`: 0 berarti sedang dipanggil/dilayani.
- `estimatedWaitMinutes`: dihitung backend, frontend hanya menampilkan.
- Frontend polling tiap 15 detik selama status aktif.
- `404` → `BOOKING_NOT_FOUND`.

## 5. Ringkasan antrean hari ini (opsional)

`GET /api/queue/today`

```json
{
  "nowServing": 8,
  "waitingCount": 7,
  "updatedAt": "2026-12-02T08:20:00.000Z"
}
```

Dipakai untuk widget landing jika nanti diperlukan. Saat ini belum dipakai di UI.

## Error envelope

```json
{
  "code": "SLOT_FULL",
  "message": "Slot jam tersebut sudah penuh. Silakan pilih jam lain.",
  "details": {}
}
```

Frontend memetakan error ke `ApiError` dan menampilkan `message`. Jika `message` kosong,
frontend memakai pesan default berdasarkan status HTTP.

## Mock

Mock MSW (`frontend/src/mocks/`) mengikuti kontrak di atas. Data mock di-reset saat reload.
Aturan khusus mock:

- Kode demo: `LC-DEMO1` … `LC-DEMO4`.
- Slot `10:00` selalu mengembalikan `409 SLOT_FULL`.
