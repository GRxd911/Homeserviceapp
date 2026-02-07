let currentRole = 'Client';

function showScreen(screenId, role) {
    // Hide all screens
    const screens = document.querySelectorAll('.screen');
    screens.forEach(s => s.classList.add('hidden'));

    // Show the target screen
    const target = document.getElementById(screenId);
    if (target) {
        target.classList.remove('hidden');
    }

    // Handle Navigation Bars visibility
    const navClient = document.getElementById('nav-client');
    const navProvider = document.getElementById('nav-provider');

    // Hide both by default
    navClient.classList.add('hidden');
    navProvider.classList.add('hidden');

    // Show the right one only on dashboards
    if (screenId === 'screen-client-dashboard') {
        navClient.classList.remove('hidden');
    } else if (screenId === 'screen-provider-dashboard') {
        navProvider.classList.remove('hidden');
    }

    // Role handling
    if (role) {
        currentRole = role;
        const roleSpan = document.getElementById('selected-role');
        const signupTitle = document.getElementById('signup-title');

        if (roleSpan) roleSpan.innerText = role;
        if (signupTitle) signupTitle.innerText = role === 'Client' ? 'Need a Service?' : 'Become a Provider';
    }

    window.scrollTo(0, 0);
}

// Handle Provider Status Toggle
document.addEventListener('change', (e) => {
    if (e.target.type === 'checkbox' && e.target.closest('.toggle-container')) {
        const indicator = document.querySelector('.status-indicator');
        if (indicator) {
            indicator.innerText = e.target.checked ? '● Active & Visible' : '○ Offline';
            indicator.style.color = e.target.checked ? '#10b981' : '#94a3b8';
        }
    }
});

function finishSignup() {
    // Determine which dashboard to show based on role
    if (currentRole === 'Client') {
        showScreen('screen-client-dashboard');
    } else {
        showScreen('screen-provider-dashboard');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('Home Service Connect: UI Prototype Ready!');
    // Landing screen is shown by default via HTML classes
});
