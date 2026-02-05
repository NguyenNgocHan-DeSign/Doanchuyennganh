import Task from '../models/Task.js';
import { publishMessage } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

export const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, groupId, assignedTo, dueDate, user } = req.body;
    
    // Gateway forwards authenticated user in req.body.user
    const createdBy = user?.id || req.user?.id || 'anonymous';

    if (!title || !groupId) {
      return res.status(400).json({ message: 'Missing required fields: title and groupId' });
    }

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      groupId,
      assignedTo,
      dueDate,
      createdBy
    });

    // Publish TASK_CREATED event to RabbitMQ
    try {
      await publishMessage(EVENTS.TASK_CREATED, {
        taskId: task._id,
        title: task.title,
        groupId: task.groupId,
        createdBy: task.createdBy,
        timestamp: new Date()
      });
    } catch (err) {
      console.warn('⚠️ Could not publish TASK_CREATED event', err);
    }

    // If task is assigned, publish TASK_ASSIGNED event
    if (assignedTo) {
      try {
        await publishMessage(EVENTS.TASK_ASSIGNED, {
          taskId: task._id,
          assignedTo: task.assignedTo,
          timestamp: new Date()
        });
      } catch (err) {
        console.warn('⚠️ Could not publish TASK_ASSIGNED event', err);
      }
    }

    res.status(201).json({ task });
  } catch (error) {
    console.error('❌ Create task error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getTasks = async (req, res) => {
  try {
    const { groupId } = req.params;
    const tasks = await Task.find({ groupId });
    res.json({ tasks });
  } catch (error) {
    console.error('❌ Get tasks error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const task = await Task.findByIdAndUpdate(id, updates, { new: true });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Publish TASK_UPDATED event
    try {
      await publishMessage(EVENTS.TASK_UPDATED, {
        taskId: task._id,
        updates,
        timestamp: new Date()
      });
    } catch (err) {
      console.warn('⚠️ Could not publish TASK_UPDATED event', err);
    }

    // If status changed to completed, publish TASK_COMPLETED
    if (updates.status === 'completed') {
      try {
        await publishMessage(EVENTS.TASK_COMPLETED, {
          taskId: task._id,
          completedAt: new Date()
        });
      } catch (err) {
        console.warn('⚠️ Could not publish TASK_COMPLETED event', err);
      }
    }

    res.json({ task });
  } catch (error) {
    console.error('❌ Update task error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get single task by ID
export const getTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    
    res.json({ task });
  } catch (error) {
    console.error('❌ Get task error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Delete task
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findByIdAndDelete(id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    
    // Publish TASK_DELETED event
    try {
      await publishMessage(EVENTS.TASK_DELETED || 'task.deleted', {
        taskId: task._id,
        title: task.title,
        deletedAt: new Date()
      });
    } catch (err) {
      console.warn('⚠️ Could not publish TASK_DELETED event', err);
    }
    
    res.json({ message: 'Task deleted successfully', task });
  } catch (error) {
    console.error('❌ Delete task error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Toggle task archive status
export const toggleTaskArchive = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    
    task.isArchived = !task.isArchived;
    await task.save();
    
    // Publish TASK_ARCHIVED/UNARCHIVED event
    const event = task.isArchived ? 'task.archived' : 'task.unarchived';
    try {
      await publishMessage(event, {
        taskId: task._id,
        isArchived: task.isArchived,
        timestamp: new Date()
      });
    } catch (err) {
      console.warn(`⚠️ Could not publish ${event} event`, err);
    }
    
    res.json({ task });
  } catch (error) {
    console.error('❌ Toggle archive error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get member rankings for a group
export const getMemberRankings = async (req, res) => {
  try {
    const { groupId } = req.params;
    
    // Get all completed tasks for this group
    const completedTasks = await Task.find({ 
      groupId, 
      status: 'completed',
      isArchived: false 
    });
    
    // Calculate points for each member
    const memberPoints = {};
    const priorityPoints = {
      low: 1,
      medium: 2,
      high: 3,
      urgent: 4
    };
    
    completedTasks.forEach(task => {
      if (task.assignedTo) {
        const userId = task.assignedTo.toString();
        if (!memberPoints[userId]) {
          memberPoints[userId] = {
            userId,
            points: 0,
            completedTasks: 0,
            taskBreakdown: {
              low: 0,
              medium: 0,
              high: 0,
              urgent: 0
            }
          };
        }
        
        const points = priorityPoints[task.priority] || 0;
        memberPoints[userId].points += points;
        memberPoints[userId].completedTasks += 1;
        memberPoints[userId].taskBreakdown[task.priority] += 1;
      }
    });
    
    // Format rankings
    const rankings = Object.values(memberPoints)
      .sort((a, b) => b.points - a.points)
      .map((member, index) => ({
        ...member,
        rank: index + 1,
        isTopThree: index < 3
      }));
    
    res.json({
      rankings,
      totalMembers: rankings.length,
      totalCompletedTasks: completedTasks.length
    });
  } catch (error) {
    console.error('❌ Get rankings error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
