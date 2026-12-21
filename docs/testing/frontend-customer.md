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

- Validasi form booking (nama, HP, tanggal, jam) dan normalisasi nomor HP.
- Format tanggal/jam dan slot Asia/Jakarta.
- Form booking: error validasi lalu submit data valid.
- API client: unwrap envelope, error 404/401, dan event `linecut:unauthorized`.
- Konversi VAPID public key base64url untuk Web Push.

Test backend mencakup:

- Kontrak DTO (trackingCode tidak bocor di tracking publik).
- Guard role admin: STAFF/CUSTOMER ditolak, token rusak ditolak.
- Pembatasan percobaan login/forgot/guest (429 setelah 10 kali per kunci).
- Cron secret: production wajib, dev boleh kosong, secret salah ditolak.
- Input guest: normalisasi HP dan offset Asia/Jakarta.
- Web Push: payload, status kedaluwarsa 404/410, konfigurasi VAPID.
- Mail: tautan reset password dan `CONFIG_ERROR` saat SMTP belum diisi.

## Manual (backend nyata)

Jalankan backend (`npm run dev` di `backend/`) dan frontend (`npm run dev` di `frontend/`).
Data seed tersedia lewat `npm run db:seed`; semua aksi memakai database Neon sungguhan.

| Skenario | Langkah | Harapan |
|---|---|---|
| Landing | Buka `/` | Hero, CTA, info tampil; tidak ada error console. |
| Booking sukses | Isi form valid → submit | Redirect ke `/booking/:code`, kode tersimpan. |
| Slot penuh | Pilih jam yang sudah terisi → submit | Alert konflik dari backend, form tetap terisi. |
| Validasi | Submit form kosong | Pesan error per field. |
| Detail | Buka `/booking/:code` milik sendiri | Status, nomor, estimasi tampil. |
| Polling | Buka `/queue/:code` | Status diperbarui tiap 15 detik. |
| Batal | Booking baru → detail → batalkan | Dialog konfirmasi, status jadi `DIBATALKAN`. |
| Kode salah | Buka `/queue/kode-salah` | Pesan kode tidak ditemukan. |
| Mobile | Lebar 360px | Tidak ada horizontal scroll, navigasi tetap rapi. |
| PWA | `npm run build && npm run preview` | Bisa install, app shell tampil offline. |

### Web Push

Web Push diuji lewat build/preview (HTTPS atau `localhost`) karena service worker tidak aktif
di mode dev Vite.

| Skenario | Langkah | Harapan |
|---|---|---|
| Aktifkan push | Login customer → `/my/notifications` → klik “Aktifkan notifikasi browser” | Izin diminta, status badge jadi “Aktif”, baris `push_subscriptions` tersimpan. |
| Terima push | Picu notifikasi (mis. admin memanggil antrean / kirim notifikasi 10 menit) | Notifikasi browser muncul saat tab tidak fokus; klik membuka `/my/notifications`. |
| Nonaktifkan | Klik “Nonaktifkan” | Status jadi “Nonaktif”; langganan dihapus dari backend dan `unsubscribe()` dipanggil. |
| Logout | Logout customer | Langganan push dilepas dari backend. |
| Izin ditolak | Blokir izin notifikasi di browser lalu buka halaman | Badge “Diblokir” dan instruksi membuka pengaturan situs. |
| Tanpa VAPID | Kosongkan env VAPID di backend lalu klik aktifkan | Pesan `CONFIG_ERROR` yang jelas tampil di panel. |

### Auth, admin, dan aksesibilitas

| Skenario | Langkah | Harapan |
|---|---|---|
| Login admin | Buka `/admin/login`, isi kredensial admin | Masuk ke dashboard admin. |
| Login admin gagal | Password salah | Pesan "Email atau kata sandi salah", tetap di halaman login. |
| Role ditolak | Login sebagai STAFF, buka `/admin/...` | Dialihkan/halaman 403, tidak melihat data admin. |
| Customer guard | Tanpa sesi, buka area customer | Dialihkan ke `/login`. |
| Lupa password | Buka `/forgot-password`, kirim email | Pesan sukses generik; email terisi bila SMTP aktif. Tanpa SMTP tampil error konfigurasi. |
| Dialog ESC | Buka dialog konfirmasi batal, tekan ESC | Dialog tutup, status tidak berubah. |
| Skip link | Tekan Tab di halaman customer/admin | Link "Lewati ke konten" muncul dan fokus ke `#main-content`. |
| Reduced motion | Aktifkan `prefers-reduced-motion` | Animasi berkurang, alur tetap bisa dipakai. |

## Regresi integrasi backend

1. Pastikan backend berjalan dan `FRONTEND_ORIGIN` berisi origin frontend.
2. Ulangi skenario di atas memakai data hasil login/booking nyata.
3. Pastikan error 409 dan 404 dari backend tampil dengan pesan yang benar.
4. Pastikan polling berhenti saat status `SELESAI`/`DIBATALKAN`/`NO_SHOW`.

## Status ketentuan dosen

- [x] **Security:** detail di [`docs/security/unit-test-security.md`](../security/unit-test-security.md); rate limit 10 percobaan/15 menit pada login customer, login admin, lupa password, dan booking guest; urutan cek `loginProfile` diubah agar password diverifikasi sebelum status/role; test role guard, token, cron secret, dan rate limit tersedia.
- [x] **Unit test:** test backend dijalankan dengan `npm test`, test frontend dengan `npm run test:run`; daftar cakupan ada di atas.
- [x] **UI/UX:** enum dan status auth di `docs/ui-ux/customer-flow.md` sudah sesuai kode; skenario auth/admin/aksesibilitas ditambahkan di atas; polling antrean admin disamakan ke 15 detik.
- [ ] **Tidak dikerjakan:** secret cron masih bisa lewat query string (`?secret=`) karena kontrak API v1.0 mengizinkannya. Risiko: secret bisa masuk log URL; pakai header Bearer untuk cron produksi.
