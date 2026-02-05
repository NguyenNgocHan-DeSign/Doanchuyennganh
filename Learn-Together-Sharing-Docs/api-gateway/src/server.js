import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import axios from 'axios';
import rateLimit from 'express-rate-limit';
import { verifyToken } from './middleware/auth.middleware.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Rate limiting - Increased for development
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000 // Increased from 100 to 1000 for development
});

// Middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
// Tăng body size limit để xử lý ảnh base64 từ React Quill (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());
// app.use(limiter); // Temporarily disabled for development

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'API Gateway' });
});

// ========== AUTH ROUTES (Public) ==========
// Tạm thời dùng legacy backend cho auth (chưa migrate xong Auth Service)
const AUTH_BACKEND_URL = process.env.LEGACY_BACKEND_URL || 'http://localhost:5001';

app.post('/api/auth/signup', async (req, res) => {
  try {
    console.log('📥 Signup request received:', req.body);
    
    const response = await axios.post(
      `${AUTH_BACKEND_URL}/api/auth/signup`,
      req.body,
      { 
        headers: { 
          'Content-Type': 'application/json'
        },
        validateStatus: false, // Don't throw on any status code
        maxRedirects: 0 // Don't follow redirects
      }
    );
    
    console.log('📤 Backend response status:', response.status);
    console.log('🍪 Backend set-cookie:', response.headers['set-cookie']);
    
    // Forward ALL headers including cookies from backend to client
    const cookieHeaders = response.headers['set-cookie'];
    if (cookieHeaders) {
      // Handle both array and single string
      if (Array.isArray(cookieHeaders)) {
        cookieHeaders.forEach(cookie => {
          res.append('Set-Cookie', cookie);
        });
      } else {
        res.setHeader('Set-Cookie', cookieHeaders);
      }
      console.log('✅ Cookies forwarded to client');
    } else {
      console.log('⚠️ No cookies from backend');
    }
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Signup error:', error.message);
    console.error('Error details:', error.response?.data);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Auth service unavailable' }
    );
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    console.log('📥 Login request received:', { email: req.body.email });
    
    const response = await axios.post(
      `${AUTH_BACKEND_URL}/api/auth/login`,
      req.body,
      { 
        headers: { 
          'Content-Type': 'application/json'
        },
        validateStatus: false,
        maxRedirects: 0
      }
    );
    
    console.log('📤 Backend response status:', response.status);
    console.log('🍪 Backend set-cookie:', response.headers['set-cookie']);
    
    // Forward cookies from backend to client
    const cookieHeaders = response.headers['set-cookie'];
    if (cookieHeaders) {
      if (Array.isArray(cookieHeaders)) {
        cookieHeaders.forEach(cookie => {
          res.append('Set-Cookie', cookie);
        });
      } else {
        res.setHeader('Set-Cookie', cookieHeaders);
      }
      console.log('✅ Cookies forwarded to client');
    } else {
      console.log('⚠️ No cookies from backend');
    }
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Login error:', error.message);
    console.error('Error details:', error.response?.data);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Auth service unavailable' }
    );
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    console.log('📥 Logout request received');
    
    const response = await axios.post(
      `${AUTH_BACKEND_URL}/api/auth/logout`,
      {},
      { 
        headers: { 
          'Cookie': req.headers.cookie || ''
        },
        validateStatus: false
      }
    );
    
    console.log('📤 Backend response status:', response.status);
    console.log('🍪 Backend set-cookie:', response.headers['set-cookie']);
    
    // Forward cookies from backend to client (clear cookie)
    const cookieHeaders = response.headers['set-cookie'];
    if (cookieHeaders) {
      if (Array.isArray(cookieHeaders)) {
        cookieHeaders.forEach(cookie => {
          res.append('Set-Cookie', cookie);
        });
      } else {
        res.setHeader('Set-Cookie', cookieHeaders);
      }
      console.log('✅ Cookies cleared/forwarded to client');
    } else {
      console.log('⚠️ No cookies from backend');
    }
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Logout error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Auth service unavailable' }
    );
  }
});

// Get current authenticated user
app.get('/api/auth/me', async (req, res) => {
  try {
    console.log('📥 Get auth user request');
    console.log('🍪 Request cookies:', req.headers.cookie);
    
    const response = await axios.get(
      `${AUTH_BACKEND_URL}/api/auth/me`,
      { 
        headers: { 
          'Cookie': req.headers.cookie || ''
        },
        validateStatus: false
      }
    );
    
    console.log('📤 Backend response status:', response.status);
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Get auth user error:', error.message);
    res.status(error.response?.status || 401).json(
      error.response?.data || { message: 'Unauthorized' }
    );
  }
});

// Check if user is onboarded
app.post('/api/auth/onboarding', async (req, res) => {
  try {
    console.log('📥 Onboarding request received');
    
    const response = await axios.post(
      `${AUTH_BACKEND_URL}/api/auth/onboarding`,
      req.body,
      { 
        headers: { 
          'Cookie': req.headers.cookie || '',
          'Content-Type': 'application/json'
        },
        validateStatus: false
      }
    );
    
    console.log('📤 Backend response status:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Onboarding error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Onboarding failed' }
    );
  }
});

// ========== TASK ROUTES (Protected) ==========
// IMPORTANT: Specific routes MUST come before generic :id routes!

// Create task for a group
app.post('/api/tasks/group/:groupId', verifyToken, async (req, res) => {
  try {
    console.log('📥 Create task request from user:', req.user._id, 'for group:', req.params.groupId);
    
    const response = await axios.post(
      `${process.env.TASK_SERVICE_URL}/api/tasks/group/${req.params.groupId}`,
      { 
        ...req.body, 
        groupId: req.params.groupId, // Forward groupId from URL params
        user: { id: req.user._id }  // Forward authenticated user info (use _id not .id)
      },
      { validateStatus: false }
    );
    
    console.log('📤 Task service response:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Task creation error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Task service unavailable' }
    );
  }
});

// Get all tasks for a group
app.get('/api/tasks/group/:groupId', verifyToken, async (req, res) => {
  try {
    console.log('📥 Get tasks request for group:', req.params.groupId);
    console.log('🔍 TASK_SERVICE_URL:', process.env.TASK_SERVICE_URL);
    
    const response = await axios.get(
      `${process.env.TASK_SERVICE_URL}/api/tasks/group/${req.params.groupId}`,
      { validateStatus: false }
    );
    console.log('📤 Task service response:', response.status, response.data);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Get tasks error:', error.message);
    console.error('Error details:', error.response?.data);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Task service unavailable' }
    );
  }
});

// Get member rankings for a group
app.get('/api/tasks/group/:groupId/rankings', verifyToken, async (req, res) => {
  try {
    console.log('📥 Get rankings request for group:', req.params.groupId);
    const response = await axios.get(
      `${process.env.TASK_SERVICE_URL}/api/tasks/group/${req.params.groupId}/rankings`,
      { validateStatus: false }
    );
    console.log('📤 Task service response:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Get rankings error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Task service unavailable' }
    );
  }
});

// Toggle task archive (MUST come before /:id to avoid conflict)
app.patch('/api/tasks/:id/archive', verifyToken, async (req, res) => {
  try {
    console.log('📥 Toggle archive request for task:', req.params.id);
    const response = await axios.patch(
      `${process.env.TASK_SERVICE_URL}/api/tasks/${req.params.id}/archive`,
      {},
      { validateStatus: false }
    );
    console.log('📤 Task service response:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Toggle archive error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Task service unavailable' }
    );
  }
});

// Get single task
app.get('/api/tasks/:id', verifyToken, async (req, res) => {
  try {
    console.log('📥 Get task request:', req.params.id);
    const response = await axios.get(
      `${process.env.TASK_SERVICE_URL}/api/tasks/${req.params.id}`,
      { validateStatus: false }
    );
    console.log('📤 Task service response:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Get task error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Task service unavailable' }
    );
  }
});

// Update task
app.put('/api/tasks/:id', verifyToken, async (req, res) => {
  try {
    console.log('📥 Update task request:', req.params.id);
    const response = await axios.put(
      `${process.env.TASK_SERVICE_URL}/api/tasks/${req.params.id}`,
      { ...req.body, user: { id: req.user._id } },  // Forward user info (use _id)
      { validateStatus: false }
    );
    console.log('📤 Task service response:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Update task error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Task service unavailable' }
    );
  }
});

// Delete task
app.delete('/api/tasks/:id', verifyToken, async (req, res) => {
  try {
    console.log('📥 Delete task request:', req.params.id);
    const response = await axios.delete(
      `${process.env.TASK_SERVICE_URL}/api/tasks/${req.params.id}`,
      { validateStatus: false }
    );
    console.log('📤 Task service response:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('❌ Delete task error:', error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Task service unavailable' }
    );
  }
});

// ========== FALLBACK: PROXY TO LEGACY BACKEND ==========
// Tất cả routes chưa được refactor sẽ được proxy đến backend cũ (port 5001)
// Để đảm bảo frontend hoạt động bình thường trong quá trình migration
// ⚠️ EXCLUDE: /api/tasks/* (đã migrate sang Task Service)
const LEGACY_BACKEND_URL = process.env.LEGACY_BACKEND_URL || 'http://localhost:5001';

app.use('/api/*', async (req, res) => {
  try {
    // SKIP routes đã migrate sang microservices
    if (req.originalUrl.startsWith('/api/tasks')) {
      console.log(`⚠️ Route ${req.originalUrl} should be handled by Task Service, not fallback!`);
      return res.status(404).json({ message: 'Route not found in microservices' });
    }
    
    console.log(`🔄 Proxying ${req.method} ${req.originalUrl} to legacy backend`);
    
    const url = `${LEGACY_BACKEND_URL}${req.originalUrl}`;
    const response = await axios({
      method: req.method,
      url: url,
      data: req.body,
      headers: {
        'Content-Type': req.headers['content-type'] || 'application/json',
        'Cookie': req.headers.cookie || '',
        'Authorization': req.headers.authorization || ''
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      validateStatus: false
    });
    
    // Forward cookies from backend to client
    const cookieHeaders = response.headers['set-cookie'];
    if (cookieHeaders) {
      if (Array.isArray(cookieHeaders)) {
        cookieHeaders.forEach(cookie => {
          res.append('Set-Cookie', cookie);
        });
      } else {
        res.setHeader('Set-Cookie', cookieHeaders);
      }
      console.log('✅ Cookies forwarded from legacy backend');
    }
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error(`❌ Proxy error for ${req.originalUrl}:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { message: 'Legacy backend unavailable' }
    );
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ API Gateway running on port ${PORT}`);
  console.log(`📡 Routing to microservices...`);
  console.log(`⚠️  Routes not in microservices are proxied to legacy backend (port 5001)`);
});
