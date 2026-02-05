import express from "express";
import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

import authRoutes from "./routes/auth.route.js";
import userRoutes from "./routes/user.route.js";
import chatRoutes from "./routes/chat.route.js";
import todolistRoutes from "./routes/todolist.route.js";
import taskRoutes from "./routes/task.route.js";
import taskHistoryRoutes from "./routes/taskHistory.route.js";
import groupRoutes from "./routes/group.route.js";
import chataiRoutes from "./routes/chatai.route.js";
import invitePostRoutes from "./routes/invitePost.route.js";

import { connectDB } from "./lib/db.js";

const app = express();
const PORT = process.env.PORT;

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    credentials: true, // allow frontend to send cookies
  })
);

// Tăng body size limit để xử lý ảnh base64 từ React Quill (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Serve static files từ uploads folder với CORS headers
const uploadsPath = path.join(__dirname, '../uploads');
const imagesPath = path.join(uploadsPath, 'images');

console.log(`[Server] Uploads path: ${uploadsPath}`);
console.log(`[Server] Uploads path exists: ${fs.existsSync(uploadsPath)}`);
console.log(`[Server] Images path: ${imagesPath}`);
console.log(`[Server] Images path exists: ${fs.existsSync(imagesPath)}`);

// CORS middleware cho static files
const corsMiddleware = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (origin.includes('localhost:5173') || origin.includes('localhost:5174'))) {
    res.header('Access-Control-Allow-Origin', origin);
  } else {
    res.header('Access-Control-Allow-Origin', '*');
  }
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
};

// Serve static files với express.static
app.use('/uploads', corsMiddleware, express.static(uploadsPath, {
  maxAge: '1d',
  etag: true,
  lastModified: true,
  dotfiles: 'allow'
}));

// Fallback route để serve file nếu express.static không hoạt động
app.get('/uploads/images/:filename', corsMiddleware, (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(imagesPath, filename);
  
  console.log(`[Server] Requested file: ${filename}`);
  console.log(`[Server] File path: ${filePath}`);
  console.log(`[Server] File exists: ${fs.existsSync(filePath)}`);
  
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found', path: filePath });
  }
  
  // Set content type dựa trên extension
  const ext = path.extname(filename).toLowerCase();
  const contentTypeMap = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp'
  };
  
  res.setHeader('Content-Type', contentTypeMap[ext] || 'application/octet-stream');
  res.sendFile(filePath);
});

// Test route để kiểm tra static file serving
app.get('/test-upload', (req, res) => {
  const imagesPath = path.join(__dirname, '../uploads/images');
  try {
    const files = fs.readdirSync(imagesPath);
    res.json({ 
      message: 'Uploads folder accessible',
      uploadsPath: uploadsPath,
      imagesPath: imagesPath,
      fileCount: files.length,
      files: files.slice(0, 5) // Show first 5 files
    });
  } catch (error) {
    res.status(500).json({ 
      error: error.message,
      uploadsPath: uploadsPath,
      imagesPath: imagesPath,
      uploadsExists: fs.existsSync(uploadsPath),
      imagesExists: fs.existsSync(imagesPath)
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/todolists", todolistRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/task-history", taskHistoryRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/chatai", chataiRoutes);
app.use("/api/invite-posts", invitePostRoutes);

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  connectDB();
});
