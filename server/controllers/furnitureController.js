import Furniture from '../models/Furniture.js';

// GET /api/furniture — all furniture grouped by category
export const getAllFurniture = async (_req, res) => {
    try {
        const furniture = await Furniture.find({}).sort({ category: 1, name: 1 });

        // Group by category
        const grouped = {};
        furniture.forEach((item) => {
            if (!grouped[item.category]) grouped[item.category] = [];
            grouped[item.category].push(item);
        });

        res.status(200).json({ success: true, furniture: grouped });
    } catch (error) {
        console.error('Get furniture error:', error.message);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};
