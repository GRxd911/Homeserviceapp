/**
 * Admin Authentication Module
 * Handles LGU admin login, logout, and session management
 */

// Check if admin is already logged in
document.addEventListener('DOMContentLoaded', () => {
    const currentPage = window.location.pathname;
    const adminData = localStorage.getItem('adminUser');

    // If on dashboard but not logged in, redirect to login
    if (currentPage.includes('dashboard.html') && !adminData) {
        window.location.href = 'index.html';
        return;
    }

    // If on login page but already logged in, redirect to dashboard
    if (currentPage.includes('admin/index.html') && adminData) {
        window.location.href = 'dashboard.html';
        return;
    }

    // If on dashboard and logged in, load admin data
    if (currentPage.includes('dashboard.html') && adminData) {
        loadAdminData();
        updateClock();
        setInterval(updateClock, 1000);
    }

    // Setup login form handler
    const loginForm = document.getElementById('admin-login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleAdminLogin);
    }
});

/**
 * Handle admin login
 */
async function handleAdminLogin(e) {
    e.preventDefault();

    const username = document.getElementById('admin-username').value.trim();
    const password = document.getElementById('admin-password').value;
    const office = document.getElementById('admin-office').value;

    // Validate inputs
    if (!username || !password || !office) {
        alert('Please fill in all fields');
        return;
    }

    // A. Try Supabase first
    if (window.SUPABASE_CONFIGURED) {
        try {
            const { data, error } = await window.supabaseClient
                .from('users')
                .select('*')
                .eq('email', username) // Assuming email is the username
                .eq('role', 'Admin')
                .single();

            if (!error && data && data.password === password) {
                const adminData = {
                    id: data.id,
                    username: data.email,
                    name: data.full_name,
                    office: office,
                    loginTime: new Date().toISOString()
                };
                localStorage.setItem('adminUser', JSON.stringify(adminData));
                alert(`Welcome back, ${adminData.name}!`);
                window.location.href = 'dashboard.html';
                return;
            }
        } catch (err) {
            console.error('Supabase admin login error:', err);
        }
    }

    // B. Fallback to demo credentials
    const validAdmins = {
        'admin': { password: 'admin123', name: 'Admin User' },
        'dumaguete': { password: 'dumaguete2026', name: 'Dr. Benjamin Cruz' },
        'valencia': { password: 'valencia2026', name: 'Valencia Health Officer' }
    };

    if (validAdmins[username] && validAdmins[username].password === password) {
        // Create admin session
        const adminData = {
            username: username,
            name: validAdmins[username].name,
            office: office,
            loginTime: new Date().toISOString()
        };

        // Save to localStorage
        localStorage.setItem('adminUser', JSON.stringify(adminData));

        // Show success and redirect
        alert(`Welcome, ${adminData.name}! (Demo Login)`);
        window.location.href = 'dashboard.html';
    } else {
        alert('Invalid credentials. Please try again.');
    }
}

/**
 * Load admin data into dashboard
 */
function loadAdminData() {
    const adminData = JSON.parse(localStorage.getItem('adminUser'));

    if (!adminData) return;

    // Update admin name displays
    const adminNameElements = document.querySelectorAll('#admin-name');
    adminNameElements.forEach(el => {
        el.textContent = adminData.name;
    });

    // Update office name
    const officeElement = document.getElementById('admin-office-name');
    if (officeElement) {
        const officeNames = {
            'dumaguete-health': 'Dumaguete City Health Office',
            'dumaguete-mayor': 'Dumaguete Mayor\'s Office',
            'valencia-health': 'Valencia Health Office',
            'doh-region7': 'DOH Region VII'
        };
        officeElement.textContent = officeNames[adminData.office] || adminData.office;
    }
}

/**
 * Update clock display
 */
function updateClock() {
    const clockElement = document.getElementById('current-time');
    if (clockElement) {
        const now = new Date();
        const options = {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        clockElement.textContent = now.toLocaleDateString('en-PH', options);
    }
}

/**
 * Placeholder for profile menu toggle
 */
function toggleProfileMenu() {
    alert('Profile settings and management coming soon!');
}

/**
 * Admin logout
 */
/**
 * Admin logout
 */
function adminLogout() {
    if (typeof showConfirmation === 'function') {
        showConfirmation(
            'Logout?',
            'Are you sure you want to end your session?',
            '🚪',
            () => {
                localStorage.removeItem('adminUser');
                window.location.href = 'index.html';
            },
            'btn-reject' // Red button for logout emphasis
        );
    } else {
        // Fallback if modal script isn't loaded
        if (confirm('Are you sure you want to logout?')) {
            localStorage.removeItem('adminUser');
            window.location.href = 'index.html';
        }
    }
}

/**
 * Show specific admin section
 */
function showAdminSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.add('hidden');
    });

    // Show selected section
    const targetSection = document.getElementById(`section-${sectionId}`);
    if (targetSection) {
        targetSection.classList.remove('hidden');
    }

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');

    // Update page title
    const titles = {
        'dashboard': 'Dashboard Overview',
        'pending-providers': 'Pending Provider Applications',
        'approved-providers': 'Approved Providers',
        'rejected-providers': 'Rejected Applications',
        'all-clients': 'Registered Clients',
        'reports': 'Reports & Analytics',
        'settings': 'System Settings'
    };

    const pageTitle = document.getElementById('page-title');
    if (pageTitle) {
        pageTitle.textContent = titles[sectionId] || 'Dashboard';
    }

    // Load data for the section
    if (sectionId === 'pending-providers') {
        loadPendingProviders();
    } else if (sectionId === 'approved-providers') {
        loadApprovedProviders();
    } else if (sectionId === 'rejected-providers') {
        loadRejectedProviders();
    } else if (sectionId === 'all-clients') {
        loadClients();
    }
}
