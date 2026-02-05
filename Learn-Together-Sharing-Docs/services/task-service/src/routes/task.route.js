import express from 'express';
import { 
  createTask, 
  getTasks, 
  getTask,
  updateTask, 
  deleteTask,
  toggleTaskArchive,
  getMemberRankings
} from '../controllers/task.controller.js';

const router = express.Router();

// Create task
router.post('/group/:groupId', createTask);

// Get all tasks for a group
router.get('/group/:groupId', getTasks);

// Get member rankings for a group
router.get('/group/:groupId/rankings', getMemberRankings);

// Get single task
router.get('/:id', getTask);

// Update task
router.put('/:id', updateTask);

// Delete task
router.delete('/:id', deleteTask);

// Toggle archive
router.patch('/:id/archive', toggleTaskArchive);

export default router;
