describe('Smoke - Contact', () => {
  const enabled =
    Cypress.env('CONTACT_PATH') &&
    Cypress.env('CONTACT_NAME_SELECTOR') &&
    Cypress.env('CONTACT_EMAIL_SELECTOR')

  ;(enabled ? it : it.skip)('deve validar o formulario de contato', () => {
    const contactPath = Cypress.env('CONTACT_PATH')
    const submitEnabled = String(Cypress.env('CONTACT_SUBMIT_ENABLED') || '').toLowerCase() === 'true'
    const name = Cypress.env('CONTACT_NAME')
    const email = Cypress.env('CONTACT_EMAIL')
    const message = Cypress.env('CONTACT_MESSAGE')

    const nameSel = Cypress.env('CONTACT_NAME_SELECTOR')
    const emailSel = Cypress.env('CONTACT_EMAIL_SELECTOR')
    const messageSel = Cypress.env('CONTACT_MESSAGE_SELECTOR')
    const submitSel = Cypress.env('CONTACT_SUBMIT_SELECTOR')

    cy.visit(contactPath)
    cy.get(nameSel, { timeout: 20000 }).should('be.visible')
    cy.get(emailSel).should('be.visible')

    if (name) cy.get(nameSel).clear().type(name)
    if (email) cy.get(emailSel).clear().type(email)

    if (messageSel) {
      cy.get(messageSel).should('be.visible')
      if (message) cy.get(messageSel).clear().type(message)
    }

    if (!submitEnabled) {
      return
    }

    expect(submitSel, 'CONTACT_SUBMIT_SELECTOR').to.be.a('string').and.not.be.empty
    cy.get(submitSel).should('be.visible').click()

    const successSelector = Cypress.env('CONTACT_SUCCESS_SELECTOR')
    const successText = Cypress.env('CONTACT_SUCCESS_TEXT')
    const successUrlIncludes = Cypress.env('CONTACT_SUCCESS_URL_INCLUDES')

    if (successSelector && successText) {
      cy.get(successSelector, { timeout: 20000 }).should('contain', successText)
      return
    }

    if (successUrlIncludes) {
      cy.location('pathname', { timeout: 20000 }).should('include', successUrlIncludes)
      return
    }

    // Fallback fraco: pelo menos garantir que a submissao nao quebrou a navegacao
    cy.location('pathname', { timeout: 20000 }).should('include', contactPath)
  })
})
