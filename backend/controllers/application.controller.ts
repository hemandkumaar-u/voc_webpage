import crypto from 'crypto';
import { Request, Response } from 'express';
import { z } from 'zod';
import { uploadBufferToCloudinary } from '../helper/cloudinary.helper';
import { generateApplicationId, generateScoutId } from '../helper/idGenerator.helper';
import { buildPaginationMeta, parsePagination } from '../helper/pagination.helper';
import { normalizeUnit, SECTION_TYPES, SectionType, UserRole } from '../middleware/role.middleware';
import { Application } from '../models/application.model';
import { User } from '../models/user.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

const booleanLike = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val.toLowerCase() === 'true' || val === '1';
  }
  return val;
}, z.boolean());

export const createApplicationSchema = z.object({
  applicantType: z.enum(['scout_member', 'adult_volunteer']).optional(),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().min(7).max(20),
  dob: z.coerce.date(),
  gender: z.enum(['male', 'female', 'other']),
  section: z.enum(SECTION_TYPES).optional(),
  unit: z.string().trim().optional(),
  isRailwayWard: booleanLike.optional().default(false),
  employeeId: z.string().trim().max(50).optional(),
  department: z.string().trim().max(100).optional(),
  schoolOrCollege: z.string().trim().max(150).optional(),
  address: z.string().trim().min(5).max(300),
  guardianName: z.string().trim().min(2).max(120),
  guardianPhone: z.string().trim().min(7).max(20),
  guardianRelation: z.string().trim().max(60).optional(),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
  reviewRemarks: z.string().trim().max(500).optional(),
  provisionUser: z.boolean().optional().default(false),
  initialPassword: z.string().min(6).max(128).optional(),
});

function assignSectionFromDob(dob: Date): SectionType {
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }

  if (age <= 10) {
    return 'cub_bulbul';
  }
  if (age <= 17) {
    return 'scout_guide';
  }
  return 'rover_ranger';
}

export const submitApplication = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof createApplicationSchema>;

  if (input.isRailwayWard && !input.employeeId) {
    throw ApiError.badRequest('Employee ID is required for ICF/Southern Railway wards');
  }

  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  let photoUrl: string | undefined;
  let dobProofUrl: string | undefined;

  if (files?.photo?.[0] && files.photo[0].buffer.length > 0) {
    const uploaded = await uploadBufferToCloudinary(files.photo[0].buffer, 'applications/photos', 'image');
    photoUrl = uploaded.url;
  }

  if (files?.dobProof?.[0] && files.dobProof[0].buffer.length > 0) {
    const mime = files.dobProof[0].mimetype;
    const resourceType = mime === 'application/pdf' ? 'raw' : 'image';
    const uploaded = await uploadBufferToCloudinary(
      files.dobProof[0].buffer,
      'applications/dob-proofs',
      resourceType,
      true,
    );
    dobProofUrl = uploaded.url;
  }

  const applicationId = await generateApplicationId();
  const section = input.section ?? assignSectionFromDob(input.dob);
  const unit = normalizeUnit(input.unit);

  const application = await Application.create({
    applicationId,
    applicantType: input.applicantType ?? 'scout_member',
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    dob: input.dob,
    gender: input.gender,
    section,
    unit,
    isRailwayWard: Boolean(input.isRailwayWard),
    employeeId: input.employeeId,
    department: input.department,
    schoolOrCollege: input.schoolOrCollege,
    address: input.address,
    guardianName: input.guardianName,
    guardianPhone: input.guardianPhone,
    guardianRelation: input.guardianRelation,
    photoUrl,
    dobProofUrl,
  });

  sendResponse(res, 201, 'Membership application submitted successfully', application);
});

export const listApplications = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = {};

  if (typeof req.query.status === 'string' && req.query.status) {
    filter.status = req.query.status;
  }
  if (typeof req.query.section === 'string' && req.query.section) {
    filter.section = req.query.section;
  }
  if (typeof req.query.applicantType === 'string' && req.query.applicantType) {
    filter.applicantType = req.query.applicantType;
  }
  if (typeof req.query.isRailwayWard === 'string') {
    filter.isRailwayWard = req.query.isRailwayWard === 'true';
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeSearch = req.query.search
      .trim()
      .slice(0, 100)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safeSearch, 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { applicationId: regex }, { employeeId: regex }];
  }

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reviewedBy', 'name scoutId email')
      .populate('provisionedUser', 'name scoutId email role'),
    Application.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Applications fetched successfully',
    applications,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const getApplicationById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const application = await Application.findById(id)
    .populate('reviewedBy', 'name scoutId email')
    .populate('provisionedUser', 'name scoutId email role');

  if (!application) {
    throw ApiError.notFound('Application not found');
  }

  sendResponse(res, 200, 'Application retrieved successfully', application);
});

export const updateApplicationStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const { status, reviewRemarks, provisionUser, initialPassword } = req.body as z.infer<
    typeof updateApplicationStatusSchema
  >;

  const application = await Application.findById(id);
  if (!application) {
    throw ApiError.notFound('Application not found');
  }

  application.status = status;
  if (reviewRemarks !== undefined) {
    application.reviewRemarks = reviewRemarks;
  }
  application.reviewedBy = req.user?.userId as unknown as typeof application.reviewedBy;
  application.reviewedAt = new Date();

  let generatedCredentials: { scoutId: string; email: string; tempPassword?: string } | undefined;

  if (status === 'approved' && provisionUser && !application.provisionedUser) {
    const existingUser = await User.findOne({ email: application.email });
    if (existingUser) {
      application.provisionedUser = existingUser._id;
      application.provisionedScoutId = existingUser.scoutId;
    } else {
      const role: UserRole =
        application.applicantType === 'adult_volunteer' ? 'scouter_leader' : application.section;
      const scoutId = await generateScoutId(role);
      const tempPassword = initialPassword ?? crypto.randomBytes(6).toString('base64url');

      const user = await User.create({
        scoutId,
        name: application.fullName,
        email: application.email,
        password: tempPassword,
        role,
        unit: application.unit,
        section: application.section,
        phone: application.phone,
        dob: application.dob,
        gender: application.gender,
        avatarUrl: application.photoUrl,
        isRailwayWard: application.isRailwayWard,
        employeeId: application.employeeId,
        department: application.department,
        guardianName: application.guardianName,
        guardianPhone: application.guardianPhone,
        address: application.address,
      });

      application.provisionedUser = user._id;
      application.provisionedScoutId = user.scoutId;
      generatedCredentials = {
        scoutId: user.scoutId,
        email: user.email,
        tempPassword: initialPassword ? undefined : tempPassword,
      };
    }
  }

  await application.save();

  sendResponse(res, 200, 'Application status updated successfully', {
    application,
    ...(generatedCredentials ? { provisionedCredentials: generatedCredentials } : {}),
  });
});
