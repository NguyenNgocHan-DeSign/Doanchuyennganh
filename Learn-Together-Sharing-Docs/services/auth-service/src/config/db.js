import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/auth_db';
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Auth Service connected to MongoDB');
  } catch (error) {
    console.error('❌ Auth Service MongoDB connection error:', error);
    throw error;
  }
};
