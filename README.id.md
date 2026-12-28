# PustakaFlow

**Bahasa:** [English](./README.md) | Bahasa Indonesia

Sistem manajemen perpustakaan digital yang dibangun dengan **Next.js 15** (App Router), **Rust (Axum + SQLx)**, dan **PostgreSQL (Supabase)**.

## Fitur Utama

- **Katalog Publik**: Pencarian berdasarkan judul, penulis, atau ISBN, filter kategori dan stok langsung, serta halaman detail buku.
- **Kontrol Akses Berbasis Role**:
  - **Guest**: Akses publik ke Beranda, Katalog, Tentang, dan Kontak.
  - **Member**: Pengajuan peminjaman (maksimal 3 buku bersamaan), perpanjangan +7 hari secara daring, pembatalan pengajuan, dan daftar tunggu (*waitlist*).
  - **Pustakawan (Admin)**: Persetujuan peminjaman & perpanjangan, konfirmasi pengembalian (+1 stok otomatis), CRUD buku, pengaturan denda harian, manajemen pengguna (termasuk hapus pengguna dengan pengembalian stok otomatis), dan log aktivitas.
- **Keamanan & Mode Demo**:
  - Password di-hash dengan **Argon2id** (termasuk *auto-rehash* dari SHA-256 lama saat login berhasil).
  - Token bearer bertanda tangan dengan `AUTH_SECRET`, serta guard `require_auth` dan `require_admin` pada endpoint sensitif (`/api/users`, `/api/loans`, `/api/activity-logs`, serta seluruh endpoint mutasi).
  - **Akun demo read-only** (`admin@pustakaflow.id` dan `anggota@pustakaflow.id`) yang dikunci di frontend maupun backend, lengkap dengan sensor penuh email (`••••••••`) dan data `[PROTOTYPE]` pada log aktivitas dan daftar pinjaman.
  - Pesan error aman mengikuti toggle bahasa (**ID / EN**) tanpa membocorkan nama tabel, kolom, atau error SQL mentah.
- **Dwibahasa & Tema**: Toggle Indonesia/Inggris serta mode Terang/Gelap.

## Struktur Proyek

```text
.
├── backend/                  # API Rust Axum + SQLx PostgreSQL
│   ├── src/
│   ├── tests/smoke.ps1       # Script smoke test API otomatis
│   └── Cargo.toml
├── frontend/                 # Next.js 15 App Router + Tailwind CSS 4
│   ├── public/images/
│   ├── src/
│   ├── vercel.json           # Konfigurasi Vercel (region Singapore: sin1)
│   └── package.json
├── prisma/
│   └── migration_parts/      # Migrasi SQL (app_settings, waitlist)
└── DEPLOYMENT.md             # Panduan deploy produksi
```

## Menjalankan Secara Lokal

### 1. Database (Supabase / PostgreSQL)
Jalankan migrasi SQL di `prisma/migration_parts/10_settings_and_waitlist.sql`. (Backend juga memastikan tabel tersedia otomatis secara idempoten saat startup.)

### 2. Backend (Rust)
Salin `backend/.env.example` menjadi `backend/.env` lalu isi:
```env
DATABASE_URL=postgresql://...
PORT=4000
FRONTEND_ORIGIN="http://localhost:3000"
AUTH_SECRET=<string-acak-minimal-32-karakter>
```
Jalankan server API:
```powershell
cd backend
cargo run
```

### 3. Frontend (Next.js)
Buat `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SUPABASE_URL=https://<project-anda>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key-anda>
```
Install dan jalankan:
```powershell
cd frontend
bun install
bun run dev
```

## Akun Demo (Hanya Lihat / Read-Only)

| Role | Email | Password |
|---|---|---|
| Admin (Demo) | `admin@pustakaflow.id` | `Admin123!` |
| Anggota (Demo) | `anggota@pustakaflow.id` | `Anggota123!` |

## Smoke Test API

```powershell
.\backend\tests\smoke.ps1 -BaseUrl "http://localhost:4000"
```

## Deployment

Frontend sudah dikonfigurasi untuk **Vercel region Singapore (`sin1`)** pada `frontend/vercel.json`. Panduan lengkap tersedia di [DEPLOYMENT.md](./DEPLOYMENT.md).
