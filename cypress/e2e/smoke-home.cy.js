describe('Smoke - Home', () => {
  it('deve carregar a home e exibir o h1 esperado', () => {
    const expectedH1 = Cypress.env('SMOKE_H1_TEXT')
    cy.visit('/')
    const h1 = cy.get('h1', { timeout: 20000 }).should('be.visible')
    if (expectedH1 && !String(expectedH1).startsWith('COLOQUE_')) {
      h1.should('contain', expectedH1)
    }
  })
})
