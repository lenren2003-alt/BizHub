# BizHub Oman (UI + basic CRUD version)

## Run
Server:  cd server && npm install && npm run dev   (create server/.env from .env.example)
Client:  cd client && npm install && npm run dev

## What works with the database
- Login & registration (customer, business owner, admin with admin code; businesses wait for admin approval)
- My Profile: edit details, reset password (all roles)
- Business: add / edit / remove services (Manage Services); accept, reject, complete orders
- Customer: browse approved businesses, book services, view and cancel pending bookings
- Admin: dashboard of businesses / users / bookings; approve, block, delete users

## Static UI only (no server calls)
- Forgot Password (any 6 digits unlock step 3; nothing is changed)
- Contact Us form (shows a success message; nothing is sent)
- Contact details and the admin Complaints inbox (sample data; edits stay on the page)
- About Us
