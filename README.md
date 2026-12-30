# Sakshya
Founded and developed by AKT.Ayush. © 2026–2027 AKT.Ayush. All Rights Reserved.
("Sakshya" is a working name; no trademark search has been done.)

## Setup
1. Create a Supabase project and run `supabase/migrations/001_init.sql` in the SQL editor.
2. In Auth settings: require email confirmation, set the Site URL, allow `<site>/auth/confirm` as a redirect, set minimum password length 10, review rate limits, configure SMTP.
3. Copy `.env.example` to `.env.local`, fill it, then `npm install && npm run dev`.
4. Approve users in the SQL editor:
   `insert into institutions(name) values ('Your College') returning id;`
   `update profiles set institution_id='<id>', role='faculty' where id='<user id>';`

## Deploy
Import the repository into Vercel, add the three variables, and set SITE_URL to the live address. Turn on database backups and test a restore.

## Status
Implemented: sign up, verify, sign in/out, reset, private support requests, projects, tasks, evidence, disputes, summaries, row-level security.
Needs configuration: all authentication and email.
Not built: admin screens, analytics, report downloads, notifications, file uploads, consent withdrawal screen (the database lets a student delete a request), legal and marketing pages, pricing, contact form.
Database owners can still read all data.

## Security checklist
- Run the isolation test on an empty scratch PostgreSQL database: `psql -d scratch -f tests/isolation.sql`
- Test each journey with real accounts from two institutions.
- Never put the service-role key in this app.
- Get a security and legal review (DPDP Act 2023 and Rules) before real student data.
