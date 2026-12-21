# Cardek Training College

A responsive student and teacher portal for Cardek Training College, with separate campus entry for **Kamangu** and **Rongai**.

## Current foundation
- Campus selection: Kamangu or Rongai
- Separate Student and Teacher entry paths
- Google OAuth sign-in through Supabase
- Role and campus are saved in the user's profile
- Responsive portal landing screens
- Vite + React frontend, ready for Vercel

## Run locally
1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Add your Supabase project URL and anon/publishable key.
5. Run `npm run dev`.

## Supabase setup
Run the SQL in [supabase/schema.sql](supabase/schema.sql) in the Supabase SQL Editor.

In Supabase Authentication:
- Enable Google as a provider and configure its OAuth credentials.
- Add your local and deployed site URLs to the allowed redirect URLs.
- Set the site URL to your deployed college domain.

The Google sign-in button cannot complete authentication until these provider settings and environment variables are configured.

## Deploy
Import `rooneyyyyyyyy/cardektrainingcollege` into Vercel. Use the Vite framework preset and add:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Build command: `npm run build`  
Output directory: `dist`

## Next build stages
Curriculum, class allocation, teacher subject assignments, attendance, learning materials, assignments, and student progress need the college's actual course and class structure before they can be accurately configured.