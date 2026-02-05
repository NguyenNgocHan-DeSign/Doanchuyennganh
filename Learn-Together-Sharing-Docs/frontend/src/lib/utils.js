export const capitialize = (str) => {
  if (!str || typeof str !== "string") return "";

  return str.charAt(0).toUpperCase() + str.slice(1);
};

// Trả về URL avatar an toàn, luôn có ảnh default khi không có profilePic
export const getAvatarUrl = (src, size = 'small') => {
  if (!src || typeof src !== "string" || src.trim().length === 0) {
    return "/i.png";
  }

  // Nếu là URL Cloudinary, thêm transformations để tối ưu
  if (src.includes('cloudinary.com')) {
    // Thêm parameters tối ưu hóa: width, quality, format auto
    const sizeMap = {
      xs: 'w_32,h_32',
      small: 'w_64,h_64',
      medium: 'w_128,h_128',
      large: 'w_256,h_256'
    };
    
    const transformation = sizeMap[size] || sizeMap.small;
    
    // Thêm transformation vào URL Cloudinary
    // Format: ...cloudinary.com/upload/w_64,h_64,c_fill,q_auto,f_auto/...
    return src.replace(
      '/upload/',
      `/upload/${transformation},c_fill,q_auto:low,f_auto/`
    );
  }

  return src;
};
