import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Announcement } from '../models/announcement.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(2).max(1000),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional().default('normal'),
  section: z.enum(['all', 'cub_bulbul', 'scout_guide', 'rover_ranger']).optional().default('all'),
  linkUrl: z.string().trim().optional(),
  isActive: z.boolean().optional().default(true),
  startsAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date().optional(),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();

export const listActiveAnnouncements = asyncHandler(async (req: Request, res: Response) => {
  const now = new Date();
  const filter: Record<string, unknown> = {
    isActive: true,
    $and: [
      { $or: [{ startsAt: { $exists: false } }, { startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gte: now } }] },
    ],
  };

  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section === 'all' ? 'all' : { $in: [req.query.section, 'all'] };
  }

  const announcements = await Announcement.find(filter).sort({ createdAt: -1 });
  const priorityWeight: Record<string, number> = { urgent: 4, high: 3, normal: 2, low: 1 };
  announcements.sort(
    (a, b) => (priorityWeight[b.priority] ?? 0) - (priorityWeight[a.priority] ?? 0),
  );

  sendResponse(res, 200, 'Active announcements fetched successfully', announcements);
});

export const listAllAnnouncements = asyncHandler(async (_req: Request, res: Response) => {
  const announcements = await Announcement.find()
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name scoutId');

  sendResponse(res, 200, 'Announcements fetched successfully', announcements);
});

export const createAnnouncement = asyncHandler(async (req: Request, res: Response) => {
  const announcement = await Announcement.create({
    ...(req.body as z.infer<typeof createAnnouncementSchema>),
    createdBy: req.user?.userId,
  });

  sendResponse(res, 201, 'Announcement created successfully', announcement);
});

export const updateAnnouncement = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid announcement ID');
  }
  const input = req.body as z.infer<typeof updateAnnouncementSchema>;
  const setFields: Record<string, unknown> = {};
  if (input.title !== undefined) setFields.title = String(input.title);
  if (input.message !== undefined) setFields.message = String(input.message);
  if (input.priority !== undefined) setFields.priority = String(input.priority);
  if (input.section !== undefined) setFields.section = String(input.section);
  if (input.linkUrl !== undefined) setFields.linkUrl = String(input.linkUrl);
  if (input.isActive !== undefined) setFields.isActive = Boolean(input.isActive);
  if (input.startsAt !== undefined) setFields.startsAt = input.startsAt;
  if (input.expiresAt !== undefined) setFields.expiresAt = input.expiresAt;

  const announcement = await Announcement.findByIdAndUpdate(
    id,
    { $set: setFields },
    { returnDocument: 'after', runValidators: true },
  );

  if (!announcement) {
    throw ApiError.notFound('Announcement not found');
  }

  sendResponse(res, 200, 'Announcement updated successfully', announcement);
});

export const deleteAnnouncement = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const announcement = await Announcement.findByIdAndDelete(id);
  if (!announcement) {
    throw ApiError.notFound('Announcement not found');
  }

  sendResponse(res, 200, 'Announcement deleted successfully', null);
});
