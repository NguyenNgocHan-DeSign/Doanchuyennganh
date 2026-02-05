import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27020/task_db';
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ History Service connected to MongoDB');
  } catch (error) {
    console.error('❌ History Service MongoDB connection error:', error);
    throw error;
  }
};
