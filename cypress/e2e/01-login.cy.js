/*
================================================================================
LOKASI FILE : cypress/e2e/01-login.cy.js
FITUR       : F1 - Login & Proteksi Akses (login.html, auth.js, auth/login.php)
CAKUPAN     : TC-01 s.d. TC-08 (otomatis). TC-09 (CAPTCHA) diuji manual.
================================================================================
*/
const FRONTEND = Cypress.expose("frontend");
const API = Cypress.expose("api");

describe("F1 - Login & Proteksi Akses", () => {
  let users;

  before(() => {
    cy.fixture("users").then((u) => (users = u));
  });

  beforeEach(() => {
    cy.intercept("POST", "**/backend/api/auth/login.php").as("login");
    cy.visit(`${FRONTEND}/login.html`);
  });

  // ---------- TC-01, TC-02, TC-03 : login valid per role (positif) ----------
  [
    { id: "TC-01", role: "admin",    halaman: "/admin/dashboard.html" },
    { id: "TC-02", role: "pengajar", halaman: "/pengajar/dashboard.html" },
    { id: "TC-03", role: "siswa",    halaman: "/siswa/dashboard.html" },
  ].forEach(({ id, role, halaman }) => {
    it(`${id} Login ${role} dengan kode & password valid masuk ke dashboard ${role}`, () => {
      cy.get("#kode").type(users[role].kode);
      cy.get("#password").type(users[role].password, { log: false });
      cy.waitForCaptcha();
      cy.get("#loginButton").click();

      // ASSERTION 1: backend menjawab 200 dan role dikirim balik
      cy.wait("@login").then(({ response }) => {
        expect(response.statusCode).to.eq(200);
        expect(response.body.success).to.be.true;
        expect(response.body.session.role).to.eq(role);
      });
      // ASSERTION 2: pesan sukses tampil
      cy.get("#loginMessage").should("be.visible").and("contain.text", "Login berhasil");
      // ASSERTION 3: diarahkan ke dashboard sesuai role
      cy.url().should("include", `/frontend${halaman}`);
      // ASSERTION 4: sesi tersimpan di sessionStorage dengan role yang benar
      cy.window().then((win) => {
        const sesi = JSON.parse(win.sessionStorage.getItem("lms_user"));
        expect(sesi.role).to.eq(role);
      });
    });
  });

  // ---------- TC-04 : password salah (negatif) ----------
  it("TC-04 Login dengan password salah ditolak", () => {
    cy.get("#kode").type(users.admin.kode);
    cy.get("#password").type("password-salah", { log: false });
    cy.waitForCaptcha();
    cy.get("#loginButton").click();

    cy.wait("@login").its("response.statusCode").should("eq", 401);
    cy.get("#loginMessage").should("be.visible").and("contain.text", "Kode atau password salah.");
    cy.url().should("include", "/frontend/login.html"); // tetap di halaman login
    cy.window().then((win) => {
      expect(win.sessionStorage.getItem("lms_user"), "sesi tidak boleh dibuat").to.be.null;
    });
  });

  // ---------- TC-05 : kode kosong (negatif, validasi sisi klien) ----------
  it("TC-05 Kode kosong ditolak oleh validasi form tanpa memanggil server", () => {
    cy.get("#password").type("admin", { log: false });
    cy.get("#loginButton").click();

    cy.get("#loginMessage")
      .should("be.visible")
      .and("contain.text", "Kode wajib diisi (minimal 2 karakter).");
    cy.get("@login.all").should("have.length", 0); // tidak ada request ke server
  });

  // ---------- TC-06 : password kurang dari 4 karakter (negatif, batas bawah) ----------
  it("TC-06 Password kurang dari 4 karakter ditolak oleh validasi form", () => {
    cy.get("#kode").type(users.admin.kode);
    cy.get("#password").type("abc", { log: false });
    cy.get("#loginButton").click();

    cy.get("#loginMessage")
      .should("be.visible")
      .and("contain.text", "Password wajib diisi (minimal 4 karakter).");
    cy.get("@login.all").should("have.length", 0);
  });

  // ---------- TC-07 : halaman terproteksi tanpa login (negatif) ----------
  ["admin", "pengajar", "siswa"].forEach((role) => {
    it(`TC-07 (${role}) Membuka dashboard ${role} tanpa login dialihkan ke login.html`, () => {
      cy.clearAllSessionStorage();
      cy.visit(`${FRONTEND}/${role}/dashboard.html`);
      cy.url().should("include", "/frontend/login.html");
    });
  });

  // ---------- TC-08 : otorisasi API berdasarkan role (negatif) ----------
  it("TC-08 Siswa mengakses API khusus admin ditolak (403), tanpa login ditolak (401)", () => {
    // tanpa login -> 401
    cy.clearCookies();
    cy.request({ url: `${API}/admin/siswa/list.php`, failOnStatusCode: false }).then((res) => {
      expect(res.status).to.eq(401);
      expect(res.body.success).to.be.false;
    });

    // login sebagai siswa -> 403
    cy.loginAs("siswa");
    cy.request({ url: `${API}/admin/siswa/list.php`, failOnStatusCode: false }).then((res) => {
      expect(res.status).to.eq(403);
      expect(res.body.success).to.be.false;
      expect(res.body.message).to.contain("tidak memiliki akses");
    });
  });
});
