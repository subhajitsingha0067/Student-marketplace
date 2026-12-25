import multer from "multer";
import { ApiError } from "../utils/api-error.js";

// Store files in memory as Buffers (never writes temporary files to your disk)
const storage = multer.memoryStorage(); //This tells Multer to store the uploaded file temporarily in your server's RAM instead of saving it to your disk.

// File filter: accept only common image formats
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);    // accept the file 
  } else {  
    cb(new ApiError(400, "Only JPEG, PNG, and WebP images are allowed"), false);
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB maximum file size per image
  },
  fileFilter,
});
