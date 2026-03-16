<div align="center">

<!-- Replace the path below with your actual banner image once added -->
![Vizo Banner](./docs/banner.png)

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
- Choose from **four room shapes**: Rectangle, Square, L-Shape, and T-Shape
- Set custom room **dimensions** (length, width, and shape-specific cut parameters)
- Pick from **6 wall colour presets** (White, Cream, Light Gray, Sage, Sky, Blush)
- Select **6 floor materials** with realistic textures: Cement, Tiles, Wood, Marble, Carpet, and Concrete

### 2D Floor Plan View
- Clean top-down **blueprint view** with labelled dimensions
- Furniture displayed as colour-coded footprints with size annotations
- Drag furniture directly on the canvas to reposition

### 3D Room Visualization
- Real-time **3D perspective** with orbit controls (zoom, pan, rotate)
- Full room rendering with walls, floor, and ceiling (toggleable)
- Directional **sunlight simulation** with 8 compass directions and colour presets (White, Warm, Golden, Sunset, Cool)
- Accurate **3D furniture models** (.glb/.gltf) loaded per catalog item

### Furniture Catalog
- Browse a categorised furniture library fetched live from the database
- **Search** across all categories in real time
- **Drag-and-drop** items from the catalog panel onto the canvas, or click **+** to place them at the room centre
- Each item supports 8 **material finishes**: Wood, Metal, Fabric, Leather, Glass, Marble, Plastic, Concrete

### Furniture Transform Controls
- Select any placed item to open the **Transform Panel**
- Adjust **position** (X / Z), **rotation** (degrees), and **scale**
- Apply material and colour overrides per item
- Delete individual items

### Collision Detection
- Automatic **AABB (axis-aligned bounding box)** collision detection between all furniture pieces
- Colliding items are highlighted in red for immediate visual feedback
- First-person walk mode uses **slide-based collision** against both furniture and room walls

### First-Person Walkthrough
- Enter **walk mode** to explore your room at eye level (1.6 m)
- **WASD** movement with mouse-look (Pointer Lock API)
- Hold **Shift** to sprint
- Full collision avoidance — you cannot walk through walls or furniture

### Export Options
- Export the current view as a **PNG** screenshot
- Generate a professional **PDF report** (landscape A4) complete with:
  - Design name, date, and view type (2D / 3D)
  - Room shape and dimensions table
  - Canvas screenshot
  - Full furniture legend with quantities

### Cost Estimation
- Open the **Cost Modal** to see an itemised breakdown of all placed furniture
- Displays unit prices, quantities, and total estimated budget

### Design Management (Dashboard)
- Personal **dashboard** showing all saved designs with thumbnail previews
- Create new designs, open existing ones, or delete unwanted designs
- Search your designs by name
- Design cards render a live **SVG room shape preview**

### Authentication & Roles
- Secure **JWT-based authentication** (register / login / protected routes)
- Role-based access: regular users access the Design Editor; admins access the **Admin Dashboard**
- Passwords hashed with **bcrypt**

### Theming
- Global **dark / light mode** toggle persisted across the session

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

