import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Đảm bảo thư mục uploads/images tồn tại
const uploadsDir = path.join(__dirname, '../../uploads/images');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Cấu hình storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Tạo tên file unique: timestamp-random-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

// Filter để chỉ chấp nhận ảnh
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file ảnh (jpeg, jpg, png, gif, webp)'));
  }
};

// Cấu hình multer
export const uploadImage = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: fileFilter
});

// Helper function để resize và lưu base64 image
export const saveBase64Image = async (base64Data, filename) => {
  try {
    // Extract base64 data (remove data:image/jpeg;base64, prefix)
    const matches = base64Data.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
    if (!matches) {
      throw new Error('Invalid base64 image format');
    }

    const originalExt = matches[1].toLowerCase(); // jpeg, png, webp, etc.
    const base64String = matches[2];
    
    // Convert base64 to buffer
    const buffer = Buffer.from(base64String, 'base64');
    
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    
    // Xử lý ảnh với sharp để resize và optimize
    let sharpInstance = sharp(buffer);
    
    // Resize: max width 1200px, max height 1200px
    sharpInstance = sharpInstance.resize(1200, 1200, {
      fit: 'inside', // Giữ tỷ lệ, fit vào trong kích thước max
      withoutEnlargement: true // Không phóng to ảnh nhỏ hơn
    });
    
    // Kiểm tra metadata để quyết định format output
    const metadata = await sharp(buffer).metadata();
    const hasAlpha = metadata.hasAlpha; // Có transparency không
    
    let finalFilename;
    let outputPath;
    
    // Nếu là PNG có transparency hoặc WebP, giữ format gốc
    // Nếu không, convert sang JPEG để giảm file size
    if ((originalExt === 'png' && hasAlpha) || originalExt === 'webp') {
      finalFilename = `${filename || 'image'}-${uniqueSuffix}.${originalExt === 'png' ? 'png' : 'webp'}`;
      outputPath = path.join(uploadsDir, finalFilename);
      
      if (originalExt === 'png') {
        await sharpInstance.png({ 
          quality: 85,
          compressionLevel: 9
        }).toFile(outputPath);
      } else {
        await sharpInstance.webp({ 
          quality: 85
        }).toFile(outputPath);
      }
    } else {
      // Convert sang JPEG cho các format khác (JPEG, PNG không có alpha, GIF)
      finalFilename = `${filename || 'image'}-${uniqueSuffix}.jpg`;
      outputPath = path.join(uploadsDir, finalFilename);
      
      await sharpInstance.jpeg({ 
        quality: 85, // Chất lượng 85% để giảm file size
        mozjpeg: true // Sử dụng mozjpeg encoder (tốt hơn)
      }).toFile(outputPath);
    }
    
    // Return relative path from uploads folder
    return `/uploads/images/${finalFilename}`;
  } catch (error) {
    throw error;
  }
};

