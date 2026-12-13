/*
================================================================================
LOKASI FILE : cypress/e2e/03-lupa-password.cy.js
FITUR       : F3 - Lupa Password (lupa-password.html, lupa-password.js,
              auth/forgot_password.php)
CAKUPAN     : TC-18 s.d. TC-20 (otomatis). TC-21 (email sungguhan) diuji manual.
CATATAN     : Pada TC-20 endpoint di-stub (cy.intercept) agar tidak mengirim email
              sungguhan ke akun siapa pun saat test dijalankan berulang kali.
================================================================================
*/
const FRONTEND = Cypress.expose("frontend");

describe("F3 - Lupa Password", () => {
  beforeEach(() => {
    cy.intercept("POST", "**/backend/api/auth/forgot_password.php", (req) => {
      req.reply({
        statusCode: 200,
        body: {
          success: true,
          message: "Jika kode terdaftar dan akun memiliki email, tautan reset telah dikirim.",
        },
      });
    }).as("forgot");
    cy.visit(`${FRONTEND}/lupa-password.html`);
  });

  // ---------- TC-18 : kode kosong (negatif) ----------
  it("TC-18 Kode kosong ditolak", () => {
    cy.get("#lupaPasswordButton").click();

    cy.get("#lupaMessage").should("be.visible").and("contain.text", "Kode wajib diisi.");
    cy.get("@forgot.all").should("have.length", 0);
  });

  // ---------- TC-19 : kode 1 karakter (negatif, batas bawah) ----------
  it("TC-19 Kode 1 karakter ditolak (minimal 2 karakter)", () => {
    cy.get("#lupaKode").type("3");
    cy.get("#lupaPasswordButton").click();

    cy.get("#lupaMessage")
      .should("be.visible")
      .and("contain.text", "Kode harus 2 sampai 20 karakter.");
    cy.get("@forgot.all").should("have.length", 0);
  });

  // ---------- TC-20 : kode valid (positif) ----------
  it("TC-20 Kode valid mengirim permintaan reset, pesan sukses tampil, tombol dikunci (cooldown)", () => {
    cy.get("#lupaKode").type("3333");
    cy.get("#lupaPasswordButton").click();

    // request yang dikirim berisi kode yang diketik
    cy.wait("@forgot").its("request.body").should("deep.equal", { kode: "3333" });
    cy.get("#lupaMessage").should("be.visible").and("contain.text", "tautan reset telah dikirim");
    // tombol dikunci dengan hitung mundur
    cy.get("#lupaPasswordButton")
      .should("be.disabled")
      .invoke("text")
      .should("match", /Kirim ulang dalam \d+ detik/);
  });
});
