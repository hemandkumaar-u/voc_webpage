import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { deleteFromCloudinary, uploadBufferToCloudinary } from '../helper/cloudinary.helper';
import { buildPaginationMeta, parsePagination } from '../helper/pagination.helper';
import { Gallery } from '../models/gallery.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

export const createGallerySchema = z.object({
  title: z.string().trim().min(2).max(150),
  caption: z.string().trim().max(500).optional(),
  mediaUrl: z.string().trim().url().optional(),
  mediaType: z.enum(['image', 'video']).optional(),
  section: z.enum(['all', 'cub_bulbul', 'scout_guide', 'rover_ranger']).optional().default('all'),
  category: z
    .enum(['camp', 'rally', 'railway_service', 'training', 'awards', 'heritage', 'general'])
    .optional()
    .default('general'),
  event: z.string().trim().optional(),
  takenAt: z.coerce.date().optional(),
});

export const approveGallerySchema = z.object({
  approved: z.boolean().optional().default(true),
});

export const listApprovedGallery = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = { approved: true };

  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section === 'all' ? 'all' : { $in: [req.query.section, 'all'] };
  }
  if (typeof req.query.category === 'string' && req.query.category) {
    filter.category = req.query.category;
  }
  if (typeof req.query.mediaType === 'string' && req.query.mediaType) {
    filter.mediaType = req.query.mediaType;
  }

  const [items, total] = await Promise.all([
    Gallery.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('uploadedBy', 'name scoutId role')
      .populate('event', 'title startDate'),
    Gallery.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Gallery items fetched successfully',
    items,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const listPendingGallery = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter = { approved: false };

  const [items, total] = await Promise.all([
    Gallery.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('uploadedBy', 'name scoutId role')
      .populate('event', 'title startDate'),
    Gallery.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Pending gallery items fetched successfully',
    items,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const uploadGalleryItem = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const input = req.body as z.infer<typeof createGallerySchema>;
  let mediaUrl = input.mediaUrl;
  let publicId: string | undefined;
  let mediaType: 'image' | 'video' = input.mediaType ?? 'image';

  if (req.file) {
    const isVideo = req.file.mimetype.startsWith('video/');
    mediaType = isVideo ? 'video' : 'image';
    const uploaded = await uploadBufferToCloudinary(
      req.file.buffer,
      'gallery',
      isVideo ? 'video' : 'image',
    );
    mediaUrl = uploaded.url;
    publicId = uploaded.publicId;
  }

  if (!mediaUrl) {
    throw ApiError.badRequest('A media file upload or mediaUrl is required');
  }

  const autoApprove = req.user.role === 'admin' || req.user.role === 'scouter_leader';

  const item = await Gallery.create({
    title: input.title,
    caption: input.caption,
    mediaUrl,
    publicId,
    mediaType,
    section: input.section,
    category: input.category,
    event: input.event || undefined,
    takenAt: input.takenAt,
    uploadedBy: req.user.userId,
    approved: autoApprove,
    approvedBy: autoApprove ? req.user.userId : undefined,
    approvedAt: autoApprove ? new Date() : undefined,
  });

  sendResponse(
    res,
    201,
    autoApprove
      ? 'Gallery item uploaded and published'
      : 'Gallery item uploaded and pending approval',
    item,
  );
});

export const approveGalleryItem = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid gallery item ID');
  }
  const { approved } = (req.body as z.infer<typeof approveGallerySchema>) ?? { approved: true };
  const isApproved = Boolean(approved);

  const item = await Gallery.findByIdAndUpdate(
    id,
    {
      $set: {
        approved: isApproved,
        approvedBy: isApproved ? req.user?.userId : undefined,
        approvedAt: isApproved ? new Date() : undefined,
      },
    },
    { returnDocument: 'after' },
  );

  if (!item) {
    throw ApiError.notFound('Gallery item not found');
  }

  sendResponse(res, 200, approved ? 'Gallery item approved' : 'Gallery approval revoked', item);
});

export const deleteGalleryItem = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const item = await Gallery.findByIdAndDelete(id);
  if (!item) {
    throw ApiError.notFound('Gallery item not found');
  }

  if (item.publicId) {
    await deleteFromCloudinary(item.publicId, item.mediaType);
  }

  sendResponse(res, 200, 'Gallery item deleted successfully', null);
});
