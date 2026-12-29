import { Request, Response } from 'express';
import { z } from 'zod';
import { uploadBufferToCloudinary } from '../helper/cloudinary.helper';
import { SiteContent } from '../models/siteContent.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

export const upsertContentSchema = z.object({
  texts: z.record(z.string(), z.string()).optional().default({}),
  images: z.record(z.string(), z.string()).optional().default({}),
});

function mapToObject(map?: Map<string, string>): Record<string, string> {
  if (!map) {
    return {};
  }
  return Object.fromEntries(map.entries());
}

export const getAllContent = asyncHandler(async (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400');
  const docs = await SiteContent.find().sort({ pageKey: 1 });
  const payload: Record<string, { texts: Record<string, string>; images: Record<string, string>; updatedAt?: Date }> = {};

  for (const doc of docs) {
    payload[doc.pageKey] = {
      texts: mapToObject(doc.texts),
      images: mapToObject(doc.images),
      updatedAt: doc.updatedAt,
    };
  }

  sendResponse(res, 200, 'Site content retrieved successfully', payload);
});

export const getPageContent = asyncHandler(async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400');
  const pageKey = String(req.params.pageKey).trim().toLowerCase();
  const doc = await SiteContent.findOne({ pageKey });

  sendResponse(res, 200, 'Page content retrieved successfully', {
    pageKey,
    texts: doc ? mapToObject(doc.texts) : {},
    images: doc ? mapToObject(doc.images) : {},
    updatedAt: doc?.updatedAt,
  });
});

export const upsertPageContent = asyncHandler(async (req: Request, res: Response) => {
  const pageKey = String(req.params.pageKey).trim().toLowerCase();
  if (!/^[a-z0-9_-]{2,50}$/.test(pageKey)) {
    throw ApiError.badRequest('Invalid pageKey format');
  }

  const { texts, images } = req.body as z.infer<typeof upsertContentSchema>;

  const doc = await SiteContent.findOneAndUpdate(
    { pageKey },
    {
      $set: {
        texts,
        images,
        updatedBy: req.user?.userId,
      },
    },
    { returnDocument: 'after', upsert: true, runValidators: true },
  );

  sendResponse(res, 200, 'Site content saved and published', {
    pageKey: doc.pageKey,
    texts: mapToObject(doc.texts),
    images: mapToObject(doc.images),
    updatedAt: doc.updatedAt,
  });
});

export const uploadContentImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('An image file is required');
  }

  const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'cms', 'image');
  sendResponse(res, 201, 'CMS image uploaded successfully', {
    imageUrl: uploaded.url,
    publicId: uploaded.publicId,
  });
});
