-- HOME SERVICE CONNECT - SUPABASE DATABASE SCHEMA
-- This file is the source of truth for the database structure.
-- Run these commands in the Supabase SQL Editor to initialize or update your database.

-- 1. USERS TABLE (Core authentication and profile data)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password TEXT NOT NULL, -- Added for security
    role TEXT NOT NULL CHECK (role IN ('Client', 'Provider', 'Admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE
);

-- 2. PROVIDERS TABLE (Detailed professional info for providers)
CREATE TABLE IF NOT EXISTS public.providers (
    id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    service_category TEXT NOT NULL,
    experience TEXT NOT NULL,
    service_area TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
    rejection_reason TEXT,
    documents JSONB DEFAULT '{}'::jsonb,
    bio TEXT,
    hourly_rate DECIMAL(10, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    approved_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    address TEXT,
    preferred_language TEXT DEFAULT 'English',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. ADMINS TABLE (Specific info for LGU Administrators)
CREATE TABLE IF NOT EXISTS public.admins (
    id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    office TEXT NOT NULL,
    department TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. SERVICES TABLE (List of available services)
CREATE TABLE IF NOT EXISTS public.services (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    icon TEXT, -- emoji or icon class
    category TEXT NOT NULL,
    base_price DECIMAL(10, 2)
);

-- 5. BOOKINGS TABLE (Service requests)
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES public.users(id),
    provider_id UUID REFERENCES public.users(id),
    service_id UUID REFERENCES public.services(id),
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    address TEXT NOT NULL,
    total_price DECIMAL(10, 2),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. SECURITY: Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- 7. POLICIES (Allow public read/write for now to make development easier)
-- IMPORTANT: These should be tightened before production!
CREATE POLICY "Public full access on users" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public full access on providers" ON public.providers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public full access on clients" ON public.clients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public full access on admins" ON public.admins FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public full access on services" ON public.services FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public full access on bookings" ON public.bookings FOR ALL USING (true) WITH CHECK (true);
