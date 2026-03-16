import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Design from './models/Design.js';
import User from './models/User.js';

dotenv.config();

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');
        
        const user = await User.findOne({ email: 'saralibalasinghe@gmail.com' });
        if (!user) {
            console.log('User not found.');
            process.exit(1);
        }

        const designs = await Design.find({ user: user._id });
        console.log(`Found ${designs.length} designs for user.`);
        
        if (designs.length > 0) {
            console.log('First design ID:', designs[0]._id.toString());
            console.log('Design Name:', designs[0].name);
            console.log('Furniture count:', designs[0].furniture.length);
            if (designs[0].furniture.length > 0) {
                console.log('First furniture item:', JSON.stringify(designs[0].furniture[0], null, 2));
            }
        }
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

run();
