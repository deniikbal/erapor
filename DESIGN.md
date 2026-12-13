# DESIGN.md — e-Rapor (ERAP+)

Arah desain untuk aplikasi e-Rapor SMAN 1 Bantarujeg. Dokumen ini adalah sumber arah; `antislop` adalah filternya. Ditulis 2026-12-13 setelah audit `anti-slop/audit-001-2026-12-13.md`.

## 1. Identitas

- Produk: e-Rapor (internal, dipakai guru, wali kelas, admin sekolah). Bukan produk publik, tidak dijual.
- Karakter: tenang, rapi, administratif. Pengguna membuka aplikasi untuk menyelesaikan satu pekerjaan (isi nilai, cetak rapor, cek rekap), bukan untuk melihat desain.
- Kesibukan yang wajar: tabel panjang, form isian, status pengisian. Desain harus membuat angka mudah dibaca, bukan bersaing dengan angka.
- Nada visual: institusional, hijau sekolah, netral dominan. Satu aksen hijau di titik keputusan.

## 2. Palet

Sumber tunggal: `app/globals.css` (token shadcn dalam HSL).

| Token | Light | Pemakaian |
|---|---|---|
| `--background` | `0 0% 100%` | Dasar halaman |
| `--foreground` | `0 0% 3.9%` | Teks utama |
| `--primary` | `138 68% 30%` (hijau sekolah) | Tombol utama, fokus ring, penanda aktif |
| `--primary-foreground` | `0 0% 100%` | Teks di atas primary |
| `--muted` | `0 0% 96.1%` | Latar label kolom, baris selang-seling |
| `--muted-foreground` | `0 0% 45.1%` | Teks sekunder. Rasio 4.73:1 di atas putih, aman untuk 12px ke atas |
| `--destructive` | `0 84.2% 60.2%` | Hanya pesan gagal, tidak untuk dekorasi |
| `--border` / `--input` | `0 0% 89.8%` | Garis pemisah dan tepi field |

Aturan warna:

- Maksimal 2 warna inti (hijau + netral) dan 1 aksen (hijau primary). Tidak ada warna tambahan per kategori, per mapel, atau per jenis ujian.
- Warna hanya dipakai untuk menandai keadaan yang tidak bisa ditulis label: gagal, terisi, belum terisi. Warna yang hanya mengulang teks di sebelahnya dihapus.
- Teks sekunder wajib memakai `text-muted-foreground` penuh. Dilarang menambah alpha (`/60`, `/70`) pada teks, karena menurunkan kontras ke bawah 4.5:1.

## 3. Yang dilarang

- Gradien pada latar halaman, kartu, atau tombol. Gradien hanya boleh untuk menjaga keterbacaan teks di atas foto.
- Blob blur, glow, orb, mesh gradient.
- Glassmorphism lebih dari satu elemen per halaman.
- Bayangan besar pada setiap komponen. Satu tingkat elevasi saja, hanya untuk dialog dan dropdown.
- Unggulan `uppercase` + `tracking-wider` pada label. Sentence case adalah default.
- Emoji di UI.
- Ikon dari keluarga "AI": Sparkles, Star, Magic, Lightning, Diamond, Cube, Robot, Orb.
- Angka, statistik, testimoni, atau akun media sosial yang tidak punya sumber nyata.
- Warna berbeda per kategori data (rainbow from data).
- Animasi berulang tanpa henti dan transformasi dekoratif pada gambar atau ikon.

## 4. Tipografi

- Keluarga: `Google Sans Flex` (sudah dimuat di `app/layout.tsx`). Alasan: satu keluarga untuk semua peran, angka tabel tetap terbaca, tidak menambah permintaan font baru.
- Skala: judul halaman 24px semibold, judul bagian 16px semibold, isi 14px, label form 12px semibold, teks bantu 12px.
- Bobot: 400 isi, 500 angka penting, 600 judul dan label. Hindari 700 pada paragraf panjang.
- Tanpa font monospace kecuali untuk menampilkan kode atau NISN/NIP yang harus disejajarkan digitnya.

## 5. Spasi, radius, elevasi

- Skala spasi: 4, 8, 12, 16, 24, 32, 48.
- Radius: `--radius: 0.375rem` (6px) untuk field, tombol, kartu. `rounded-full` hanya untuk garis aksen atau avatar.
- Elevasi: tanpa bayangan untuk komponen datar; `shadow-md` hanya untuk dialog, dropdown, popover.
- Target sentuh minimal 44x44px untuk setiap kontrol, termasuk tombol ikon.

## 6. Ikon

- Pustaka: `lucide-react` (sudah terpasang).
- Boleh: ikon yang menunjukkan tindakan atau objek yang nyata di aplikasi (Eye/EyeOff, Loader2, ChevronDown, Search, Printer, Download, Check, X, AlertTriangle).
- Dilarang: ikon yang hanya menggemakan judul (gembok di samping kata "Masuk"), ikon dekoratif tanpa makna, ikon dekoratif tanpa `aria-hidden="true"`.

## 7. CTA dan copy

- Kata kerja spesifik: "Masuk", "Simpan nilai", "Cetak rapor", "Unduh rekap". Dilarang "Get Started", "Learn More", "Submit", "Kirim".
- Bahasa Indonesia untuk semua teks UI. Nama teknis (NISN, NIP, semester) dibiarkan apa adanya.
- Tanpa em dash. Pakai koma, titik, titik dua, atau kurung.
- Tanpa buzzword: modern, seamless, powerful, revolusioner, cerdas, terintegrasi.
- Satu instruksi per layar. Kalimat yang mengulang judul dihapus.
- Pesan galat menyebut sebab dan langkah berikutnya ("Data sekolah gagal dimuat. Periksa koneksi lalu coba lagi.").

## 8. Dials

`Dial: ENERGY 1 / RHYTHM 1 / MOTION 1`

- ENERGY 1: aplikasi kerja, bukan halaman pemasaran. Tidak ada hero, tidak ada statistik pembuka.
- RHYTHM 1: komposisi seragam dan dapat diprediksi. Konsistensi lebih penting daripada variasi pada layar administratif.
- MOTION 1: hover dan transisi 150-200ms saja. Tanpa animasi masuk, tanpa loop.

## 9. Keadaan wajib

Setiap layar yang menampilkan data wajib punya empat keadaan yang ditulis dengan kata-kata, bukan hanya spinner:

1. Memuat: sebut apa yang sedang dimuat ("Memuat data semester...").
2. Kosong: sebut sebabnya dan langkah berikutnya ("Belum ada data nilai. Mulai dari pilih kelas.").
3. Gagal: sebut apa yang gagal dan sediakan tombol coba lagi.
4. Terisi: keadaan normal.

## 10. Aksesibilitas

- Kontras teks minimal 4.5:1 (3:1 untuk 18px ke atas).
- Setiap kontrol dapat dijangkau Tab dengan ring fokus yang terlihat.
- Setiap field punya `<label>` yang terlihat. Setiap tombol ikon punya `aria-label` berbahasa Indonesia.
- Gambar punya `alt` yang menyebut isinya, atau `alt=""` bila murni dekoratif, plus `width`/`height`.

## 11. Keputusan yang belum diambil

- Alur "Lupa Password": belum ada. Siapa yang mereset (admin sekolah atau wali kelas) belum ditentukan, jadi tombolnya belum dipasang kembali.
- Tautan media sosial sekolah: belum ada akun resmi yang dikonfirmasi, jadi bar media sosial dihapus dari halaman login.
- Mode gelap: tidak dikirim. `darkMode: ['class']` di Tailwind ada, tetapi tidak ada toggle, jadi blok `prefers-color-scheme` dihapus agar tidak menyesatkan.

## Delivery Gate

Sebelum menyerahkan UI: jalankan blok Hard Gate, Purpose-Gate, Liveliness, dan Craftsmanship dari `antislop`. Setiap baris PASS wajib menyertakan angka hasil ukur (misal "0 gradien di DOM", "0 elemen di bawah 4.5:1", "input 275x44 pada 390px"). Baris tanpa angka bukan bukti.
