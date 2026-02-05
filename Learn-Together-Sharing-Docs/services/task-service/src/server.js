import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { connectRabbitMQ } from '../../../shared/utils/rabbitmq.js';
import taskRoutes from './routes/task.route.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3004;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

app.use('/api/tasks', taskRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Task Service' });
});

Promise.all([connectDB(), connectRabbitMQ()])
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Task Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to start Task Service:', err);
  });
