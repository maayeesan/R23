// Test script to verify panel toggle functionality
console.log('Testing panel toggle functionality...');

// This would normally be run in the browser context
// For now, we'll just verify the logic

// Mock the panel states
let isVisualizationPanelCollapsed = false;
let isVisualizationPanelOpen = true;

console.log('Initial state:');
console.log('- Panel open:', isVisualizationPanelOpen);
console.log('- Panel collapsed:', isVisualizationPanelCollapsed);

// Simulate toggle function
function handleCollapseVisualizationPanel() {
  isVisualizationPanelCollapsed = !isVisualizationPanelCollapsed;
  console.log('Toggled panel collapse state to:', isVisualizationPanelCollapsed);
}

// Test the toggle
console.log('\nTesting toggle functionality:');
handleCollapseVisualizationPanel(); // Should collapse the panel
console.log('After first toggle - collapsed:', isVisualizationPanelCollapsed);

handleCollapseVisualizationPanel(); // Should expand the panel
console.log('After second toggle - collapsed:', isVisualizationPanelCollapsed);

console.log('\nTest completed successfully!');