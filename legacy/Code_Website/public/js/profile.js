/**
 * profile.js
 * Handles user profile interactions and tab switching
 */

/**
 * Initialize on page load
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('Profile page loaded');
    
    // Initialize tabs
    setupTabs();
});

/**
 * Setup tab switching logic
 */
function setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Get target tab id from onclick attribute or data attribute
            // The original HTML used onclick="switchTab('info')", so we'll parse that or use a cleaner approach
            // Let's support the existing onclick handler but also add event listener for cleaner separation if we remove onclick
        });
    });
}

/**
 * Switch between profile tabs
 * @param {string} tabName - The ID suffix of the tab to show
 */
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    const targetTab = document.getElementById(tabName + '-tab');
    if (targetTab) {
        targetTab.classList.add('active');
    }
    
    // Find the button that triggered this (if called from event)
    // Or find the button that corresponds to this tab
    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => {
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(`'${tabName}'`)) {
            btn.classList.add('active');
        }
    });
}

// Expose switchTab to global scope for HTML onclick attributes
window.switchTab = switchTab;
