import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const MONGO_URI =
    process.env.MONGO_URI || 'mongodb://localhost:27017/roomplanner';

const seedUsers = [
    {
        name: 'Test Designer',
        email: 'designer@roomplanner.com',
        password: 'password123',
        role: 'designer',
    },
    {
        name: 'Admin',
        email: 'admin@roomplanner.com',
        password: 'admin123',
        role: 'admin',
    },
];

const seed = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ MongoDB connected for seeding');

        // Clear existing users
        await User.deleteMany({});
        console.log('🗑️  Cleared existing users');

        // Insert seed users (password hashing happens via pre-save hook)
        for (const userData of seedUsers) {
            const user = new User(userData);
            await user.save();
            console.log(`👤 Created: ${userData.email} (${userData.role})`);
        }

        console.log('\n🎉 Seed complete!');
        console.log('   Login with:  designer@roomplanner.com / password123');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error.message);
        process.exit(1);
    }
};

seed();
