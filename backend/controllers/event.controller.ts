import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { uploadBufferToCloudinary } from '../helper/cloudinary.helper';
import { buildPaginationMeta, parsePagination } from '../helper/pagination.helper';
import { Event } from '../models/event.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

const EVENT_SECTIONS = ['all', 'cub_bulbul', 'scout_guide', 'rover_ranger'] as const;
const EVENT_CATEGORIES = [
  'camp',
  'rally',
  'railway_service',
  'training',
  'meeting',
  'community_service',
  'celebration',
] as const;
const EVENT_STATUSES = ['upcoming', 'ongoing', 'completed', 'cancelled'] as const;

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(4000),
  section: z.enum(EVENT_SECTIONS).optional().default('all'),
  category: z.enum(EVENT_CATEGORIES),
  status: z.enum(EVENT_STATUSES).optional().default('upcoming'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
  venue: z.string().trim().min(2).max(200),
  bannerUrl: z.string().trim().url().optional(),
  maxParticipants: z.coerce.number().int().positive().optional(),
  registrationDeadline: z.coerce.date().optional(),
  requiresRailwayConcession: z.coerce.boolean().optional().default(false),
});

export const updateEventSchema = createEventSchema.partial();

export const listEvents = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = {};

  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section === 'all' ? 'all' : { $in: [req.query.section, 'all'] };
  }
  if (typeof req.query.category === 'string' && req.query.category) {
    filter.category = req.query.category;
  }
  if (typeof req.query.status === 'string' && req.query.status) {
    filter.status = req.query.status;
  }
  if (typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)) {
    const [year, month] = req.query.month.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    filter.startDate = { $gte: start, $lt: end };
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeSearch = req.query.search
      .trim()
      .slice(0, 100)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safeSearch, 'i');
    filter.$or = [{ title: regex }, { description: regex }, { venue: regex }];
  }

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ startDate: 1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name scoutId'),
    Event.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Events fetched successfully',
    events,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const getEventById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid event ID');
  }
  const canViewRoster =
    req.user?.role === 'admin' || req.user?.role === 'scouter_leader';

  const query = Event.findById(id).populate('createdBy', 'name scoutId');
  if (canViewRoster) {
    query.populate('registrations.user', 'name scoutId role section');
  } else {
    query.select('-registrations');
  }
  const event = await query;

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  sendResponse(res, 200, 'Event retrieved successfully', event);
});

export const createEvent = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof createEventSchema>;

  let bannerUrl = input.bannerUrl;
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'events', 'image');
    bannerUrl = uploaded.url;
  }

  const event = await Event.create({
    ...input,
    bannerUrl,
    createdBy: req.user?.userId,
  });

  sendResponse(res, 201, 'Event created successfully', event);
});

export const updateEvent = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid event ID');
  }
  const input = req.body as z.infer<typeof updateEventSchema>;
  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = String(input.title);
  if (input.description !== undefined) updates.description = String(input.description);
  if (input.section !== undefined) updates.section = String(input.section);
  if (input.category !== undefined) updates.category = String(input.category);
  if (input.status !== undefined) updates.status = String(input.status);
  if (input.startDate !== undefined) updates.startDate = input.startDate;
  if (input.endDate !== undefined) updates.endDate = input.endDate;
  if (input.venue !== undefined) updates.venue = String(input.venue);
  if (input.bannerUrl !== undefined) updates.bannerUrl = String(input.bannerUrl);
  if (input.maxParticipants !== undefined) updates.maxParticipants = Number(input.maxParticipants);
  if (input.registrationDeadline !== undefined) updates.registrationDeadline = input.registrationDeadline;
  if (input.requiresRailwayConcession !== undefined) {
    updates.requiresRailwayConcession = Boolean(input.requiresRailwayConcession);
  }

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'events', 'image');
    updates.bannerUrl = uploaded.url;
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { $set: updates },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  );

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  sendResponse(res, 200, 'Event updated successfully', event);
});

export const deleteEvent = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const event = await Event.findByIdAndDelete(id);
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  sendResponse(res, 200, 'Event deleted successfully', null);
});

export const registerForEvent = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    throw ApiError.badRequest('Invalid event ID');
  }

  const now = new Date();
  const userObjectId = new mongoose.Types.ObjectId(req.user.userId);
  const updated = await Event.findOneAndUpdate(
    {
      _id: id,
      status: { $nin: ['cancelled', 'completed'] },
      $and: [
        {
          $or: [
            { registrationDeadline: { $exists: false } },
            { registrationDeadline: null },
            { registrationDeadline: { $gte: now } },
          ],
        },
        {
          registrations: {
            $not: {
              $elemMatch: {
                user: userObjectId,
                status: { $ne: 'cancelled' },
              },
            },
          },
        },
        {
          $expr: {
            $or: [
              { $eq: [{ $ifNull: ['$maxParticipants', null] }, null] },
              {
                $lt: [
                  {
                    $size: {
                      $filter: {
                        input: { $ifNull: ['$registrations', []] },
                        as: 'r',
                        cond: { $ne: ['$$r.status', 'cancelled'] },
                      },
                    },
                  },
                  '$maxParticipants',
                ],
              },
            ],
          },
        },
      ],
    },
    {
      $push: {
        registrations: {
          user: userObjectId,
          registeredAt: now,
          status: 'registered',
        },
      },
    },
    { returnDocument: 'after' },
  );

  if (!updated) {
    const existing = await Event.findById(id).select('status registrationDeadline maxParticipants registrations');
    if (!existing) {
      throw ApiError.notFound('Event not found');
    }
    if (existing.status === 'cancelled' || existing.status === 'completed') {
      throw ApiError.badRequest(`Registration is closed for ${existing.status} events`);
    }
    if (existing.registrationDeadline && now > existing.registrationDeadline) {
      throw ApiError.badRequest('Registration deadline has passed');
    }
    const alreadyRegistered = existing.registrations.some(
      (entry) => entry.user.toString() === req.user!.userId && entry.status !== 'cancelled',
    );
    if (alreadyRegistered) {
      throw ApiError.conflict('You are already registered for this event');
    }
    throw ApiError.badRequest('This event has reached maximum participant capacity');
  }

  const registrationCount = updated.registrations.filter((entry) => entry.status !== 'cancelled').length;
  sendResponse(res, 200, 'Registered for event successfully', {
    eventId: updated._id,
    registrationCount,
  });
});

export const unregisterFromEvent = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const id = String(req.params.id);
  const event = await Event.findById(id);
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const index = event.registrations.findIndex(
    (entry) => entry.user.toString() === req.user!.userId,
  );
  if (index === -1) {
    throw ApiError.notFound('You are not registered for this event');
  }

  event.registrations.splice(index, 1);
  await event.save();

  sendResponse(res, 200, 'Event registration cancelled successfully', {
    eventId: event._id,
    registrationCount: event.registrations.filter((entry) => entry.status !== 'cancelled').length,
  });
});
