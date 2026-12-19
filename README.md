

# Struktur Folder Project LineCut

```text
LineCut/
├── frontend/                         # Fabio + Tio
│   ├── package.json                  # Konfigurasi frontend
│   ├── public/                       # Fabio
│   │   ├── manifest.json             # Konfigurasi PWA
│   │   └── icons/                    # Ikon aplikasi
│   ├── src/
│   │   ├── app/                      # Router, providers, layout (Fabio)
│   │   ├── components/               # UI dasar + shared (Fabio + Tio)
│   │   ├── features/
│   │   │   ├── landing/              # Fabio
│   │   │   ├── booking/              # Fabio
│   │   │   ├── queue/                # Fabio
│   │   │   ├── dashboard/customer/   # Fabio
│   │   │   ├── auth/                 # Tio
│   │   │   ├── dashboard/admin/      # Tio
│   │   │   ├── reports/              # Tio
│   │   │   └── settings/             # Tio
│   │   ├── hooks/                    # Hook bersama (Fabio)
│   │   ├── lib/                      # API client, validator, util (Fabio + Tio)
│   │   ├── mocks/                    # Mock MSW untuk development (Fabio)
│   │   ├── types/                    # Tipe data bersama
│   │   ├── App.tsx                   # Fabio
│   │   ├── index.css                 # Design token (Fabio)
│   │   └── main.tsx                  # Fabio
│   └── tests/                        # Unit + e2e
│
├── backend/                          # Bagas
│   ├── package.json                  # Konfigurasi backend
│   ├── app/
│   │   └── api/
│   │       ├── bookings/             # API pemesanan
│   │       ├── queue/                # API antrean
│   │       ├── notifications/        # API notifikasi
│   │       └── auth/                 # API login staf
│   ├── lib/
│   │   └── db.js                     # Koneksi database Neon
│   └── .env.example                  # Contoh konfigurasi environment
│
├── packages/
│   └── shared/                       # Kontrak API bersama (Bagas)
│       └── src/                      # enum, DTO, schema, path endpoint
│
├── docs/                             # Semua anggota
│   ├── ui-ux/                        # Fabio
│   ├── api/                          # Bagas
│   └── testing/                      # Semua anggota
│
├── README.md                         # Dokumentasi project
└── .gitignore                        # Bagas
```

## Pembagian Tanggung Jawab

| Anggota | Bagian yang Dikerjakan |
|---|---|
| Fabio Ilham Muhammad | Halaman customer, booking, informasi antrean, pembatalan antrean, dan UI/UX customer. |
| Bagas Eka Putra | Backend API, sistem antrean, pengelolaan status antrean, database Neon PostgreSQL, dan dokumentasi API. |
| Mochamad Tio Saputra | Halaman admin dan barber, login staf, dashboard, laporan, pengaturan, dan UI notifikasi. |
| Semua anggota | Integrasi sistem, pengujian aplikasi, dokumentasi, dan README. |

## Teknologi yang Digunakan

- **Frontend:** React.js + TypeScript + Vite
- **Backend:** Next.js
- **Database:** Neon PostgreSQL
- **Platform:** Progressive Web App (PWA)
- **Mock development:** MSW (Mock Service Worker)
- **Testing:** Vitest + Testing Library

## Menjalankan Frontend

Dari root repo (npm workspaces):

```bash
npm install
npm run dev:frontend
```

Atau manual:

```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Default `.env.example` mengaktifkan mock (`VITE_USE_MOCK=true`), jadi frontend bisa dicoba
tanpa backend. Gunakan kode demo `LC-DEMO1` untuk mencoba halaman cek antrean.

Dokumentasi terkait:

- [`frontend/README.md`](frontend/README.md) — setup, script, route, dan struktur.
- [`backend/README.md`](backend/README.md) — setup API, database, dan endpoint.
- [`docs/ui-ux/customer-flow.md`](docs/ui-ux/customer-flow.md) — alur UI/UX customer.
- [`docs/api/contract.md`](docs/api/contract.md) — **kontrak API resmi v1.0 (FINAL)**.
- [`docs/api/CHANGELOG.md`](docs/api/CHANGELOG.md) — riwayat perubahan kontrak.
- [`docs/testing/frontend-customer.md`](docs/testing/frontend-customer.md) — skenario pengujian.
- [`docs/security/unit-test-security.md`](docs/security/unit-test-security.md) — unit test security.

Kontrak tipe (enum, DTO, schema, path) berada di [`packages/shared`](packages/shared) dan
dipakai oleh frontend maupun backend.

## Keterangan

- Customer dapat melakukan pemesanan, melihat nomor dan posisi antrean, memperkirakan waktu tunggu, serta membatalkan antrean selama statusnya masih `WAITING`.
- Admin mengelola antrean, dashboard, laporan, dan pengaturan.
- Barber memperbarui status pelayanan dan memanggil pelanggan berikutnya.
- Notifikasi digunakan untuk memberikan informasi perkembangan antrean kepada pelanggan.
- Project ini ditujukan untuk satu cabang barbershop dan satu jenis layanan, yaitu potong rambut.
```
