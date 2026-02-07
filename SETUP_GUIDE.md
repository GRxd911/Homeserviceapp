# Account Creation Setup Guide

## What We're Going to Do:

### 1. **Set Up Supabase** (You'll do this part)
   - Go to https://supabase.com
   - Click "Start your project"
   - Create a new project (choose a name, password, region)
   - Wait for it to finish setting up (~2 minutes)
   
### 2. **Get Your API Keys** (You'll copy these)
   - In Supabase dashboard, go to Settings → API
   - Copy these two values:
     * Project URL (looks like: https://xxxxx.supabase.co)
     * anon/public key (long string starting with "eyJ...")
   
### 3. **Create the Users Table** (You'll run this SQL)
   ```sql
   CREATE TABLE users (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     email TEXT UNIQUE NOT NULL,
     phone TEXT UNIQUE NOT NULL,
     full_name TEXT NOT NULL,
     role TEXT NOT NULL CHECK (role IN ('Client', 'Provider')),
     created_at TIMESTAMP DEFAULT NOW()
   );
   ```

### 4. **I'll Code the Signup Logic**
   - Install Supabase library
   - Create config file with your keys
   - Update signup form to save real data
   - Add validation (phone format, required fields)
   - Show success/error messages

## Next Steps:
1. Tell me when you've created your Supabase project
2. Share your Project URL and anon key
3. I'll set up the rest!

