import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  groupId: { type: mongoose.Schema.Types.ObjectId, required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId },
  dueDate: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
  isArchived: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model('Task', taskSchema);
