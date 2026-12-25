import { Request, Response } from 'express';
import { z } from 'zod';
import { uploadBufferToCloudinary } from '../helper/cloudinary.helper';
import { TEAM_CATEGORIES, TeamCategory, TeamMember } from '../models/teamMember.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

const stringArrayLike = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) {
      return [];
    }
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return val;
}, z.array(z.string().trim().min(1).max(120)));

const categoryArrayLike = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) {
      return [];
    }
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return val;
}, z.array(z.enum(TEAM_CATEGORIES)));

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

const baseTeamMemberSchema = z.object({
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120).optional(),
  roles: stringArrayLike.optional(),
  group: z.enum(['tech_team', 'leadership', 'alumni']),
  category: z.enum(TEAM_CATEGORIES).optional(),
  categories: categoryArrayLike.optional(),
  scoutRankOrBatch: z.string().trim().max(150).optional(),
  photoUrl: optionalUrl,
  contributions: z.string().trim().max(500).optional(),
  githubUrl: optionalGithubUrl,
  linkedinUrl: optionalLinkedinUrl,
  behanceUrl: optionalUrl,
  order: z.coerce.number().int().optional().default(0),
  isActive: z.coerce.boolean().optional().default(true),
});

export const createTeamMemberSchema = baseTeamMemberSchema.refine(
  (data) => Boolean((data.role && data.role.trim()) || (data.roles && data.roles.length > 0)),
  { message: 'At least one role is required', path: ['roles'] },
);

export const updateTeamMemberSchema = baseTeamMemberSchema.partial();

function uniqueStrings(items: string[]): string[] {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

function normalizeTeamFields(
  input: z.infer<typeof updateTeamMemberSchema>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = { ...input };

  if (input.role !== undefined || input.roles !== undefined) {
    const mergedRoles = uniqueStrings([
      ...(input.roles ?? []),
      ...(input.role ? [input.role] : []),
    ]);
    if (mergedRoles.length > 0) {
      payload.roles = mergedRoles;
      payload.role = mergedRoles[0];
    }
  }

  if (input.category !== undefined || input.categories !== undefined) {
    const mergedCategories = uniqueStrings([
      ...(input.categories ?? []),
      ...(input.category ? [input.category] : []),
    ]) as TeamCategory[];
    payload.categories = mergedCategories;
    payload.category = mergedCategories[0];
  }

  return payload;
}

export const listTeamMembers = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = { isActive: true };
  if (typeof req.query.group === 'string' && req.query.group) {
    filter.group = req.query.group;
  }
  if (typeof req.query.category === 'string' && req.query.category) {
    filter.$or = [{ categories: req.query.category }, { category: req.query.category }];
  }

  const members = await TeamMember.find(filter).sort({ order: 1, name: 1 });
  sendResponse(res, 200, 'Team members fetched successfully', members);
});

export const createTeamMember = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof createTeamMemberSchema>;
  const data = normalizeTeamFields(input);

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'team', 'image');
    data.photoUrl = uploaded.url;
  }

  const member = await TeamMember.create(data);
  sendResponse(res, 201, 'Team member added successfully', member);
});

export const updateTeamMember = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const input = req.body as z.infer<typeof updateTeamMemberSchema>;
  const updates = normalizeTeamFields(input);

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'team', 'image');
    updates.photoUrl = uploaded.url;
  }

  const updateOp: Record<string, unknown> = { $set: updates };
  if (Array.isArray(updates.categories) && updates.categories.length === 0) {
    delete updates.category;
    updateOp.$unset = { category: 1 };
  }

  const member = await TeamMember.findByIdAndUpdate(id, updateOp, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!member) {
    throw ApiError.notFound('Team member not found');
  }

  sendResponse(res, 200, 'Team member updated successfully', member);
});

export const deleteTeamMember = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const member = await TeamMember.findByIdAndDelete(id);
  if (!member) {
    throw ApiError.notFound('Team member not found');
  }

  sendResponse(res, 200, 'Team member deleted successfully', null);
});
