# Panduan Deploy Production PustakaFlow

## 1. Database (Supabase)
Jalankan migrasi terbaru di **Supabase SQL Editor**:
- `prisma/migration_parts/10_settings_and_waitlist.sql`

## 2. Backend Rust (Railway / Render / Fly.io)
Root directory: `backend/`

Environment variables wajib:
```env
DATABASE_URL=postgresql://... (gunakan Session Pooler port 5432)
PORT=4000
FRONTEND_ORIGIN=https://<nama-project>.vercel.app
AUTH_SECRET=<string-acak-minimal-32-karakter>
```

## 3. Frontend Next.js (Vercel - Region Singapore `sin1`)
Root directory: `frontend/`

Region deployment sudah dikunci ke **Singapore (`sin1`)** di `frontend/vercel.json` bersama security headers.

Environment variables wajib:
```env
NEXT_PUBLIC_API_URL=https://<url-backend-rust>
NEXT_PUBLIC_SUPABASE_URL=https://<project-anda>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key-anda>
```

Setelah deploy di HTTPS, peringatan `Insecure download blocked` saat mengunduh laporan `.xlsx` otomatis hilang.

## 4. Uji Smoke Test Backend
```powershell
.\backend\tests\smoke.ps1 -BaseUrl "https://<url-backend-rust>"
```
