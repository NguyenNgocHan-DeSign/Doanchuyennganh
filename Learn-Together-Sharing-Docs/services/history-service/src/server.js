import express from 'express';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { connectRabbitMQ } from '../../../shared/utils/rabbitmq.js';
import { startHistoryConsumers } from './consumers/history.consumer.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3005;

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'History Service' });
});

Promise.all([connectDB(), connectRabbitMQ()])
  .then(() => {
    startHistoryConsumers();
    app.listen(PORT, () => {
      console.log(`✅ History Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to start History Service:', err);
  });
