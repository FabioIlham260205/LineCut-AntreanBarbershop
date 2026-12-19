# Alur UI/UX Customer LineCut

Dokumen ini merangkum alur customer yang diimplementasikan di
`frontend/src/features/` dan menjadi acuan handoff ke bagian admin/barber (Tio).

## Prinsip

- **Mobile-first**: mayoritas customer membuka dari HP; target nyaman di lebar 360px.
- **Satu layanan**: hanya potong rambut, tanpa pemilihan layanan/barber.
- **Tanpa akun**: customer cukup mengisi nama + nomor HP dan menyimpan kode booking.
- **Transparan**: status, posisi, dan estimasi tunggu selalu terlihat.
- **Aman dibatalkan**: tombol batal hanya muncul saat status `WAITING`.

## Alur utama

```text
Landing
  ├─ CTA "Ambil antrean" → Form booking
  │     └─ Sukses → Detail booking (kode + nomor antrean)
  │           ├─ Pantau antrean → Halaman queue (polling 15 dtk)
  │           └─ Batalkan → Konfirmasi → status CANCELLED
  └─ CTA "Cek antrean" → Input kode → Status antrean
```

### 1. Landing (`/`)

- Hero + CTA booking/cek antrean.
- Kartu contoh nomor antrean.
- Info layanan, jam buka, estimasi, pembayaran.
- Tiga langkah alur.
- CTA penutup.

### 2. Booking (`/booking`)

Field: nama, nomor HP, tanggal, jam.
Validasi:

- Nama 2–60 karakter.
- Nomor HP Indonesia (`08`, `62`, `+62`).
- Tanggal hari ini s/d 30 hari ke depan.
- Slot 09.00–19.30 per 30 menit, slot hari ini yang sudah lewat disembunyikan.
- Error 409 dari server ditampilkan sebagai pesan slot penuh.

State: idle, submitting, error validasi, error server, sukses (redirect ke detail).

### 3. Detail booking (`/booking/:code`)

- Kode booking, status, nomor antrean, posisi, estimasi.
- Data kunjungan: nama, HP, tanggal, jam, layanan.
- Tombol pantau antrean.
- Tombol batal (hanya `WAITING`) dengan dialog konfirmasi.
- Status final tidak menampilkan tombol batal.

### 4. Cek antrean (`/queue`, `/queue/:code`)

- Input kode booking; otomatis memakai kode terakhir dari `localStorage`.
- Kartu status: nomor, posisi, estimasi, nomor yang sedang dilayani, total menunggu.
- Progress: Menunggu → Dipanggil → Dilayani → Selesai.
- Polling 15 detik saat status aktif; berhenti saat final.
- Menampilkan waktu update terakhir.

### 5. Antrean saya (`/my`)

- Ringkasan booking terakhir.
- Daftar kode tersimpan (maks. 10).
- Shortcut detail & pantau antrean.

## State yang wajib ditangani

| State | Perilaku |
|---|---|
| Loading | Skeleton, bukan layar kosong. |
| Empty | Pesan jelas + CTA. |
| Error validasi | Pesan per field, fokus tetap di form. |
| Error server | Alert + tombol coba lagi. |
| 404 kode | Pesan "kode tidak ditemukan", bukan error umum. |
| 409 slot | Pesan slot penuh, customer pilih jam lain. |
| Sukses | Toast/alert + redirect ke detail. |

## Aksesibilitas

- Semua input punya `<label>` dan error terhubung via `aria-describedby`.
- Dialog memakai `<dialog>` native (focus trap + ESC).
- Status dinamis memakai `aria-live`.
- Skip link ke konten utama.
- Kontras teks minimal mengikuti token warna.
- Mendukung `prefers-reduced-motion`.

## Design token

Ada di `frontend/src/index.css`:

- Warna: `--ink`, `--cream`, `--paper`, `--gold`, `--red`, `--green`.
- Tipografi: `--font-display` (serif) untuk judul, `--font-body` untuk teks.
- Radius: `--radius-sm/md/lg`.
- Shadow: `--shadow-sm/md`.

## Handoff ke admin/barber

- Gunakan komponen yang sama di `components/ui`.
- Tambahkan route admin/barber di `src/app/router.tsx` (koordinasi dengan Fabio).
- Auth staf sudah tersedia (`/admin/login`, `/login`, `/register`, `/forgot-password`); handler 401 di `lib/api/client.ts` sudah aktif.
- Status yang dipakai bersama (sumber: `packages/shared/src/enums.ts`): `MENUNGGU | DIPANGGIL | DILAYANI | SELESAI | DIBATALKAN | NO_SHOW`.
