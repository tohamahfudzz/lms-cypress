
const { defineConfig } = require("cypress");

module.exports = defineConfig({
  viewportWidth: 1366,
  viewportHeight: 768,

  defaultCommandTimeout: 8000,

  video: true,
  screenshotOnRunFailure: true,

  retries: {
    runMode: 1,
    openMode: 0
  },

  expose: {
    frontend: "/LMS/frontend",
    api: "/LMS/backend/api"
  },

  e2e: {
    baseUrl: "http://localhost",

    specPattern: "cypress/e2e/**/*.cy.js",

    supportFile: "cypress/support/e2e.js"
  }
});
