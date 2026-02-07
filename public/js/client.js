/**
 * Client Dashboard Module
 * Handles dynamic data loading from Supabase and LocalStorage
 */

document.addEventListener('DOMContentLoaded', async () => {
    console.log('Client Dashboard: Active');

    // 1. Auth Check
    const userData = JSON.parse(localStorage.getItem('currentUser'));
    if (!userData) {
        window.location.href = 'index.html';
        return;
    }

    // 2. Setup UI Personalization
    setupPersonalization(userData);

    // 3. Detect Real Location
    detectDeviceLocation();

    // 4. Load Real Providers
    await loadAvailableProviders();

    // 5. Setup Events
    setupDashboardEvents();
});

/**
 * Detect Device Location and City Name
 */
function detectDeviceLocation() {
    const locationEl = document.getElementById('user-location');
    if (!locationEl) return;

    // Make it interactive - user can click to retry
    locationEl.style.cursor = 'pointer';
    locationEl.title = 'Click to refresh location';
    locationEl.onclick = () => {
        locationEl.innerHTML = '📍 Detecting...';
        detectDeviceLocation();
    };

    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;

            try {
                // Use OpenStreetMap Nominatim (Free) for Reverse Geocoding
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                const data = await response.json();

                // Get city, town, or village
                const city = data.address.city || data.address.town || data.address.village || "Unknown Location";
                locationEl.innerHTML = `📍 ${city}`;
            } catch (err) {
                console.error("Geocoding failed:", err);
                locationEl.innerHTML = `📍 Lat: ${latitude.toFixed(2)}, Lon: ${longitude.toFixed(2)}`;
            }
        }, (error) => {
            console.warn("Geolocation error:", error);
            if (error.code === 1) { // PERMISSION_DENIED
                locationEl.innerHTML = `📍 Access Blocked (Click to Retry)`;
            } else {
                locationEl.innerHTML = `📍 Location Error (Click to Retry)`;
            }
        }, {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
        });
    } else {
        locationEl.innerHTML = `📍 GPS Not Supported`;
    }
}

/**
 * Personalize Dashboard with User Info
 */
function setupPersonalization(user) {
    const firstName = user.name.split(' ')[1] || user.name.split(' ')[0]; // Handle "Juan Dela Cruz"

    const greetingText = document.querySelector('.user-welcome .greeting');
    if (greetingText) {
        const hour = new Date().getHours();
        let timeOfDay = "Morning";
        if (hour >= 12 && hour < 17) timeOfDay = "Afternoon";
        if (hour >= 17) timeOfDay = "Evening";
        greetingText.innerHTML = `Good ${timeOfDay}, ${firstName}! 👋`;
    }

    const avatar = document.querySelector('.user-avatar');
    if (avatar) {
        avatar.innerHTML = firstName[0].toUpperCase();
        avatar.style.cursor = 'pointer';
        avatar.onclick = () => {
            if (confirm('Logout?')) {
                localStorage.removeItem('currentUser');
                window.location.href = 'index.html';
            }
        };
    }
}

/**
 * Load Approved Providers from Cloud (Supabase) and Local (Manual Admin Approval)
 */
async function loadAvailableProviders() {
    const listContainer = document.getElementById('experts-list');
    if (!listContainer) return;

    let allProviders = [];

    // A. Try Cloud Data (Supabase)
    if (window.supabaseClient && !window.supabaseClient.supabaseUrl.includes('YOUR_SUPABASE_URL_HERE')) {
        try {
            const { data, error } = await window.supabaseClient
                .from('providers')
                .select('*, users(full_name)')
                .eq('status', 'approved');

            if (!error && data) {
                const cloudProviders = data.map(p => ({
                    id: p.id,
                    name: p.users.full_name,
                    service: p.service_category,
                    location: p.service_area,
                    rating: '5.0', // Placeholder for now
                    reviews: '0'
                }));
                allProviders = [...allProviders, ...cloudProviders];
            }
        } catch (err) {
            console.error('Cloud Fetch Error:', err);
        }
    }

    // B. Merge with Local Data (from Admin Dashboard actions)
    const localApproved = JSON.parse(localStorage.getItem('approvedProviders')) || [];
    const localMapped = localApproved.map(p => ({
        id: p.id,
        name: p.name,
        service: p.service,
        location: p.location,
        rating: '5.0',
        reviews: '5'
    }));

    // De-duplicate if needed (by ID)
    allProviders = [...allProviders, ...localMapped];

    // C. Render to UI
    if (allProviders.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 40px 20px; opacity: 0.6;">
                <p>No verified experts in your area yet.</p>
                <small>Check back later or try a different category!</small>
            </div>
        `;
        return;
    }

    listContainer.innerHTML = ''; // Clear loading
    allProviders.forEach(prov => {
        const card = document.createElement('div');
        card.className = 'provider-card';
        card.onclick = () => alert(`Viewing profile of ${prov.name}`);

        // Use a random background gradient for variety
        const gradients = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #13f1fc 0%, #0470dc 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
        ];
        const randomGrad = gradients[Math.floor(Math.random() * gradients.length)];

        card.innerHTML = `
            <div class="provider-img" style="background: ${randomGrad};"></div>
            <div class="provider-info">
                <div class="name-row">
                    <h4>${prov.name}</h4>
                    <span class="verified-badge">✓</span>
                </div>
                <p class="specialty">${prov.service}</p>
                <div class="meta">
                    <span>⭐ ${prov.rating} (${prov.reviews})</span>
                    <span class="dist">📍 ${prov.location}</span>
                </div>
            </div>
        `;
        listContainer.appendChild(card);
    });

    // Update empty states for other sliders
    updateSliderPlaceholders();
}

function updateSliderPlaceholders() {
    const apts = document.getElementById('upcoming-appointments');
    if (apts && apts.children.length === 0) {
        apts.innerHTML = `<div class="apt-card" style="opacity: 0.5; border-style: dashed; text-align: center;">
            <p>No active bookings</p>
        </div>`;
    }

    const rebook = document.getElementById('rebook-list');
    if (rebook && rebook.children.length === 0) {
        rebook.innerHTML = `<p style="font-size: 0.8rem; opacity: 0.5; padding: 10px;">Start your first session to re-book pros here.</p>`;
    }
}

/**
 * UI Interactions
 */
function setupDashboardEvents() {
    const searchInput = document.querySelector('.search-area input');
    if (searchInput) {
        searchInput.oninput = (e) => {
            const term = e.target.value.toLowerCase();
            document.querySelectorAll('.provider-card').forEach(card => {
                card.style.display = card.innerText.toLowerCase().includes(term) ? 'flex' : 'none';
            });
        };
    }

    document.querySelectorAll('.cat-chip').forEach(chip => {
        chip.onclick = function () {
            document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            filterProviders(this.innerText);
        };
    });
}

function filterProviders(cat) {
    const cards = document.querySelectorAll('.provider-card');
    cards.forEach(card => {
        if (cat === 'All') card.style.display = 'flex';
        else {
            const specialty = card.querySelector('.specialty').innerText.toLowerCase();
            card.style.display = specialty.includes(cat.toLowerCase()) ? 'flex' : 'none';
        }
    });
}
