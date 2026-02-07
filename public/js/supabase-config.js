/**
 * Supabase Configuration
 * Initialize the Supabase client for frontend use
 */

// Supabase URL from your project
const SUPABASE_URL = 'https://qrpooqybbfryhpoflqks.supabase.co';

// Supabase Anon Key (Public Key)
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFycG9vcXliYmZyeWhwb2ZscWtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyMDIwNzUsImV4cCI6MjA4NTc3ODA3NX0.7qF-Gx4wcYDUXr74GwZ7a7e0crwcX7iFmypkcWUc6vg';

const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

window.supabaseClient = _supabase;
window.SUPABASE_CONFIGURED = !SUPABASE_URL.includes('YOUR_SUPABASE_URL_HERE');
