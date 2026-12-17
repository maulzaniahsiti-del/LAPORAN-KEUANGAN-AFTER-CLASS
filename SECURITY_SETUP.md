# Pengaturan akses pengelola

Login hanya aktif setelah konfigurasi server selesai. Jangan simpan password atau secret di HTML maupun GitHub.

## 1. Aktifkan login di Vercel

Di proyek Vercel, buka **Settings → Environment Variables** dan tambahkan untuk **Production**:

| Nama | Nilai |
| --- | --- |
| `ADMIN_EMAIL` | Email pengelola yang diizinkan |
| `ADMIN_PASSWORD` | Password baru yang unik, minimal 16 karakter |
| `ADMIN_SESSION_SECRET` | Secret acak minimal 32 karakter |
Setelah menyimpan tiga variabel ini, jalankan deployment baru. Gunakan password baru; jangan gunakan password lama yang pernah ditanam di halaman.

## 2. Kunci Google Apps Script

1. Masuk ke situs sebagai pengelola, buka **Setup Google Sheets**, lalu salin kode Apps Script yang disediakan.
2. Ganti isi `Code.gs` di proyek Apps Script dengan kode tersebut.
3. Buat secret acak minimal 32 karakter. Di **Project Settings → Script Properties**, simpan sebagai `GAS_WRITE_SECRET`; nanti masukkan nilai yang sama ke Vercel.
4. Buka **Deploy → Manage deployments**, edit deployment web app, pilih versi baru, lalu deploy.

## 3. Hubungkan server Vercel

Tambahkan dua variabel berikut di **Vercel → Settings → Environment Variables**:

| Nama | Nilai |
| --- | --- |
| `GAS_WEB_APP_URL` | URL deployment Google Apps Script yang aktif |
| `GAS_WRITE_SECRET` | Secret acak minimal 32 karakter, sama dengan Script Property |

Setelah menyimpan variabel, jalankan deployment Vercel baru.

`doPost` akan menolak penulisan tanpa secret server. Jangan mengaktifkan penggunaan transaksi sampai kode Apps Script dan Script Property baru sudah terpasang.
