import multer from 'multer';
import { ApiError } from '../utils/apiError.util';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const ALLOWED_DOC_MIME = new Set(['application/pdf']);

const storage = multer.memoryStorage();

const uploader = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (
      ALLOWED_IMAGE_MIME.has(file.mimetype) ||
      ALLOWED_VIDEO_MIME.has(file.mimetype) ||
      ALLOWED_DOC_MIME.has(file.mimetype)
    ) {
      cb(null, true);
      return;
    }
    cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`));
  },
});

export const uploadSingleImage = uploader.single('image');
export const uploadSingleMedia = uploader.single('file');
export const uploadApplicationFiles = uploader.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'dobProof', maxCount: 1 },
]);
