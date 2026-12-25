import { Request, Response } from 'express';
import { z } from 'zod';
import { generateDevApplicationId } from '../helper/idGenerator.helper';
import { buildPaginationMeta, parsePagination } from '../helper/pagination.helper';
import { DevApplication } from '../models/devApplication.model';
import { TEAM_CATEGORIES, TeamCategory, TeamMember } from '../models/teamMember.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

const CATEGORY_DEFAULT_ROLE: Record<TeamCategory, string> = {
  ui_ux: 'UI/UX Designer',
  frontend: 'Frontend Developer',
  backend_devops: 'Backend & DevOps Engineer',
  mentor: 'Technical Mentor',
};

const optionalUrl = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? undefined : trimmed;
  }
  return val;
}, z.string().trim().url().optional());

const optionalGithubUrl = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) {
      return undefined;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    if (trimmed.startsWith('github.com/')) {
      return `https://${trimmed}`;
    }
    return `https://github.com/${trimmed.replace(/^@/, '')}`;
  }
  return val;
}, z.string().trim().url().optional());

const optionalLinkedinUrl = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) {
      return undefined;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    if (trimmed.startsWith('linkedin.com/') || trimmed.startsWith('www.linkedin.com/')) {
      return `https://${trimmed}`;
    }
    return `https://www.linkedin.com/in/${trimmed.replace(/^@/, '')}`;
  }
  return val;
}, z.string().trim().url().optional());

const skillsArrayLike = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return val;
}, z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]));

export const submitDevApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(7).max(20),
  scoutStatus: z.enum(['current_member', 'alumni', 'volunteer']).optional().default('current_member'),
  scoutIdOrBatch: z.string().trim().max(120).optional(),
  categories: z.array(z.enum(TEAM_CATEGORIES)).min(1, 'Select at least one track'),
  skills: skillsArrayLike,
  githubUrl: optionalGithubUrl,
  linkedinUrl: optionalLinkedinUrl,
  portfolioUrl: optionalUrl,
  availability: z.string().trim().max(80).optional(),
  motivation: z.string().trim().min(10, 'Tell us briefly why you want to join').max(1500),
  experience: z.string().trim().max(1500).optional(),
});

export const updateDevApplicationStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
  reviewRemarks: z.string().trim().max(500).optional(),
  addToTeam: z.boolean().optional().default(false),
});

export const submitDevApplication = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof submitDevApplicationSchema>;
  const applicationId = await generateDevApplicationId();

  const application = await DevApplication.create({
    applicationId,
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    scoutStatus: input.scoutStatus,
    scoutIdOrBatch: input.scoutIdOrBatch || undefined,
    categories: [...new Set(input.categories)],
    skills: [...new Set(input.skills)],
    githubUrl: input.githubUrl,
    linkedinUrl: input.linkedinUrl,
    portfolioUrl: input.portfolioUrl,
    availability: input.availability || undefined,
    motivation: input.motivation,
    experience: input.experience || undefined,
  });

  sendResponse(res, 201, 'Dev team application submitted successfully', application);
});

export const listDevApplications = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = {};
  if (typeof req.query.status === 'string' && ['pending', 'approved', 'rejected'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [items, total] = await Promise.all([
    DevApplication.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    DevApplication.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Dev team applications fetched successfully',
    items,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const updateDevApplicationStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const { status, reviewRemarks, addToTeam } = req.body as z.infer<
    typeof updateDevApplicationStatusSchema
  >;

  const application = await DevApplication.findById(id);
  if (!application) {
    throw ApiError.notFound('Dev team application not found');
  }

  application.status = status;
  if (reviewRemarks !== undefined) {
    application.reviewRemarks = reviewRemarks;
  }
  application.reviewedBy = req.user?.userId as unknown as typeof application.reviewedBy;
  application.reviewedAt = new Date();

  let provisionedMember = null;
  if (status === 'approved' && addToTeam && !application.provisionedTeamMember) {
    const roles = application.categories.map((cat) => CATEGORY_DEFAULT_ROLE[cat]);
    const group = application.scoutStatus === 'alumni' ? 'alumni' : 'tech_team';
    provisionedMember = await TeamMember.create({
      name: application.fullName,
      role: roles[0] || 'Contributor',
      roles,
      group,
      category: application.categories[0],
      categories: application.categories,
      scoutRankOrBatch: application.scoutIdOrBatch,
      contributions:
        application.skills.length > 0
          ? `Skills: ${application.skills.join(', ')}`
          : application.motivation.slice(0, 180),
      githubUrl: application.githubUrl,
      linkedinUrl: application.linkedinUrl,
      behanceUrl: application.portfolioUrl,
      order: 99,
      isActive: true,
    });
    application.provisionedTeamMember = provisionedMember._id;
  }

  await application.save();

  sendResponse(res, 200, 'Dev team application updated successfully', {
    application,
    provisionedMember,
  });
});

export const deleteDevApplication = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const deleted = await DevApplication.findByIdAndDelete(id);
  if (!deleted) {
    throw ApiError.notFound('Dev team application not found');
  }
  sendResponse(res, 200, 'Dev team application deleted successfully', null);
});
