import amqp from 'amqplib';

let connection = null;
let channel = null;

// Connect to RabbitMQ
export const connectRabbitMQ = async () => {
  try {
    connection = await amqp.connect('amqp://admin:admin123@localhost:5672');
    channel = await connection.createChannel();
    console.log('✅ Connected to RabbitMQ');
    return channel;
  } catch (error) {
    console.error('❌ RabbitMQ connection failed:', error);
    setTimeout(connectRabbitMQ, 5000); // Retry after 5s
  }
};

// Publish message to queue
export const publishMessage = async (queueName, message) => {
  try {
    if (!channel) await connectRabbitMQ();
    
    await channel.assertQueue(queueName, { durable: true });
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
      persistent: true
    });
    
    console.log(`📤 Published to ${queueName}:`, message);
  } catch (error) {
    console.error('❌ Publish failed:', error);
  }
};

// Consume messages from queue
export const consumeMessage = async (queueName, callback) => {
  try {
    if (!channel) await connectRabbitMQ();
    
    await channel.assertQueue(queueName, { durable: true });
    channel.prefetch(1);
    
    console.log(`📥 Listening on queue: ${queueName}`);
    
    channel.consume(queueName, async (msg) => {
      if (msg !== null) {
        const content = JSON.parse(msg.content.toString());
        console.log(`📨 Received from ${queueName}:`, content);
        
        try {
          await callback(content);
          channel.ack(msg);
        } catch (error) {
          console.error('Error processing message:', error);
          channel.nack(msg, false, false); // Don't requeue
        }
      }
    });
  } catch (error) {
    console.error('❌ Consume failed:', error);
  }
};

// Close connection
export const closeRabbitMQ = async () => {
  await channel?.close();
  await connection?.close();
};