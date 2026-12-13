# Tutorial Menjalankan Pengujian E2E LMS dengan Cypress

Dokumentasi ini menjelaskan cara menjalankan pengujian *End-to-End (E2E)* pada sistem Learning Management System (LMS) menggunakan Cypress.

Pengujian dilakukan untuk memastikan fitur LMS berjalan sesuai dengan skenario yang telah ditentukan.

## 1. Persiapan

Sebelum menjalankan pengujian, pastikan perangkat sudah memiliki:

- **Node.js dan npm** untuk menjalankan Cypress.
- **Git** untuk mengambil repository.
- **XAMPP** untuk menjalankan server lokal.
- **Google Chrome** (opsional, jika ingin menjalankan pengujian menggunakan Chrome).

Pastikan juga repository utama LMS sudah tersedia di komputer dan dapat dijalankan secara lokal.

## 2. Menjalankan Aplikasi LMS

Pengujian Cypress membutuhkan aplikasi LMS yang aktif.

1. Buka XAMPP Control Panel.
2. Aktifkan Apache dan MySQL.
3. Pastikan database LMS sudah diimpor ke MySQL.
4. Pastikan konfigurasi koneksi database pada aplikasi LMS sudah benar.
5. Buka aplikasi LMS melalui browser.

Contoh alamat aplikasi:

```text
http://localhost/LMS
```

Pastikan halaman LMS dapat diakses sebelum menjalankan pengujian.

## 3. Mengunduh Repository Cypress

Clone repository pengujian dari GitHub:

```bash
git clone https://github.com/tohamahfudzz/lms-cypress.git
```

Masuk ke direktori project:

```bash
cd lms-cypress
```

## 4. Menginstal Dependencies

Jalankan perintah berikut:

```bash
npm install
```

Perintah tersebut akan membaca `package.json` dan `package-lock.json`, kemudian mengunduh seluruh dependencies yang dibutuhkan, termasuk Cypress dan library pendukung laporan pengujian.

**Catatan:** Folder `node_modules` tidak disimpan di GitHub karena dapat dibuat kembali melalui `npm install`.

Instalasi cukup dilakukan sekali, kecuali terdapat perubahan dependencies.

## 5. Struktur Project

Berikut struktur utama repository:

```text
lms-cypress/
│
├── cypress/
│   ├── e2e/
│   │   ├── 01-login.cy.js
│   │   ├── 02-admin-pengguna.cy.js
│   │   └── 03-lupa-password.cy.js
│   │
│   ├── fixtures/
│   │
│   └── support/
│       └── e2e.js
│
├── scripts/
│   └── run-and-report.js
│
├── reports/
│
├── cypress.config.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

Keterangan:

- `cypress/e2e/`: Menyimpan skenario pengujian E2E.
- `cypress/fixtures/`: Menyimpan data pengujian.
- `cypress/support/`: Menyimpan perintah dan konfigurasi pendukung Cypress.
- `scripts/`: Menyimpan script untuk membuat laporan Excel.
- `cypress.config.js`: Konfigurasi utama Cypress.
- `package.json`: Daftar dependencies dan perintah yang dapat dijalankan.

## 6. Menjalankan Pengujian E2E

Pengujian dapat dijalankan melalui beberapa metode.

### A. Menjalankan Cypress melalui Terminal

Gunakan perintah:

```bash
npm run cy:run
```

Cypress akan menjalankan seluruh file pengujian yang berada di dalam direktori:

```text
cypress/e2e/
```

Hasil pengujian akan ditampilkan di terminal.

### B. Membuka Cypress Test Runner

Gunakan perintah:

```bash
npm run cy:open
```

Cypress akan membuka tampilan interaktif Test Runner.

Langkah-langkah:

1. Pilih **E2E Testing**.
2. Pilih browser yang tersedia.
3. Klik **Start E2E Testing**.
4. Pilih file pengujian yang ingin dijalankan.
5. Amati proses pengujian pada browser Cypress.

### C. Menjalankan Pengujian Menggunakan Google Chrome

Jika Google Chrome sudah terpasang, gunakan:

```bash
npm run cy:run:chrome
```

### D. Menjalankan Pengujian Berdasarkan Fitur

Pengujian juga dapat dilakukan secara terpisah berdasarkan fitur.

| Perintah | Fitur yang Diuji |
|---|---|
| `npm run cy:run:login` | Login |
| `npm run cy:run:pengguna` | Kelola Pengguna Admin |
| `npm run cy:run:lupa` | Lupa Password |

Contoh menjalankan pengujian login:

```bash
npm run cy:run:login
```

## 7. Skenario Pengujian E2E

Repository ini memiliki beberapa kelompok skenario pengujian:

| File Pengujian | Fokus Pengujian |
|---|---|
| `01-login.cy.js` | Pengujian login, validasi input, autentikasi, dan akses berdasarkan role. |
| `02-admin-pengguna.cy.js` | Pengujian fitur pengelolaan pengguna oleh Admin. |
| `03-lupa-password.cy.js` | Pengujian alur lupa password. |

Setiap skenario dijalankan untuk memeriksa interaksi pengguna dengan aplikasi, respons sistem, dan kesesuaian hasil aktual dengan kondisi yang diharapkan.

## 8. Membuat Laporan Pengujian Excel

Repository ini menyediakan script otomatis untuk menjalankan Cypress sekaligus menghasilkan laporan Excel.

Jalankan:

```bash
npm run test:report
```

Proses yang dilakukan:

1. Menghapus laporan pengujian sebelumnya.
2. Menjalankan seluruh skenario Cypress E2E.
3. Menghasilkan laporan pengujian dalam format JSON menggunakan Mochawesome.
4. Menggabungkan hasil pengujian.
5. Mengolah hasil menggunakan ExcelJS.
6. Menghasilkan laporan Excel secara otomatis.

File laporan akan tersimpan pada:

```text
reports/
├── mochawesome/
│   ├── hasil-pengujian.json
│   └── merged.json
│
└── excel/
    └── LMS_Test_Report.xlsx
```

Nama file JSON dapat berbeda sesuai hasil pengujian.

### Isi Laporan Excel

Laporan Excel memiliki tiga sheet utama:

**1. Ringkasan**

Menampilkan:
- Total test case.
- Jumlah pengujian PASS.
- Jumlah pengujian FAIL.
- Jumlah pengujian PENDING.
- Persentase keberhasilan.
- Ringkasan hasil berdasarkan role.

**2. Detail Pengujian**

Menampilkan:
- ID Test Case.
- Role pengguna.
- Fitur yang diuji.
- Skenario pengujian.
- Hasil yang diharapkan.
- Hasil aktual.
- Status pengujian.
- Durasi pengujian.
- Pesan error jika terjadi kegagalan.

**3. Statistik Role**

Menampilkan statistik pengujian berdasarkan role Admin, Pengajar, Siswa, dan Umum.

## 9. Memahami Status Pengujian

| Status | Keterangan |
|---|---|
| PASS | Pengujian berhasil memenuhi assertion. |
| FAIL | Pengujian gagal memenuhi assertion. |
| PENDING | Pengujian belum dijalankan atau belum memiliki hasil eksekusi. |

Jika terdapat pengujian berstatus FAIL, periksa pesan error pada terminal atau laporan Excel untuk mengetahui penyebab kegagalan.

## 10. Troubleshooting

### A. Cypress tidak dapat mengakses LMS

Pastikan:
- Apache dan MySQL aktif.
- Aplikasi LMS dapat dibuka melalui browser.
- Alamat `baseUrl` dan konfigurasi path frontend/API di `cypress.config.js` sesuai dengan lokasi aplikasi.

### B. Dependencies tidak ditemukan

Jalankan kembali:

```bash
npm install
```

### C. Pengujian gagal karena data pengguna

Pastikan data pengujian tersedia di database dan sesuai dengan data yang digunakan pada fixtures.

### D. Laporan Excel tidak berhasil dibuat

Pastikan dependencies laporan sudah terinstal dan proses pengujian menghasilkan file JSON Mochawesome.

---

## 11. Catatan Penting

- Jalankan aplikasi LMS sebelum menjalankan pengujian Cypress.
- Pastikan konfigurasi database dan alamat aplikasi sesuai dengan lingkungan lokal.
- Jangan mengunggah folder `node_modules` ke GitHub.
- Jangan menjalankan pengujian pada database produksi.
- Pengujian yang mengubah data dapat memengaruhi isi database lokal.
- Jalankan `npm install` setelah melakukan clone repository atau ketika dependencies berubah.

Dengan mengikuti tutorial ini, pengujian E2E LMS dapat dijalankan secara lokal menggunakan Cypress, baik melalui terminal maupun Test Runner, serta menghasilkan laporan pengujian Excel secara otomatis.