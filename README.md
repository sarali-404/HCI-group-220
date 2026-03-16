<div align="center">

<img src="docs/banner.png" alt="Vizo Banner" width="100%" />

# Vizo — Interior Design Platform

**Design your dream space in 2D and 3D, right in the browser.**

Vizo is a full-stack web application that lets you configure a room, furnish it from a curated catalog, and walk through it in first-person — all without installing any software. Built on the MERN stack and powered by Three.js, it bridges the gap between interior design imagination and interactive visualization.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white&style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-r183-black?logo=three.js&logoColor=white&style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-≥18-339933?logo=node.js&logoColor=white&style=flat-square)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white&style=flat-square)
![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38bdf8?logo=tailwind-css&logoColor=white&style=flat-square)
![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)

</div>

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Clone & Install](#clone--install)
  - [Environment Variables](#environment-variables)
  - [Running the App](#running-the-app)
- [API Overview](#api-overview)
- [Testing](#testing)
- [License](#license)

---

## Features

### Room Configuration
- 4 room shapes (Rectangle, Square, L-Shape, T-Shape), adjustable dimensions, 6 wall colours, and 6 textured floor materials.

### 2D Floor Plan View
- Top-down blueprint with dimension labels, color-coded furniture footprints, and direct drag repositioning.

### 3D Room Visualization
- Real-time 3D view with orbit controls, toggleable ceiling, directional sunlight presets, and GLB/GLTF furniture models.

### Furniture Catalog
- Searchable, database-driven catalog with drag-and-drop placement, quick-add button, and 8 material finish options.

### Furniture Transform Controls
- Per-item transform panel for position, rotation, scale, material/color overrides, and delete actions.

### Collision Detection
- AABB collision detection highlights overlaps in red and blocks movement through walls/furniture in walk mode.

### First-Person Walkthrough
- Immersive walk mode with WASD + mouse look, sprint support, and realistic room/furniture collision.

### Export Options
- Export designs as PNG, or generate an A4 PDF with metadata, room specs, screenshot, and furniture legend.

### Cost Estimation
- Built-in cost modal shows itemized prices, quantities, and total estimated budget.

### Design Management (Dashboard)
- User dashboard supports create/open/delete/search, with live SVG room previews for saved designs.

### Authentication & Roles
- JWT authentication with protected routes, bcrypt-hashed passwords, and role-based user/admin access.

### Theming
- Global light/dark mode toggle for comfortable editing in different environments.

---

## Tech Stack

| Layer         | Technology                                        |
| ------------- | ------------------------------------------------- |
| Frontend      | React 19 (Vite), Tailwind CSS v4                  |
| 3D Engine     | Three.js r183 via React Three Fiber + Drei        |
| Backend       | Node.js ≥ 18, Express 5                           |
| Database      | MongoDB with Mongoose ODM                         |
| Auth          | JSON Web Tokens (JWT) + bcryptjs                  |
| PDF Export    | jsPDF                                             |
| Testing       | Vitest + React Testing Library                    |
| HTTP Client   | Axios                                             |

---

## Project Structure

```
RoomPlannerPro/
├── client/                        # React frontend (Vite)
│   ├── public/
│   │   └── models/                # 3D model assets (.glb / .gltf)
│   └── src/
│       ├── assets/
│       ├── canvas/
│       │   ├── FirstPersonControls.jsx   # WASD walk mode
│       │   ├── FurnitureModels.jsx       # GLB model loader
│       │   └── RoomCanvas.jsx            # Main 2D / 3D canvas
│       ├── components/
│       │   ├── CostModal.jsx             # Budget estimator
│       │   ├── FurnitureCatalog.jsx      # Sidebar catalog + drag
│       │   ├── RoomConfigModal.jsx       # Room setup wizard
│       │   └── TransformPanel.jsx        # Selected item controls
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── ThemeContext.jsx
│       ├── pages/
│       │   ├── AdminDashboard.jsx
│       │   ├── Dashboard.jsx
│       │   ├── DesignEditor.jsx          # Main editor page
│       │   └── Login.jsx
│       ├── services/
│       │   └── api.js                    # Axios API helpers
│       └── utils/
│           ├── collisionUtils.js         # AABB + slide collision
│           ├── exportDesign.js           # PNG / PDF export
│           ├── furnitureIcons.jsx
│           └── roomUtils.js              # Room geometry helpers
└── server/                        # Express REST API
    ├── config/
    │   └── db.js                         # MongoDB connection
    ├── controllers/
    │   ├── authController.js
    │   ├── designController.js
    │   └── furnitureController.js
    ├── middleware/
    │   └── authMiddleware.js             # JWT protect middleware
    ├── models/
    │   ├── Design.js
    │   ├── Furniture.js
    │   └── User.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── designRoutes.js
    │   └── furnitureRoutes.js
    └── server.js
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18  
- **MongoDB** — running locally (`mongod`) or a [MongoDB Atlas](https://www.mongodb.com/atlas) free-tier URI

### Clone & Install

```bash
# 1. Clone the repository
git clone https://github.com/your-username/RoomPlannerPro.git
cd RoomPlannerPro

# 2. Install frontend dependencies
cd client
npm install

# 3. Install backend dependencies
cd ../server
npm install
```

### Environment Variables

Create a `.env` file inside the `server/` directory:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/vizo
JWT_SECRET=replace_with_a_strong_secret
```

> **Tip:** You can also point `MONGO_URI` to a MongoDB Atlas connection string for a cloud-hosted database.

### Running the App

Open **two terminals** from the project root:

```bash
# Terminal 1 — Backend API
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend dev server
cd client
npm run dev
```

| Service       | URL                          |
| ------------- | ---------------------------- |
| Frontend      | http://localhost:5173        |
| Backend API   | http://localhost:5000        |

> The client proxy is already configured in `vite.config.js` to forward `/api` requests to the backend.

#### Seed the database (optional)

```bash
cd server

# Seed default furniture catalog
node seedFurniture.js

# Seed sample users / designs
node seed.js
```

---



## Testing

Tests are written with **Vitest** and **React Testing Library** and cover controllers, middleware, utility functions, and UI components.

### Run client tests

```bash
cd client
npm run test
```

### Run server tests

```bash
cd server
npm run test
```

### Coverage report (client)

```bash
cd client
npm run test:coverage
```

---

## License

MIT © Vizo Team

