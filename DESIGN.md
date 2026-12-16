# DESIGN.md — e-Rapor (ERAP+)

Arah desain untuk aplikasi e-Rapor SMAN 1 Bantarujeg. Dokumen ini adalah sumber arah; `antislop` adalah filternya. Ditulis 2026-12-13 setelah audit `anti-slop/audit-001-2026-12-13.md`.

## 1. Identitas

- Produk: e-Rapor (internal, dipakai guru, wali kelas, admin sekolah). Bukan produk publik, tidak dijual.
- Karakter: tenang, rapi, administratif. Pengguna membuka aplikasi untuk menyelesaikan satu pekerjaan (isi nilai, cetak rapor, cek rekap), bukan untuk melihat desain.
- Kesibukan yang wajar: tabel panjang, form isian, status pengisian. Desain harus membuat angka mudah dibaca, bukan bersaing dengan angka.
- Nada visual: institusional, petrol dominan, netral hangat. Satu aksen kunyit hanya untuk penanda keadaan aktif.

## 2. Palet

Sumber tunggal: `app/globals.css` (token shadcn dalam HSL).

| Token | Light | Pemakaian |
|---|---|---|
| `--background` | `0 0% 100%` | Dasar halaman |
| `--foreground` | `30 12% 12%` (`#221F1B`) | Teks utama. Rasio 16,41:1 di atas putih |
| `--primary` | `190 72% 21%` (petrol `#0F4F5C`) | Tombol utama, fokus ring, panel status |
| `--primary-foreground` | `0 0% 100%` | Teks di atas primary |
| `--muted` | `40 24% 95%` | Latar label kolom, baris selang-seling |
| `--muted-foreground` | `33 10% 36%` (`#655D53`) | Teks sekunder. Rasio 6,47:1 di atas putih dan 5,84:1 di atas muted (diukur 2026, checker WCAG) |
| `--accent` | `36 85% 92%` (kunyit pucat) | Latar hover. Teks petrol di atasnya 8,01:1. Kunyit kuat `32 95% 32%` hanya untuk penanda aktif non-teks dan chart-2, 5,47:1 di atas putih |
| `--destructive` | `0 72% 45%` | Pesan gagal, status kurang/belum lengkap berlabel teks, dan tombol unduh PDF baris di `cetak-nilai/*` |
| `--table-header` / `--table-header-foreground` | `192 45% 85%` / `190 72% 21%` | Fill baris header tabel dengan teksnya. Rasio 6,82:1. Mode gelap: `192 40% 24%` dengan teks putih, 9,35:1 |
| `--accent-bright` | `36 95% 55%` | Titik penanda aktif di atas panel petrol saja. Non-teks 4,45:1 terhadap petrol |
| `--border` / `--input` | `36 18% 87%` (netral hangat) | Garis pemisah dan tepi field |

Aturan warna:

- Maksimal 2 warna inti (petrol + netral hangat) dan 1 aksen (kunyit, hanya untuk penanda keadaan aktif dan chart-2). Tidak ada warna tambahan per kategori, per mapel, atau per jenis ujian. Pengecualian: batang grafik nilai per mapel boleh memakai palet `COLORS` delapan hue di halaman grafik, karena tiap batang berdiri sendiri dan sumbu X sudah menyebut nama mapelnya.
- Warna hanya dipakai untuk menandai keadaan yang tidak bisa ditulis label: gagal, terisi, belum terisi, kurang. Pengecualian permintaan pemilik produk: tombol unduh PDF per baris di halaman `cetak-nilai/*` memakai `variant="destructive"` agar mudah dibedakan dari kontrol lain. Warna yang hanya mengulang teks di sebelahnya dihapus.
- Teks sekunder wajib lolos 4,5:1 terukur: token `muted-foreground` penuh, atau `foreground` dengan alpha minimal `/80`. Alpha di bawah `/80` pada teks dilarang.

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
- Skala: judul halaman 20px (`text-xl`) atau 24px (`text-2xl`) semibold, judul bagian 14-16px semibold, isi 14px, label form 12px semibold, teks bantu 12px.
- Bobot: 400 isi, 500 angka penting, 600 judul dan label. Hindari 700 pada paragraf panjang.
- Tanpa font monospace kecuali untuk menampilkan kode atau NISN/NIP yang harus disejajarkan digitnya.

## 5. Spasi, radius, elevasi

- Skala spasi: 4, 8, 12, 16, 24, 32, 48.
- Radius: `--radius: 0.375rem` (6px) untuk field, tombol, kartu. `rounded-full` hanya untuk garis aksen atau avatar.
- Tinggi field seragam: semua `Input` dan `SelectTrigger` memakai `h-8` (32px) dari komponen dasarnya di `components/ui/`. Halaman dilarang menimpa tinggi field dengan `h-9`, `h-10`, `h-11`, atau `h-7`; kalau butuh beda tinggi, ubah komponen dasarnya, bukan per halaman. Pada perangkat sentuh (`pointer: coarse`), field naik ke 44px lewat varian media query di komponen dasar.
- Elevasi: tanpa bayangan untuk komponen datar; `shadow-md` hanya untuk dialog, dropdown, popover.
- Target sentuh minimal 44x44px untuk kontrol di perangkat sentuh (`pointer: coarse`). Pada pointer halus (mouse), kontrol di dalam baris tabel boleh 32px agar tabel data tetap padat, tetap di atas minimum WCAG 24px.
- Tinggi tombol seragam: semua `Button` memakai `h-8` (32px) dari komponen dasarnya, termasuk varian `default`, `sm`, `lg`, dan `icon` (32x32). Halaman dilarang menimpa tinggi tombol dengan `h-9`, `h-10`, atau `h-11`; kalau butuh beda tinggi, ubah komponen dasarnya. Tinggi ini sama dengan tinggi field, jadi baris form dan toolbar sejajar.
- Kepadatan tabel data: padding sel `py-1.5`, header 32px, teks 11-12px, sehingga satu baris sekitar 28px. Tabel panjang dibungkus scroll container dengan header sticky (`max-h` + `thead` sticky) supaya halaman tidak memanjang tanpa batas. Padding baris besar hanya untuk tabel pengaturan berbaris sedikit. Baris header tabel memakai token `table-header` dengan teks `table-header-foreground` (lihat resep 11.1), supaya batas header dan data terbaca tanpa terlihat pekat seperti primary penuh.

## 6. Ikon

- Pustaka: `lucide-react` (sudah terpasang).
- Boleh: ikon yang menunjukkan tindakan atau objek yang nyata di aplikasi (Eye/EyeOff, Loader2, ChevronDown, Search, Printer, Download, Check, X, AlertTriangle).
- Dilarang: ikon yang hanya menggemakan judul (gembok di samping kata "Masuk"), ikon dekoratif tanpa makna, ikon dekoratif tanpa `aria-hidden="true"`.

## 7. CTA dan copy

- Kata kerja spesifik: "Masuk", "Simpan nilai", "Cetak rapor", "Unduh rekap". Dilarang "Get Started", "Learn More", "Submit", "Kirim".
- Tombol di dalam baris tabel dan toolbar memakai ikon saja, dengan `aria-label` dan `title` berbahasa Indonesia yang menyebut tindakan dan objeknya (mis. `aria-label="Jadikan 2026/2027 Ganjil semester aktif"`). Ikon dekoratif di dalamnya wajib `aria-hidden="true"`. Tombol pada dialog konfirmasi tetap memakai teks.
- Bahasa Indonesia untuk semua teks UI. Nama teknis (NISN, NIP, semester) dibiarkan apa adanya.
- Tanpa em dash. Pakai koma, titik, titik dua, atau kurung.
- Tanpa buzzword: modern, seamless, powerful, revolusioner, cerdas, terintegrasi.
- Satu instruksi per layar. Kalimat yang mengulang judul dihapus.
- Pesan galat menyebut sebab dan langkah berikutnya ("Data sekolah gagal dimuat. Periksa koneksi lalu coba lagi.").

## 8. Dials

`Dial: ENERGY 1 / RHYTHM 2 / MOTION 1`

- ENERGY 1: aplikasi kerja, bukan halaman pemasaran. Tidak ada hero, tidak ada statistik pembuka.
- RHYTHM 2: halaman data tetap seragam dan dapat diprediksi. Halaman pengaturan/status (mis. Semester) boleh memakai panel status solid dan timeline agar keadaan aktif terbaca tanpa membaca tabel. Konsistensi lebih penting daripada variasi di layar data.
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

## 11. Pola halaman (terapkan ke halaman lain)

Bagian ini pola dari halaman Semester yang sudah diterapkan. Terapkan urut: token dulu (bagian 2), baru pola per halaman. Komponen baru dilarang memakai hex atau hsl literal; warna apa pun harus lewat token. Dua arbitrary value yang tersisa hanya inset shadow baris aktif di 11.1, dan itu memakai `var(--primary)`.

### 11.1 Tabel data

- Pembungkus kartu: `rounded-md border border-foreground/30 bg-card overflow-hidden`.
- Tabel panjang (data utama halaman atau lebih dari 30 baris): pembungkus menjadi scroll container. Tambah `max-h-[70vh] overflow-y-auto` pada pembungkus dan `sticky top-0 z-10` pada `TableHeader`. Fill token membuat header tetap buram saat sticky.
- Tabel: className `[&_tr]:border-foreground/25`.
- Header: `<TableHeader className="bg-table-header [&_th]:text-table-header-foreground">`. Jangan pakai `bg-muted` untuk header tabel data. Kolom aksi sempit (`Aksi`, `Unduh PDF`) diberi `whitespace-nowrap` agar judul kolom tetap satu baris.
- Sel: `py-1.5`. Teks isi `text-xs`. Angka rata kanan dengan `text-right tabular-nums`. Kode dan NISN `font-mono tabular-nums`. Teks sekunder `text-foreground/80`.
- Baris aktif atau terpilih: `bg-muted shadow-[inset_3px_0_0_hsl(var(--primary))]` ditambah label teks status. Status tidak boleh warna saja.
- State di dalam tabel: memuat memakai Skeleton satu baris selebar tabel, kosong dan gagal memakai satu baris `colSpan` penuh dengan kalimat sebab dan langkah berikut (bagian 9).

### 11.2 Panel status (halaman pengaturan)

Pakai hanya bila ada satu keadaan aktif yang menentukan isi halaman (semester aktif, periode berjalan).

- Kelas panel: `rounded-md bg-primary px-4 py-4 text-primary-foreground`. Tanpa gradien dan tanpa shadow.
- Label keadaan: `text-[11px] font-semibold` sentence case, didahului titik `h-2 w-2 rounded-full bg-accent-bright`, `aria-hidden="true"`.
- Judul panel: `text-xl font-semibold`. Meta periode: `text-xs`. Kode: `font-mono text-xs tabular-nums`, rata kanan pada baris yang sama.
- Semua teks panel `primary-foreground` penuh, tanpa alpha.

### 11.3 Timeline (opsional)

Pakai hanya untuk item kronologis maksimal 8 dengan penanda aktif yang penting.

- Container sama dengan pembungkus kartu 11.1, `ol` dengan `aria-label` "Linimasa ...", `overflow-x-auto`.
- Node aktif: titik `border-chart-2 bg-chart-2` dengan `aria-current="true"` pada `li`. Node nonaktif: `border-foreground/50 bg-card`.
- Label nama `text-[11px]`, kode `font-mono text-[11px] tabular-nums`. Nama node aktif `font-semibold`, lainnya `text-foreground/80`.

### 11.4 Tombol ikon baris dan toolbar

- Di dalam baris tabel dan toolbar header kartu: `h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11`. Ikon `h-4 w-4` dengan `aria-hidden="true"`. `aria-label` menyebut tindakan dan objek, `title` menyebut tindakannya saja. Saat loading, ikon diganti `Loader2` dengan `animate-spin`.
- Di dialog: tetap tombol teks (bagian 7). Jangan jadikan ikon saja.

### 11.5 Dialog

- `DialogContent` bawaannya tanpa padding dan tanpa gap (`gap-0 overflow-hidden border border-foreground/30 bg-card`). Halaman wajib memberi padding pada body: `px-4 py-3`.
- `DialogHeader` memakai fill `bg-table-header` dengan teks `table-header-foreground`, padding `px-4 py-2.5`, dan `pr-12` agar judul tidak menabrak tombol tutup.
- `DialogTitle` 14px semibold, `DialogDescription` 12px `table-header-foreground/80`.
- `DialogFooter` adalah strip terpisah: `border-t border-foreground/20 bg-muted/60 px-4 py-3`, tombol rata kanan.
- Tombol tutup 32x32 di kanan atas dengan `sr-only` "Tutup".
- Form di dalam dialog: `space-y-3` antar field, `space-y-1.5` label ke field.
- `AlertDialog` mengikuti gaya dialog yang sama: `AlertDialogContent` tanpa padding dan gap, `AlertDialogHeader` ber-fill `table-header`, `AlertDialogFooter` strip `bg-muted/60`. Isi pesan di luar header wajib diberi `px-4 py-3`.
- Form panjang (lebih dari 6 field) memakai panel samping `Sheet` dengan `side="right"`, bukan dialog tengah. `SheetContent` bawaannya `flex flex-col p-0 bg-card border-l border-foreground/30` dengan lebar `sm:max-w-[520px]`. Header dan footer memakai gaya yang sama dengan dialog (`bg-table-header` dan strip `bg-muted/60`), dan bagian isi memakai `flex-1 overflow-y-auto px-4 py-3` sehingga hanya isi yang menggulir.

### 11.6 Halaman monitoring dan status

Dipakai pada halaman pantauan guru/admin (`status-penilaian`, `catatan-wali`, `grafik-perkembangan`):

- **Kartu filter status (maksimal 3-4 kartu)**: gunakan `<button type="button" aria-pressed={active}>` datar (`rounded-md border border-foreground/30 px-3 py-2.5 text-left`), bukan `<Card>` berbayangan. Keadaan aktif memakai `bg-muted shadow-[inset_3px_0_0_hsl(var(--primary))]`. Angka memakai `text-lg font-semibold leading-tight tabular-nums` tanpa warna semantik tambahan.
- **Toolbar kontrol**: bungkus pemilih kelas dan kotak pencarian dalam satu kartu datar `rounded-md border border-foreground/30 bg-card p-3` dengan `<Label>` terlihat di atas tiap field.
- **Sel progres dan kelengkapan**: tampilkan rasio `count / total` (`tabular-nums`) bersama label teks status (`Lengkap` vs `Kurang N` yang menyebut jumlah kekurangan). Pastikan `total === 0` tidak dihitung lengkap (`Belum ada siswa`). Bila data pengampu kosong (`-`), tampilkan label teks eksplisit (`Belum ditentukan`).
- **Hapus kolom redundan**: bila kelas sudah dipilih pada filter tunggal di atas tabel, nama kelas ditaruh di judul kartu tabel (`Kelengkapan Nilai {namaKelas}`), bukan diulang di setiap baris.

### 11.7 Checklist penerapan satu halaman

1. Warna literal di halaman diganti token bagian 2. Bukti: 0 hex hsl literal baru di file halaman.
2. Header tabel mengikuti 11.1 dan tinggi header 32px.
3. Semua sel data `py-1.5`. Tidak ada `py-3` pada sel data.
4. Tombol baris dan toolbar mengikuti 11.4. Tombol dialog tetap teks.
5. Setiap pasangan teks dan latar baru diukur dengan checker WCAG, rasionya dicatat di laporan. Target teks minimal 4,5:1 dan penanda non-teks minimal 3:1.
6. `npx tsc --noEmit --skipLibCheck` bersih untuk file yang disentuh, dan CSS hasil compile memuat utility baru yang dipakai.

## 12. Keputusan yang belum diambil

- Alur "Lupa Password": belum ada. Siapa yang mereset (admin sekolah atau wali kelas) belum ditentukan, jadi tombolnya belum dipasang kembali.
- Tautan media sosial sekolah: belum ada akun resmi yang dikonfirmasi, jadi bar media sosial dihapus dari halaman login.
- Mode gelap: tidak dikirim. `darkMode: ['class']` di Tailwind ada, tetapi tidak ada toggle, jadi blok `prefers-color-scheme` dihapus agar tidak menyesatkan.

## Delivery Gate

Sebelum menyerahkan UI: jalankan blok Hard Gate, Purpose-Gate, Liveliness, dan Craftsmanship dari `antislop`. Setiap baris PASS wajib menyertakan angka hasil ukur (misal "0 gradien di DOM", "0 elemen di bawah 4.5:1", "input 275x44 pada 390px"). Baris tanpa angka bukan bukti.
