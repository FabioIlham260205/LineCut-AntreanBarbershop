# Unit test Security

Dokumen ini mencatat unit test untuk aspek keamanan LineCut. Kode test tetap berada di
folder test yang sudah dipakai tiap workspace; folder `docs/security/` ini hanya berisi
dokumentasinya.

## Cara menjalankan

```bash
cd backend
npm test
npm run typecheck

cd ../frontend
npm run test:run
npm run typecheck
```

Hasil terakhir: backend 12 test lulus, frontend 41 test lulus.

## Cakupan

| Test | File | Yang dibuktikan |
|---|---|---|
| Guard role admin | `backend/tests/auth.test.ts` | `ADMIN` dan `SUPER_ADMIN` lolos; `STAFF` dan `CUSTOMER` ditolak (403). |
| Sesi tidak valid | `backend/tests/auth.test.ts` | Token rusak menghasilkan `null` dan `requireSession` menolak (401). |
| Pembatasan percobaan | `backend/tests/rate-limit.test.ts` | Setelah 10 percobaan per kunci, request berikutnya kena 429; kunci lain tetap lolos. |
| IP klien | `backend/tests/rate-limit.test.ts` | Alamat diambil dari nilai pertama `x-forwarded-for`. |
| Secret cron | `backend/tests/cron.test.ts` | Dev boleh tanpa secret; production tanpa secret kena 500 `CONFIG_ERROR`; secret salah kena 401. |
| Input booking guest | `backend/tests/guest-booking.test.ts` | HP `08`/`62`/`+62` dinormalkan; HP invalid ditolak; jam memakai offset `+07:00`. |
| DTO tidak bocor | `backend/tests/contract.test.ts` | Tracking publik tidak mengembalikan `trackingCode`. |
| API client | `frontend/tests/unit/api-client.test.ts` | Error envelope dibaca dari `error.code`/`error.message`; 401 memancarkan event `linecut:unauthorized`. |

## Kode yang diuji

- `backend/lib/rate-limit.ts` — pembatasan 10 percobaan per 15 menit per IP + identifier.
- `backend/lib/auth.ts` — JWT `HttpOnly`, verifikasi sesi, dan guard role.
- `backend/lib/cron.ts` — pemeriksaan secret cron.
- `backend/services/auth.service.ts` — password diverifikasi sebelum status/role dicek, supaya email admin tidak bisa dibedakan dari email yang tidak terdaftar.
- `backend/app/api/auth/customer/login/route.ts`, `backend/app/api/auth/admin/login/route.ts`, `backend/app/api/auth/customer/forgot-password/route.ts`, `backend/app/api/bookings/guest/route.ts` — pemanggil pembatasan percobaan.
- `frontend/src/lib/api/client.ts` — penanganan error API dan sesi habis.

## Batas yang perlu diketahui

- `shortcut:` pembatasan memakai memori proses, hilang saat restart, dan tidak bersama antar proses. Pindah ke store bersama kalau backend dijalankan lebih dari satu instance.
- IP dibaca dari `x-forwarded-for`; andalkan proxy yang mengisi header ini, bukan kiriman langsung dari klien.
- `?secret=` pada cron masih didukung karena kontrak API v1.0 mengizinkan. Secret bisa masuk log URL — pakai header `Bearer` untuk cron produksi.
- `forgot-password` mengembalikan `resetToken` hanya saat `NODE_ENV !== production` (belum ada adapter email).
