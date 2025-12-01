# Supabase Configuration - Step by Step

## 🎯 Complete Setup for Email Auth to Work

### The Problem
Email signup works, but users can't login because **email confirmation is enabled by default**. 

### Solution: Disable Email Confirmation (Recommended for Development)

#### Step 1: Go to Supabase Dashboard
1. Open https://app.supabase.com
2. Select your project
3. Click on **Authentication** in the left sidebar
4. Click on **Providers**

#### Step 2: Disable Email Confirmation
1. Click on **Email** provider
2. Look for the toggle: **"Confirm email"**
3. **Turn it OFF** (disable it)
4. Click **Save**

#### Step 3: Test
1. Open http://localhost:8081/auth/signup
2. Enter email and password
3. Click "Sign up with email"
4. Should redirect to login with message
5. Go back to http://localhost:8081/auth/login
6. Login with same credentials
7. Should be logged in and go to home page ✅

---

## 🔑 Google OAuth Setup (If You Want This Feature)

### Get Google Credentials

#### Step 1: Create Google Cloud Project
1. Go to https://console.cloud.google.com
2. Click **Select a project** → **New Project**
3. Name it "AR Navigation" → Create
4. Wait for it to load

#### Step 2: Enable OAuth
1. Click **APIs & Services** in left menu
2. Click **Credentials**
3. Click **Create Credentials** → **OAuth 2.0 Client IDs**
4. If prompted, click **Configure OAuth Consent Screen**
   - Choose **External** user type
   - Fill in app name: "AR Navigation"
   - Add your email
   - Save and continue
5. Back to **Credentials** → **Create Credentials** → **OAuth 2.0 Client IDs**
6. Choose **Web application**

#### Step 3: Configure Redirect URIs
1. In "Authorized redirect URIs" add:
   ```
   http://localhost:8081/
   http://localhost:3000/
   https://your-project.supabase.co/auth/v1/callback?provider=google
   ```
   Replace `your-project` with your actual project name
2. Click **Create**
3. You'll see: **Client ID** and **Client Secret** - Copy both

### Add to Supabase

#### Step 1: Go to Supabase Authentication
1. https://app.supabase.com → Your Project
2. Click **Authentication** → **Providers**
3. Click on **Google**

#### Step 2: Paste Credentials
1. Paste **Client ID** into "Client ID" field
2. Paste **Client Secret** into "Client Secret" field
3. Click **Save**
4. Toggle **Enable Sign-up** if not enabled

#### Step 3: Test
1. Go to http://localhost:8081/auth/signup
2. Click **Sign up with Google**
3. Follow Google login
4. Should be logged in ✅

---

## 📧 Email Provider Setup (If You Want Confirmations)

### Option 1: SendGrid (Recommended)

#### Get SendGrid API Key
1. Go to https://sendgrid.com
2. Sign up (free tier: 100 emails/day)
3. Go to Settings → API Keys → Create API Key
4. Copy the key

#### Add to Supabase
1. https://app.supabase.com → Your Project
2. Authentication → Providers → Email
3. Change provider from "Supabase" to "SendGrid"
4. Paste API Key
5. Save

#### Turn On Confirmation
1. Still in Email provider settings
2. Toggle **"Confirm email"** ON
3. Users will get confirmation emails now

---

## 🗄️ Database Migrations

### Run All Required Migrations

1. Go to https://app.supabase.com → Your Project
2. Click **SQL Editor** in left sidebar
3. Click **New Query**
4. Paste the SQL from each migration file

### Migration Files to Run

1. **20251113_create_profiles_and_activity.sql**
   - Creates profiles table
   - Creates user_activity table
   - Sets up RLS policies

2. **20251113_create_alerts.sql**
   - Creates alerts table
   - Sets up RLS policies

3. **20251113_create_user_calculations.sql**
   - Creates user_calculations table
   - Sets up RLS policies

After each: Click **Run** and wait for success message

---

## ✅ Final Verification Checklist

After setup, verify these work:

### Email Auth Flow
- [ ] Go to /auth/signup
- [ ] Enter email/password
- [ ] Click "Sign up with email"
- [ ] See success message
- [ ] Go to /auth/login
- [ ] Login with same email/password
- [ ] See home page (logged in)
- [ ] Can see user email in menu
- [ ] Logout works

### Google OAuth Flow
- [ ] Go to /auth/signup
- [ ] Click "Sign up with Google"
- [ ] Follow Google login
- [ ] Redirected to home (logged in)
- [ ] User info shows in menu
- [ ] Logout works

### Profile Features
- [ ] Click menu → Profile
- [ ] Edit username/bio/phone
- [ ] Click Save
- [ ] Reload page - data persists

### Theme Features
- [ ] Click menu → Theme
- [ ] Switch to Dark
- [ ] Reload page - still Dark
- [ ] Change Language
- [ ] Reload page - still same language

### Activity Logging
- [ ] After login, check Supabase:
- [ ] Go to Table Editor → user_activity
- [ ] Should see your login event

---

## 🚨 Troubleshooting

### Can't signup
**Problem**: Error message when signing up
**Solution**: 
- Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in `.env.local`
- Restart dev server: `npm run dev`

### Can't login after signup
**Problem**: "Invalid login credentials" error
**Solution**:
- Email confirmation is ON → Turn it OFF (see above)
- OR wait for confirmation email
- Try Google OAuth instead

### No confirmation email received
**Problem**: Signed up but no email
**Solution**:
- Supabase free tier limit: 4 emails/hour
- Set up SendGrid instead (100/day free)
- OR disable confirmations

### Google login doesn't work
**Problem**: OAuth error or blank page
**Solution**:
- Check Google OAuth credentials in Supabase
- Verify redirect URIs exactly match
- Try different browser if cached

### Theme doesn't save
**Problem**: Theme changes back after reload
**Solution**:
- Check Supabase connection
- Check profiles table exists
- Verify RLS policies aren't blocking updates

---

## 📱 Local Development Environment

### Required .env.local
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_LOCAL_API_URL=http://localhost:8787
```

### How to Find Keys
1. Supabase → Your Project → Settings (gear icon)
2. Click **API**
3. Copy "Project URL" → VITE_SUPABASE_URL
4. Copy "anon public" → VITE_SUPABASE_ANON_KEY

### Start Dev Server
```bash
npm run dev
# Opens on http://localhost:8081
```

---

## 🎬 Quick Start Video Steps

1. **Disable email confirmation** (5 min)
   - Supabase Dashboard → Authentication → Providers → Email → Toggle OFF

2. **Test email signup/login** (2 min)
   - http://localhost:8081/auth/signup
   - Fill in form
   - Click Sign up
   - Login
   - Should work

3. **Set up Google OAuth** (10 min)
   - Google Cloud Console → Create OAuth credentials
   - Add redirect URIs
   - Copy ID & Secret
   - Supabase → Google provider → Paste credentials

4. **Test Google login** (2 min)
   - http://localhost:8081/auth/signup
   - Click "Sign up with Google"
   - Follow flow
   - Should work

5. **Apply database migrations** (5 min)
   - Supabase → SQL Editor
   - Paste each migration
   - Run them

**Total time: ~25 minutes to full setup**

---

## ✨ After Everything Works

Your app now has:
- ✅ Email signup/login (after disabling confirmation)
- ✅ Google OAuth login
- ✅ User profiles
- ✅ Theme persistence
- ✅ Activity logging
- ✅ User calculations framework

All ready to deploy! 🚀
