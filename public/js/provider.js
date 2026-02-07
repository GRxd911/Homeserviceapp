/**
 * Provider Dashboard Module
 * Handles all provider-specific functionality
 */

/**
 * Initialize provider dashboard
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('Provider Dashboard: Ready!');

    // 1. Load User Profile
    const userData = JSON.parse(localStorage.getItem('currentUser'));

    if (!userData) {
        // Not logged in? Go back to login
        window.location.href = 'index.html';
        return;
    }

    // 2. Update Greeting and Title
    const welcomeTitle = document.getElementById('provider-welcome');
    if (welcomeTitle) {
        const hour = new Date().getHours();
        let timeOfDay = "Morning";
        if (hour >= 12 && hour < 17) timeOfDay = "Afternoon";
        if (hour >= 17) timeOfDay = "Evening";

        const firstName = userData.name.split(' ')[0];
        welcomeTitle.innerHTML = `Good ${timeOfDay}, ${firstName}! 👋`;
        document.title = `${firstName}'s Dashboard - Home Service Connect`;
    }

    // Add event listener for status toggle
    const statusToggle = document.getElementById('provider-status-toggle');
    if (statusToggle) {
        statusToggle.addEventListener('change', (e) => {
            toggleProviderStatus(e.target.checked);
        });
    }

    // Profile Click - Logout
    const profileBtn = document.querySelector('.nav-item:last-child');
    if (profileBtn) {
        profileBtn.style.cursor = 'pointer';
        profileBtn.addEventListener('click', () => {
            showLogoutConfirmation();
        });
    }
});

/**
 * Toggle provider online/offline status
 */
function toggleProviderStatus(isOnline) {
    const indicator = document.querySelector('.status-indicator');
    if (indicator) {
        indicator.innerText = isOnline ? '● Active & Visible' : '○ Offline';
        indicator.style.color = isOnline ? '#10b981' : '#94a3b8';
    }
}

/**
 * Handle Job Actions
 */
function acceptJob() { alert('Job accepted! The client will be notified.'); }
function declineJob() { alert('Job declined.'); }

/**
 * Logout Logic
 */
function showLogoutConfirmation() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }
}
