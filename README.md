# KANYADANA — starter v2

Website katalog Parcel & Hampers dengan halaman admin yang login-nya khusus admin Supabase.

## Menjalankan
1. Install Node.js LTS.
2. Ekstrak ZIP dan buka folder project.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env.local`.
5. Isi URL project Supabase dan publishable/anon key dari Project Settings → API.
6. Jalankan `npm run dev`, lalu buka http://localhost:3000.

## Supabase
- Bucket Storage: `products` (public read).
- Tabel: `public.products` dengan kolom `id`, `name`, `price`, `category`, `image_url`, `created_at`, `updated_at`.
- Tabel admin: `public.admin_users`; fungsi RPC `is_admin()`.
- Akun admin harus sudah ada di Authentication dan UID-nya didaftarkan ke `admin_users`.
- RLS perlu mengizinkan SELECT publik dan INSERT/UPDATE/DELETE produk hanya untuk admin. Storage upload/update/delete juga admin-only.
- Jangan pernah memasukkan `service_role` key ke browser atau `.env` yang diawali `NEXT_PUBLIC_`.

## Fitur prototipe
- Public one-page landing, katalog, custom parcel ringkas, cart drawer, invoice ringkasan, WhatsApp.
- `/admin`: login admin, tambah/edit/hapus produk, upload satu foto per produk.
- Customer tidak perlu login.
- WhatsApp default: 6281936312975.
- Link Instagram masih placeholder dan perlu diganti dengan akun resmi.

## Catatan sebelum produksi
- Konfigurasi RLS/Storage di Supabase harus diuji; jangan menonaktifkan RLS.
- Custom Parcel saat ini menyimpan catatan dan estimasi harga dari input pengunjung; nominalnya bukan harga final dan harus dikonfirmasi admin.
- Keranjang saat ini tersimpan di state browser dan akan kosong saat refresh. Persistensi cart dan order history belum dibuat.
- Tambahkan validasi upload ukuran/tipe di client/server dan hapus file lama saat mengganti foto.
- Gunakan middleware/session SSR yang lebih kuat untuk proteksi route jika ingin mencegah render login area sebelum pemeriksaan; operasi data tetap dilindungi RLS.
