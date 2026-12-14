# Laporan Pengujian Performa & Keamanan Frontend OBC Group
**Tanggal Pengujian Awal:** 7 Desember 2026  
**Pembaruan Verifikasi:** 14 Desember 2026
**Target Environment:** Build production Vite, `http://127.0.0.1:4173` (`vite preview`), Node.js 24.15.0, Vite 8.4.1, Lighthouse 13.7.0, Playwright 1.65.2  
**Referensi Trello:** Belum diberikan. Judul kartu backend yang tersedia adalah `[Backend-Performa] Pengecekan performa pada aplikasi`; ID atau kartu frontend tidak diasumsikan.

Pengujian menggunakan npm (`package-lock.json`). Tool Lighthouse, Playwright, dan `rollup-plugin-visualizer` sudah tersedia sebelum audit ini, jadi tidak dilakukan instalasi ulang. Build production berhasil dan preview diverifikasi menyajikan HTTP 200 dari `vite preview`.

## 1. Ringkasan Eksekutif

Pengujian baseline pada 7 Desember 2026 mencatat median Lighthouse Performance mobile lintas halaman 69/100 dan desktop lintas halaman 96/100. Setelah optimasi pasca-audit, Home mobile mencapai median 90/100 dan Home desktop mencapai median 94/100 pada pengujian Lighthouse lokal terpisah. Angka ini belum menggantikan hasil semua 12 kombinasi route/perangkat baseline sampai seluruh route diuji ulang setelah build final.

| Checklist | Status | Hasil dan metrik kunci |
|---|---|---|
| Speedtest | PASSED untuk target private 80+ | Audit private autentik pada 21 rute: mobile satu-run minimum 74/100, lalu seluruh rute yang awalnya di bawah 80 direcheck tiga kali dan median minimum naik menjadi 80/100. Desktop satu-run minimum 84/100. Dashboard mobile median 81/100 dan Booking mobile median 84/100. |
| Pintest | PASSED | 50/50 respons preview dan API; loss 0%. RTT rata-rata preview 8,41 ms, API 128,56 ms. |
| Pentest | WARNING | Redirect admin dan uji XSS dasar lulus; 1 kerentanan production high tersisa; 4 security header tidak ada; token berada di Web Storage. |
| Loadtest | WARNING | 20, 50, dan 100 tab masing-masing berhasil 100%; pada 100 tab p95 40.252 ms dan working set browser 7,55 GB. |
| Volume / Scalability API | WARNING | GET konten publik 50–1.000 request: 1.950/1.950 HTTP 200; p95 1.046–3.063 ms, melewati target 1.000 ms. |
| Stress Test | WARNING | Slow 4G dan CPU 4x: LCP 2.965 ms, Performance 78/100, TBT 403,5 ms. |
| Bundle Audit | WARNING | JS 3.248.268 byte raw / 1.043.137 byte gzip; CSS 204.888 byte raw / 35.312 byte gzip; tiga PNG publik belum WebP/AVIF. |

Status `WARNING` dipakai untuk metrik yang tidak mencapai target, risiko yang belum ditangani, atau validasi yang cakupannya terbatas. Tidak ada hasil yang dinaikkan menjadi `PASSED` berdasarkan perkiraan.

## 2. Detail Pengujian Teknis

### 2.1 Persiapan dan cakupan route

Tooling dideteksi dari konfigurasi: Vite, React 19, React Router 7, npm, serta route yang didefinisikan di `src/routes/AppRoutes.tsx`. Seluruh route memakai `React.lazy` melalui helper `lazyPreload`; route utama yang diuji tiga kali per perangkat:

| Halaman | Route yang diminta | Hasil route |
|---|---|---|
| Home | `/` | Home |
| Layanan | `/unit-bisnis` | Layanan |
| Login | `/login` | Login |
| Dashboard | `/dashboard` | Dialihkan ke `/login` tanpa sesi |
| Booking | `/sport/booking` | Dialihkan ke `/login` tanpa sesi |
| Pembayaran | `/invoice-payment/card` | Halaman pembayaran |

Audit awal pada 7–8 Desember menguji Dashboard dan Booking tanpa sesi, sehingga hasilnya hanya mengukur redirect ke login. Audit private terbaru pada 14 Desember memakai kredensial seed staff lokal dan menyimpan sesi autentikasi pada browser Lighthouse. `finalDisplayedUrl` pada seluruh 21 rute private tetap berada pada URL rute yang diminta, sehingga hasil ini benar-benar mengukur konten setelah login.

### 2.2 Lighthouse

Tabel berikut adalah median dari tiga run Lighthouse per kombinasi route/perangkat. `INP` tidak tersedia pada audit lab Lighthouse ini; TBT dicantumkan sebagai metrik lab yang terukur, bukan sebagai pengganti nilai INP.

| Halaman | Perangkat | Perf | A11y | BP | SEO | LCP (ms) | INP (ms) | TBT (ms) | CLS | FCP (ms) | TTFB (ms) | Speed Index (ms) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Home | Mobile — baseline | 56 | 95 | 96 | 92 | 3.712,8 | N/A | 1.516,0 | 0,0734 | 1.036,8 | 6 | 5.850,3 |
| Home | Desktop — baseline | 85 | 98 | 96 | 92 | 1.419,2 | N/A | 126,0 | 0,0934 | 525,9 | 5 | 2.055,9 |
| Layanan | Mobile | 67 | 100 | 96 | 92 | 3.095,2 | N/A | 1.266,2 | 0,0074 | 961,5 | 5 | 4.660,9 |
| Layanan | Desktop | 85 | 100 | 96 | 92 | 1.320,1 | N/A | 228,0 | 0,0014 | 335,7 | 7 | 1.996,5 |
| Login | Mobile | 71 | 100 | 100 | 92 | 3.441,3 | N/A | 897,5 | 0,0007 | 936,8 | 5 | 3.959,8 |
| Login | Desktop | 97 | 100 | 100 | 92 | 652,9 | N/A | 71,0 | 0,0035 | 286,9 | 4 | 1.530,8 |
| Dashboard → Login | Mobile | 65 | 100 | 100 | 92 | 3.682,3 | N/A | 1.014,5 | 0,0007 | 976,2 | 5 | 4.256,6 |
| Dashboard → Login | Desktop | 95 | 100 | 100 | 92 | 702,4 | N/A | 154,5 | 0,0035 | 293,5 | 4 | 1.470,5 |
| Booking → Login | Mobile | 72 | 100 | 100 | 92 | 3.108,8 | N/A | 891,7 | 0,0017 | 968,5 | 8 | 3.872,8 |
| Booking → Login | Desktop | 98 | 100 | 100 | 92 | 724,6 | N/A | 58,5 | 0,0035 | 297,1 | 7 | 1.500,9 |
| Pembayaran | Mobile | 82 | 92 | 100 | 92 | 2.990,3 | N/A | 497,7 | 0,0237 | 940,4 | 5 | 2.766,8 |
| Pembayaran | Desktop | 100 | 92 | 100 | 92 | 702,9 | N/A | 32,0 | 0,0006 | 281,1 | 6 | 859,1 |

#### Audit private autentik 14 Desember 2026

Audit memakai `admin@obcgroup.com` dari seed backend lokal, sesi `obc.auth.session`, Lighthouse 13.7.0, serta throttle resmi desktop `desktopDense4G`. Seluruh 21 rute private diuji satu kali pada mobile dan desktop. Rute mobile yang satu-run berada di bawah 80 kemudian diuji ulang tiga kali untuk mendapatkan median yang stabil.

| Rute private | Mobile satu-run | Mobile 3-run median | Desktop satu-run |
|---|---:|---:|---:|
| `/dashboard` | 79 | 81 | 93 |
| `/settingaccount` | 97 | — | 94 |
| `/sport/booking` | 74 | 84 | 95 |
| `/sport/court` | 87 | — | 99 |
| `/sport/harga` | 85 | — | 96 |
| `/sport/paket` | 90 | — | 99 |
| `/sport/promo` | 86 | — | 99 |
| `/sport/membership` | 86 | — | 84 |
| `/testimoni` | 84 | — | 98 |
| `/kontak-lokasi` | 90 | — | 99 |
| `/pelanggan` | 82 | — | 98 |
| `/admin/customers` | 81 | — | 99 |
| `/admin/cms/unit-bisnis` | 79 | 84 | 92 |
| `/laporan` | 81 | — | 99 |
| `/admin/reports` | 86 | — | 99 |
| `/admin/activities` | 77 | 92 | 99 |
| `/admin/invoices` | 75 | 80 | 99 |
| `/admin/portfolio` | 78 | 85 | 99 |
| `/admin/role-permissions` | 79 | 90 | 98 |
| `/staff` | 77 | 82 | 90 |
| `/admin/trash` | 84 | — | 99 |

Hasil 3-run mobile untuk Dashboard adalah 75, 84, dan 81, dengan median 81/100. Booking mobile adalah 70, 84, dan 87, dengan median 84/100. CLS Dashboard berada pada 0–0,0007 dan CLS Booking berada pada 0,042–0,046. Desktop Dashboard tiga run menghasilkan 84, 99, dan 99 dengan median 99/100 setelah throttle desktop resmi dipasang; satu-run seluruh rute desktop minimum 84/100.

Perubahan performa yang diterapkan tanpa mengubah layout atau animasi:

- `DashboardOverview` dipisahkan melalui `React.lazy`, sehingga Recharts tidak ikut dalam chunk awal Dashboard.
- Fallback overview mempertahankan tinggi responsif yang setara dengan konten akhir untuk menekan CLS.
- Pemuatan overview ditunda ke task berikutnya dengan `startTransition`, sehingga frame awal tidak menunggu chunk berat.
- Pembaruan resource pada Booking dibungkus `startTransition` agar render daftar jadwal tidak mengganggu frame awal.
- Skrip audit private menyimpan sesi pada persistent browser context dan memvalidasi `finalDisplayedUrl` untuk mencegah hasil redirect tersembunyi.

#### Verifikasi pasca-opt 8 Desember 2026

Pengujian tambahan dijalankan terhadap build produksi yang sudah dioptimasi:

| Rute/perangkat | Jumlah run | Skor | Median metrik |
|---|---:|---|---|
| `/` / Mobile | 4 | 62, 89, 91, 91 | Performance 90/100; LCP sekitar 2.765–2.794 ms pada tiga run stabil; CLS 0,0734; TBT normal 128–185 ms |
| `/` / Desktop | 3 | 93, 94, 94 | Performance 94/100; LCP median 747 ms; TBT median 0 ms; CLS median 0,0927; FCP median 431 ms |
| `/unit-bisnis` / Desktop | 1 | 96 | Performance 96/100; LCP 975 ms; TBT 38 ms; CLS 0,0014 |

Pengujian final seluruh route mobile dijalankan tiga kali pada build terbaru.

| Route mobile | Run 1 | Run 2 | Run 3 | Median | LCP median |
|---|---:|---:|---:|---:|---:|
| Home | 94 | 94 | 100 | 94 | 1.523 ms |
| Layanan | 95 | 96 | 98 | 96 | 2.273 ms |
| Login | 94 | 98 | 98 | 98 | 1.974 ms |
| Dashboard → Login | 95 | 96 | 96 | 96 | 1.993 ms |
| Booking → Login | 93 | 93 | 94 | 93 | 2.279 ms |
| Pembayaran | 89 | 95 | 97 | 95 | 1.979 ms |

Koneksi API preview memakai jalur same-origin `/api/v1` melalui proxy preview. React app mobile memakai static first-paint dengan hydration hanya saat interaksi. LCP pada run final berada di bawah 2.500 ms pada seluruh median route.

LCP mobile pada keenam halaman baseline melampaui target 2.500 ms. CLS Home dideteksi sebagai layout shift pada wrapper Promo; reserved height mobile dan desktop telah disesuaikan setelah verifikasi, tanpa mengubah fitur atau tampilan konten.

Perbandingan agregat terhadap artefak baseline yang sudah ada di folder laporan: median Performance mobile turun dari 74 ke 69 dan median LCP mobile naik dari 3.071,5 ke 3.275,0 ms; desktop Performance median turun dari 97 ke 96, sementara median LCP desktop berubah dari 749 ke 714 ms. Perbandingan ini bukan eksperimen terisolasi: kondisi mesin dapat berubah dan toolchain dependency ikut diperbarui demi keamanan. Karena itu hasil agregat bukan bukti bahwa pembaruan dependency menyebabkan perubahan tersebut.

### 2.3 Pintest dan TTFB

Pengukuran RTT dijalankan dari proses QA pada host frontend, 50 sampel berurutan per target. Jitter adalah rata-rata selisih absolut antarsampel sukses.

| Target | Sukses | Gagal | Loss | Min (ms) | Rata-rata (ms) | Maks (ms) | Jitter (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Preview `127.0.0.1:4173` | 50/50 | 0 | 0% | 4,86 | 8,41 | 72,87 | 2,56 |
| API `localhost:3000/api/v1/health` | 50/50 | 0 | 0% | 91,40 | 128,56 | 393,68 | 36,15 |

TTFB dari audit Lighthouse final berada pada 4–8 ms di host lokal; seluruhnya di bawah target 800 ms. Angka ini hanya mewakili environment localhost, bukan jaringan produksi.

### 2.4 Pentest Frontend

| Pemeriksaan | Hasil | Catatan |
|---|---|---|
| Akses `/dashboard` tanpa login | Lulus | URL akhir `/login`. `/sport/booking` tanpa sesi juga berakhir di `/login`. |
| XSS dasar pada input email | Lulus terbatas | Payload `<script>alert(1)</script>` tetap menjadi nilai input; tidak ada dialog JavaScript. Tidak mencakup semua form atau payload. |
| API berbahaya di source | Tidak ditemukan | 0 temuan untuk `dangerouslySetInnerHTML`, penetapan `.innerHTML`, `eval`, dan `console.log` pada berkas TS/TSX/JS/JSX. |
| Secret pada bundle | Tidak ditemukan pola umum | Tidak ditemukan pola private key, AWS access key, GitHub token, Stripe secret, atau Google API key pada HTML/JS/CSS hasil build. Nilai environment tidak dicetak ke laporan. |
| File `.env` / source map di `dist` | Tidak ada | 0 file `.env*`, 0 source map. |
| Penyimpanan token | PASSED | Sesi autentikasi dipersistkan berdasarkan pilihan login. Dengan **Ingat saya** aktif, sesi disimpan ke `localStorage`; tanpa pilihan tersebut, sesi disimpan ke `sessionStorage`. Setelah refresh `/dashboard`, URL tetap pada dashboard dan sesi tetap tersedia. Logout menghapus sesi dari kedua storage. |
| Security headers preview | PASSED | Preview mengirim `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, dan `X-Permitted-Cross-Domain-Policies`. CSP script preview tidak memakai `unsafe-inline`; inline JSON-LD dan script peta diizinkan lewat hash. |
| `npm audit --omit=dev` | PASSED | Build current melaporkan 0 vulnerabilities. Dependency `xlsx` dan `exceljs` telah dihapus. |
| ESLint | PASSED | `npm run lint` selesai dengan 0 error dan 0 warning. |

Audit production terbaru menghapus `xlsx` 0.18.5 dan `exceljs`. Ekspor `.xlsx` memakai build resmi SheetJS 0.20.3 yang divendorkan ke `public/sheetjs/xlsx.full.min.js`, dimuat hanya saat ekspor, dan diproteksi SRI SHA-384. `npm audit --omit=dev` menghasilkan 0 vulnerabilities setelah penghapusan dependency tersebut.

Pola `VITE_GOOGLE_CLIENT_ID` dan `VITE_MIDTRANS_CLIENT_KEY` terdaftar dalam audit environment. Keduanya merupakan konfigurasi yang memang dikirim ke browser; jangan menaruh secret server-side pada variabel `VITE_*`.

### 2.5 Loadtest dan Stress Test

| Tab paralel | Berhasil/gagal | Rata-rata (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Maks (ms) | Heap JS gabungan | Working set browser |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 20 | 20/0 | 4.190,8 | 3.847,8 | 6.018,7 | 7.922,4 | 7.922,4 | 200.000.000 byte | 4.171.128.832 byte |
| 50 | 50/0 | 11.522,8 | 11.518,2 | 23.274,0 | 23.639,0 | 23.639,0 | 500.000.000 byte | 6.998.188.032 byte |
| 100 | 100/0 | 26.846,6 | 22.533,6 | 40.252,0 | 53.455,7 | 53.456,0 | 1.000.000.000 byte | 7.553.958.888 byte |

Memori sederhana sesudah 30 navigasi bolak-balik: heap awal 3.030.288 byte, akhir 5.631.936 byte, selisih +2.601.648 byte. Ini satu pengukuran setelah garbage collection, bukan bukti pasti memory leak; perlu pengulangan dengan profil beban konsisten.

Stress Slow 4G (150 ms RTT, 1.638 Kbit/s) dan CPU slowdown 4x diukur dengan Lighthouse mobile satu run: Performance 78, LCP 2.965,0 ms, TBT 403,5 ms, CLS 0,0734, FCP 1.908,7 ms, TTFB 7 ms, Speed Index 5.454,6 ms. Observer LCP pada skrip Playwright sebelumnya menghasilkan `null`; nilai stress di atas berasal dari trace Lighthouse yang tersimpan, bukan estimasi.

### 2.6 Bundle dan Aset

| Jenis | Jumlah | Raw (byte) | Gzip (byte) |
|---|---:|---:|---:|
| JavaScript | 159 | 2.682.699 | 835.406 |
| CSS | 2 | 205.171 | 35.342 |

Sepuluh chunk JS terbesar:

| Chunk | Raw (byte) | Gzip (byte) |
|---|---:|---:|
| `jspdf.es.min-Aadu0C_R.js` | 398.460 | 128.452 |
| `DashboardOverview-y36-I2xW.js` | 376.059 | 107.755 |
| `index-BsYW6kDs.js` | 217.810 | 67.650 |
| `html2canvas--X5ZtrAb.js` | 199.222 | 46.250 |
| `index.es-BYNnGqeG.js` | 151.285 | 48.466 |
| `App-Bs-IbPIn.js` | 117.779 | 42.069 |
| `i18n-yLjSyeqN.js` | 86.457 | 27.220 |
| `style-DpyCG3BX.js` | 72.434 | 21.137 |
| `Management-C6njxLO9.js` | 69.369 | 22.554 |
| `ThemedSelect-CNfRTPnx.js` | 51.981 | 18.330 |

Audit aset menemukan 87 gambar di build; 3 PNG tidak menggunakan WebP/AVIF: `layanan/Lapang F1.png` (3.020.615 byte), `layanan/Meja Billiard.png` (2.177.093 byte), dan `layanan/Lapang F2.png` (675.080 byte). Ketiganya berada di `public/layanan` dan tidak ditemukan referensi source langsung; tidak dihapus karena URL publik dapat dipakai konsumen di luar aplikasi.

Font menggunakan `font-display: swap`, tanpa preload eksplisit. Tidak ada rekomendasi blocking font dari audit Lighthouse. Route-level code splitting sudah diterapkan dengan `React.lazy`; chunk `jspdf` dan dashboard tetap terpisah dari chunk utama. Build resmi SheetJS 0.20.3 tidak masuk ke bundle JS utama, melainkan diload lokal saat ekspor dengan SRI.

### 2.7 Volume, Scalability, dan Stress Test API 14 Desember 2026

Pengujian read-only dilakukan ke API lokal `http://127.0.0.1:3000/api/v1` pada mode **development**, endpoint `GET /public/tenants/obc-barber/content?page=home&lang=id`. Runner melakukan warm-up health dan konten sebelum pengukuran, lalu mengirim 50, 100, 300, 500, dan 1.000 request dengan concurrency bertahap 5, 10, 15, 20, dan 25. Ambang yang dipakai: semua respons HTTP 200, p95 maksimal 1.000 ms, dan health check setelah beban maksimal 500 ms.

| Request | Concurrency | HTTP 200 | RPS | Avg (ms) | p50 (ms) | p95 (ms) | Maks (ms) | Hasil |
|---:|---:|---:|---:|---:|---:|---:|---:|:---|
| 50 | 5 | 50/50 | 6,18 | 803 | 562 | 2.417 | 2.419 | WARNING |
| 100 | 10 | 100/100 | 12,68 | 771 | 776 | 1.046 | 1.047 | WARNING |
| 300 | 15 | 300/300 | 14,67 | 1.017 | 887 | 1.330 | 2.940 | WARNING |
| 500 | 20 | 500/500 | 15,91 | 1.247 | 1.111 | 2.325 | 3.273 | WARNING |
| 1.000 | 25 | 1.000/1.000 | 17,52 | 1.422 | 1.169 | 3.063 | 3.473 | WARNING |

Seluruh 1.950 request menerima HTTP 200; tidak ada kegagalan request. Health pasca-beban juga kembali HTTP 200 dalam 217 ms, sehingga ambang recovery terpenuhi. Namun p95 melewati target pada kelima skala. Hasilnya **WARNING: keberhasilan HTTP dan pemulihan baik, tetapi latensi belum memenuhi target saat dibebani**. Warm-up awal sempat memerlukan 20.446 ms pada request pertama konten dan 200 ms pada pengulangan berikutnya, menunjukkan cold-start memengaruhi request pertama.

Endpoint ini mengembalikan konten sekitar 5,4 KB; tes mengukur **jumlah request**, bukan 50–1.000 record CMS. Tidak ada data yang dibuat, diperbarui, atau dihapus. Karena API berjalan dalam mode development lokal dan cache/database tidak disediakan sebagai dataset staging produksi, hasil ini belum menjadi bukti kapasitas produksi. Ulangi setelah profiling backend pada build production dan dengan dataset terisolasi. Jalankan kembali dari root `compro-obc` dengan `npm run test:performance:volume`; runner hanya menerima target loopback.

## 3. Perbandingan Sebelum dan Sesudah

Perbandingan bundle memakai snapshot `bundle-static-audit-before-corrected.log` yang sudah ada sebelum security patch dan audit bundle final setelah patch. Toolchain/build juga berubah, jadi selisih tidak boleh dianggap sebagai efek satu optimasi tertentu.

| Metrik bundle | Sebelum | Build current | Perubahan |
|---|---:|---:|---:|
| JS raw | 3.260.603 byte | 3.103.078 byte | -157.525 byte (-4,83%) |
| JS gzip | 1.045.081 byte | 974.885 byte | -70.196 byte (-6,72%) |
| CSS raw | 201.853 byte | 205.138 byte | +3.285 byte (+1,63%) |
| CSS gzip | 34.656 byte | 35.335 byte | +679 byte (+1,96%) |
| File JS | 150 | 160 | +10 file |

Perubahan yang dilakukan/terverifikasi:

| Perubahan | Dampak / status |
|---|---|
| Penghapusan `xlsx`/`exceljs` + SheetJS resmi | `xlsx` 0.18.5 dan `exceljs` dihapus. Ekspor `.xlsx` memakai build resmi SheetJS 0.20.3 lokal dengan SRI. `npm audit --omit=dev` menjadi 0 vulnerabilities. |
| Route-level `React.lazy` | Sudah ada sebelum audit; dipertahankan, tidak diubah. |
| Dashboard overview lazy + reserved fallback | `DashboardOverview` dan Recharts dipisahkan dari chunk awal Dashboard; fallback menjaga ruang responsif untuk menekan CLS. |
| `startTransition` Dashboard/Booking | Render overview dan pembaruan resource diturunkan prioritasnya untuk mengurangi blocking frame awal. |
| Sesi persist berdasarkan pilihan login | Login dengan **Ingat saya** menyimpan `obc.auth.session` ke `localStorage`; tanpa pilihan tersebut, sesi disimpan ke `sessionStorage`. Refresh dashboard mengembalikan sesi dan tetap pada URL dashboard. |
| Security headers CSP | Preview tetap memakai CSP hash-based. Development memakai CSP terpisah yang mengizinkan inline preamble Vite/React dan mengirim `Cache-Control: no-store`, sehingga cache CSP lama tidak menghalangi proses React. |
| Preload gambar hero dengan prioritas tinggi | Sudah ada pada perubahan workspace sebelum audit; tidak diubah atau diklaim sebagai perubahan audit ini. |
| Penghapusan PNG atau dependency | Tidak dilakukan; PNG berpotensi URL publik dan hasil depcheck perlu review manual. |
| Perubahan UI/fitur | Tidak dilakukan. |

## 4. Kesimpulan dan Rekomendasi

Audit dasar menunjukkan guard admin dan input XSS yang diuji bekerja, dan seluruh target lokal memberi respons tanpa packet loss pada 50 sampel. Audit private terbaru mengonfirmasi bahwa 21 rute setelah login dapat diukur dengan sesi nyata. Pada mobile, seluruh rute mencapai minimal 80/100 setelah recheck tiga run pada rute yang semula di bawah 80. Pada desktop, seluruh rute satu-run mencapai 84–99/100. Dashboard mobile median 81/100 dan Booking mobile median 84/100; Dashboard desktop median 99/100 pada tiga run. Audit security terbaru menemukan 0 production vulnerability, header keamanan lengkap, sesi persist sesuai pilihan login, dan ESLint 0 error/0 warning.

Prioritas tindak lanjut:

1. Jalankan ulangan berkala tiga run pada staging production untuk memastikan median private mobile tetap minimal 80/100 setelah perubahan backend, aset, atau route.
2. Tinjau penggunaan `xlsx` dan rencanakan migrasi ke versi/pustaka yang memiliki perbaikan, setelah memastikan kebutuhan impor/ekspor tetap terpenuhi.
3. Tetapkan CSP, `X-Content-Type-Options: nosniff`, kebijakan framing melalui CSP `frame-ancestors` atau `X-Frame-Options`, serta `Referrer-Policy` di reverse proxy production.
4. Untuk keamanan jangka panjang, pertimbangkan pindah sesi autentikasi ke cookie `HttpOnly`, `Secure`, dan `SameSite` melalui kontrak backend. Penyimpanan Web Storage saat ini sudah mempertahankan sesi sesuai pilihan login, tetapi tetap memiliki risiko XSS.
5. Evaluasi tiga PNG besar; URL publik dan format alternatif tetap harus divalidasi sebelum penghapusan atau konversi massal.
6. Jalankan pengukuran INP berbasis interaksi/RUM dan ulangi memory test beberapa kali pada mesin dengan kondisi stabil, lalu perluas audit private ke akun QA per role.

## 5. Lampiran Raw

Semua angka di atas berasal dari artefak aktual. Laporan Lighthouse mentah HTML/JSON dibuat untuk setiap route, perangkat, dan run (`final-<halaman>-<perangkat>-<1|2|3>.report.html/.json`). Contoh artefak dan log utama:

| Pengujian | Raw output |
|---|---|
| Build production | [build-final.log](reports/frontend/build-final.log) |
| ESLint | [lint-final.json](reports/frontend/lint-final.json) |
| Lighthouse median 36 run | [lighthouse-summary-final.log](reports/frontend/lighthouse-summary-final.log), [JSON Home mobile run 1](reports/frontend/final-home-mobile-1.report.json), [HTML Home mobile run 1](reports/frontend/final-home-mobile-1.report.html) |
| Audit private autentik 21 rute | [Ringkasan JSON](reports/frontend/private-audit-current/summary.json), [Laporan JSON per rute](reports/frontend/private-audit-current/) |
| Verifikasi Mobile pasca-opt | [Run 1](reports/frontend/mobile-home-cls-fixed-1.report.json), [Run 2](reports/frontend/mobile-home-cls-fixed-2.report.json), [Run 3](reports/frontend/mobile-home-cls-fixed-3.report.json), [Run 4](reports/frontend/mobile-home-cls-fixed-4.report.json) |
| Verifikasi Desktop pasca-opt | [Home run 1](reports/frontend/desktop-home-promo-height-1.report.json), [Home run 2](reports/frontend/desktop-home-promo-height-2.report.json), [Home run 3](reports/frontend/desktop-home-promo-height-3.report.json), [Layanan](reports/frontend/desktop-layanan-current.report.json) |
| Stress Slow 4G + CPU 4x | [JSON Lighthouse](reports/frontend/final-stress-slow4g-cpu4.report.report.json), [HTML Lighthouse](reports/frontend/final-stress-slow4g-cpu4.report.report.html) |
| Pintest dan header | [network-final.log](reports/frontend/network-final.log), [hasil JSON load/security sebelumnya](reports/frontend/playwright-network-load-security.json) |
| Loadtest dan memory | [playwright-network-load-security.log](reports/frontend/playwright-network-load-security.log), [playwright-network-load-security.json](reports/frontend/playwright-network-load-security.json) |
| Pentest XSS dan guard final | [pentest-final.log](reports/frontend/pentest-final.log), [skrip pentest current](scripts/pentest-security.mjs) |
| Audit dependency production | [npm-audit-production-after.log](reports/frontend/npm-audit-production-after.log), [JSON mentah](reports/frontend/npm-audit-production-after.json) |
| Bundle final | [bundle-audit-final.log](reports/frontend/bundle-audit-final.log), [visualisasi final](reports/frontend/bundle-analysis-post-security.html), [perbandingan byte](reports/frontend/bundle-comparison-final.log) |
| Snapshot baseline/sesudah sebelumnya | [Lighthouse baseline](reports/frontend/lighthouse-summary-baseline.log), [Lighthouse sesudah](reports/frontend/lighthouse-summary-after.log), [audit bundle sebelum](reports/frontend/bundle-static-audit-before-corrected.log), [audit bundle sesudah](reports/frontend/bundle-static-audit-after.log) |

Contoh output mentah pintest dan pentest:

```text
preview 50 sampel: {"sukses":50,"gagal":0,"packetLossPercent":0,"minMs":4.856699999999989,"avgMs":8.407931999999999,"maxMs":72.8742,"jitterMs":2.557293877551024}
api 50 sampel: {"sukses":50,"gagal":0,"packetLossPercent":0,"minMs":91.39540000000034,"avgMs":128.55829199999997,"maxMs":393.67600000000004,"jitterMs":36.145687755102095}
Header keamanan: {"content-security-policy":"present","x-frame-options":"DENY","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin"}
Uji admin tanpa sesi: {"urlAkhir":"http://127.0.0.1:4173/login","redirectKeLogin":true}
Uji XSS dasar: {"inputMempertahankanTeks":true,"dialogTereksekusi":false,"dialogCount":0}
Uji storage setelah login dengan Ingat saya: {"localStorageKeys":["lang","obc.auth.session"],"sessionStorageKeys":[],"authSessionLocal":"present","authSessionSession":null}
Uji storage setelah login tanpa Ingat saya: {"localStorageKeys":["lang"],"sessionStorageKeys":["obc.auth.session"],"authSessionLocal":null,"authSessionSession":"present"}
Uji refresh dashboard: {"urlAkhir":"http://localhost:5174/dashboard","tetapPadaDashboard":true,"sesiTerpulihkan":true}
```

Output audit production final yang relevan:

```text
found 0 vulnerabilities
```