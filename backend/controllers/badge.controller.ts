import { Request, Response } from 'express';
import { z } from 'zod';
import { uploadBufferToCloudinary } from '../helper/cloudinary.helper';
import { buildPaginationMeta, parsePagination } from '../helper/pagination.helper';
import { SECTION_TYPES, SectionType } from '../middleware/role.middleware';
import { BADGE_STAGES, BadgeRequest, HONOR_STAGES } from '../models/badgeRequest.model';
import { User } from '../models/user.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

export const createBadgeRequestSchema = z.object({
  badgeType: z.enum(['advancement', 'proficiency', 'honor']).optional().default('advancement'),
  badgeName: z.string().trim().min(2).max(120),
  stage: z.enum(BADGE_STAGES),
  section: z.enum(SECTION_TYPES).optional(),
  description: z.string().trim().max(1000).optional(),
  evidenceUrl: z.string().trim().url().optional(),
  batchYear: z.coerce.number().int().min(1978).max(2100).optional(),
});

export const reviewBadgeRequestSchema = z.object({
  status: z.enum(['pending', 'approved', 'revision']),
  remarks: z.string().trim().max(500).optional(),
  awardedDate: z.coerce.date().optional(),
  batchYear: z.coerce.number().int().min(1978).max(2100).optional(),
});

export const requestBadge = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const input = req.body as z.infer<typeof createBadgeRequestSchema>;

  let evidenceUrl = input.evidenceUrl;
  if (req.file) {
    const resourceType = req.file.mimetype === 'application/pdf' ? 'raw' : 'image';
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'badges', resourceType);
    evidenceUrl = uploaded.url;
  }

  const section: SectionType =
    input.section ?? req.user.section ?? 'scout_guide';
  const isHonor = HONOR_STAGES.includes(input.stage) || input.badgeType === 'honor';

  const request = await BadgeRequest.create({
    user: req.user.userId,
    badgeType: isHonor ? 'honor' : input.badgeType,
    badgeName: input.badgeName,
    stage: input.stage,
    section,
    description: input.description,
    evidenceUrl,
    isHonor,
    batchYear: input.batchYear,
  });

  sendResponse(res, 201, 'Badge request submitted successfully', request);
});

export const getMyProgress = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const requests = await BadgeRequest.find({ user: req.user.userId })
    .sort({ createdAt: -1 })
    .populate('reviewedBy', 'name scoutId');

  const summary = {
    total: requests.length,
    approved: requests.filter((r) => r.status === 'approved').length,
    pending: requests.filter((r) => r.status === 'pending').length,
    revision: requests.filter((r) => r.status === 'revision').length,
  };

  sendResponse(res, 200, 'Badge progress fetched successfully', {
    summary,
    requests,
  });
});

export const getHonors = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = {
    status: 'approved',
    $or: [{ isHonor: true }, { stage: { $in: HONOR_STAGES } }],
  };

  if (typeof req.query.stage === 'string' && req.query.stage) {
    filter.stage = req.query.stage;
  }
  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section;
  }

  const [honors, total] = await Promise.all([
    BadgeRequest.find(filter)
      .select('badgeName badgeType stage section awardedDate batchYear isHonor user')
      .sort({ batchYear: -1, awardedDate: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name scoutId section unit avatarUrl rank'),
    BadgeRequest.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Hall of Fame honors fetched successfully',
    honors,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const listBadgeRequests = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = {};

  if (typeof req.query.status === 'string' && req.query.status) {
    filter.status = req.query.status;
  }
  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section;
  }
  if (typeof req.query.stage === 'string' && req.query.stage) {
    filter.stage = req.query.stage;
  }

  const [requests, total] = await Promise.all([
    BadgeRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name scoutId section unit email')
      .populate('reviewedBy', 'name scoutId'),
    BadgeRequest.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Badge requests fetched successfully',
    requests,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const reviewBadgeRequest = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const { status, remarks, awardedDate, batchYear } = req.body as z.infer<
    typeof reviewBadgeRequestSchema
  >;

  const request = await BadgeRequest.findById(id);
  if (!request) {
    throw ApiError.notFound('Badge request not found');
  }

  request.status = status;
  if (remarks !== undefined) {
    request.remarks = remarks;
  }
  if (batchYear !== undefined) {
    request.batchYear = batchYear;
  }
  request.reviewedBy = req.user?.userId as unknown as typeof request.reviewedBy;
  request.reviewedAt = new Date();

  if (status === 'approved') {
    request.awardedDate = awardedDate ?? request.awardedDate ?? new Date();
    if (!request.batchYear) {
      request.batchYear = request.awardedDate.getFullYear();
    }
    if (request.badgeType !== 'proficiency') {
      await User.findByIdAndUpdate(request.user, { rank: request.badgeName });
    }
  }

  await request.save();

  sendResponse(res, 200, 'Badge request updated successfully', request);
});
