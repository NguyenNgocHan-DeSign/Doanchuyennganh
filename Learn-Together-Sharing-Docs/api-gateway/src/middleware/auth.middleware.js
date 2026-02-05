import axios from 'axios';

export const verifyToken = async (req, res, next) => {
  try {
    // Extract token from cookies (Frontend sends JWT in cookies)
    const token = req.cookies.jwt;
    
    if (!token) {
      console.log('❌ No JWT token in cookies');
      return res.status(401).json({ message: 'No token provided' });
    }

    console.log('🔐 Verifying JWT token from cookies...');

    // For now, forward to Legacy Backend for verification
    // (Auth Service not fully migrated yet)
    const AUTH_BACKEND_URL = process.env.LEGACY_BACKEND_URL || 'http://localhost:5001';
    
    const response = await axios.get(
      `${AUTH_BACKEND_URL}/api/auth/me`,
      { 
        headers: { 
          Cookie: `jwt=${token}`  // Forward cookie to backend
        },
        validateStatus: false
      }
    );

    if (response.status === 200 && response.data) {
      // Backend returns { success: true, user: {...} }
      req.user = response.data.user || response.data;  // Extract user from response
      console.log('✅ Token verified, user:', req.user._id);
      next();
    } else {
      console.log('❌ Invalid token, backend response:', response.status);
      res.status(401).json({ message: 'Invalid token' });
    }
  } catch (error) {
    console.error('❌ Token verification failed:', error.message);
    res.status(401).json({ message: 'Invalid token' });
  }
};
