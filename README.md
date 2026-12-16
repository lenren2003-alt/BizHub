# BizHub Oman

An integrated Business Management System designed to help business owners and administrators manage their business operations while allowing customers to browse businesses and book services.

## Run the Project

**Server:**
```bash
cd server
npm install
npm run dev
```

Copy `server/.env.example` to `server/.env` and fill it in. `EMAIL_USER` and `EMAIL_PASS` (a Google App password) are needed for the password reset emails.

Add an admin account (with the server running): `npm run create-admin`

**Client:**
```bash
cd client
npm install
npm run dev
```

## Features

- Login and registration for customers, business owners, and admins.
- Business profiles and admin approval.
- Manage Services: add, edit, and remove services.
- Customers can browse approved businesses and book services.
- Business owners can accept, reject, and complete bookings.
- Customers can view and cancel pending bookings.
- Admin dashboard for managing users, businesses, and bookings.
- User profile editing and password reset by email code (admins verify with the admin code).

## Additional Pages

- Forgot Password
- Contact Us
- About Us
- Admin Complaints Inbox

## Technologies

- MongoDB
- Express.js
- React.js
- Node.js
- Redux Toolkit