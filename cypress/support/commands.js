/*
================================================================================
LOKASI FILE : cypress/support/commands.js
GUNA FILE   : Custom command yang dipakai bersama oleh semua spec.
  waitForCaptcha()            Menunggu widget Cloudflare Turnstile (site key uji
                              1x00000000000000000000AA, selalu lulus) mengisi token.
  loginApi(kode, password)    Login lewat API (tanpa UI) untuk menyiapkan sesi.
  loginAs(role)               Login admin/pengajar/siswa sekali lalu di-cache
                              dengan cy.session (cookie PHPSESSID + sessionStorage lms_user).
  apiCreateSiswa(siswa)       Membuat data uji siswa lewat API (prasyarat test).
  apiDeleteSiswaByKode(kode)  Membersihkan data uji siswa lewat API (teardown).
================================================================================
*/
const FRONTEND = Cypress.expose("frontend");
const API = Cypress.expose("api");

// Secret key uji Turnstile di backend (1x0000...AA) menerima token apa pun.
const DUMMY_CAPTCHA_TOKEN = "XXXX.DUMMY.TOKEN.XXXX";

Cypress.Commands.add("waitForCaptcha", () => {
  cy.get('[name="cf-turnstile-response"]', { timeout: 20000 })
    .should("exist")
    .and("not.have.value", "");
});

Cypress.Commands.add("loginApi", (kode, password) => {
  return cy.request({
    method: "POST",
    url: `${API}/auth/login.php`,
    body: { kode, password, captchaToken: DUMMY_CAPTCHA_TOKEN },
    failOnStatusCode: false,
  });
});

Cypress.Commands.add("loginAs", (role) => {
  cy.fixture("users").then((users) => {
    const u = users[role];
    cy.session(`lms-${role}`, () => {
      cy.loginApi(u.kode, u.password).then((res) => {
        expect(res.status, "status login API").to.eq(200);
        const s = res.body.session;
        // Halaman LMS memeriksa sessionStorage "lms_user" (requireAuth di auth.js),
        // jadi isi manual seperti yang dilakukan auth.js setelah login berhasil.
        cy.visit(`${FRONTEND}/lupa-password.html`); // halaman ringan tanpa skrip eksternal
        cy.window().then((win) => {
          win.sessionStorage.setItem(
            "lms_user",
            JSON.stringify({ id: s.id, role: s.role, nama: s.nama })
          );
        });
      });
    });
  });
});

Cypress.Commands.add("apiCreateSiswa", (siswa) => {
  return cy.request({
    method: "POST",
    url: `${API}/siswa/create.php`,
    body: {
      kode_siswa: siswa.kode,
      nama: siswa.nama,
      email: siswa.email,
      password: siswa.password,
    },
  });
});

Cypress.Commands.add("apiDeleteSiswaByKode", (kode) => {
  cy.request(`${API}/admin/siswa/list.php`).then((res) => {
    const found = (res.body.data || []).find((r) => r.kode_siswa === kode);
    if (found) {
      cy.request({
        method: "POST",
        url: `${API}/admin/pengguna/delete.php`,
        body: { peran: "siswa", id_pengguna: Number(found.id_siswa) },
        failOnStatusCode: false,
      });
    }
  });
});
