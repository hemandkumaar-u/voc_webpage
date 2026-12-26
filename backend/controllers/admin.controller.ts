import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { buildPaginationMeta, parsePagination } from '../helper/pagination.helper';
import { normalizeRole, normalizeUnit } from '../middleware/role.middleware';
import { Application } from '../models/application.model';
import { BadgeRequest } from '../models/badgeRequest.model';
import { Event } from '../models/event.model';
import { Gallery } from '../models/gallery.model';
import { User } from '../models/user.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const updateUserRoleSchema = z.object({
  role: z.string().trim().min(1),
});

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const now = new Date();

  const [
    sectionBreakdownRaw,
    totalActiveScouts,
    upcomingEventsCount,
    pendingBadgeApprovals,
    pendingGalleryUploads,
    pendingApplications,
  ] = await Promise.all([
    User.aggregate([
      {
        $match: {
          isActive: true,
          role: { $in: ['cub_bulbul', 'scout_guide', 'rover_ranger'] },
        },
      },
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]),
    User.countDocuments({
      isActive: true,
      role: { $in: ['cub_bulbul', 'scout_guide', 'rover_ranger'] },
    }),
    Event.countDocuments({
      status: 'upcoming',
      startDate: { $gte: now },
    }),
    BadgeRequest.countDocuments({ status: 'pending' }),
    Gallery.countDocuments({ approved: false }),
    Application.countDocuments({ status: 'pending' }),
  ]);

  const scoutsBySection: Record<string, number> = {
    cub_bulbul: 0,
    scout_guide: 0,
    rover_ranger: 0,
  };
  for (const row of sectionBreakdownRaw as Array<{ _id: string; count: number }>) {
    scoutsBySection[row._id] = row.count;
  }

  sendResponse(res, 200, 'Admin dashboard KPIs fetched successfully', {
    totalActiveScouts,
    scoutsBySection,
    upcomingEventsCount,
    pendingBadgeApprovals,
    pendingGalleryUploads,
    pendingApplications,
  });
});

export const getRoster = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>, 20);
  const filter: Record<string, unknown> = {};

  if (typeof req.query.role === 'string' && req.query.role) {
    const normalized = normalizeRole(req.query.role);
    filter.role = normalized ?? req.query.role;
  }
  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section;
  }
  if (typeof req.query.isActive === 'string') {
    filter.isActive = req.query.isActive === 'true';
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeSearch = req.query.search
      .trim()
      .slice(0, 100)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safeSearch, 'i');
    filter.$or = [{ name: regex }, { email: regex }, { scoutId: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('patrol', 'name section'),
    User.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Member roster fetched successfully',
    users,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const updateUserStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid user ID');
  }
  const { isActive } = req.body as z.infer<typeof updateUserStatusSchema>;

  if (req.user?.userId === id && !isActive) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: { isActive: Boolean(isActive) } },
    { returnDocument: 'after' },
  );

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  sendResponse(res, 200, 'User status updated successfully', user);
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user || req.user.role !== 'admin') {
    throw ApiError.forbidden('Only administrators can change user roles');
  }
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid user ID');
  }
  if (req.user.userId === id) {
    throw ApiError.badRequest('You cannot change your own role');
  }
  const { role } = req.body as z.infer<typeof updateUserRoleSchema>;

  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) {
    throw ApiError.badRequest(`Invalid role: ${role}`);
  }

  const updates: Record<string, unknown> = {
    role: normalizedRole,
    unit: normalizeUnit(role),
  };

  if (
    normalizedRole === 'cub_bulbul' ||
    normalizedRole === 'scout_guide' ||
    normalizedRole === 'rover_ranger'
  ) {
    updates.section = normalizedRole;
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: updates },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  );

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  sendResponse(res, 200, 'User role updated successfully', user);
});
