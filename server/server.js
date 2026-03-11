import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/roomplanner';

// ─── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── API Routes ──────────────────────────────────────────────
import authRoutes from './routes/authRoutes.js';
import furnitureRoutes from './routes/furnitureRoutes.js';
import designRoutes from './routes/designRoutes.js';
app.use('/api/auth', authRoutes);
app.use('/api/furniture', furnitureRoutes);
app.use('/api/designs', designRoutes);

app.get('/', (_req, res) => {
  res.json({ message: 'RoomPlanner Pro API is running 🚀' });
});

// ─── Database Connection & Server Start ──────────────────────
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    // Start server anyway so API is accessible for development
    app.listen(PORT, () => {
      console.log(`⚠️  Server running WITHOUT database on http://localhost:${PORT}`);
    });
  });
