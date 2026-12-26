import multer from 'multer';
import { ApiError } from '../utils/apiError.util';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const ALLOWED_DOC_MIME = new Set(['application/pdf']);

const storage = multer.memoryStorage();

const imageUploader = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 30,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(ApiError.badRequest(`Unsupported image type: ${file.mimetype}`));
  },
});

const mediaUploader = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 1,
    fields: 20,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype) || ALLOWED_VIDEO_MIME.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(ApiError.badRequest(`Unsupported media type: ${file.mimetype}`));
  },
});

const applicationUploader = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 2,
    fields: 30,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype) || ALLOWED_DOC_MIME.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(ApiError.badRequest(`Unsupported document type: ${file.mimetype}`));
  },
});

export const uploadSingleImage = imageUploader.single('image');
export const uploadSingleMedia = mediaUploader.single('file');
export const uploadApplicationFiles = applicationUploader.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'dobProof', maxCount: 1 },
]);
