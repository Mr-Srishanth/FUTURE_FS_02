# FUTURE_FS_02 — Mini CRM

A complete Mini CRM application built with **Node.js**, **Express**, and **MongoDB**.

## Features

- **Dark Glassmorphism UI** with an aurora gradient backdrop and responsive mobile layout.
- **Screens**:
  1. **Dashboard** — KPI cards (Total Contacts, New, Qualified, Converted, Win Rate %), pipeline/source distribution bars, and recent activity.
  2. **Contacts** — Searchable and filterable contacts table with avatar initials, status pills, and quick View, Edit, and Delete actions.
  3. **Pipeline** — Visual 5-stage board (`New`, `Contacted`, `Qualified`, `Converted`, `Lost`) with stage counts and instant status updates.
  4. **Tasks** — Follow-up tasks linked to leads with add, complete toggle, priority badges, and delete.
  5. **Add / Edit Lead Form** — Create or update leads with client-side and server-side validation.
  6. **Lead Details View** — Full lead profile with clickable contact links, timestamps, notes, Edit, and Delete actions.
- **Global Search** across contacts and tasks from the top bar.
- **Full CRUD REST API** (`/api/leads`, `/api/leads/stats`, `/api/tasks`) backed by MongoDB via Mongoose.
- **Seed Script** (`npm run seed`) to populate sample leads and tasks.

## Project Structure

```text
FUTURE_FS_02/
├── public/
│   ├── index.html       # 4-screen SPA markup
│   ├── styles.css       # Application styles
│   └── app.js           # Frontend routing, API calls, and UI logic
├── src/
│   ├── config/
│   │   └── db.js        # MongoDB connection helper
│   ├── models/
│   │   └── Lead.js      # Mongoose Lead schema & validation
│   ├── routes/
│   │   └── leads.js     # Express CRUD & stats routes
│   ├── app.js           # Express app configuration
│   ├── server.js        # Server entry point
│   └── seed.js          # Sample data seed script
├── .env.example         # Example environment variables
├── package.json
└── README.md
```

## Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** running locally (or a MongoDB connection URI)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables by copying `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

   Environment variables:
   - `PORT` — HTTP port for the Express server (default: `3000`)
   - `MONGODB_URI` — MongoDB connection string (default: `mongodb://127.0.0.1:27017/future_fs_02`)

## Seed Sample Data

Populate the database with 6 sample leads:

```bash
npm run seed
```

## Run the Application

Start the server:

```bash
npm start
```

Or run with auto-reload during development:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.
