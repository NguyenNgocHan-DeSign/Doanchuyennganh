import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.route.js';
import { connectRabbitMQ } from '../../../shared/utils/rabbitmq.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Auth Service' });
});

Promise.all([connectDB(), connectRabbitMQ()])
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Auth Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to start Auth Service:', err);
  });
