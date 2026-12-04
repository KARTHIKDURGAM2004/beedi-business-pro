# Beedi Company Management App

A fresh Next.js + Supabase app for:
- Employee records
- Beedis collected from workers (numbers)
- Tobacco issued to workers (KG)
- Leaf issued to workers (KG)
- Daily date-wise reports

There is **no fixed ratio** between beedis, tobacco and leaf. Each entry is saved separately.

## 1. Create a new Supabase project
1. Open https://supabase.com/dashboard
2. Create a new project and save its database password safely.
3. Open **SQL Editor** in that project.
4. Open `supabase/schema.sql` from this folder, copy all SQL, paste it into SQL Editor and click **Run**.
5. Open **Project Settings → API** (or API Keys).
6. Copy the Project URL and the `anon` / publishable key. Never use the `service_role` or secret key in this app.

## 2. Run locally
1. Install Node.js LTS from https://nodejs.org if it is not already installed.
2. Open this project folder in VS Code.
3. Copy `.env.example` and rename the copy to `.env.local`.
4. Put your Supabase URL and anon/publishable key into `.env.local`.
5. Open terminal in the project folder and run:

   ```bash
   npm install
   npm run dev
   ```

6. Open http://localhost:3000

## 3. Create your login
- On first opening, choose **New user? Create account**.
- Enter your email and a password of at least 6 characters.
- If Supabase email confirmation is enabled, confirm from your email, then log in.
- If you are the only owner, keep the account private and do not share your login.

## 4. Deploy to Vercel
1. Push this folder to a new private GitHub repository.
2. In Vercel, choose **Add New → Project**, import that repository.
3. In Vercel Project → Settings → Environment Variables, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy.

## How to use
1. Add each employee once.
2. For every worker visit, add one or more entries:
   - Beedis collected: enter a whole number (Nos.)
   - Tobacco issued: enter quantity in KG
   - Leaf issued: enter quantity in KG
3. Choose any date in Daily Report to view that day's totals and individual entries.

## Important
- The app records movements (collected/issued) and daily totals. It does not assume a fixed material ratio.
- The current version does not yet calculate remaining warehouse stock because opening stock and purchases have not been specified.
- Keep your Supabase keys private. Only use the anon/publishable key in the browser app; never paste a service-role/secret key.
- Back up your records regularly.
