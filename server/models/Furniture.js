import mongoose from 'mongoose';

const furnitureSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Furniture name is required'],
            trim: true,
        },
        category: {
            type: String,
            required: true,
            enum: ['Tables', 'Chairs', 'Sofas', 'Beds', 'Lighting', 'Storage', 'Decor', 'Architecture'],
        },
        icon: {
            type: String,
            default: '📦',
        },
        shape: {
            type: String,
            enum: ['box', 'cylinder', 'sphere'],
            default: 'box',
        },
        defaultWidth: { type: Number, default: 1 },
        defaultDepth: { type: Number, default: 1 },
        defaultHeight: { type: Number, default: 1 },
        color: { type: String, default: '#8B7355' },
        price: { type: Number, default: 0 },
    },
    { timestamps: true }
);

export default mongoose.model('Furniture', furnitureSchema);
