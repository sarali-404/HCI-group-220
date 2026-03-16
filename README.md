# Vizo

A web-based interior design application built with the MERN stack, featuring 3D room visualization, drag-and-drop furniture placement, and real-time collaboration.

## Tech Stack

| Layer      | Technology                                  |
| ---------- | ------------------------------------------- |
| Frontend   | React (Vite), Tailwind CSS, React Three Fiber |
| Backend    | Node.js, Express, Mongoose (MongoDB)        |
| 3D Engine  | Three.js via React Three Fiber / Drei       |

## Project Structure

```
roomplanner-pro/
├── client/           # React frontend (Vite)
│   ├── public/models/ # 3D model assets (.glb / .gltf)
│   └── src/
│       ├── assets/
│       ├── canvas/    # 2D & 3D rendering logic
│       ├── components/
│       ├── context/
│       ├── pages/     # Login, AdminDashboard, MainEditor
│       └── services/  # API call helpers
├── server/           # Express backend
│   ├── config/
│   ├── controllers/
│   ├── models/       # Mongoose schemas
│   └── routes/
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB** running locally or a MongoDB Atlas URI

### Installation

```bash
# Clone the repo
git clone https://github.com/your-username/roomplanner-pro.git
cd roomplanner-pro

# Install client dependencies
cd client && npm install

# Install server dependencies
cd ../server && npm install
```

### Environment Variables

Create a `.env` file inside `server/`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/roomplanner
JWT_SECRET=your_jwt_secret_here
```

### Running the App

```bash
# Terminal 1 — Start the backend
cd server && npm run dev

# Terminal 2 — Start the frontend
cd client && npm run dev
```

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:5000](http://localhost:5000)

## Unit Testing

### Client unit tests

```bash
cd client
npm run test
```

### Server unit tests

```bash
cd server
npm run test
```

## License

MIT
