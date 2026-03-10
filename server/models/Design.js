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
            dimensions: {
                width: { type: Number, default: 10 },
                height: { type: Number, default: 3 },
                depth: { type: Number, default: 10 },
            },
            furniture: [
                {
                    modelId: String,
                    position: { x: Number, y: Number, z: Number },
                    rotation: { x: Number, y: Number, z: Number },
                    scale: { x: Number, y: Number, z: Number },
                },
            ],
            wallColor: { type: String, default: '#ffffff' },
            floorColor: { type: String, default: '#cccccc' },
        },
        thumbnail: {
            type: String,
            default: '',
        },
    },
    { timestamps: true }
);

export default mongoose.model('Design', designSchema);
