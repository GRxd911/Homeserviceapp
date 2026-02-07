/**
 * Navigation Module
 * Handles screen transitions and role-based navigation with Supabase integration
 */

let currentRole = 'Client';

/**
 * Navigate to a different page/dashboard
 */
function navigateTo(page) {
    if (page === 'client') window.location.href = 'client-dashboard.html';
    else if (page === 'provider') window.location.href = 'provider-dashboard.html';
    else if (page === 'provider-signup') window.location.href = 'provider-registration.html';
    else if (page === 'home') window.location.href = 'index.html';
}

/**
 * Show a specific screen within the same page
 */
function showScreen(screenId, role) {
    if (screenId === 'screen-signup' && (role === 'Provider' || currentRole === 'Provider')) {
        navigateTo('provider-signup');
        return;
    }

    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(screenId);
    if (target) target.classList.remove('hidden');

    if (role) {
        currentRole = role;
        const roleSpans = ['selected-role', 'selected-role-auth', 'selected-role-login'];
        roleSpans.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerText = role;
        });

        const signupTitle = document.getElementById('signup-title');
        if (signupTitle) signupTitle.innerText = role === 'Client' ? 'Create Account' : 'Become a Provider';
    }
    window.scrollTo(0, 0);
}

/**
 * Notification Modal Logic
 */
let modalCallback = null;

function showNotification(title, message, icon = '🔔', callback = null) {
    const modal = document.getElementById('notification-modal');
    if (!modal) {
        alert(message);
        if (callback) callback();
        return;
    }
    document.getElementById('noti-title').innerText = title;
    document.getElementById('noti-message').innerText = message;
    document.getElementById('noti-icon').innerText = icon;
    modal.classList.add('open');
    modalCallback = callback;
}

function closeNotiModal() {
    document.getElementById('notification-modal').classList.remove('open');
    if (modalCallback) {
        modalCallback();
        modalCallback = null;
    }
}

/**
 * Handle user signup (Supabase Integrated)
 */
async function handleSignup() {
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const phone = document.getElementById('signup-phone').value.trim();
    const password = document.getElementById('signup-password').value;

    if (!name || !email || !phone || !password) {
        showNotification('Missing Info', 'Please fill in all fields', '✍️');
        return;
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
        showNotification('Invalid Email', 'Please enter a valid email address (missing @ or domain)', '📧');
        return;
    }

    const userData = { name, email, phone, role: currentRole };

    // Try Supabase if configured
    if (window.SUPABASE_CONFIGURED) {
        try {
            const { data, error } = await window.supabaseClient
                .from('users')
                .insert([{ email, phone, full_name: name, password: password, role: currentRole }])
                .select();

            if (error) throw error;

            const newUser = data[0];

            // B. If it's a Client, also initialize the clients table record
            if (currentRole === 'Client') {
                const { error: clientError } = await window.supabaseClient
                    .from('clients')
                    .insert([{ id: newUser.id }]);

                if (clientError) console.error('Error creating client record:', clientError);
            }

            // Save local session
            localStorage.setItem('currentUser', JSON.stringify({ ...userData, id: newUser.id }));

            showNotification('Success!', `Welcome, ${name}! Your account is saved to the cloud.`, '☁️', () => {
                navigateTo(currentRole.toLowerCase());
            });
            return;
        } catch (err) {
            console.error('Supabase error:', err);
            showNotification('Database Error', 'Falling back to local storage: ' + err.message, '⚠️');
        }
    }

    // Fallback to LocalStorage
    localStorage.setItem('currentUser', JSON.stringify({ ...userData, id: 'LOCAL-' + Date.now() }));
    showNotification('Account Created!', `Welcome, ${name}! (Saved Locally)`, '✨', () => {
        navigateTo(currentRole.toLowerCase());
    });
}

/**
 * Handle user login (Supabase Integrated)
 */
async function handleLogin() {
    const identifier = document.getElementById('login-identifier').value.trim();
    const password = document.getElementById('login-password').value;

    if (!identifier || !password) {
        showNotification('Input Required', 'Please enter your login details', '🔑');
        return;
    }

    // Try Supabase
    if (window.SUPABASE_CONFIGURED) {
        try {
            const { data, error } = await window.supabaseClient
                .from('users')
                .select('*')
                .or(`email.eq.${identifier},phone.eq.${identifier}`)
                .single();

            if (error) throw error;

            if (data) {
                // VERIFY PASSWORD
                if (data.password === password) {
                    const userData = { id: data.id, name: data.full_name, email: data.email, role: data.role };
                    localStorage.setItem('currentUser', JSON.stringify(userData));

                    showNotification('Welcome Back!', `Glad to see you again, ${data.full_name}!`, '👋', () => {
                        navigateTo(data.role.toLowerCase());
                    });
                    return;
                } else {
                    showNotification('Login Failed', 'The password you entered is incorrect.', '🔒');
                    return;
                }
            }
        } catch (err) {
            console.error('Login error:', err);
            // If it's a "not found" error, don't show general DB error
            if (err.code === 'PGRST116') {
                showNotification('Not Found', 'We couldn\'t find an account with that email/phone.', '🔍');
                return;
            }
        }
    }

    // Check LocalStorage fallback
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
        const user = JSON.parse(storedUser);
        if (user.email === identifier || user.phone === identifier) {
            showNotification('Local Login', `Welcome back, ${user.name}!`, '🏠', () => {
                navigateTo(user.role.toLowerCase());
            });
            return;
        }
    }

    showNotification('No Account', 'No account found. Please sign up first!', '🔍');
}

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('notification-modal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target.id === 'notification-modal') closeNotiModal();
        });
    }

    // Register Service Worker for PWA
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('Service Worker: Registered', reg))
            .catch(err => console.error('Service Worker: Error', err));
    }
});
