/**
 * Provider Registration Module
 * Handles multi-step form navigation and data submission
 */

// Navigation between steps
function showStep(stepNumber) {
    // Hide all steps
    document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));

    // Show target step
    const target = document.getElementById(`step-${stepNumber}`);
    if (target) {
        target.classList.remove('hidden');
    }
}

function nextStep(targetStep) {
    // Validate current step before proceeding
    if (targetStep === 2) {
        const name = document.getElementById('provider-name').value.trim();
        const email = document.getElementById('provider-email').value.trim();
        const phone = document.getElementById('provider-phone').value.trim();
        const password = document.getElementById('provider-password').value;

        if (!name || !email || !phone || !password) {
            showNotification('Missing Info', 'Please fill in all required fields.', '✍️');
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email)) {
            showNotification('Invalid Email', 'Please enter a valid email address.', '📧');
            return;
        }
    }

    if (targetStep === 3) {
        const service = document.getElementById('provider-service').value;
        const experience = document.getElementById('provider-experience').value;
        const area = document.getElementById('provider-area').value;

        if (!service || !experience || !area) {
            alert('Please select your service details.');
            return;
        }
    }

    if (targetStep === 4) {
        // Validate File Uploads (Step 3)
        const idFront = document.getElementById('id-front').files[0];
        const idBack = document.getElementById('id-back').files[0];
        const proofAddress = document.getElementById('proof-address').files[0];

        if (!idFront || !idBack || !proofAddress) {
            alert('Please upload all required documents (ID Front, Back, and Proof of Address).');
            return;
        }

        // Populate review screen
        document.getElementById('review-name').innerText = document.getElementById('provider-name').value;
        document.getElementById('review-phone').innerText = document.getElementById('provider-phone').value;
        document.getElementById('review-service').innerText = document.getElementById('provider-service').value;
        document.getElementById('review-experience').innerText = document.getElementById('provider-experience').value;
        document.getElementById('review-area').innerText = document.getElementById('provider-area').value;
    }

    showStep(targetStep);
}

/**
 * Helper function to upload a file to Supabase Storage
 */
async function uploadFile(file, folder, fileName) {
    if (!file) return null;
    const filePath = `${folder}/${Date.now()}_${fileName}`;

    const { data, error } = await window.supabaseClient.storage
        .from('provider-docs')
        .upload(filePath, file);

    if (error) throw error;

    // Get Public URL
    const { data: { publicUrl } } = window.supabaseClient.storage
        .from('provider-docs')
        .getPublicUrl(filePath);

    return publicUrl;
}

async function submitApplication() {
    const providerData = {
        name: document.getElementById('provider-name').value,
        email: document.getElementById('provider-email').value,
        phone: document.getElementById('provider-phone').value,
        password: document.getElementById('provider-password').value,
        service: document.getElementById('provider-service').value,
        experience: document.getElementById('provider-experience').value,
        location: document.getElementById('provider-area').value,
    };

    showNotification('Uploading...', 'Please wait while we secure your documents...', '📤');

    // 2. Try Supabase if configured
    if (window.SUPABASE_CONFIGURED) {
        try {
            // A. UPLOAD REAL FILES TO STORAGE
            const idFrontFile = document.getElementById('id-front').files[0];
            const idBackFile = document.getElementById('id-back').files[0];
            const proofAddressFile = document.getElementById('proof-address').files[0];
            const certificateFile = document.getElementById('certificate').files[0];

            const [urlFront, urlBack, urlProof, urlCert] = await Promise.all([
                uploadFile(idFrontFile, 'ids', 'front.jpg'),
                uploadFile(idBackFile, 'ids', 'back.jpg'),
                uploadFile(proofAddressFile, 'address', 'proof.jpg'),
                uploadFile(certificateFile, 'certs', 'certificate.jpg')
            ]);

            const documents = {
                idFront: urlFront,
                idBack: urlBack,
                proofAddress: urlProof,
                certificate: urlCert, // Added single certificate URL
                certificates: urlCert ? [urlCert] : [] // List for future batching
            };

            // B. Create User
            const { data: userData, error: userError } = await window.supabaseClient
                .from('users')
                .insert([{
                    email: providerData.email,
                    phone: providerData.phone,
                    full_name: providerData.name,
                    password: providerData.password,
                    role: 'Provider'
                }])
                .select();

            if (userError) throw userError;

            // C. Create Provider Details
            const { error: providerError } = await window.supabaseClient
                .from('providers')
                .insert([{
                    id: userData[0].id,
                    service_category: providerData.service,
                    experience: providerData.experience,
                    service_area: providerData.location,
                    documents: documents // REAL URLs saved here
                }]);

            if (providerError) throw providerError;

            closeNotiModal();
            showStep('success');
        } catch (err) {
            console.error('Upload/Save Error:', err);
            showNotification('Upload Failed', 'Error: ' + err.message + '. Please ensure your files are not too large.', '⚠️');
        }
    } else {
        // Fallback to LocalStorage
        providerData.documents = { idFront: 'Simulated', idBack: 'Simulated', proofAddress: 'Simulated' };
        saveToLocalStorage(providerData);
        closeNotiModal();
        showStep('success');
    }
}

function saveToLocalStorage(providerData) {
    providerData.id = 'PROV-' + Date.now().toString().slice(-6);
    let pendingProviders = JSON.parse(localStorage.getItem('pendingProviders')) || [];
    pendingProviders.push(providerData);
    localStorage.setItem('pendingProviders', JSON.stringify(pendingProviders));
    console.log('Saved to LocalStorage (Simulation)');
}

function closeNotiModal() {
    document.getElementById('notification-modal').classList.remove('open');
}

function showNotification(title, message, icon = '🔔') {
    document.getElementById('noti-title').innerText = title;
    document.getElementById('noti-message').innerText = message;
    document.getElementById('noti-icon').innerText = icon;
    document.getElementById('notification-modal').classList.add('open');
}

// Close on click outside
if (document.getElementById('notification-modal')) {
    document.getElementById('notification-modal').addEventListener('click', (e) => {
        if (e.target.id === 'notification-modal') closeNotiModal();
    });
}
