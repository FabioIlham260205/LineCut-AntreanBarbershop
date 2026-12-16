# Pengujian Frontend Customer

## Otomatis

```bash
# Frontend
cd frontend
npm run typecheck
npm run lint
npm run test:run
npm run build

# Backend
cd backend
npm run typecheck
npm test
```

Detail test security ada di [`docs/security/unit-test-security.md`](../security/unit-test-security.md).

Unit test frontend mencakup:

- Validasi form booking (nama, HP, tanggal, jam).
- Normalisasi nomor HP.
- Format tanggal/jam dan slot Asia/Jakarta.
- Form booking: error validasi lalu submit data valid.
- API client: unwrap envelope, error 404/401, dan event `linecut:unauthorized`.

Test backend mencakup:

- Kontrak DTO (trackingCode tidak bocor di tracking publik).
- Guard role admin: STAFF/CUSTOMER ditolak, token rusak ditolak.
- Pembatasan percobaan login/forgot/guest (429 setelah 10 kali per kunci).
- Cron secret: production wajib, dev boleh kosong, secret salah ditolak.
- Input guest: normalisasi HP dan offset Asia/Jakarta.

## Manual (mode mock)

Jalankan `npm run dev` dengan `VITE_USE_MOCK=true`.

| Skenario | Langkah | Harapan |
|---|---|---|
| Landing | Buka `/` | Hero, CTA, info tampil; tidak ada error console. |
| Booking sukses | Isi form valid → submit | Redirect ke `/booking/:code`, kode tersimpan. |
| Slot penuh | Pilih jam `10:00` → submit | Alert 409, form tetap terisi. |
| Validasi | Submit form kosong | Pesan error per field. |
| Detail | Buka `/booking/LC-DEMO1` | Status, nomor, estimasi tampil. |
| Polling | Buka `/queue/LC-DEMO3` | Status diperbarui tiap 15 detik. |
| Batal | Booking baru → detail → batalkan | Dialog konfirmasi, status jadi `CANCELLED`. |
| Tidak bisa batal | Buka `LC-DEMO1` | Tombol batal tidak muncul. |
| Kode salah | Buka `/queue/LC-SALAH` | Pesan kode tidak ditemukan. |
| Mobile | Lebar 360px | Tidak ada horizontal scroll, navigasi tetap rapi. |
| PWA | `npm run build && npm run preview` | Bisa install, app shell tampil offline. |

### Auth, admin, dan aksesibilitas

| Skenario | Langkah | Harapan |
|---|---|---|
| Login admin | Buka `/admin/login`, isi kredensial admin | Masuk ke dashboard admin. |
| Login admin gagal | Password salah | Pesan "Email atau kata sandi salah", tetap di halaman login. |
| Role ditolak | Login sebagai STAFF, buka `/admin/...` | Dialihkan/halaman 403, tidak melihat data admin. |
| Customer guard | Tanpa sesi, buka area customer | Dialihkan ke `/login`. |
| Lupa password | Buka `/forgot-password`, kirim email | Pesan sukses generik, tidak mengungkap email terdaftar. |
| Dialog ESC | Buka dialog konfirmasi batal, tekan ESC | Dialog tutup, status tidak berubah. |
| Skip link | Tekan Tab di halaman customer/admin | Link "Lewati ke konten" muncul dan fokus ke `#main-content`. |
| Reduced motion | Aktifkan `prefers-reduced-motion` | Animasi berkurang, alur tetap bisa dipakai. |

## Regresi integrasi backend

Saat backend siap:

1. Set `VITE_USE_MOCK=false` dan `VITE_API_BASE_URL` sesuai backend.
2. Ulangi skenario di atas.
3. Pastikan error 409 dan 404 dari backend tampil dengan pesan yang benar.
4. Pastikan polling berhenti saat status `SELESAI`/`DIBATALKAN`/`NO_SHOW`.

## Status ketentuan dosen

- [x] **Security:** detail di [`docs/security/unit-test-security.md`](../security/unit-test-security.md); rate limit 10 percobaan/15 menit pada login customer, login admin, lupa password, dan booking guest; urutan cek `loginProfile` diubah agar password diverifikasi sebelum status/role; test role guard, token, cron secret, dan rate limit tersedia.
- [x] **Unit test:** test backend dijalankan dengan `npm test`, test frontend dengan `npm run test:run`; daftar cakupan ada di atas.
- [x] **UI/UX:** enum dan status auth di `docs/ui-ux/customer-flow.md` sudah sesuai kode; skenario auth/admin/aksesibilitas ditambahkan di atas; polling antrean admin disamakan ke 15 detik.
- [ ] **Tidak dikerjakan:** secret cron masih bisa lewat query string (`?secret=`) karena kontrak API v1.0 mengizinkannya. Risiko: secret bisa masuk log URL; pakai header Bearer untuk cron produksi.

