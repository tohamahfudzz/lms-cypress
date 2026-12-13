/*
LOKASI FILE : cypress/support/e2e.js
GUNA FILE   : Dimuat otomatis sebelum setiap spec. Memuat custom command dan
              mengabaikan error script pihak ketiga (Cloudflare Turnstile) yang
              bukan bagian dari aplikasi LMS, supaya test tidak gagal karena itu.
*/
import "./commands";

Cypress.on("uncaught:exception", (err) => {
  if (/turnstile|cloudflare|Script error/i.test(err.message)) {
    return false; // abaikan
  }
  // error lain dibiarkan menggagalkan test (itu bug aplikasi yang sebenarnya)
});
