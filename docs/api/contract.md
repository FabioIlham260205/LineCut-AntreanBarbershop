# Kontrak API LineCut

Dokumen ini adalah acuan integrasi **frontend React + Vite** ke **backend Next.js** LineCut.
Kalau ada perbedaan dengan PRD lama, **dokumen ini dan kode di `backend/` yang berlaku**.

> Status: **FINAL v1.0** (berlaku 4 Desember 2026).
> `docs/api/customer-booking-queue.md` sudah **DEPRECATED** — jangan dipakai lagi.
> Kontrak tipe yang dipakai kode ada di `packages/shared` (`@linecut/shared`).

- Versi: 1.0 (FINAL)
- Terakhir diperbarui: 4 Desember 2026
- Pemilik: Bagas (backend & database)
- Base path: `/api`

### Keputusan kontrak v1.0

| # | Keputusan |
| --- | --- |
| 1 | Alur customer aktif: **guest booking** (tanpa login). |
| 2 | Login customer: **v1.1 (rencana)**, additive, tidak mengubah DTO. |
| 3 | `BookingStatus` dan `QueueStatus` adalah **dua enum terpisah**. |
| 4 | `trackingCode` dikembalikan sekali saat booking dibuat dan menjadi kredensial guest. |
| 5 | Semua sukses memakai `{ data }` / `{ data, meta }`; error memakai `{ error: { code, message, details } }`. |
| 6 | Guest booking langsung membuat booking + antrean (auto check-in). |

---

## 1. Lingkungan pengembangan

| Item | Nilai |
| --- | --- |
| Backend dev | `http://localhost:3001` |
| Prefix API | `/api` |
| Frontend dev (Vite) | `http://localhost:5173` |
| Proxy yang disarankan | `/api` → `http://localhost:3001` |
| Nama cookie sesi | `linecut_session` |
| Zona waktu operasional | `Asia/Jakarta` |

`vite.config.ts`:

```ts
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: true },
    },
  },
});
```

`backend/.env.local`:

```env
FRONTEND_ORIGIN="http://localhost:5173"
```

Catatan penting:

- Backend berjalan di **3001**, bukan 3000.
- Fondasi frontend saat ini masih memakai default `VITE_API_PROXY_TARGET=http://localhost:3000`. Set di `frontend/.env.local`:
  `VITE_API_PROXY_TARGET=http://localhost:3001` (atau ubah default di `frontend/.env.example`).
- Browser tetap mengirim header `Origin: http://localhost:5173` pada request POST, termasuk lewat proxy Vite. Kalau origin itu tidak ada di `FRONTEND_ORIGIN`, backend membalas **403 `ORIGIN_NOT_ALLOWED`**.
- Cara paling aman: akses API lewat proxy same-origin (`/api`), sehingga cookie sesi ikut otomatis.

---

## 2. Autentikasi dan sesi

- Sesi berupa JWT di cookie **HttpOnly** bernama `linecut_session`.
- Masa berlaku 8 jam.
- `SameSite` mengikuti `COOKIE_SAMESITE` (`lax` default, `none` untuk domain berbeda + HTTPS).
- Frontend tidak bisa membaca isi cookie. Untuk mengetahui user aktif, panggil `GET /api/auth/me`.

### Role

| Role | Akses |
| --- | --- |
| `CUSTOMER` | Area customer |
| `ADMIN` | Admin console |
| `SUPER_ADMIN` | Admin console + area super admin |
| `STAFF` | Tidak bisa login admin console (data operasional saja) |

### Endpoint autentikasi

| Method | Path | Akses | Body |
| --- | --- | --- | --- |
| POST | `/api/auth/customer/register` | Publik | `name, phone, email, password, hairNotes?` |
| POST | `/api/auth/customer/login` | Publik | `identifier, password` |
| POST | `/api/auth/admin/login` | Publik | `email, password` |
| POST | `/api/auth/customer/forgot-password` | Publik | `email` |
| POST | `/api/auth/customer/reset-password` | Publik | `token, newPassword` |
| POST | `/api/auth/logout` | Login | – |
| GET | `/api/auth/me` | Login | – |

`identifier` pada login customer boleh **email atau nomor HP**.

`forgot-password` mengirim email SMTP berisi tautan reset dan selalu mengembalikan
`{ "data": { "sent": true } }` untuk mencegah enumerasi akun. Jika SMTP/`FRONTEND_ORIGIN`
belum dikonfigurasi, respons `500 CONFIG_ERROR`.

Contoh login customer:

```http
POST /api/auth/customer/login
Content-Type: application/json

{ "identifier": "rizky.pratama@email.com", "password": "Customer123!" }
```

```json
{
  "data": {
    "customer": {
      "id": "uuid",
      "name": "Rizky Pratama",
      "phone": "081234567890",
      "email": "rizky.pratama@email.com",
      "isRegistered": true,
      "hairNotes": null,
      "lastLoginAt": "2026-12-02T04:00:00.000Z",
      "createdAt": "2026-11-01T04:00:00.000Z",
      "updatedAt": "2026-12-02T04:00:00.000Z"
    },
    "user": {
      "sub": "uuid",
      "kind": "CUSTOMER",
      "role": "CUSTOMER",
      "name": "Rizky Pratama",
      "email": "rizky.pratama@email.com"
    }
  }
}
```

Login admin bentuknya sama, tetapi memakai `profile` (bukan `customer`) dan `kind: "PROFILE"`.

`GET /api/auth/me` mengembalikan salah satu dari:

```json
{ "data": { "kind": "CUSTOMER", "customer": { "...": "..." } } }
```

```json
{ "data": { "kind": "PROFILE", "profile": { "...": "..." } } }
```

Kode error login:

| Status | Code | Arti |
| --- | --- | --- |
| 401 | `INVALID_CREDENTIALS` | Email/HP atau password salah |
| 403 | `ACCOUNT_INACTIVE` | Akun dinonaktifkan |
| 403 | `FORBIDDEN` | Role tidak boleh masuk admin console |

---

## 3. Format respons

### Sukses (satu objek)

```json
{ "data": { } }
```

### Sukses (daftar berpaginasi)

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 0,
    "totalPages": 1
  }
}
```

### Sukses (daftar sederhana, tanpa paginasi)

```json
{ "data": [] }
```

### Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid.",
    "details": { "fieldErrors": { "email": ["Format email tidak valid."] } }
  }
}
```

- Setiap respons API memiliki header `x-request-id` (kecuali endpoint CSV).
- Selalu cek `error.code`, jangan hanya membaca `message`.

### Paginasi

Hanya untuk endpoint yang ditandai **paginasi**.

| Parameter | Default | Batas |
| --- | --- | --- |
| `page` | `1` | minimal 1 |
| `pageSize` | `20` | 1–100 |

Gunakan **camelCase** (`pageSize`), bukan `page_size`.

Endpoint berpaginasi:

- `GET /api/notifications`
- `GET /api/admin/queues`
- `GET /api/admin/bookings`
- `GET /api/admin/customers`
- `GET /api/admin/notifications`
- `GET /api/super-admin/monitoring`

---

## 4. Waktu

- Database menyimpan timestamp dalam **UTC**.
- Operasional harian memakai **Asia/Jakarta**.
- Tanggal dikirim sebagai `YYYY-MM-DD`.
- Jam dikirim sebagai `HH:mm`.
- Datetime dikirim sebagai ISO 8601 **dengan offset**, misalnya `2026-12-03T10:00:00+07:00`.
- Jangan mengirim datetime tanpa offset (contoh salah: `2026-12-03T10:00:00`).
- Frontend menampilkan waktu dalam `Asia/Jakarta` (mis. `date-fns-tz`).

---

## 5. Endpoint publik

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api` | Info API |
| GET | `/api/health` | Cek koneksi database |
| GET | `/api/barbershop` | Profil barbershop + jam operasional |
| GET | `/api/services` | Daftar layanan aktif |
| GET | `/api/barbers` | Daftar barber aktif |
| GET | `/api/slots?date=&barberId=&serviceId=` | Slot tersedia |
| GET | `/api/queues/live` | Ringkasan antrean hari ini |
| GET | `/api/queues/track/:code` | Tracking antrean |
| POST | `/api/bookings/guest` | Buat booking guest + antrean (v1.0) |
| GET | `/api/bookings/:code?trackingCode=` | Detail booking guest |
| POST | `/api/bookings/:code/cancel` | Batalkan booking guest (`trackingCode`) |

`GET /api/services`:

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Potong Rambut",
      "description": "Potong rambut pria",
      "durationMinutes": 30,
      "price": 35000,
      "isActive": true,
      "sortOrder": 0,
      "createdAt": "2026-11-01T04:00:00.000Z",
      "updatedAt": "2026-11-01T04:00:00.000Z"
    }
  ]
}
```

`GET /api/barbers`:

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Andi",
      "specialty": "Fade & pompadour",
      "photoUrl": null,
      "chairNumber": 1,
      "rating": 4.8,
      "schedule": [
        { "day": 1, "start": "10:00", "end": "21:00" }
      ],
      "leaveStart": null,
      "leaveEnd": null,
      "isActive": true,
      "createdAt": "2026-11-01T04:00:00.000Z",
      "updatedAt": "2026-11-01T04:00:00.000Z"
    }
  ]
}
```

`GET /api/barbershop`:

```json
{
  "data": {
    "barbershop": {
      "name": "Imam Babershop - Probolinggo",
      "address": "Jl.A.A Maramis No 72",
      "phone": "089666831352",
      "capacityChairs": 3
    },
    "operatingHours": {
      "monFri": { "open": "10:00", "close": "21:00" },
      "satSun": { "open": "09:00", "close": "22:00" }
    },
    "timezone": "Asia/Jakarta"
  }
}
```

`GET /api/slots?date=2026-12-03&barberId=uuid&serviceId=uuid`:

```json
{
  "data": [
    {
      "startAt": "2026-12-03T03:00:00.000Z",
      "endAt": "2026-12-03T03:30:00.000Z",
      "label": "10:00 WIB"
    }
  ]
}
```

- `startAt`/`endAt` adalah UTC. Kirim kembali `startAt` apa adanya saat membuat booking.
- `label` siap ditampilkan di UI.
- Slot kosong berarti `{ "data": [] }`.

`GET /api/queues/live`:

```json
{
  "data": {
    "date": "2026-12-02",
    "waitingCount": 3,
    "calledCount": 1,
    "inServiceCount": 2,
    "nextNumber": "A-008",
    "estimatedWaitMinutes": 90,
    "nowServing": "A-005",
    "updatedAt": "2026-12-02T04:31:00.000Z",
    "serving": [
      {
        "queueCode": "A-005",
        "serviceName": "Potong Rambut",
        "barberName": "Andi",
        "chairNumber": 1,
        "startedAt": "2026-12-02T04:30:00.000Z"
      }
    ]
  }
}
```

---

## 5.1 Alur guest booking (v1.0, aktif)

Frontend customer memakai alur ini tanpa login.

```http
POST /api/bookings/guest
Content-Type: application/json

{
  "customerName": "Budi",
  "phone": "081234567890",
  "visitDate": "2026-12-05",
  "timeSlot": "10:00"
}
```

Aturan:

- `serviceId` dan `barberId` opsional. Backend memilih layanan aktif pertama dan barber aktif pertama yang memiliki slot tersebut.
- Nomor HP menjadi identitas customer (unik). Guest disimpan dengan `isRegistered = false`.
- Booking dan antrean dibuat dalam **satu transaksi**. Antrean langsung berstatus `MENUNGGU` (auto check-in) karena guest tidak melalui langkah check-in.
- Maksimal booking aktif per nomor HP mengikuti `queue_rules.maxActiveBookingPerPhone`.
- Respons `201` mengembalikan `trackingCode`. Simpan di localStorage; kode ini wajib untuk detail dan pembatalan.

Contoh respons `201`:

```json
{
  "data": {
    "code": "LC-2026-001",
    "trackingCode": "TRK-ABCDEF123456",
    "status": "MENUNGGU",
    "bookingStatus": "CHECK_IN",
    "queueCode": "A-001",
    "queueNumber": 1,
    "position": 1,
    "total": 3,
    "estimatedWaitMinutes": 40,
    "customerName": "Budi",
    "phone": "081234567890",
    "visitDate": "2026-12-05",
    "timeSlot": "10:00",
    "serviceName": "Potong Rambut",
    "barberName": "Andi",
    "createdAt": "2026-12-04T04:00:00.000Z",
    "updatedAt": "2026-12-04T04:00:00.000Z"
  }
}
```

Detail dan pembatalan:

```http
GET /api/bookings/LC-2026-001?trackingCode=TRK-ABCDEF123456
```

```http
POST /api/bookings/LC-2026-001/cancel
Content-Type: application/json

{ "trackingCode": "TRK-ABCDEF123456", "reason": "Berubah rencana" }
```

- Tanpa `trackingCode` yang cocok → `404 NOT_FOUND` (tidak membocorkan keberadaan booking).
- `trackingCode` **tidak pernah** dikembalikan oleh endpoint tracking publik.
- Pembatalan mengikuti `cancellationDeadlineMinutes`.
- Saat login customer aktif (v1.1), endpoint cancel yang sama juga menerima sesi pemilik; `trackingCode` menjadi opsional.

---

## 6. Endpoint customer (login) — v1.1 (rencana)

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/customer/dashboard` | Ringkasan booking & antrean aktif |
| GET | `/api/customer/profile` | Profil customer |
| PATCH | `/api/customer/profile` | Ubah `name`, `email`, `hairNotes` |
| POST | `/api/customer/change-password` | `currentPassword`, `newPassword` |
| GET | `/api/bookings` | Booking customer (maks. 20 terbaru) |
| POST | `/api/bookings` | Buat booking |
| GET | `/api/bookings/:code` | Detail booking milik sendiri |
| POST | `/api/bookings/:code/cancel` | Batalkan booking (`reason?`) |
| POST | `/api/queues/walk-in` | Ambil antrean walk-in |
| POST | `/api/queues/:id/cancel` | Batalkan antrean (`reason?`) |
| GET | `/api/notifications?unread=&page=&pageSize=` | Notifikasi in-app (paginasi) |
| PATCH | `/api/notifications/:id/read` | Tandai sudah dibaca |
| GET | `/api/notifications/push/key` | Ambil VAPID public key untuk Web Push |
| POST | `/api/notifications/push/subscribe` | Simpan/perbarui langganan push perangkat |
| DELETE | `/api/notifications/push/subscribe` | Hapus langganan push (`{ endpoint }`) |
| GET | `/api/history?from=&to=&status=&type=` | Riwayat booking + antrean |

Web Push hanya untuk customer login. Body subscribe mengikuti
`PushSubscription.toJSON()` (`endpoint`, `keys.p256dh`, `keys.auth`); endpoint unik per
perangkat dan di-upsert ke customer yang sedang login. Pengiriman aktual dilakukan backend
dengan VAPID; endpoint yang mengembalikan 404/410 dihapus otomatis.

### Buat booking (login, v1.1 — belum aktif)

> Untuk v1.0 gunakan `POST /api/bookings/guest` (lihat bagian 5.1). Endpoint di bawah
> disiapkan untuk alur login customer dan tidak dipakai frontend saat ini.

```http
POST /api/bookings
Content-Type: application/json

{
  "serviceId": "uuid",
  "barberId": "uuid",
  "startAt": "2026-12-03T10:00:00+07:00",
  "notes": "Potong agak pendek di samping"
}
```

Syarat:

- Wajib login sebagai customer terdaftar.
- `startAt` harus persis salah satu slot dari `/api/slots`.
- Maksimal booking aktif per nomor HP mengikuti `queue_rules.maxActiveBookingPerPhone` (default 2).

Respons `201` berisi booking lengkap beserta relasi:

```json
{
  "data": {
    "id": "uuid",
    "bookingCode": "LC-2026-084",
    "customerId": "uuid",
    "barberId": "uuid",
    "serviceId": "uuid",
    "serviceName": "Potong Rambut",
    "durationMinutes": 30,
    "price": 35000,
    "startAt": "2026-12-03T03:00:00.000Z",
    "endAt": "2026-12-03T03:30:00.000Z",
    "status": "MENUNGGU_KONFIRMASI",
    "notes": "Potong agak pendek di samping",
    "confirmedAt": null,
    "cancelledAt": null,
    "createdAt": "2026-12-02T04:00:00.000Z",
    "updatedAt": "2026-12-02T04:00:00.000Z",
    "customer": { "id": "uuid", "name": "Rizky Pratama", "phone": "081234567890" },
    "barber": { "id": "uuid", "name": "Andi", "chairNumber": 1 },
    "service": { "id": "uuid", "name": "Potong Rambut", "durationMinutes": 30 },
    "queue": null
  }
}
```

- Saat booking baru dibuat, `queue` masih `null` karena antrean dibuat saat check-in.
- Halaman sukses memakai `bookingCode`.
- Setelah check-in, `queue` berisi objek antrean termasuk `queueCode` dan `trackingCode`.

### Walk-in

```http
POST /api/queues/walk-in
Content-Type: application/json

{
  "name": "Budi",
  "phone": "081298765432",
  "serviceId": "uuid",
  "barberId": "uuid",
  "notes": null
}
```

- Kalau login customer, `name` dan `phone` boleh dikosongkan (memakai profil).
- Tanpa login, `name` dan `phone` wajib.
- Respons `201` berisi baris antrean lengkap (`queueCode`, `trackingCode`, `status: "MENUNGGU"`, `position` tidak disertakan di sini).

### Tracking antrean

`GET /api/queues/track/:code`

`:code` boleh **`queueCode`** (`A-001`), **`trackingCode`** (`TRK-...`), atau **`bookingCode`** (`LC-2026-001`).

Respons (satu bentuk untuk semua pemanggil; `canManage` hanya `true` untuk admin):

```json
{
  "data": {
    "bookingCode": "LC-2026-001",
    "queueCode": "A-001",
    "queueNumber": 1,
    "status": "MENUNGGU",
    "queueDate": "2026-12-02",
    "source": "BOOKING",
    "serviceName": "Potong Rambut",
    "barberName": "Andi",
    "chairNumber": 1,
    "position": 2,
    "total": 5,
    "estimatedWaitMinutes": 40,
    "calledAt": null,
    "updatedAt": "2026-12-02T04:10:00.000Z",
    "canManage": false
  }
}
```

- `trackingCode` **tidak pernah** disertakan di respons ini.
- `bookingCode` bernilai `null` untuk antrean walk-in.
- Field di atas sama persis dengan `queueTrackDtoSchema` di `@linecut/shared`.

### Dashboard customer

```json
{
  "data": {
    "activeQueue": {
      "id": "uuid",
      "queueCode": "A-001",
      "trackingCode": "xxxx",
      "status": "MENUNGGU",
      "serviceName": "Potong Rambut",
      "position": 2,
      "total": 5,
      "estimatedWaitMinutes": 40
    },
    "activeBooking": {
      "bookingCode": "LC-2026-084",
      "startAt": "2026-12-03T03:00:00.000Z",
      "status": "TERKONFIRMASI",
      "serviceName": "Potong Rambut",
      "barber": { "name": "Andi" }
    },
    "recent": [
      {
        "kind": "BOOKING",
        "code": "LC-2026-084",
        "date": "2026-12-03T03:00:00.000Z",
        "serviceName": "Potong Rambut",
        "barberName": "Andi",
        "type": "Booking",
        "status": "TERKONFIRMASI",
        "price": 35000
      }
    ],
    "unreadNotificationCount": 1
  }
}
```

`activeQueue` atau `activeBooking` bisa `null`.

### Riwayat

`GET /api/history` mengembalikan **array** (bukan paginasi):

```json
{
  "data": [
    {
      "kind": "QUEUE",
      "id": "uuid",
      "code": "A-001",
      "date": "2026-12-02T04:00:00.000Z",
      "serviceName": "Potong Rambut",
      "barberName": "Andi",
      "type": "Walk-in",
      "status": "SELESAI",
      "price": 35000
    }
  ]
}
```

- Default rentang 30 hari terakhir.
- `type` menerima `Booking` atau `Walk-in` (tidak case-sensitive).

### Notifikasi customer

```json
{
  "data": [
    {
      "id": "uuid",
      "customerId": "uuid",
      "queueId": "uuid",
      "bookingId": null,
      "type": "CALLED",
      "title": "Giliran Anda Dipanggil!",
      "message": "Nomor antrean A-001 dipanggil. Silakan menuju Kursi 1.",
      "channel": "IN_APP",
      "status": "TERKIRIM",
      "scheduledAt": null,
      "sentAt": "2026-12-02T04:00:00.000Z",
      "readAt": null,
      "retryCount": 0,
      "createdAt": "2026-12-02T04:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

---

## 7. Endpoint admin

Semua endpoint di bagian ini butuh sesi `ADMIN` atau `SUPER_ADMIN`.

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/admin/dashboard?date=` | Ringkasan operasional |
| GET | `/api/admin/queues?date=&status=&barberId=&search=&page=&pageSize=` | Daftar antrean (paginasi) |
| GET | `/api/admin/queues/:id` | Detail antrean + event audit |
| POST | `/api/admin/queues/:id/:action` | Aksi antrean |
| GET | `/api/admin/bookings?from=&to=&status=&search=&page=&pageSize=` | Daftar booking (paginasi) |
| GET | `/api/admin/bookings/:code` | Detail booking |
| POST | `/api/admin/bookings/:code/:action` | Aksi booking |
| GET | `/api/admin/customers?search=&page=&pageSize=` | Daftar customer (paginasi) |
| GET | `/api/admin/customers/:id` | Detail customer + 50 booking/antrean terakhir |
| GET | `/api/admin/barbers` | Daftar barber + `completedThisMonth` |
| POST | `/api/admin/barbers` | Tambah barber |
| PATCH | `/api/admin/barbers/:id` | Ubah barber |
| GET | `/api/admin/staff` | Daftar staff/admin |
| POST | `/api/admin/staff` | Tambah staff/admin |
| PATCH | `/api/admin/staff/:id` | Ubah staff/admin |
| GET | `/api/admin/notifications?status=&search=&page=&pageSize=` | Notifikasi (paginasi) |
| POST | `/api/admin/notifications/:id/resend` | Kirim ulang notifikasi |
| GET | `/api/admin/reports?from=&to=` | Laporan |
| GET | `/api/admin/reports/export?from=&to=` | Unduh CSV |

### Aksi antrean

`POST /api/admin/queues/:id/:action`

| Action | Body | Transisi |
| --- | --- | --- |
| `call` | `{ "barberId": "uuid" }` (opsional kalau sudah ada) | `MENUNGGU → DIPANGGIL` |
| `start` | – | `DIPANGGIL → DILAYANI` |
| `finish` | – | `DILAYANI → SELESAI` |
| `no-show` | – | `→ NO_SHOW` |
| `cancel` | `{ "reason": "..." }` | `→ DIBATALKAN` |
| `notify` | – | Kirim notifikasi 10 menit |

- `call`, `start`, `finish`, `no-show`, dan `cancel` mengembalikan baris antrean terbaru di `data`.
- `notify` mengembalikan `{ "sent": true }`.

### Aksi booking

`POST /api/admin/bookings/:code/:action`

| Action | Body | Transisi |
| --- | --- | --- |
| `confirm` | – | `MENUNGGU_KONFIRMASI → TERKONFIRMASI` |
| `check-in` | – | `TERKONFIRMASI → CHECK_IN` + membuat antrean |
| `cancel` | `{ "reason": "..." }` | `→ DIBATALKAN` |

`check-in` hanya bisa pada hari jadwal booking dan akan membuat antrean (`queue`) sekaligus.

Respons aksi:

- `confirm` dan `cancel` mengembalikan baris booking terbaru (tanpa relasi).
- `check-in` mengembalikan baris antrean yang baru dibuat.

### Daftar antrean admin

`GET /api/admin/queues` mengembalikan baris berbentuk:

```json
{
  "data": [
    {
      "queue": {
        "id": "uuid",
        "queueCode": "A-001",
        "queueNumber": 1,
        "trackingCode": "xxxx",
        "source": "BOOKING",
        "serviceName": "Potong Rambut",
        "status": "MENUNGGU",
        "durationMinutes": 30,
        "price": 35000,
        "barberId": "uuid",
        "createdAt": "2026-12-02T04:00:00.000Z"
      },
      "customerName": "Rizky Pratama",
      "customerPhone": "081234567890",
      "barberName": "Andi",
      "chairNumber": 1,
      "serviceNameDb": "Potong Rambut"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

- Gunakan `row.queue.serviceName` untuk nama layanan. `serviceNameDb` hanya hasil join, jangan dipakai sebagai field utama.

### Detail antrean

`GET /api/admin/queues/:id` mengembalikan baris antrean + relasi + `events`:

```json
{
  "data": {
    "id": "uuid",
    "queueCode": "A-001",
    "status": "DILAYANI",
    "customer": { "id": "uuid", "name": "Rizky Pratama", "phone": "081234567890" },
    "barber": { "id": "uuid", "name": "Andi", "chairNumber": 1 },
    "service": { "id": "uuid", "name": "Potong Rambut" },
    "booking": null,
    "events": [
      {
        "id": "uuid",
        "category": "QUEUE",
        "action": "CALL",
        "actorName": "Andi Admin",
        "description": "Memanggil antrean A-001.",
        "createdAt": "2026-12-02T04:05:00.000Z"
      }
    ]
  }
}
```

### Daftar booking admin

Baris berbentuk `{ booking, customerName, customerPhone, barberName, serviceNameDb }`:

```json
{
  "data": [
    {
      "booking": {
        "id": "uuid",
        "bookingCode": "LC-2026-084",
        "startAt": "2026-12-03T03:00:00.000Z",
        "endAt": "2026-12-03T03:30:00.000Z",
        "status": "MENUNGGU_KONFIRMASI",
        "serviceName": "Potong Rambut",
        "price": 35000
      },
      "customerName": "Rizky Pratama",
      "customerPhone": "081234567890",
      "barberName": "Andi",
      "serviceNameDb": "Potong Rambut"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

### Daftar customer admin

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Rizky Pratama",
      "phone": "081234567890",
      "email": "rizky.pratama@email.com",
      "isRegistered": true,
      "hairNotes": null,
      "lastLoginAt": "2026-12-02T04:00:00.000Z",
      "createdAt": "2026-11-01T04:00:00.000Z",
      "updatedAt": "2026-12-02T04:00:00.000Z",
      "bookingCount": 3
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

### Notifikasi admin

```json
{
  "data": [
    {
      "notification": {
        "id": "uuid",
        "type": "CALLED",
        "title": "Giliran Anda Dipanggil!",
        "message": "...",
        "channel": "IN_APP",
        "status": "TERKIRIM",
        "createdAt": "2026-12-02T04:00:00.000Z"
      },
      "customerName": "Rizky Pratama",
      "queueCode": "A-001"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

### Dashboard admin

```json
{
  "data": {
    "date": "2026-12-02",
    "totals": {
      "bookings": 12,
      "queues": 9,
      "walkIns": 4,
      "bookingQueues": 5,
      "waiting": 3,
      "inService": 2,
      "completed": 3,
      "noShow": 1
    },
    "hourly": [
      { "hour": "10:00", "bookings": 2, "walkIns": 0 }
    ],
    "barberStatus": [
      {
        "id": "uuid",
        "name": "Andi",
        "chairNumber": 1,
        "specialty": "Fade",
        "status": "DILAYANI",
        "currentQueueCode": "A-005",
        "currentService": "Potong Rambut",
        "startedAt": "2026-12-02T04:30:00.000Z"
      }
    ],
    "nextQueues": [
      {
        "queue": { "queueCode": "A-006", "status": "MENUNGGU" },
        "customerName": "Budi",
        "barberName": "Andi"
      }
    ],
    "activity": []
  }
}
```

`barberStatus.status` hanya `DILAYANI` atau `TERSEDIA`.

### Laporan

`GET /api/admin/reports?from=2026-12-01&to=2026-12-31`

```json
{
  "data": {
    "period": { "from": "2026-12-01", "to": "2026-12-31" },
    "totals": {
      "bookings": 40,
      "walkIns": 12,
      "completed": 45,
      "cancellations": 3,
      "noShow": 2,
      "queues": 52
    },
    "perBarber": [
      {
        "barberId": "uuid",
        "name": "Andi",
        "chairNumber": 1,
        "bookingCount": 20,
        "walkInCount": 6,
        "completedCount": 24,
        "avgDurationMinutes": 32
      }
    ]
  }
}
```

- Default `from` = awal bulan berjalan, `to` = hari ini.
- Export CSV mengembalikan `text/csv`, bukan JSON.

### Body tambah/ubah barber

```json
{
  "name": "Andi",
  "specialty": "Fade & pompadour",
  "photoUrl": null,
  "chairNumber": 1,
  "rating": 4.8,
  "schedule": [
    { "day": 1, "start": "10:00", "end": "21:00" }
  ],
  "leaveStart": null,
  "leaveEnd": null,
  "isActive": true
}
```

`day`: 0 = Minggu, 6 = Sabtu (Asia/Jakarta).

### Body tambah/ubah staff

```json
{
  "fullName": "Andi Admin",
  "email": "andi.admin@linecut.id",
  "shift": "Pagi",
  "role": "ADMIN",
  "isActive": true
}
```

- `role`: `ADMIN` atau `STAFF`.
- Saat update, `password` opsional.

---

## 8. Endpoint super admin

Hanya sesi `SUPER_ADMIN`.

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/super-admin/dashboard` | Total admin/barber/customer/booking/queue + aktivitas |
| GET | `/api/super-admin/admins` | Daftar admin + `actionsToday` |
| POST | `/api/super-admin/admins` | Tambah admin |
| GET | `/api/super-admin/admins/:id` | Detail admin |
| PATCH | `/api/super-admin/admins/:id` | Ubah admin |
| PATCH | `/api/super-admin/admins/:id/status` | `{ "isActive": true }` |
| GET | `/api/super-admin/monitoring?category=&actor=&search=&from=&to=&page=&pageSize=` | Audit log (paginasi) |
| GET | `/api/super-admin/settings` | Pengaturan sistem |
| PUT | `/api/super-admin/settings` | Ubah pengaturan |
| GET | `/api/super-admin/reports?from=&to=` | Laporan keseluruhan |

### Body tambah admin

```json
{
  "fullName": "Admin Baru",
  "email": "admin.baru@linecut.id",
  "password": "Admin123!",
  "shift": "Siang"
}
```

### Pengaturan sistem

`GET /api/super-admin/settings`:

```json
{
  "data": {
    "barbershop": {
      "name": "Imam Babershop - Probolinggo",
      "address": "Jl.A.A Maramis No 72",
      "phone": "089666831352",
      "capacityChairs": 3
    },
    "operating_hours": {
      "monFri": { "open": "10:00", "close": "21:00" },
      "satSun": { "open": "09:00", "close": "22:00" }
    },
    "queue_rules": {
      "noShowGraceMinutes": 10,
      "cancellationDeadlineMinutes": 120,
      "slotGapMinutes": 10,
      "maxActiveBookingPerPhone": 2,
      "slotIntervalMinutes": 30
    },
    "notification_settings": {
      "tenMinutes": true,
      "called": true,
      "bookingConfirmed": true,
      "bookingReminderH2": true,
      "channels": ["IN_APP", "WEB_PUSH"]
    }
  }
}
```

`PUT /api/super-admin/settings`:

```json
{
  "settings": {
    "queue_rules": {
      "noShowGraceMinutes": 10,
      "cancellationDeadlineMinutes": 120,
      "slotGapMinutes": 10,
      "maxActiveBookingPerPhone": 2,
      "slotIntervalMinutes": 30
    }
  }
}
```

Hanya key yang dikirim yang diubah.

### Monitoring

Setiap baris adalah audit log:

```json
{
  "data": [
    {
      "id": "uuid",
      "actorType": "PROFILE",
      "actorId": "uuid",
      "actorName": "Andi Admin",
      "category": "QUEUE",
      "action": "CALL",
      "entityType": "queue",
      "entityId": "uuid",
      "description": "Memanggil antrean A-001.",
      "oldValues": null,
      "newValues": { "status": "DIPANGGIL" },
      "createdAt": "2026-12-02T04:05:00.000Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

---

## 9. Cron

`GET` atau `POST /api/cron/expire-queues`

- Menandai antrean `DIPANGGIL` yang melewati `noShowGraceMinutes` menjadi `NO_SHOW`.
- Autentikasi: `Authorization: Bearer <CRON_SECRET>` atau `?secret=<CRON_SECRET>`.
- Di production, `CRON_SECRET` wajib diisi (kalau tidak: `500 CONFIG_ERROR`).
- Di development, kalau `CRON_SECRET` kosong, endpoint bisa dipanggil tanpa secret.

---

## 10. Enum

> BookingStatus dan QueueStatus adalah **dua enum yang berbeda**. Jangan memakai satu
> enum untuk keduanya. Sumber kode: `packages/shared/src/enums.ts`.

### Role

`SUPER_ADMIN`, `ADMIN`, `STAFF`, `CUSTOMER` (customer bukan tabel profiles).

### Status booking

`MENUNGGU_KONFIRMASI`, `TERKONFIRMASI`, `CHECK_IN`, `SELESAI`, `DIBATALKAN`, `NO_SHOW`

Transisi:

```text
MENUNGGU_KONFIRMASI → TERKONFIRMASI → CHECK_IN → SELESAI
                     ↘ DIBATALKAN / NO_SHOW
```

`SELESAI` pada booking di-set otomatis saat antrean terkait selesai.

### Status antrean

`MENUNGGU`, `DIPANGGIL`, `DILAYANI`, `SELESAI`, `DIBATALKAN`, `NO_SHOW`

Transisi:

```text
MENUNGGU → DIPANGGIL → DILAYANI → SELESAI
          ↘ NO_SHOW / DIBATALKAN
```

### Sumber antrean

`BOOKING`, `WALK_IN`

### Tipe notifikasi

`TEN_MINUTES`, `CALLED`, `BOOKING_CONFIRMED`, `BOOKING_REMINDER`, `CANCELLED`, `NO_SHOW`, `INFO`

### Channel notifikasi

`IN_APP`, `WEB_PUSH`

Keduanya dikirim nyata: `IN_APP` disimpan untuk daftar notifikasi customer, `WEB_PUSH`
dikirim ke service worker browser pelanggan. Kanal `WHATSAPP` tidak lagi didukung.

### Status notifikasi

`TERJADWAL`, `TERKIRIM`, `GAGAL`

---

## 11. Kode error

| HTTP | Code | Kapan |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Body/query tidak valid; detail per field di `details` |
| 401 | `UNAUTHORIZED` | Belum login / sesi tidak valid |
| 401 | `INVALID_CREDENTIALS` | Login gagal |
| 403 | `FORBIDDEN` | Role tidak berhak |
| 403 | `ACCOUNT_INACTIVE` | Akun dinonaktifkan |
| 403 | `ORIGIN_NOT_ALLOWED` | Origin tidak ada di `FRONTEND_ORIGIN` |
| 404 | `NOT_FOUND` | Data/aksi tidak ditemukan |
| 409 | `SLOT_CONFLICT` | Slot baru saja terisi |
| 409 | `BOOKING_LIMIT` | Batas booking aktif per nomor HP |
| 409 | `CANCELLATION_DEADLINE` | Lewat batas waktu pembatalan |
| 409 | `INVALID_TRANSITION` | Transisi status tidak sah |
| 409 | `INVALID_STATUS` | Status saat ini tidak mendukung aksi |
| 409 | `ALREADY_CHECKED_IN` | Booking sudah punya antrean |
| 409 | `CHECK_IN_DATE` | Check-in bukan pada hari jadwal |
| 409 | `BARBER_BUSY` | Barber masih melayani antrean lain |
| 409 | `ACCOUNT_EXISTS` | Email/HP sudah terdaftar |
| 409 | `EMAIL_USED` | Email sudah dipakai |
| 409 | `SELF_DEACTIVATE` | Super admin menonaktifkan dirinya sendiri |
| 409 | `LAST_ADMIN` | Harus tersisa minimal satu admin aktif |
| 409 | `DUPLICATE` | Pelanggaran unique constraint |
| 429 | `RATE_LIMITED` | Terlalu banyak request |
| 500 | `INTERNAL_ERROR` | Kesalahan server |
| 500 | `CONFIG_ERROR` | Konfigurasi server belum lengkap |
| 502 | `MAIL_FAILED` | Pengiriman email reset password gagal |
| 503 | `DATABASE_UNAVAILABLE` | Database tidak bisa dihubungi |

---

## 12. Aturan bisnis yang memengaruhi UI

1. Booking baru berstatus `MENUNGGU_KONFIRMASI`; admin harus mengonfirmasi.
2. Antrean dibuat saat **check-in booking** atau **walk-in**, bukan saat booking dibuat.
3. Kode antrean harian: `A-001`, `A-002`, dst. Reset setiap hari.
4. Kode booking: `LC-2026-084` (tahun berjalan).
5. Satu barber hanya boleh punya satu antrean `DILAYANI`.
6. Customer hanya bisa membatalkan booking maksimal `cancellationDeadlineMinutes` (default 120 menit) sebelum jadwal.
7. `DIPANGGIL` otomatis menjadi `NO_SHOW` setelah `noShowGraceMinutes` (default 10 menit) bila cron berjalan.
8. Booking wajib login customer terdaftar; tidak ada booking tanpa akun.
9. Pembayaran tidak ditangani backend (di luar cakupan).
10. Tracking publik tidak menampilkan nomor telepon lengkap.

---

## 13. Catatan integrasi frontend

- **Belum ada SSE.** PRD menyebut `/api/realtime/*`, tetapi implementasi belum tersedia. Gunakan polling:
  - tracking customer: `GET /api/queues/track/:code` setiap 5–15 detik;
  - admin queue: `GET /api/admin/queues` setiap 5–15 detik;
  - TanStack Query: `refetchInterval: 15000`.
- **Envelope daftar:** paginasi memakai `{ data, meta }`; daftar sederhana memakai `{ data }`. Jangan bungkus dua kali.
- **Envelope error:** backend mengirim `{ error: { code, message, details } }`. Client foundation saat ini membaca `data.code`/`data.message`, jadi interceptor perlu membaca `data.error`.
- **Endpoint booking/queue:** fondasi frontend masih memakai `/api/queue/:code`, `/api/queue/today`, dan payload booking `{ customerName, phone, visitDate, timeSlot }`. Backend memakai `/api/queues/track/:code`, `/api/queues/live`, dan `{ serviceId, barberId, startAt }`.
- **Nama status:** frontend memakai `WAITING/CALLED/IN_SERVICE/...`; backend memakai `MENUNGGU/DIPANGGIL/DILAYANI/...`.
- **`pageSize`**, bukan `page_size`.
- **Nama parameter** memakai camelCase: `barberId`, `serviceId`.
- **Booking** mengirim `startAt` ISO dengan offset, bukan `date` + `time` terpisah.
- **Login customer** memakai `identifier`, bukan `email`.
- **`/api/auth/me`** mengembalikan dua bentuk (`CUSTOMER` atau `PROFILE`). AuthProvider harus menangani keduanya.
- **Tracking** menerima `queueCode`/`trackingCode`, belum `bookingCode`.
- **Detail tracking** punya dua bentuk (publik vs pemilik/admin); normalkan di adapter.
- **Forgot password** mengirim email reset lewat SMTP dan selalu mengembalikan `{ sent: true }` untuk email apa pun; tidak ada `resetToken` di respons API.
- **Pengaturan** hanya tersedia untuk `SUPER_ADMIN`. Belum ada endpoint `/api/admin/settings`.
- **Cookie lintas domain:** kalau frontend dan backend beda domain, set `COOKIE_SAMESITE=none`, HTTPS, dan `FRONTEND_ORIGIN` persis. Paling aman tetap same-origin lewat rewrite/proxy `/api`.

### Perbedaan dengan PRD lama

| PRD | Implementasi (berlaku) |
| --- | --- |
| `POST /api/auth/login` | `POST /api/auth/admin/login` |
| `?barber_id=&service=` | `?barberId=&serviceId=` |
| `?page_size=` | `?pageSize=` |
| `GET /api/admin/history` | Tidak ada; customer memakai `/api/history` |
| `POST /api/admin/queues/:id/check-in` | Check-in lewat `/api/admin/bookings/:code/check-in` |
| `/api/super-admin/barbers` | `/api/admin/barbers` |
| `/api/realtime/queue/:code` (SSE) | Belum ada; polling `/api/queues/track/:code` |
| Booking tanpa login | Wajib login customer terdaftar |

---

## 14. Checklist frontend

- [ ] Proxy Vite `/api` → `http://localhost:3001`.
- [ ] Backend `FRONTEND_ORIGIN=http://localhost:5173`.
- [ ] Axios `withCredentials: true`.
- [ ] Interceptor unwrap `response.data.data` dan `meta`.
- [ ] Interceptor 401 → redirect login sesuai role.
- [ ] Tipe mengikuti enum di bagian 10.
- [ ] Tanggal dikirim ISO + offset; ditampilkan `Asia/Jakarta`.
- [ ] Tracking dan admin queue memakai polling.
- [ ] Daftar paginasi membaca `meta.totalPages`.
- [ ] Web Push customer memakai service worker + VAPID public key dari backend.

---

## Lampiran: contoh API client

```ts
import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      // arahkan ke /login atau /admin/login sesuai area
    }
    return Promise.reject(error);
  },
);

export type ApiEnvelope<T> = { data: T };
export type ApiPage<T> = {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
};
export type ApiErrorBody = {
  error: { code: string; message: string; details: unknown };
};
```
