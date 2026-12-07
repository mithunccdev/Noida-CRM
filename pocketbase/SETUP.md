# PocketBase Setup Guide

## 1. Download PocketBase

Go to https://pocketbase.io/docs/ and download the Windows binary.

Place `pocketbase.exe` in this `pocketbase/` folder.

## 2. Start PocketBase

Open a terminal in this folder and run:

```
pocketbase.exe serve
```

PocketBase will start on: http://127.0.0.1:8090

## 3. Configure Admin Account

Open http://127.0.0.1:8090/_/ in your browser.

Create your admin account (this is separate from CRM users).

## 4. Import Schema

In the Admin UI:
- Go to Settings → Import collections
- Paste the contents of `pb_schema.json`
- Click "Review" then "Confirm"

This creates the `users` collection with all required fields.

## 5. Configure Users Collection

In Admin UI → Collections → users → Settings:

Under "Auth Options":
- ✅ Enable username authentication
- ❌ Disable email/password authentication (optional — username-only)
- Set minimum password length: 8

## 6. Create First Admin User (deepak.tiwari)

In Admin UI → Collections → users → New record:

Fill in:
- username: deepak.tiwari
- password: deepak@123 (or your chosen password)
- name: Mr Deepak Tiwari
- userType: Admin
- status: Active
- employeeId: Vcare001

## 7. Start the React App

```
npm run dev
```

Login at http://localhost:5173 with:
- Username: deepak.tiwari
- Password: deepak@123

## Environment Variable (optional)

If you deploy PocketBase to a different server, create `.env.local` in the project root:

```
VITE_PB_URL=http://your-server-ip:8090
```

## Running Both Together

Terminal 1 (PocketBase):
```
cd pocketbase
pocketbase.exe serve
```

Terminal 2 (React):
```
npm run dev
```
