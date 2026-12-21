# Panduan Deploy Gratis: Vercel + Supabase

Aplikasi ini sekarang mendukung **2 mode otomatis**:
- **Di AI Studio**: tetap memakai Cloud SQL yang lama (data lama **tidak dihapus**).
- **Di Vercel**: otomatis memakai **Supabase** (database PostgreSQL + main bareng *Realtime* gratis) begitu 2 variabel di bawah dipasang.

---

## Langkah 1 — Buat Proyek Supabase (Gratis)
1. Buka **https://supabase.com** lalu buat proyek baru (pilih wilayah **Singapore** agar cepat dari Indonesia).
2. Buka menu **SQL Editor → New query**.
3. Salin seluruh isi file **`supabase/schema.sql`**, tempel ke SQL Editor, lalu klik **Run**.
4. *(Buat akun Admin pertama)* Jalankan 1 perintah ini di SQL Editor (ganti password sesuai keinginan Anda):
   ```sql
   SELECT public.iv_admin_setup('admin', 'Administrator', 'GANTI_PASSWORD_ADMIN_ANDA');
   ```
5. Buka menu **Project Settings → API**, lalu salin 2 nilai ini:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key**

---

## Langkah 2 — Pasang di Vercel
1. Pastikan perubahan kode terbaru sudah di-**push ke GitHub**.
2. Buka proyek Anda di **Vercel → Settings → Environment Variables**.
3. Tambahkan 2 variabel ini:
   - `VITE_SUPABASE_URL` = *(Project URL dari Supabase)*
   - `VITE_SUPABASE_ANON_KEY` = *(anon / public key dari Supabase)*
4. Buka tab **Deployments → Redeploy**.

Selesai! Buka link `vercel.app` Anda — login Admin, Guru, Siswa, Kelas, Nilai, dan main bareng *real-time* langsung aktif gratis.
