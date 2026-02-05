import { consumeMessage } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';
import TaskHistory from '../models/TaskHistory.js';

export const startHistoryConsumers = () => {
  // Listen for TASK_CREATED events
  consumeMessage(EVENTS.TASK_CREATED, async (data) => {
    try {
      await TaskHistory.create({
        task: {
          taskId: data.taskId,
          title: data.title
        },
        eventType: EVENTS.TASK_CREATED,
        eventData: data,
        timestamp: data.timestamp || new Date()
      });
      console.log('📝 Logged TASK_CREATED event:', data.taskId);
    } catch (error) {
      console.error('❌ Error logging TASK_CREATED:', error);
    }
  });

  // Listen for TASK_ASSIGNED events
  consumeMessage(EVENTS.TASK_ASSIGNED, async (data) => {
    try {
      await TaskHistory.create({
        task: {
          taskId: data.taskId
        },
        eventType: EVENTS.TASK_ASSIGNED,
        eventData: data,
        timestamp: data.timestamp || new Date()
      });
      console.log('📝 Logged TASK_ASSIGNED event:', data.taskId);
    } catch (error) {
      console.error('❌ Error logging TASK_ASSIGNED:', error);
    }
  });

  // Listen for TASK_UPDATED events
  consumeMessage(EVENTS.TASK_UPDATED, async (data) => {
    try {
      await TaskHistory.create({
        task: {
          taskId: data.taskId
        },
        eventType: EVENTS.TASK_UPDATED,
        eventData: data,
        timestamp: data.timestamp || new Date()
      });
      console.log('📝 Logged TASK_UPDATED event:', data.taskId);
    } catch (error) {
      console.error('❌ Error logging TASK_UPDATED:', error);
    }
  });

  // Listen for TASK_COMPLETED events
  consumeMessage(EVENTS.TASK_COMPLETED, async (data) => {
    try {
      await TaskHistory.create({
        task: {
          taskId: data.taskId
        },
        eventType: EVENTS.TASK_COMPLETED,
        eventData: data,
        timestamp: data.completedAt || new Date()
      });
      console.log('📝 Logged TASK_COMPLETED event:', data.taskId);
    } catch (error) {
      console.error('❌ Error logging TASK_COMPLETED:', error);
    }
  });

  // Listen for TASK_DELETED events
  consumeMessage(EVENTS.TASK_DELETED, async (data) => {
    try {
      await TaskHistory.create({
        task: {
          taskId: data.taskId,
          title: data.title
        },
        eventType: EVENTS.TASK_DELETED,
        eventData: data,
        timestamp: data.deletedAt || new Date()
      });
      console.log('🗑️ Logged TASK_DELETED event:', data.taskId);
    } catch (error) {
      console.error('❌ Error logging TASK_DELETED:', error);
    }
  });

  // Listen for TASK_ARCHIVED events
  consumeMessage(EVENTS.TASK_ARCHIVED, async (data) => {
    try {
      await TaskHistory.create({
        task: {
          taskId: data.taskId,
          title: data.title
        },
        eventType: EVENTS.TASK_ARCHIVED,
        eventData: data,
        timestamp: data.archivedAt || new Date()
      });
      console.log('📦 Logged TASK_ARCHIVED event:', data.taskId);
    } catch (error) {
      console.error('❌ Error logging TASK_ARCHIVED:', error);
    }
  });

  // Listen for TASK_UNARCHIVED events
  consumeMessage(EVENTS.TASK_UNARCHIVED, async (data) => {
    try {
      await TaskHistory.create({
        task: {
          taskId: data.taskId,
          title: data.title
        },
        eventType: EVENTS.TASK_UNARCHIVED,
        eventData: data,
        timestamp: data.unarchivedAt || new Date()
      });
      console.log('� Logged TASK_UNARCHIVED event:', data.taskId);
    } catch (error) {
      console.error('❌ Error logging TASK_UNARCHIVED:', error);
    }
  });

  console.log('�👂 History Service listening to ALL 7 task events...');
  console.log('   ✅ task.created');
  console.log('   ✅ task.assigned');
  console.log('   ✅ task.updated');
  console.log('   ✅ task.completed');
  console.log('   ✅ task.deleted');
  console.log('   ✅ task.archived');
  console.log('   ✅ task.unarchived');
};
