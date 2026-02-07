/**
 * LGU Admin Provider Management - Supabase Integrated
 * Handles cloud fetching, approval, rejection, and management of providers.
 */

document.addEventListener('DOMContentLoaded', async () => {
    // Check if we are on the dashboard page
    if (document.getElementById('pending-applications')) {
        await refreshDashboard();

        // Refresh every 60 seconds
        setInterval(refreshDashboard, 60000);
    }
});

/**
 * Refresh all dashboard data from Supabase
 */
async function refreshDashboard() {
    await loadPendingProviders();
    await loadApprovedProviders();
    await loadRejectedProviders();
    await loadRecentActivity();
    await updateDashboardStats();
}

/**
 * Update the numeric stats on the dashboard
 */
async function updateDashboardStats() {
    if (!window.supabaseClient) return;

    try {
        // 1. Pending Count
        const { count: pending } = await window.supabaseClient
            .from('providers')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'pending');

        // 2. Approved Count
        const { count: approved } = await window.supabaseClient
            .from('providers')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'approved');

        // 3. Client Count
        const { count: clients } = await window.supabaseClient
            .from('users')
            .select('*', { count: 'exact', head: true })
            .eq('role', 'Client');

        // 4. Booking Count (Assuming a bookings table exists)
        const { count: bookings } = await window.supabaseClient
            .from('bookings')
            .select('*', { count: 'exact', head: true });

        // Update UI
        if (document.getElementById('stat-pending')) document.getElementById('stat-pending').textContent = pending || 0;
        if (document.getElementById('pending-count')) document.getElementById('pending-count').textContent = pending || 0;
        if (document.getElementById('stat-approved')) document.getElementById('stat-approved').textContent = approved || 0;
        if (document.getElementById('stat-clients')) document.getElementById('stat-clients').textContent = clients || 0;
        if (document.getElementById('stat-bookings')) document.getElementById('stat-bookings').textContent = bookings || 0;

    } catch (err) {
        console.error('Stats Update Error:', err);
    }
}

/**
 * Load Recent Activity from Supabase
 */
async function loadRecentActivity() {
    const list = document.getElementById('activity-list');
    if (!list) return;

    try {
        // Fetch latest 5 providers and latest 5 users
        const [
            { data: providers, error: pErr },
            { data: clients, error: cErr }
        ] = await Promise.all([
            window.supabaseClient.from('providers').select('*, users(full_name)').order('created_at', { ascending: false }).limit(5),
            window.supabaseClient.from('users').select('*').eq('role', 'Client').order('created_at', { ascending: false }).limit(5)
        ]);

        if (pErr) throw pErr;
        if (cErr) throw cErr;

        // Combine and map to activity format
        let activities = [
            ...providers.map(p => ({
                type: p.status === 'pending' ? 'application' : 'approval',
                name: p.users?.full_name || 'Anonymous',
                detail: p.service_category,
                time: new Date(p.created_at),
                id: p.id
            })),
            ...clients.map(c => ({
                type: 'client',
                name: c.full_name,
                detail: 'Joined the platform',
                time: new Date(c.created_at),
                id: c.id
            }))
        ];

        // Sort by time descending
        activities.sort((a, b) => b.time - a.time);

        // Take top 6
        activities = activities.slice(0, 6);

        if (activities.length === 0) {
            list.innerHTML = '<p class="empty-state">No recent activity found.</p>';
            return;
        }

        list.innerHTML = activities.map(a => {
            let icon = '👤';
            let title = 'New User';
            let btn = '';

            if (a.type === 'application') {
                icon = '📝';
                title = 'New Provider Application';
                btn = `<button class="btn-small" onclick="viewProviderDetails('${a.id}')">Review</button>`;
            } else if (a.type === 'approval') {
                icon = '✅';
                title = 'Provider Approved';
            } else if (a.type === 'client') {
                icon = '👥';
                title = 'New Client Registered';
            }

            const timeLabel = formatRelativeTime(a.time);

            return `
                <div class="activity-item">
                    <span class="activity-icon">${icon}</span>
                    <div class="activity-details">
                        <p><strong>${title}</strong></p>
                        <p class="activity-meta">${a.name} • ${a.detail} • ${timeLabel}</p>
                    </div>
                    ${btn}
                </div>
            `;
        }).join('');

    } catch (err) {
        console.error('Recent Activity Error:', err);
    }
}

/**
 * Helper to show "2 hours ago", "Just now", etc.
 */
function formatRelativeTime(date) {
    const diff = Math.floor((new Date() - date) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

/**
 * Load pending provider applications from Supabase
 */
async function loadPendingProviders() {
    const container = document.getElementById('pending-applications');
    if (!container) return;

    if (!window.SUPABASE_CONFIGURED) {
        container.innerHTML = '<p class="empty-state">⚠️ Database not configured. Using LocalStorage fallback.</p>';
        loadPendingProvidersLocal();
        return;
    }

    try {
        const { data: providers, error } = await window.supabaseClient
            .from('providers')
            .select('*, users(full_name, email, phone)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!providers || providers.length === 0) {
            container.innerHTML = '<p class="empty-state">No pending applications at the moment.</p>';
            return;
        }

        container.innerHTML = providers.map(p => `
            <div class="provider-application-card">
                <div class="application-header">
                    <div>
                        <h3>${p.users?.full_name || 'Unknown'}</h3>
                        <p class="provider-service">${p.service_category}</p>
                    </div>
                    <span class="status-badge pending">⏳ Pending Review</span>
                </div>

                <div class="application-details">
                    <div class="detail-row"><span class="label">📧 Email:</span><span>${p.users?.email || 'N/A'}</span></div>
                    <div class="detail-row"><span class="label">📱 Phone:</span><span>${p.users?.phone || 'N/A'}</span></div>
                    <div class="detail-row"><span class="label">📍 Location:</span><span>${p.service_area}</span></div>
                    <div class="detail-row"><span class="label">🗓️ Applied:</span><span>${new Date(p.created_at).toLocaleDateString()}</span></div>
                </div>

                <div class="application-actions">
                    <button class="btn-view" onclick="viewProviderDetails('${p.id}')">👁️ View Details</button>
                    <button class="btn-approve" onclick="approveProvider('${p.id}', '${p.users?.full_name}')">✅ Approve</button>
                    <button class="btn-reject" onclick="rejectProvider('${p.id}', '${p.users?.full_name}')">❌ Reject</button>
                </div>
            </div>
        `).join('');

    } catch (err) {
        console.error('Fetch Pending Error:', err);
        container.innerHTML = `<p class="empty-state">Error loading from Cloud: ${err.message}</p>`;
    }
}

/**
 * Load Approved Providers from Supabase
 */
async function loadApprovedProviders() {
    const tbody = document.getElementById('approved-providers-body');
    if (!tbody) return;

    try {
        const { data: providers, error } = await window.supabaseClient
            .from('providers')
            .select('*, users(full_name, email, phone)')
            .eq('status', 'approved');

        if (error) throw error;

        if (!providers || providers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px;">No approved providers yet.</td></tr>';
            return;
        }

        tbody.innerHTML = providers.map(p => `
            <tr>
                <td><strong>${p.users?.full_name}</strong></td>
                <td>${p.service_category}</td>
                <td>${p.service_area}</td>
                <td>${p.experience}</td>
                <td><span class="status-badge active">✅ Active</span></td>
                <td>
                    <button class="btn-small" onclick="viewProviderDetails('${p.id}', true)">👁️ View</button>
                    <button class="btn-small" onclick="suspendProvider('${p.id}', '${p.users?.full_name}')">⏸️ Suspend</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Fetch Approved Error:', err);
    }
}

/**
 * Load Rejected Providers from Supabase
 */
async function loadRejectedProviders() {
    const tbody = document.getElementById('rejected-providers-body');
    if (!tbody) return;

    try {
        const { data: providers, error } = await window.supabaseClient
            .from('providers')
            .select('*, users(full_name, email, phone)')
            .eq('status', 'rejected')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!providers || providers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px;">No rejected applications.</td></tr>';
            return;
        }

        tbody.innerHTML = providers.map(p => `
            <tr>
                <td><strong>${p.users?.full_name || 'N/A'}</strong></td>
                <td>${p.service_category}</td>
                <td><span class="reason-text">${p.rejection_reason || 'No reason provided'}</span></td>
                <td>${new Date(p.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn-small" onclick="viewProviderDetails('${p.id}', false)">👁️ Details</button>
                    <button class="btn-small btn-reject" onclick="deleteProvider('${p.id}', '${p.users?.full_name}')" style="margin-left: 5px; background: #ef4444; border: none; color: white;">🗑️ Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Fetch Rejected Error:', err);
    }
}

/**
 * Approve Provider (Updates Supabase)
 */
async function approveProvider(id, name) {
    showConfirmation(
        'Approve Provider?',
        `Confirm approval for <strong>${name}</strong>? They will be visible to clients.`,
        '✅',
        async () => {
            try {
                const { error } = await window.supabaseClient
                    .from('providers')
                    .update({
                        status: 'approved',
                        approved_at: new Date().toISOString()
                    })
                    .eq('id', id);

                if (error) throw error;

                alert(`✅ ${name} has been approved!`);
                refreshDashboard();
                logAdminActivity('approved', name);
            } catch (err) {
                alert('Error approving provider: ' + err.message);
            }
        }
    );
}

/**
 * Reject Provider (Updates Supabase)
 */
async function rejectProvider(id, name) {
    showConfirmation(
        'Reject Application?',
        `Please state the reason for rejecting <strong>${name}</strong>:`,
        '❌',
        async () => {
            const reason = document.getElementById('confirm-input').value;
            if (!reason.trim()) { alert('Reason is required'); return false; }

            try {
                const { error } = await window.supabaseClient
                    .from('providers')
                    .update({
                        status: 'rejected',
                        rejection_reason: reason
                    })
                    .eq('id', id);

                if (error) throw error;

                alert(`❌ ${name} has been rejected.`);
                refreshDashboard();
                logAdminActivity('rejected', `${name}: ${reason}`);
                return true;
            } catch (err) {
                alert('Error rejecting provider: ' + err.message);
                return false;
            }
        },
        'btn-reject',
        true
    );
}

/**
 * Permanently Delete Provider & User Account
 */
async function deleteProvider(id, name) {
    showConfirmation(
        'Delete Applicant?',
        `Are you sure you want to PERMANENTLY delete <strong>${name}</strong>? This will remove their entire account and documents. This cannot be undone.`,
        '🗑️',
        async () => {
            try {
                // Deleting from users table will cascade delete them from providers table
                const { error } = await window.supabaseClient
                    .from('users')
                    .delete()
                    .eq('id', id);

                if (error) throw error;

                alert(`🗑️ ${name} has been permanently deleted.`);
                refreshDashboard();
                logAdminActivity('deleted', name);
                return true;
            } catch (err) {
                alert('Error deleting provider: ' + err.message);
                return false;
            }
        },
        'btn-reject'
    );
}

/**
 * View Details (Fetches single row)
 */
async function viewProviderDetails(id, isApproved = false) {
    try {
        const { data: p, error } = await window.supabaseClient
            .from('providers')
            .select('*, users(*)')
            .eq('id', id)
            .single();

        if (error) throw error;

        const modalBody = document.getElementById('modal-body-content');
        modalBody.innerHTML = `
            <div class="modal-section">
                <h3>👤 Personal Information</h3>
                <div class="info-grid">
                    <div class="info-item"><label>Full Name</label><p>${p.users.full_name}</p></div>
                    <div class="info-item"><label>Email</label><p>${p.users.email}</p></div>
                    <div class="info-item"><label>Phone</label><p>${p.users.phone}</p></div>
                    <div class="info-item"><label>Location</label><p>${p.service_area}</p></div>
                </div>
            </div>
            <div class="modal-section">
                <h3>💼 Professional Details</h3>
                <div class="info-grid">
                    <div class="info-item"><label>Service</label><p>${p.service_category}</p></div>
                    <div class="info-item"><label>Experience</label><p>${p.experience}</p></div>
                </div>
            </div>
            <div class="modal-section">
                <h3>📄 Documents</h3>
                <div class="document-preview-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 10px;">
                    <div class="doc-item">
                        <label style="font-size: 0.75rem; color: #94a3b8; display: block; margin-bottom: 5px;">ID Front</label>
                        <div style="width: 100%; height: 180px; background: #0f172a; border-radius: 8px; overflow: hidden; border: 1px solid #475569;">
                            ${p.documents?.idFront ? `<img src="${p.documents.idFront}" style="width: 100%; height: 100%; object-fit: cover; cursor: pointer;" onclick="window.open('${p.documents.idFront}')">` : '<p style="text-align:center; padding-top: 70px;">No file</p>'}
                        </div>
                    </div>
                    <div class="doc-item">
                        <label style="font-size: 0.75rem; color: #94a3b8; display: block; margin-bottom: 5px;">ID Back</label>
                        <div style="width: 100%; height: 180px; background: #0f172a; border-radius: 8px; overflow: hidden; border: 1px solid #475569;">
                            ${p.documents?.idBack ? `<img src="${p.documents.idBack}" style="width: 100%; height: 100%; object-fit: cover; cursor: pointer;" onclick="window.open('${p.documents.idBack}')">` : '<p style="text-align:center; padding-top: 70px;">No file</p>'}
                        </div>
                    </div>
                    <div class="doc-item">
                        <label style="font-size: 0.75rem; color: #94a3b8; display: block; margin-bottom: 5px;">Proof of Address</label>
                        <div style="width: 100%; height: 180px; background: #0f172a; border-radius: 8px; overflow: hidden; border: 1px solid #475569;">
                            ${p.documents?.proofAddress ? `<img src="${p.documents.proofAddress}" style="width: 100%; height: 100%; object-fit: cover; cursor: pointer;" onclick="window.open('${p.documents.proofAddress}')">` : '<p style="text-align:center; padding-top: 70px;">No file</p>'}
                        </div>
                    </div>
                    <div class="doc-item">
                        <label style="font-size: 0.75rem; color: #94a3b8; display: block; margin-bottom: 5px;">Professional Certificate</label>
                        <div style="width: 100%; height: 180px; background: #0f172a; border-radius: 8px; overflow: hidden; border: 1px solid #475569;">
                            ${p.documents?.certificate ? `<img src="${p.documents.certificate}" style="width: 100%; height: 100%; object-fit: cover; cursor: pointer;" onclick="window.open('${p.documents.certificate}')">` : '<p style="text-align:center; padding-top: 70px; color: #64748b;">Not Provided</p>'}
                        </div>
                    </div>
                </div>
                <p style="margin-top: 15px;">Status: <span class="status-badge ${p.status}">${p.status.toUpperCase()}</span></p>
            </div>
        `;

        const approveBtn = document.getElementById('modal-approve-btn');
        approveBtn.style.display = isApproved ? 'none' : 'block';
        approveBtn.onclick = () => { closeModal(); approveProvider(p.id, p.users.full_name); };

        document.getElementById('application-modal').classList.add('open');
    } catch (err) {
        alert('Error viewing details: ' + err.message);
    }
}

/**
 * Load Registered Clients from Supabase
 */
async function loadClients() {
    const tbody = document.getElementById('clients-body');
    if (!tbody) return;

    try {
        const { data: clients, error } = await window.supabaseClient
            .from('users')
            .select('*')
            .eq('role', 'Client')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!clients || clients.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px;">No registered clients found.</td></tr>';
            return;
        }

        tbody.innerHTML = clients.map(c => `
            <tr>
                <td><strong>${c.full_name}</strong></td>
                <td>${c.email}</td>
                <td>${c.phone}</td>
                <td>${new Date(c.created_at).toLocaleDateString()}</td>
                <td>-</td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Fetch Clients Error:', err);
    }
}

/**
 * Local Fallback (The old code you had)
 */
function loadPendingProvidersLocal() {
    const container = document.getElementById('pending-applications');
    const localData = JSON.parse(localStorage.getItem('pendingProviders')) || [];
    if (localData.length === 0) return;
    container.innerHTML = localData.map(p => `<div class="provider-application-card">... (Local Data: ${p.name}) ...</div>`).join('');
}

// UI HELPERS (KEEP THESE FROM ORIGINAL)
function closeModal() { document.getElementById('application-modal').classList.remove('open'); }
function closeConfirmModal() { document.getElementById('confirmation-modal').classList.remove('open'); }
function refreshProviderList() { refreshDashboard(); }
function logAdminActivity(type, detail) {
    const list = document.getElementById('activity-list');
    if (!list) return;
    list.insertAdjacentHTML('afterbegin', `<div class="activity-item"><span class="activity-icon">${type === 'approved' ? '✅' : '❌'}</span><div class="activity-details"><p><strong>${type.toUpperCase()}</strong></p><p class="activity-meta">${detail}</p></div></div>`);
}

/**
 * Universal Confirmation Modal
 */
function showConfirmation(title, message, icon, onConfirm, btnClass = 'btn-approve', hasInput = false) {
    const modal = document.getElementById('confirmation-modal');
    const input = document.getElementById('confirm-input');
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-message').innerHTML = message;
    document.getElementById('confirm-icon').innerText = icon;

    if (hasInput) { input.classList.remove('hidden'); input.value = ''; }
    else { input.classList.add('hidden'); }

    const btn = document.getElementById('confirm-btn');
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.className = btnClass;
    newBtn.onclick = async () => { if (await onConfirm() !== false) closeConfirmModal(); };
    modal.classList.add('open');
}
