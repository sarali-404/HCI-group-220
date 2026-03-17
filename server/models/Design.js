import mongoose from 'mongoose';

const designSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Design name is required'],
            trim: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        roomData: {
            length: { type: Number, default: 8 },
            width: { type: Number, default: 6 },
            height: { type: Number, default: 3 },
            shape: {
                type: String,
                enum: ['rectangle', 'l-shape', 't-shape', 'square'],
                default: 'rectangle',
            },
            wallColor: { type: String, default: '#ffffff' },
            floorColor: { type: String, default: '#cccccc' },
        },
        furniture: [
            {
                furnitureId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Furniture',
                },
                name: String,
                icon: String,
                shape: String,
                width: Number,
                depth: Number,
                height: Number,
                position: {
                    x: { type: Number, default: 0 },
                    y: { type: Number, default: 0 },
                    z: { type: Number, default: 0 },
                },
                rotation: { type: Number, default: 0 },
                scale: { type: Number, default: 1 },
                color: { type: String, default: '#8B7355' },
                material: { type: String, default: 'wood' },
                category: String,
                price: { type: Number, default: 0 },
            },
        ],
        thumbnail: {
            type: String,
            default: '',
        },
    },
    { timestamps: true }
);

export default mongoose.model('Design', designSchema);
