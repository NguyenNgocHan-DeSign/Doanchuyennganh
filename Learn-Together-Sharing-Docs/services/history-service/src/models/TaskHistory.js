import mongoose from 'mongoose';

const taskHistorySchema = new mongoose.Schema({
  task: {
    taskId: { type: mongoose.Schema.Types.ObjectId, required: true },
    title: { type: String }
  },
  eventType: {
    type: String,
    enum: [
      'task.created', 
      'task.updated', 
      'task.assigned', 
      'task.completed',
      'task.deleted',
      'task.archived',
      'task.unarchived'
    ],
    required: true
  },
  eventData: mongoose.Schema.Types.Mixed,
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('TaskHistory', taskHistorySchema);
