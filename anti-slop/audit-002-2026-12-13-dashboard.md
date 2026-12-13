# Audit anti-slop 002 — Dashboard e-Rapor

- Tanggal: 2026-12-13
- URL: https://erapor.sman1bantarujeg.sch.id/dashboard
- Metode: mode AFTER. Halaman butuh login (tanpa sesi, `/dashboard` redirect ke `/login`), sehingga pengukuran dilakukan pada **harness**: markup disalin dari `app/dashboard/page.tsx`, `app/dashboard/layout.tsx`, dan pola shell sidebar, lalu dimuat dengan CSS produksi asli (`.next/static/chunks/3698a53f2d57c34f.css`). Harness diukur di Chromium pada 1440x900 dan 390x844.
- Sumber dibaca: `app/dashboard/page.tsx` (473 baris), `app/dashboard/layout.tsx` (57 baris), `components/app-sidebar.tsx`, `components/dashboard/header.tsx`
- Database: tidak disentuh.
- Semua angka di laporan ini adalah **bukti harness**, bukan halaman signed-in. Setiap temuan visual perlu satu kali konfirmasi setelah login ([CONFIRM]).

## Temuan

| No | Prioritas | Aturan | Baris | Temuan | Bukti terukur | Perbaikan |
|---|---|---|---|---|---|---|
| 1 | HIGH | R-25 | 233-241, 353-354, 364-365, 398, 401, 429, 451, 462 | Delapan teks di bawah kontras AA | "DASHBOARD ADMINISTRATOR" 10px 4.35:1; deskripsi header 11px 4.35:1; "11 Desember 2026, 06.02" 10px 2.45:1; label TABEL/RECORD/DURASI 9px 2.45:1 (ketiganya `text-slate-400` di atas `bg-slate-50`); "Memuat status sinkronisasi..." 11px 4.35:1 | Ganti `text-slate-400`/`text-slate-500` dengan `text-muted-foreground` (4.73:1) dan naikkan teks 9-10px ke 11-12px |
| 2 | HIGH | R-03 | 282-289, 342, 367, layout 33-36 | Target sentuh di bawah 44px di seluruh layar | item sidebar 239x32, tombol trigger sidebar 28x28, "Sinkron Sekarang" 133x28 (390px: 88x28), tautan "Sinkron sekarang" 119x14 | Item sidebar dan tombol aksi minimal 44px tinggi; tautan inline diberi padding sehingga area klik 44px |
| 3 | HIGH | R-27 | 82-105, 98-100 | Statistik tidak punya error state | `fetch('/api/siswa','/api/guru','/api/kelas')` gagal hanya `console.error`, kartu menampilkan 0 seolah data riil nol | Tambah state `statsError` + pesan "Jumlah siswa/guru/kelas gagal dimuat" dan tombol coba lagi, seperti pada halaman login |
| 4 | HIGH | R-39 | 236 | Judul halaman bukan tujuan layar, dan hanya 16px | `h1` berisi nama pengguna ("Deni Muhamad Ikbal") pada `text-base` (16px), sementara label peran di atasnya 10px uppercase. Tidak ada penanda "Dashboard" sebagai judul | `h1` = "Dashboard" (20-24px), nama pengguna pindah ke baris identitas, label peran jadi teks biasa (bukan eyebrow uppercase) |
| 5 | MEDIUM | R-38 | 326-329 | Data palsu di kartu Informasi Akun: semester ditulis mati "2025/2026 Genap" | baris hardcoded `2025/2026 Genap`, sedangkan header memakai `activeSemester` (nilai sebenarnya "2026/2027 Ganjil"). Dua nilai berbeda di satu layar | Pakai `activeSemester?.nama_semester` seperti header |
| 6 | MEDIUM | R-08 | 289 | Panah kanan dekoratif di setiap kartu akses cepat | 4 panah (`ArrowRight`) pada 4 kartu, tidak satu pun menandai arah khusus | Hapus panah; kartu sudah terbaca sebagai tautan dari hover dan bentuknya |
| 7 | MEDIUM | R-06 | 233, 429 | Uppercase + tracking pada teks kecil | 4 elemen uppercase: "DASHBOARD ADMINISTRATOR", "TABEL", "RECORD", "DURASI" (9px, `tracking-wider`) | Sentence case, ukuran minimal 11px |
| 8 | MEDIUM | R-04 | 244, 275, 322, 448, 459 | Ikon tidak menyampaikan informasi | `TrendingUp` di samping label statis "Semester Aktif" (tren menyiratkan deret waktu), `Zap` untuk heading "Akses Cepat", `BadgeCheck` di dalam chip level, dua dot dekoratif di Panduan Cepat | Hapus `TrendingUp` dan `Zap`; pertahankan ikon hanya di item menu dan tombol aksi; dot di Panduan Cepat dihapus |
| 9 | MEDIUM | R-29 | 319-320, 357-359, 362-365, 376-392, 428-430 | Palet melebihi 2-3 warna inti + 1 aksen: hijau `primary`, `green-50/600`, `amber-50/600/700`, `red-50/500`, `slate-100/400/500`, `destructive` | 5 keluarga hue pada satu layar | Pakai token: status berhasil `primary`, gagal `destructive`, peringatan satu token baru di globals.css; hapus `slate-*` dan `green-*` mentah |
| 10 | LOW | C-3, R-31 | 306-325 | Kartu "Informasi Akun" mengulang nama yang sudah jadi judul halaman, dan memuat semester yang juga ada di header | nama tampil 2x, semester tampil 2x pada satu layar | Sisakan informasi yang tidak ada di tempat lain (username, level) atau hapus kartu |
| 11 | LOW | C-1 | 233, 256, 266, 287, 311, 318, 398, 401, 429, 451, 462 | Ukuran teks mikro berlebihan: 9px dan 10px dipakai untuk 11 label | 4 elemen 9px, 7 elemen 10px | Naikkan minimum ke 11px, sisakan 10px hanya untuk angka pendukung |
| 12 | LOW | R-05 | 251-270, 278-293 | Dua grid kartu identik (3 kartu statistik, 4 kartu akses cepat) dengan bentuk sama | 7 kartu dengan radius, border, padding sama | Pertahankan bentuk seragam (RHYTHM 1 sesuai DESIGN.md) tetapi bedakan hierarki: statistik tanpa ikon, akses cepat dengan ikon. Minimal bedakan satu |

## Yang sudah lolos

- R-02 PASS: 0 em dash di seluruh halaman.
- R-17 PASS: angka statistik berasal dari API nyata (`/api/siswa`, `/api/guru`, `/api/kelas`), bukan angka karangan.
- R-27 PASS (sebagian): status sinkronisasi punya loading, error, dan empty state yang berbeda dan menyebut sebabnya.
- R-03 PASS (sebagian): tidak ada overflow horizontal di 390px (`scrollWidth == innerWidth == 390`).
- R-18, R-22 PASS: tidak ada testimoni atau ilustrasi generik.
- R-13, R-10 PASS: tidak ada glow, tidak ada backdrop-blur.
- R-39 PASS (sebagian): semua ikon dekoratif ber-`aria-hidden` di halaman login dan shell; hierarki heading tidak melompat (h1 -> h2 -> h3 -> h4).
- C-5 PASS: tidak ada klaim keamanan atau performa yang dikarang.

## Vonis

FAIL. Empat temuan Hard Gate: R-25 (8 teks gagal kontras), R-03 (belasan target di bawah 44px), R-27 (statistik tanpa error state), R-39 (judul halaman bukan tujuan layar).

Urutan perbaikan yang disarankan: 1, 3, 2, 4, lalu 5 sampai 9.

## Butuh konfirmasi

- [CONFIRM] Seluruh angka pada laporan ini diukur di harness, bukan halaman signed-in. Perlu satu tangkapan layar dashboard setelah login untuk memastikan spacing akhir dan warna chip level sama dengan harness.
- [CONFIRM] Temuan 1 baris "Tidak dapat memuat status sinkronisasi." terukur 1.00:1 pada harness; kemungkinan kelas `text-destructive` tidak ikut ter-generate di chunk CSS yang dipakai harness. Perlu dicek di halaman asli apakah teks ini benar-benar tidak terbaca.
