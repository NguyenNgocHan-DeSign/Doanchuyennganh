import { useState } from "react";
import { getAvatarUrl } from "../lib/utils";

/**
 * Avatar component với error handling tự động
 * Tự động fallback về default avatar nếu load lỗi
 */
const Avatar = ({ 
  src, 
  alt = "Avatar", 
  className = "", 
  size = "md",
  ...props 
}) => {
  const [imgSrc, setImgSrc] = useState(getAvatarUrl(src));
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    xs: "w-6 h-6",
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-12 h-12",
    xl: "w-16 h-16",
  };

  const handleError = () => {
    if (!hasError) {
      setHasError(true);
      // Fallback về default avatar
      const defaultAvatar = getAvatarUrl('');
      if (imgSrc !== defaultAvatar) {
        setImgSrc(defaultAvatar);
      }
    }
  };

  return (
    <div className={`avatar ${className}`}>
      <div className={`${sizeClasses[size] || sizeClasses.md} rounded-full overflow-hidden bg-base-300 flex-shrink-0`}>
        <img 
          src={imgSrc}
          alt={alt}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={handleError}
          {...props}
        />
      </div>
    </div>
  );
};

export default Avatar;

