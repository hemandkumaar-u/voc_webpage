import { Request, Response } from 'express';
import { z } from 'zod';
import { uploadBufferToCloudinary } from '../helper/cloudinary.helper';
import { Session, User } from '../models/user.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  dob: z.coerce.date().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  guardianName: z.string().trim().max(120).optional(),
  guardianPhone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(300).optional(),
  employeeId: z.string().trim().max(50).optional(),
  department: z.string().trim().max(100).optional(),
  isRailwayWard: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(128),
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const user = await User.findById(req.user.userId).populate('patrol', 'name section motto points');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  sendResponse(res, 200, 'Profile retrieved successfully', user);
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const input = req.body as z.infer<typeof updateProfileSchema>;
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = String(input.name);
  if (input.phone !== undefined) updates.phone = String(input.phone);
  if (input.dob !== undefined) updates.dob = input.dob;
  if (input.gender !== undefined) updates.gender = String(input.gender);
  if (input.guardianName !== undefined) updates.guardianName = String(input.guardianName);
  if (input.guardianPhone !== undefined) updates.guardianPhone = String(input.guardianPhone);
  if (input.address !== undefined) updates.address = String(input.address);
  if (input.employeeId !== undefined) updates.employeeId = String(input.employeeId);
  if (input.department !== undefined) updates.department = String(input.department);
  if (input.isRailwayWard !== undefined) updates.isRailwayWard = Boolean(input.isRailwayWard);

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'avatars', 'image');
    updates.avatarUrl = uploaded.url;
  }

  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { $set: updates },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  ).populate('patrol', 'name section motto points');

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  sendResponse(res, 200, 'Profile updated successfully', user);
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
  const user = await User.findById(req.user.userId).select('+password');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw ApiError.badRequest('New password must be different from the current password');
  }

  user.password = newPassword;
  await user.save();

  await Session.updateMany(
    {
      user: req.user.userId,
      sessionId: { $ne: req.user.sessionId },
      isActive: true,
    },
    { $set: { isActive: false } },
  );

  sendResponse(res, 200, 'Password updated successfully', null);
});
