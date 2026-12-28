# Sadak Sewa: Road Damage Reporter and Repair Prioritizer

A MERN web app where users report damaged roads in Kathmandu and request road facilities, and the admin gets a ranked list of what to handle first.

## Features

**User**
- Register, log in, edit profile and change password
- Report road damage by picking a point on the map, with an optional photo
- Request a zebra crossing, traffic light or divider
- Track own reports and requests, and delete them while pending
- Receive notifications when a report's status changes
- Give feedback on fixed reports

**Admin**
- See damage reports ranked by priority score
- Change report status (a completion photo is required for Fixed)
- Reject invalid reports with a reason
- Approve or reject facility requests, and mark them completed
- View request hotspots and manage users

**Public**
- Completed Facilities page

## Tech Stack

| Part | Tools |
|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router, Leaflet |
| Backend | Node.js, Express, Zod |
| Database | MongoDB (Mongoose) |
| Authentication | JWT in a cookie, bcryptjs |
| Image storage | Cloudinary |

## Algorithms

All algorithms are in `backend/algorithms/`.

| Algorithm | File | Purpose |
|---|---|---|
| AHP | `aph.js` | Calculates the starting weights and checks consistency (CR < 0.1) |
| Weighted sum | `weightedSum.js` | Gives each damage report a score from 0 to 100 |
| Duplicate merging | `duplicateMerging.js` | Merges open reports of the same damage type within 30 m |
| Request clustering | `requestCluster.js` | Groups requests of the same type within 50 m (Haversine distance) |
| Hotspot detection | `hotspot.js` | Finds areas with 6 or more pending requests within 200 m of the group centre |

### Priority score

The score is the weighted sum of four values, each between 0 and 1, multiplied by 100:

- **Severity:** 80% damage size, 20% damage type
- **Road importance:** road type, plus bus route and school/hospital nearby
- **Report count:** reaches the maximum at 10 reports
- **Age:** reaches the maximum at 30 days

A small bonus is added when damage reappears within 90 days of being fixed. The final score is capped at 100.

## Project Structure

```
├── backend/
│   ├── algorithms/      # AHP, weighted sum, merging, clustering, hotspot
│   ├── scripts/         # database setup scripts
│   └── src/
│       ├── config/      # environment and database
│       ├── controllers/ # request and response
│       ├── services/    # database operations
│       ├── models/      # Mongoose schemas
│       ├── routers/     # API routes
│       ├── middleware/  # auth, validation, upload
│       └── validator/   # Zod schemas
└── frontend/
    └── src/
        ├── pages/       # auth, user and admin pages
        ├── components/  # shared UI and map
        └── services/    # API calls
```

## Getting Started

### Requirements

- Node.js 20.19+ or 22.12+
- MongoDB (local or Atlas)
- Cloudinary account (for photos)

### 1. Clone

```bash
git clone https://github.com/rajan876d/Road-damage-report-and-repair-system.git
cd Road-damage-report-and-repair-system
```

### 2. Backend

Create `backend/.env`:

```env
PORT=5000
MONGODB_URL=mongodb://localhost:27017/sadak-sewa
JWT_SECRET=your-long-random-secret
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Then run:

```bash
cd backend
npm install
npm run seed:weights   # required once, before creating reports
npm run dev
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL shown by Vite (usually `http://localhost:5173`). Requests to `/api` are forwarded to `http://localhost:5000`.

### 4. Create an admin

Register a normal account, then change its `role` to `admin` in the `users` collection (for example with MongoDB Compass). Log in again.

## API Overview

| Base path | Purpose |
|---|---|
| `/api/auth` | Register, login, logout, profile, user management |
| `/api/issues` | Damage reports, photo upload, priority list, status, feedback |
| `/api/requests` | Facility requests, review, status, hotspots |
| `/api/notifications` | List, unread count, mark as read |

## Tests

```bash
cd backend
npm test
```

## Limitations

1. Covers only a small area of Kathmandu.
2. No real-time traffic or sensor data; all data comes from user reports.
3. No automatic damage detection from photos.