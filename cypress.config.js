import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: process.env.BASE_URL || 'https://example.com',
    env: {
      SMOKE_H1_TEXT: process.env.SMOKE_H1_TEXT,
      CONTACT_PATH: process.env.CONTACT_PATH,
      CONTACT_SUBMIT_ENABLED: process.env.CONTACT_SUBMIT_ENABLED,
      CONTACT_NAME: process.env.CONTACT_NAME,
      CONTACT_EMAIL: process.env.CONTACT_EMAIL,
      CONTACT_MESSAGE: process.env.CONTACT_MESSAGE,
      CONTACT_NAME_SELECTOR: process.env.CONTACT_NAME_SELECTOR,
      CONTACT_EMAIL_SELECTOR: process.env.CONTACT_EMAIL_SELECTOR,
      CONTACT_MESSAGE_SELECTOR: process.env.CONTACT_MESSAGE_SELECTOR,
      CONTACT_SUBMIT_SELECTOR: process.env.CONTACT_SUBMIT_SELECTOR,
      CONTACT_SUCCESS_SELECTOR: process.env.CONTACT_SUCCESS_SELECTOR,
      CONTACT_SUCCESS_TEXT: process.env.CONTACT_SUCCESS_TEXT,
      CONTACT_SUCCESS_URL_INCLUDES: process.env.CONTACT_SUCCESS_URL_INCLUDES
    },
    video: true,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 15000,
    pageLoadTimeout: 60000,
    retries: {
      runMode: 1,
      openMode: 0
    }
  }
})
