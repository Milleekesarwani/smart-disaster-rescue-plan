describe('Phase 3 E2E: Frontend Dashboard', () => {
  it('Should load the dashboard, display map, and interact with UI elements', () => {
    // 1. Log in / Load Dashboard
    cy.visit('/');
    
    // 2. Verify Command Center mounts with KPI values
    cy.contains('Global Command Center').should('be.visible');
    cy.get('[data-testid="kpi-active-units"]').should('contain', '142');
    
    // 3. Verify Live Map component and rendering logic (heatmap/markers)
    cy.get('[data-testid="live-map-container"]').should('be.visible');
    cy.get('.leaflet-container').should('exist');
    
    // 4. Verify Real-time Data Binding UI elements exist
    // Check incoming alerts list
    cy.contains('Sector 4, Main Street').should('be.visible');
    
    // 5. Interact with UI
    cy.contains('Broadcast SOS').click();
    
    // Verify navigation works
    cy.contains('Drone Monitoring').click();
    cy.contains('Module under construction').should('be.visible');
  });
});
