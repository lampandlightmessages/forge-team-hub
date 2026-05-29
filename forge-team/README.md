# Forge Team Hub

Internal team dashboard for Forge — announcements, weekly schedule, dev updates, and team management. Deployed at team.forgedchristian.com.

## Stack

- React + Vite
- Supabase (auth, database, real-time)
- Netlify (hosting)

---

## Setup

### 1. Supabase

1. Open your existing Forge Supabase project (or create a new one)
2. Go to SQL Editor and run the entire contents of `supabase-schema.sql`
3. Go to Database > Replication and enable realtime for: `announcements`, `weekly_schedule`, `schedule_items`, `dev_updates`
4. Copy your Project URL and anon public key from Project Settings > API

### 2. Local development

```bash
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

npm install
npm run dev
```

### 3. Deploy to Netlify

1. Push this repo to GitHub
2. In Netlify: New site > Import from Git
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Add environment variables in Netlify Site Settings > Environment Variables:
   - VITE_SUPABASE_URL
   - VITE_SUPABASE_ANON_KEY

### 4. Subdomain

In Netlify > Domain Management, add a custom domain: `team.forgedchristian.com`

Since forgedchristian.com is already on Netlify, add a new subdomain CNAME record pointing to the new Netlify site. SSL is handled automatically.

---

## Adding Team Members

No self-signup exists. All accounts are created by you:

1. Supabase > Authentication > Users > Invite user
2. Enter their email -- they receive an invite link
3. Once they accept, their profile row is auto-created via trigger
4. Go to the Team page in the hub (admin only) and set their role

### Roles

| Feature                   | Admin | Assistant | Viewer |
|---------------------------|-------|-----------|--------|
| View announcements        | Yes   | Yes       | Yes    |
| Post/edit announcements   | Yes   |           |        |
| View schedule             | Yes   | Yes       | Yes    |
| Edit schedule             | Yes   |           |        |
| Check off schedule items  | Yes   | Yes       |        |
| View dev updates          | Yes   | Yes       | Yes    |
| Post dev updates          | Yes   |           |        |
| View team list            | Yes   |           |        |
| Change roles              | Yes   |           |        |
