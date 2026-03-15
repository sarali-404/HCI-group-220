import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Furniture from './models/Furniture.js';

dotenv.config();

const MONGO_URI =
    process.env.MONGO_URI || 'mongodb://localhost:27017/roomplanner';

const furnitureData = [
    // ─── Tables (3) ────────────────────────────────────────────
    { name: 'Dining Table', category: 'Tables', icon: '🍽️', shape: 'box', defaultWidth: 2.0, defaultDepth: 1.0, defaultHeight: 0.75, color: '#8B6914', price: 85000 },
    { name: 'Coffee Table', category: 'Tables', icon: '☕', shape: 'box', defaultWidth: 1.2, defaultDepth: 0.6, defaultHeight: 0.45, color: '#A0522D', price: 35000 },
    { name: 'Round Table', category: 'Tables', icon: '⭕', shape: 'cylinder', defaultWidth: 1.0, defaultDepth: 1.0, defaultHeight: 0.75, color: '#DEB887', price: 45000 },

    // ─── Chairs (3) ────────────────────────────────────────────
    { name: 'Office Chair', category: 'Chairs', icon: '💺', shape: 'box', defaultWidth: 0.6, defaultDepth: 0.6, defaultHeight: 1.1, color: '#2F2F2F', price: 25000 },
    { name: 'Dining Chair', category: 'Chairs', icon: '🪑', shape: 'box', defaultWidth: 0.45, defaultDepth: 0.5, defaultHeight: 0.9, color: '#8B7355', price: 15000 },
    { name: 'Armchair', category: 'Chairs', icon: '🛋️', shape: 'box', defaultWidth: 0.85, defaultDepth: 0.85, defaultHeight: 0.95, color: '#556B2F', price: 55000 },

    // ─── Sofas (3) ─────────────────────────────────────────────
    { name: 'Modern Sofa', category: 'Sofas', icon: '🛋️', shape: 'box', defaultWidth: 2.2, defaultDepth: 0.9, defaultHeight: 0.8, color: '#696969', price: 120000 },
    { name: 'L-Shaped Sofa', category: 'Sofas', icon: '🔷', shape: 'box', defaultWidth: 2.5, defaultDepth: 2.0, defaultHeight: 0.8, color: '#4A4A4A', price: 250000 },
    { name: 'Loveseat', category: 'Sofas', icon: '💕', shape: 'box', defaultWidth: 1.5, defaultDepth: 0.85, defaultHeight: 0.8, color: '#B87A4B', price: 95000 },

    // ─── Beds (3) ──────────────────────────────────────────────
    { name: 'Single Bed', category: 'Beds', icon: '🛏️', shape: 'box', defaultWidth: 1.0, defaultDepth: 2.0, defaultHeight: 0.5, color: '#E8DCC8', price: 45000 },
    { name: 'Double Bed', category: 'Beds', icon: '🛏️', shape: 'box', defaultWidth: 1.4, defaultDepth: 2.0, defaultHeight: 0.5, color: '#F5F0E8', price: 75000 },
    { name: 'Queen Bed', category: 'Beds', icon: '🛏️', shape: 'box', defaultWidth: 1.6, defaultDepth: 2.0, defaultHeight: 0.55, color: '#D4C4A8', price: 110000 },

    // ─── Lighting (2) ──────────────────────────────────────────
    { name: 'Floor Lamp', category: 'Lighting', icon: '🪔', shape: 'cylinder', defaultWidth: 0.3, defaultDepth: 0.3, defaultHeight: 1.6, color: '#FFD700', price: 15000 },
    { name: 'Table Lamp', category: 'Lighting', icon: '💡', shape: 'cylinder', defaultWidth: 0.25, defaultDepth: 0.25, defaultHeight: 0.5, color: '#FFFACD', price: 8000 },

    // ─── Storage (3) ───────────────────────────────────────────
    { name: 'Bookshelf', category: 'Storage', icon: '📚', shape: 'box', defaultWidth: 0.8, defaultDepth: 0.35, defaultHeight: 1.8, color: '#8B4513', price: 45000 },
    { name: 'TV Unit', category: 'Storage', icon: '📺', shape: 'box', defaultWidth: 1.8, defaultDepth: 0.45, defaultHeight: 0.5, color: '#3C3C3C', price: 40000 },
    { name: 'Wardrobe', category: 'Storage', icon: '🚪', shape: 'box', defaultWidth: 1.5, defaultDepth: 0.6, defaultHeight: 2.0, color: '#6B4226', price: 95000 },

    // ─── Decor (5) ─────────────────────────────────────────────
    { name: 'Plant Pot', category: 'Decor', icon: '🪴', shape: 'cylinder', defaultWidth: 0.4, defaultDepth: 0.4, defaultHeight: 0.8, color: '#228B22', price: 5000 },
    { name: 'Large Floor Plant', category: 'Decor', icon: '🌴', shape: 'cylinder', defaultWidth: 0.6, defaultDepth: 0.6, defaultHeight: 1.5, color: '#2E8B57', price: 12000 },
    { name: 'Area Rug', category: 'Decor', icon: '🟫', shape: 'box', defaultWidth: 2.5, defaultDepth: 1.8, defaultHeight: 0.02, color: '#BC8F8F', price: 25000 },
    { name: 'Wall Painting', category: 'Decor', icon: '🖼️', shape: 'box', defaultWidth: 1.2, defaultDepth: 0.05, defaultHeight: 0.8, color: '#FFFFFF', price: 15000 },
    { name: 'Wall Mirror', category: 'Decor', icon: '🪞', shape: 'box', defaultWidth: 0.8, defaultDepth: 0.03, defaultHeight: 1.0, color: '#E8E8E8', price: 10000 },

    // ─── Architecture (4) ──────────────────────────────────────
    { name: 'Standard Door', category: 'Architecture', icon: '🚪', shape: 'box', defaultWidth: 0.9, defaultDepth: 0.15, defaultHeight: 2.1, color: '#8B4513', price: 15000 },
    { name: 'Double Door', category: 'Architecture', icon: '🚪', shape: 'box', defaultWidth: 1.8, defaultDepth: 0.15, defaultHeight: 2.1, color: '#6B4226', price: 28000 },
    { name: 'Standard Window', category: 'Architecture', icon: '🪟', shape: 'box', defaultWidth: 1.2, defaultDepth: 0.15, defaultHeight: 1.2, color: '#ADD8E6', price: 22000 },
    { name: 'Tall Window', category: 'Architecture', icon: '🪟', shape: 'box', defaultWidth: 0.8, defaultDepth: 0.15, defaultHeight: 2.0, color: '#ADD8E6', price: 25000 },
];

const seed = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ MongoDB connected for seeding furniture');

        await Furniture.deleteMany({});
        console.log('🗑️  Cleared existing furniture');

        await Furniture.insertMany(furnitureData);
        console.log(`🪑 Seeded ${furnitureData.length} furniture items`);

        console.log('\n🎉 Furniture seed complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error.message);
        process.exit(1);
    }
};

seed();
