import { v2 as cloudinary } from "cloudinary";
import { ApiError } from "./api-error.js";

// Cloudinary Configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});




export const uploadToCloudinary = ( buffer, productId ) => {
  return new Promise((resolve, reject) => {
    if (!buffer) {
      return reject(new ApiError(400, "No file buffer provided for upload"));
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder:`campus_store/products/${productId}`,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(
            new ApiError(500, `Cloudinary upload failed: ${error.message}`)
          );
        }
        
        resolve({
          imageUrl: result.secure_url,
          cloudinaryPublicId: result.public_id,
        });
      }
    );

    // Write the buffer to the stream and finish
    uploadStream.end(buffer);
  });
};



export const deleteFromCloudinary = async (cloudinaryPublicId) => {
  try {
    if (!cloudinaryPublicId) return null;
    const response = await cloudinary.uploader.destroy(cloudinaryPublicId);
    return response;
  } catch (error) {
    console.error("Cloudinary file deletion failed:", error);
    throw new ApiError(500, `Cloudinary deletion failed: ${error.message}`);
  }
};
