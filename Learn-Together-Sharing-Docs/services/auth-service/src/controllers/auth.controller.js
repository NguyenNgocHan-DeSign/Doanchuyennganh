import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { publishMessage } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

const signToken = (user) => {
  return jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET || 'change_this_secret', {
    expiresIn: '7d'
  });
};

export const signup = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password) return res.status(400).json({ message: 'Missing fields' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({ fullName, email, password });

    // publish event
    try {
      await publishMessage(EVENTS.USER_REGISTERED, { userId: user._id, email: user.email, fullName: user.fullName });
    } catch (err) {
      console.warn('⚠️ Could not publish USER_REGISTERED event', err);
    }

    const token = signToken(user);
    res.json({ user: { id: user._id, fullName: user.fullName, email: user.email }, token });
  } catch (error) {
    console.error('❌ Signup error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const matched = await user.matchPassword(password);
    if (!matched) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user);
    res.json({ user: { id: user._id, fullName: user.fullName, email: user.email }, token });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const logout = (req, res) => {
  // For stateless JWT we just instruct client to remove token
  res.json({ message: 'Logged out' });
};

export const verifyToken = (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ valid: false });
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'change_this_secret');
    res.json({ valid: true, decoded });
  } catch (error) {
    res.status(401).json({ valid: false });
  }
};

export const getAuthUser = async (req, res) => {
  try {
    const userId = req.headers['user-id'];
    if (!userId) return res.status(400).json({ message: 'User ID required' });
    
    const user = await User.findById(userId).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    res.json(user);
  } catch (error) {
    console.error('❌ Get auth user error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
