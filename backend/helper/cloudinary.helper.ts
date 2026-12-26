import { UploadApiResponse } from 'cloudinary';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.config';
import { ApiError } from '../utils/apiError.util';

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  resourceType: string;
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: string,
  resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto',
  privateAsset = false,
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured) {
    throw new ApiError(
      503,
      'Cloudinary storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
    );
  }

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const uploadType = privateAsset ? 'authenticated' : 'upload';
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `voc-scout-group/${folder}`,
        resource_type: resourceType,
        type: uploadType,
      },
      (error, result: UploadApiResponse | undefined) => {
        if (error || !result) {
          reject(new ApiError(502, error?.message || 'Failed to upload media to Cloudinary'));
          return;
        }
        const url = privateAsset
          ? cloudinary.url(result.public_id, {
              resource_type: result.resource_type,
              type: 'authenticated',
              secure: true,
              sign_url: true,
            })
          : result.secure_url;
        resolve({
          url,
          publicId: result.public_id,
          resourceType: result.resource_type,
        });
      },
    );
    stream.end(buffer);
  });
}

export async function deleteFromCloudinary(
  publicId: string,
  resourceType: 'image' | 'video' | 'raw' = 'image',
): Promise<void> {
  if (!isCloudinaryConfigured || !publicId) {
    return;
  }
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}
