/*
================================================================================
LOKASI FILE : cypress/e2e/02-admin-pengguna.cy.js
FITUR       : F2 - Kelola Pengguna oleh Admin (admin/pengguna.html, admin.js,
              admin-pengguna.js, siswa/create.php, admin/pengguna/delete.php)
CAKUPAN     : TC-10 s.d. TC-17 (otomatis).
DATA UJI    : Setiap test membuat siswa unik "QA ..." lewat API lalu menghapusnya
              di afterEach, sehingga database kembali bersih dan test bisa diulang.
================================================================================
*/
const FRONTEND = Cypress.expose("frontend");
const API = Cypress.expose("api");

function dataSiswaBaru() {
  const s = `${Date.now()}`.slice(-8); // 8 digit unik
  return {
    kode: `33${s}`,                 // awalan "33" = peran siswa di tabel kodetb; total 10 karakter (maks 20)
    nama: `QA Siswa ${s}`,
    email: `qa.${s}@example.test`,
    password: "qa1234",
    sufiks: s,
  };
}

describe("F2 - Kelola Pengguna (Admin)", () => {
  let siswa;          // data uji milik test yang sedang berjalan
  let perluCleanup;   // true bila siswa uji ada di database

  beforeEach(() => {
    siswa = dataSiswaBaru();
    perluCleanup = false;
    cy.loginAs("admin");
  });

  afterEach(() => {
    if (siswa && perluCleanup) cy.apiDeleteSiswaByKode(siswa.kode);
  });

  // Membuka halaman dan menunggu kedua tabel selesai dimuat
  function bukaHalaman() {
    cy.visit(`${FRONTEND}/admin/pengguna.html`);
    cy.get("#siswaTableBody").should("not.contain.text", "Memuat data");
    cy.get("#pengajarTableBody").should("not.contain.text", "Memuat data");
  }

  // Menyiapkan siswa uji lewat API, lalu membuka halaman
  function siapkanSiswaLalubuka() {
    cy.apiCreateSiswa(siswa).its("status").should("eq", 200);
    perluCleanup = true;
    bukaHalaman();
  }

  function isiFormSiswa({ kode = "", nama = "", email = "", password = "" }) {
    if (kode) cy.get("#kodeSiswa").type(kode);
    if (nama) cy.get("#namaSiswa").type(nama);
    if (email) cy.get("#emailSiswa").type(email);
    if (password) cy.get("#passwordSiswa").type(password, { log: false });
  }

  // ---------- TC-10 : tambah siswa valid (positif) ----------
  it("TC-10 Admin menambah siswa dengan data valid", () => {
    const alertStub = cy.stub().as("alert");
    cy.on("window:alert", alertStub);
    cy.intercept("POST", "**/backend/api/siswa/create.php").as("create");
    bukaHalaman();

    isiFormSiswa(siswa);
    cy.get("#createSiswaButton").click();
    perluCleanup = true;

    cy.wait("@create").its("response.statusCode").should("be.oneOf", [200, 201]);
    cy.get("@alert").should("have.been.calledWithMatch", /BERHASIL/);
    // siswa baru muncul di tabel
    cy.get("#siswaTableBody")
      .should("contain.text", siswa.kode)
      .and("contain.text", siswa.nama);
    // form dikosongkan setelah sukses
    cy.get("#kodeSiswa").should("have.value", "");
  });

  // ---------- TC-11 : email tidak valid (negatif) ----------
  it("TC-11 Tambah siswa dengan format email tidak valid ditolak", () => {
    const alertStub = cy.stub().as("alert");
    cy.on("window:alert", alertStub);
    cy.intercept("POST", "**/backend/api/siswa/create.php").as("create");
    bukaHalaman();

    isiFormSiswa({ ...siswa, email: "bukan-email" });
    cy.get("#createSiswaButton").click();

    cy.get("@alert").should("have.been.calledWithMatch", /Format email tidak valid\./);
    cy.get("@create.all").should("have.length", 0); // tidak ada request ke server
  });

  // ---------- TC-12 : kolom wajib kosong (negatif) ----------
  it("TC-12 Tambah siswa dengan semua kolom kosong ditolak", () => {
    const alertStub = cy.stub().as("alert");
    cy.on("window:alert", alertStub);
    cy.intercept("POST", "**/backend/api/siswa/create.php").as("create");
    bukaHalaman();

    cy.get("#createSiswaButton").click();

    cy.get("@alert").should("have.been.calledWithMatch", /Semua kolom wajib diisi\./);
    cy.get("@create.all").should("have.length", 0);
  });

  // ---------- TC-13 : pencarian siswa (positif) ----------
  it("TC-13 Pencarian tabel siswa berdasarkan nama menampilkan baris yang cocok saja", () => {
    siapkanSiswaLalubuka();

    cy.get("#sectionTabelSiswa input[type='search']").type(siswa.sufiks);

    cy.get("#siswaTableBody tr:visible")
      .should("have.length", 1)
      .and("contain.text", siswa.nama)
      .and("contain.text", siswa.kode);
  });

  // ---------- TC-14 : pencarian tanpa hasil (negatif) ----------
  it("TC-14 Pencarian siswa tanpa hasil menampilkan 'Tidak ada data yang cocok.'", () => {
    bukaHalaman();

    cy.get("#sectionTabelSiswa input[type='search']").type("zzz-tidak-ada-99999");

    cy.get("#siswaTableBody").should("contain.text", "Tidak ada data yang cocok.");
    cy.get("#siswaTableBody .btn-hapus-pengguna:visible").should("not.exist");
  });

  // ---------- TC-15 : hapus pengguna dibatalkan (negatif) ----------
  it("TC-15 Hapus pengguna dibatalkan pada dialog konfirmasi, data tetap ada", () => {
    cy.intercept("POST", "**/backend/api/admin/pengguna/delete.php").as("hapus");
    siapkanSiswaLalubuka();
    const confirmStub = cy.stub().returns(false).as("confirm"); // klik "Cancel"
    cy.on("window:confirm", confirmStub);

    cy.get("#sectionTabelSiswa input[type='search']").type(siswa.sufiks);
    cy.get("#siswaTableBody tr:visible .btn-hapus-pengguna").click();

    // teks konfirmasi sesuai rancangan: "Apakah anda ingin menghapus pengguna [nama] [kode]?"
    cy.get("@confirm").should(
      "have.been.calledWith",
      `Apakah anda ingin menghapus pengguna ${siswa.nama} ${siswa.kode}?`
    );
    cy.get("@hapus.all").should("have.length", 0);          // tidak ada request hapus
    cy.get("#siswaTableBody").should("contain.text", siswa.kode); // baris masih ada
  });

  // ---------- TC-16 : hapus pengguna dikonfirmasi (positif) ----------
  it("TC-16 Hapus pengguna dikonfirmasi menghapus siswa dari tabel", () => {
    cy.intercept("POST", "**/backend/api/admin/pengguna/delete.php").as("hapus");
    siapkanSiswaLalubuka();
    cy.on("window:confirm", () => true); // klik "OK"

    cy.get("#sectionTabelSiswa input[type='search']").type(siswa.sufiks);
    cy.get("#siswaTableBody tr:visible .btn-hapus-pengguna").click();

    cy.wait("@hapus").its("response.statusCode").should("eq", 200);
    cy.get("#siswaMessage").should("not.have.attr", "hidden").and("have.attr", "data-type", "success");
    cy.get("#siswaTableBody").should("not.contain.text", siswa.kode);
    perluCleanup = false; // sudah terhapus oleh test ini
  });

  // ---------- TC-17 : pencarian tabel pengajar (positif) ----------
  // Dua kotak pencarian di halaman memakai id="searchSiswa" yang sama, sedangkan
  // admin-pengguna.js mencari #searchPengajar. Test ini mencari kotak lewat posisinya
  // (di dalam #sectionTabelPengajar) supaya tetap menemukan kotak yang benar.
  it("TC-17 Pencarian tabel pengajar menyaring baris sesuai kata kunci", () => {
    bukaHalaman();

    cy.get("#sectionTabelPengajar input[type='search']").type("zzz-tidak-ada-99999");

    cy.get("#pengajarTableBody").should("contain.text", "Tidak ada data yang cocok.");
  });
});
