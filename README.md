# Cardek Training College

A responsive student, teacher and college-office portal for Cardek Training College, serving **Kamango (main)**, **Rongai** and **Kabati**.

## Current foundation
- Campus support: Kamango (main), Rongai and Kabati
- Office-controlled student and teacher account approval
- Student admission records and private passport-photo upload
- Office-managed course catalogue and teacher allocations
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

Google sign-in authenticates identity only. New accounts remain pending until the college office assigns the official role, campus and admission/staff number and activates the account. Students cannot approve themselves or create official courses.

## Deploy
Import `rooneyyyyyyyy/cardektrainingcollege` into Vercel. Use the Vite framework preset and add:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Build command: `npm run build`  
Output directory: `dist`

## Next build stages
Curriculum, class allocation, teacher subject assignments, attendance, learning materials, assignments, and student progress need the college's actual course and class structure before they can be accurately configured.

## Office-controlled access

The college office controls admission numbers, staff numbers, campus assignment, account activation/suspension, the official course catalogue and teacher-to-course allocation. Students complete their contact details and upload a JPG/PNG passport photo through the private `student-passports` storage bucket. The actual school email mailbox must be provisioned with the college's chosen email provider; a portal email field alone does not create a mailbox.
