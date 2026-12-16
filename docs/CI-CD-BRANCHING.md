# Kebijakan Branching & Pipeline CI/CD (`nc-web-obccompro`)

Dokumen ini menjadi panduan resmi alur pengembangan, rilis, dan deployment otomatis untuk **OBC Group Company Profile (`nc-web-obccompro`)** ke server cPanel menggunakan GitHub Actions + FTPS.

---

## 1. Struktur & Aturan Branch

| Branch | Fungsi | Trigger CI/CD | Catatan |
|---|---|---|---|
| `dev` | Pengembangan fitur harian | Tidak ada auto-deploy | Pull Request / merge ke `staging` setelah fitur selesai |
| `staging` | Uji coba integrasi & QA di server staging | Auto lint, build (`VITE_API_BASE_URL` staging), deploy FTPS ke cPanel staging | **Jika deploy staging sukses**, CI otomatis melakukan merge `staging` → `main` |
| `main` | **Pre-Release** (kode yang sudah tervalidasi di staging) | Tidak auto-deploy ke server | Diperbarui otomatis dari `staging`; siap di-PR/merge ke `production` |
| `production` | **Production Live** | Auto lint, build (`VITE_API_BASE_URL` production), deploy FTPS ke cPanel production | Hanya menerima merge dari `main` (atau hotfix yang disetujui) |

> [!IMPORTANT]
> **Jangan commit langsung ke `main` atau `production`.** Seluruh perubahan harus masuk melalui `dev` → `staging` → (auto-merge) `main` → `production`.

---

## 2. Diagram Alur Branch & CI/CD

```mermaid
flowchart TD
    DEV["Branch dev (Development)"] -->|"PR / Merge ke staging"| STG["Branch staging"]
    STG -->|"Trigger: push ke staging"| CI_STG["CI: npm ci, lint, build (VITE_API_BASE_URL staging)"]
    CI_STG -->|"Lint / Build Gagal"| FAIL_STG["Deploy Staging Dibatalkan (Cek Actions Log)"]
    CI_STG -->|"Build Sukses"| FTP_STG["FTPS Upload dist/ ke cPanel Staging"]
    FTP_STG -->|"Deploy Staging Sukses"| AUTOMERGE["Auto-Merge: staging -> main (Pre-Release)"]
    AUTOMERGE --> MAIN["Branch main (Pre-Release Ready)"]
    MAIN -->|"PR / Merge Manual saat Siap Rilis"| PROD["Branch production"]
    PROD -->|"Trigger: push ke production"| CI_PROD["CI: npm ci, lint, build (VITE_API_BASE_URL production)"]
    CI_PROD -->|"Lint / Build Gagal"| FAIL_PROD["Deploy Production Dibatalkan"]
    CI_PROD -->|"Build Sukses"| FTP_PROD["FTPS Upload dist/ ke cPanel Production"]
    FTP_PROD --> LIVE["Live di cPanel Production"]
```

---

## 3. Konfigurasi GitHub Repository & Environments

Buka repository GitHub **Settings → Environments**, lalu buat 2 environment: **`staging`** dan **`production`** (disarankan aktifkan *Required reviewers* pada `production`).

### Secrets (di masing-masing Environment)

| Nama Secret | Contoh / Keterangan |
|---|---|
| `FTP_SERVER` | Host FTP/FTPS cPanel, mis. `ftp.obcgroup.com` atau IP server |
| `FTP_USERNAME` | Username akun FTP khusus folder staging/production di cPanel |
| `FTP_PASSWORD` | Password akun FTP tersebut |

### Variables (di masing-masing Environment)

| Nama Variable | Contoh Nilai (`staging`) | Contoh Nilai (`production`) | Keterangan |
|---|---|---|---|
| `FTP_SERVER_DIR` | `/staging.obcgroup.com/` atau `/` (sesuai root akun FTP) | `/public_html/` atau `/` | **Wajib diakhiri garis miring `/`** |
| `FTP_PROTOCOL` | `ftps` | `ftps` | Gunakan `ftps` (default) atau `ftp` jika server belum support TLS |
| `VITE_API_BASE_URL` | `https://api-staging.obcgroup.com/api/v1` | `https://api.obcgroup.com/api/v1` | Ditanam ke bundle JS saat `npm run build`; **wajib sertakan `/api/v1`** |

### Izin Auto-Merge (`staging` → `main`)

1. Buka **Settings → Actions → General → Workflow permissions**.
2. Pilih **Read and write permissions**.
3. Jika branch `main` menggunakan **Branch protection rules** yang melarang push dari `GITHUB_TOKEN`, nonaktifkan pembatasan push untuk bot atau izinkan bypass agar job `auto-merge-to-main` berhasil.

---

## 4. Konfigurasi cPanel (Sekali Setup)

Project ini adalah **Static SPA (React + Vite)**, sehingga **tidak memerlukan** *Setup Node.js App* di cPanel.

1. **Buat Domain / Subdomain**:
   - Production: domain utama (`public_html/`) atau subdomain tersendiri.
   - Staging: mis. `staging.obcgroup.com` dengan document root terpisah (mis. `/home/<user>/staging.obcgroup.com`).
2. **Buat Akun FTP Khusus per Environment**:
   - Di **cPanel → FTP Accounts**, arahkan direktori akun FTP staging tepat ke folder document root staging, dan akun FTP production ke folder document root production.
   - Jika folder akun FTP sudah langsung mengarah ke document root target, set `FTP_SERVER_DIR` ke `./` atau `/`.
3. **Aktifkan SSL (AutoSSL)**:
   - Di **cPanel → SSL/TLS Status**, jalankan **Run AutoSSL** untuk domain staging dan production. Workflow sudah mengecualikan `.well-known/**` agar verifikasi SSL tidak terhapus.
4. **Routing SPA (`.htaccess`)**:
   - File [public/.htaccess](file:///public/.htaccess) otomatis ikut ter-copy ke `dist/.htaccess` saat build dan di-upload ke cPanel agar refresh halaman pada route React Router (`/unit-bisnis/villa`, `/dashboard`, dll.) tidak menghasilkan error 404.

---

## 5. Catatan & Troubleshooting

- **Sync state FTP**: `SamKirkland/FTP-Deploy-Action` membuat file `.ftp-deploy-sync-state.json` di server untuk melacak diff file sehingga asset gambar besar (`src/assets/`) tidak di-upload ulang jika hash-nya tidak berubah. Jangan hapus file tersebut di cPanel kecuali ingin melakukan sinkronisasi ulang penuh.
- **Konflik auto-merge ke `main`**: Jika seseorang mengedit `main` langsung, job `auto-merge-to-main` bisa gagal karena merge conflict. Pastikan perubahan selalu berawal dari `dev` / `staging`.
- **Deploy manual**: Workflow mendukung `workflow_dispatch` di tab **Actions** untuk memilih deploy ke `staging` atau `production` secara manual (catatan: `workflow_dispatch` tidak memicu `auto-merge-to-main`).
