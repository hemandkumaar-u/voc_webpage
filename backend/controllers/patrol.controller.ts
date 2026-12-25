import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { SECTION_TYPES } from '../middleware/role.middleware';
import { Patrol } from '../models/patrol.model';
import { SiteContent } from '../models/siteContent.model';
import { User } from '../models/user.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

const optionalObjectId = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid user ID').nullable().optional());

const optionalUrl = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? undefined : trimmed;
  }
  return val;
}, z.string().trim().url().optional());

export const createPatrolSchema = z.object({
  name: z.string().trim().min(2).max(100),
  section: z.enum(SECTION_TYPES).optional().default('scout_guide'),
  motto: z.string().trim().max(200).optional(),
  emblemUrl: optionalUrl,
  leaderName: z.string().trim().max(120).optional(),
  leader: optionalObjectId,
  secondLeaderName: z.string().trim().max(120).optional(),
  secondLeader: optionalObjectId,
  troopLeaderName: z.string().trim().max(120).optional(),
  troopLeader: optionalObjectId,
  assistantTroopLeaderName: z.string().trim().max(120).optional(),
  assistantTroopLeader: optionalObjectId,
  members: z.array(z.string().trim().refine((v) => mongoose.isValidObjectId(v), 'Invalid member ID')).optional(),
  points: z.coerce.number().min(0).optional().default(0),
  weeklyDuties: z.array(z.string().trim()).optional().default([]),
  attendancePercent: z.coerce.number().min(0).max(100).optional().default(0),
  badgeCount: z.coerce.number().int().min(0).optional().default(0),
});

export const updatePatrolSchema = createPatrolSchema.partial();

export const troopLeadershipSchema = z.object({
  troopLeaderId: optionalObjectId,
  troopLeaderName: z.string().trim().max(120).optional(),
  assistantTroopLeaderId: optionalObjectId,
  assistantTroopLeaderName: z.string().trim().max(120).optional(),
});

const TROOP_LEADERSHIP_KEY = 'troop_leadership';

async function resolveUserName(
  userId?: string | null,
): Promise<{ id?: string; name?: string; scoutId?: string }> {
  if (!userId) {
    return {};
  }
  if (!mongoose.isValidObjectId(userId)) {
    throw ApiError.badRequest('Invalid user ID');
  }
  const user = await User.findOne({ _id: { $eq: String(userId) } }).select('name scoutId role');
  if (!user) {
    throw ApiError.badRequest(`Referenced user not found: ${userId}`);
  }
  if (user.role !== 'scout_guide') {
    throw ApiError.badRequest(
      `${user.name} (${user.role}) cannot be assigned. Only Scout & Guide members are allowed in patrols.`,
    );
  }
  return { id: user._id.toString(), name: user.name, scoutId: user.scoutId };
}

async function assertAllScoutMembers(memberIds: string[]): Promise<void> {
  if (memberIds.length === 0) {
    return;
  }
  const uniqueIds = [...new Set(memberIds)];
  const users = await User.find({ _id: { $in: uniqueIds } }).select('name role');
  if (users.length !== uniqueIds.length) {
    throw ApiError.badRequest('One or more selected patrol members were not found');
  }
  const nonScout = users.find((u) => u.role !== 'scout_guide');
  if (nonScout) {
    throw ApiError.badRequest(
      `${nonScout.name} (${nonScout.role}) cannot be added. Only Scout & Guide members are allowed in patrols.`,
    );
  }
}

function populatePatrolQuery<T>(query: T): T {
  const q = query as unknown as {
    populate: (path: string, select: string) => unknown;
  };
  q.populate('leader', 'name scoutId rank section');
  q.populate('secondLeader', 'name scoutId rank section');
  q.populate('troopLeader', 'name scoutId rank section');
  q.populate('assistantTroopLeader', 'name scoutId rank section');
  q.populate('members', 'name scoutId rank section');
  return query;
}

export const getTroopLeadership = asyncHandler(async (_req: Request, res: Response) => {
  const doc = await SiteContent.findOne({ pageKey: TROOP_LEADERSHIP_KEY });
  const texts = doc ? Object.fromEntries(doc.texts.entries()) : {};

  sendResponse(res, 200, 'Troop leadership fetched successfully', {
    troopLeaderId: texts.troopLeaderId || null,
    troopLeaderName: texts.troopLeaderName || '',
    troopLeaderScoutId: texts.troopLeaderScoutId || '',
    assistantTroopLeaderId: texts.assistantTroopLeaderId || null,
    assistantTroopLeaderName: texts.assistantTroopLeaderName || '',
    assistantTroopLeaderScoutId: texts.assistantTroopLeaderScoutId || '',
  });
});

export const updateTroopLeadership = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof troopLeadershipSchema>;

  const tl = await resolveUserName(input.troopLeaderId);
  const atl = await resolveUserName(input.assistantTroopLeaderId);

  const texts: Record<string, string> = {
    troopLeaderId: tl.id || '',
    troopLeaderName: tl.name || input.troopLeaderName || '',
    troopLeaderScoutId: tl.scoutId || '',
    assistantTroopLeaderId: atl.id || '',
    assistantTroopLeaderName: atl.name || input.assistantTroopLeaderName || '',
    assistantTroopLeaderScoutId: atl.scoutId || '',
  };

  await SiteContent.findOneAndUpdate(
    { pageKey: TROOP_LEADERSHIP_KEY },
    { $set: { texts, updatedBy: req.user?.userId } },
    { upsert: true, returnDocument: 'after' },
  );

  sendResponse(res, 200, 'Troop leadership updated successfully', {
    troopLeaderId: texts.troopLeaderId || null,
    troopLeaderName: texts.troopLeaderName,
    troopLeaderScoutId: texts.troopLeaderScoutId,
    assistantTroopLeaderId: texts.assistantTroopLeaderId || null,
    assistantTroopLeaderName: texts.assistantTroopLeaderName,
    assistantTroopLeaderScoutId: texts.assistantTroopLeaderScoutId,
  });
});

export const listPatrols = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section;
  }

  const query = Patrol.find(filter).sort({ points: -1, attendancePercent: -1, badgeCount: -1 });
  populatePatrolQuery(query);
  const patrols = await query;

  const standings = patrols.map((patrol, index) => ({
    rank: index + 1,
    ...patrol.toObject(),
  }));

  sendResponse(res, 200, 'Patrol standings fetched successfully', standings);
});

export const getPatrolById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const query = Patrol.findById(id);
  populatePatrolQuery(query);
  const patrol = await query;

  if (!patrol) {
    throw ApiError.notFound('Patrol not found');
  }

  sendResponse(res, 200, 'Patrol retrieved successfully', patrol);
});

export const createPatrol = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof createPatrolSchema>;
  const existing = await Patrol.findOne({ name: { $eq: String(input.name) } });
  if (existing) {
    throw ApiError.conflict(`Patrol "${input.name}" already exists`);
  }

  const [leaderInfo, secondInfo, tlInfo, atlInfo] = await Promise.all([
    resolveUserName(input.leader),
    resolveUserName(input.secondLeader),
    resolveUserName(input.troopLeader),
    resolveUserName(input.assistantTroopLeader),
  ]);

  const memberIds = new Set<string>(input.members ?? []);
  if (leaderInfo.id) {
    memberIds.add(leaderInfo.id);
  }
  if (secondInfo.id) {
    memberIds.add(secondInfo.id);
  }
  await assertAllScoutMembers([...memberIds]);

  const patrol = await Patrol.create({
    name: input.name,
    section: input.section,
    motto: input.motto,
    emblemUrl: input.emblemUrl,
    leader: leaderInfo.id,
    leaderName: leaderInfo.name ?? input.leaderName,
    secondLeader: secondInfo.id,
    secondLeaderName: secondInfo.name ?? input.secondLeaderName,
    troopLeader: tlInfo.id,
    troopLeaderName: tlInfo.name ?? input.troopLeaderName,
    assistantTroopLeader: atlInfo.id,
    assistantTroopLeaderName: atlInfo.name ?? input.assistantTroopLeaderName,
    members: [...memberIds],
    points: input.points,
    weeklyDuties: input.weeklyDuties,
    attendancePercent: input.attendancePercent,
    badgeCount: input.badgeCount,
  });

  if (memberIds.size > 0) {
    await User.updateMany({ _id: { $in: [...memberIds] } }, { $set: { patrol: patrol._id } });
  }

  const popQuery = Patrol.findById(patrol._id);
  populatePatrolQuery(popQuery);
  const populated = await popQuery;

  sendResponse(res, 201, 'Patrol created successfully', populated ?? patrol);
});

export const updatePatrol = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const input = req.body as z.infer<typeof updatePatrolSchema>;
  const current = await Patrol.findById(id);
  if (!current) {
    throw ApiError.notFound('Patrol not found');
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (input.name !== undefined) setFields.name = input.name;
  if (input.section !== undefined) setFields.section = input.section;
  if (input.motto !== undefined) setFields.motto = input.motto;
  if (input.emblemUrl !== undefined) setFields.emblemUrl = input.emblemUrl;
  if (input.points !== undefined) setFields.points = input.points;
  if (input.weeklyDuties !== undefined) setFields.weeklyDuties = input.weeklyDuties;
  if (input.attendancePercent !== undefined) setFields.attendancePercent = input.attendancePercent;
  if (input.badgeCount !== undefined) setFields.badgeCount = input.badgeCount;

  if (input.leader !== undefined) {
    if (input.leader === null) {
      unsetFields.leader = 1;
      setFields.leaderName = input.leaderName ?? '';
    } else {
      const info = await resolveUserName(input.leader);
      setFields.leader = info.id;
      setFields.leaderName = info.name;
    }
  } else if (input.leaderName !== undefined) {
    setFields.leaderName = input.leaderName;
  }

  if (input.secondLeader !== undefined) {
    if (input.secondLeader === null) {
      unsetFields.secondLeader = 1;
      setFields.secondLeaderName = input.secondLeaderName ?? '';
    } else {
      const info = await resolveUserName(input.secondLeader);
      setFields.secondLeader = info.id;
      setFields.secondLeaderName = info.name;
    }
  } else if (input.secondLeaderName !== undefined) {
    setFields.secondLeaderName = input.secondLeaderName;
  }

  if (input.troopLeader !== undefined) {
    if (input.troopLeader === null) {
      unsetFields.troopLeader = 1;
      setFields.troopLeaderName = input.troopLeaderName ?? '';
    } else {
      const info = await resolveUserName(input.troopLeader);
      setFields.troopLeader = info.id;
      setFields.troopLeaderName = info.name;
    }
  } else if (input.troopLeaderName !== undefined) {
    setFields.troopLeaderName = input.troopLeaderName;
  }

  if (input.assistantTroopLeader !== undefined) {
    if (input.assistantTroopLeader === null) {
      unsetFields.assistantTroopLeader = 1;
      setFields.assistantTroopLeaderName = input.assistantTroopLeaderName ?? '';
    } else {
      const info = await resolveUserName(input.assistantTroopLeader);
      setFields.assistantTroopLeader = info.id;
      setFields.assistantTroopLeaderName = info.name;
    }
  } else if (input.assistantTroopLeaderName !== undefined) {
    setFields.assistantTroopLeaderName = input.assistantTroopLeaderName;
  }

  const prevMemberIds = current.members.map((m) => m.toString());
  let nextMemberIds = prevMemberIds;

  if (input.members !== undefined) {
    const memberSet = new Set<string>(input.members);
    const activeLeader = input.leader === undefined ? current.leader?.toString() : input.leader;
    const activeSecond =
      input.secondLeader === undefined ? current.secondLeader?.toString() : input.secondLeader;
    if (activeLeader) memberSet.add(activeLeader);
    if (activeSecond) memberSet.add(activeSecond);
    nextMemberIds = [...memberSet];
    await assertAllScoutMembers(nextMemberIds);
    setFields.members = nextMemberIds;
  }

  const updateOp: Record<string, unknown> = { $set: setFields };
  if (Object.keys(unsetFields).length > 0) {
    updateOp.$unset = unsetFields;
  }

  const patrol = await Patrol.findByIdAndUpdate(id, updateOp, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (input.members !== undefined) {
    const removed = prevMemberIds.filter((mid) => !nextMemberIds.includes(mid));
    if (removed.length > 0) {
      await User.updateMany(
        { _id: { $in: removed }, patrol: current._id },
        { $unset: { patrol: 1 } },
      );
    }
    if (nextMemberIds.length > 0) {
      await User.updateMany({ _id: { $in: nextMemberIds } }, { $set: { patrol: current._id } });
    }
  }

  const popQuery = Patrol.findById(patrol?._id ?? id);
  populatePatrolQuery(popQuery);
  const populated = await popQuery;

  sendResponse(res, 200, 'Patrol updated successfully', populated ?? patrol);
});

export const deletePatrol = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const patrol = await Patrol.findByIdAndDelete(id);
  if (!patrol) {
    throw ApiError.notFound('Patrol not found');
  }

  await User.updateMany({ patrol: patrol._id }, { $unset: { patrol: 1 } });

  sendResponse(res, 200, 'Patrol deleted successfully', null);
});
