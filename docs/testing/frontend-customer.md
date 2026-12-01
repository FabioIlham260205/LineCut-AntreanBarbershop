# Pengujian Frontend Customer

## Otomatis

```bash
cd frontend
npm run typecheck
npm run lint
npm run test:run
npm run build
```

Unit test saat ini mencakup:

- Validasi form booking (nama, HP, tanggal, jam).
- Normalisasi nomor HP.
- Format tanggal/jam dan slot Asia/Jakarta.
- Form booking: error validasi lalu submit data valid.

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

## Regresi integrasi backend

Saat backend siap:

1. Set `VITE_USE_MOCK=false` dan `VITE_API_BASE_URL` sesuai backend.
2. Ulangi skenario di atas.
3. Pastikan error 409 dan 404 dari backend tampil dengan pesan yang benar.
4. Pastikan polling berhenti saat status `COMPLETED`/`CANCELLED`/`NO_SHOW`.
