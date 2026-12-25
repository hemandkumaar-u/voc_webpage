import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { generateLoanId } from '../helper/idGenerator.helper';
import { buildPaginationMeta, parsePagination } from '../helper/pagination.helper';
import { EquipmentItem, EquipmentLoan } from '../models/equipmentLoan.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';

export const createItemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(40).toUpperCase(),
  category: z.enum([
    'tent',
    'rope',
    'stave',
    'cooking_kit',
    'first_aid',
    'uniform',
    'navigation',
    'other',
  ]),
  description: z.string().trim().max(500).optional(),
  totalQuantity: z.coerce.number().int().min(0),
  availableQuantity: z.coerce.number().int().min(0).optional(),
  condition: z.enum(['excellent', 'good', 'fair', 'needs_repair']).optional().default('good'),
  location: z.string().trim().max(120).optional(),
});

export const createLoanSchema = z.object({
  item: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1),
  purpose: z.string().trim().min(3).max(300),
  event: z.string().trim().optional(),
  dueDate: z.coerce.date(),
  remarks: z.string().trim().max(300).optional(),
});

export const updateLoanStatusSchema = z.object({
  status: z.enum(['requested', 'issued', 'returned']),
  remarks: z.string().trim().max(300).optional(),
});

export const listItems = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.category === 'string' && req.query.category) {
    filter.category = req.query.category;
  }
  if (typeof req.query.availableOnly === 'string' && req.query.availableOnly === 'true') {
    filter.availableQuantity = { $gt: 0 };
  }

  const items = await EquipmentItem.find(filter).sort({ category: 1, name: 1 });
  sendResponse(res, 200, 'Equipment inventory fetched successfully', items);
});

export const createItem = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof createItemSchema>;
  const availableQuantity = input.availableQuantity ?? input.totalQuantity;

  if (availableQuantity > input.totalQuantity) {
    throw ApiError.badRequest('availableQuantity cannot exceed totalQuantity');
  }

  const item = await EquipmentItem.create({
    ...input,
    availableQuantity,
  });

  sendResponse(res, 201, 'Equipment item added successfully', item);
});

export const requestLoan = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const input = req.body as z.infer<typeof createLoanSchema>;
  if (!mongoose.isValidObjectId(input.item)) {
    throw ApiError.badRequest('Invalid equipment item ID');
  }
  const item = await EquipmentItem.findOne({ _id: { $eq: String(input.item) } });
  if (!item) {
    throw ApiError.notFound('Equipment item not found');
  }

  if (item.availableQuantity < input.quantity) {
    throw ApiError.badRequest(
      `Only ${item.availableQuantity} unit(s) of "${item.name}" are currently available`,
    );
  }

  const loanId = await generateLoanId();
  const loan = await EquipmentLoan.create({
    loanId,
    item: item._id,
    borrower: req.user.userId,
    quantity: input.quantity,
    purpose: input.purpose,
    event: input.event || undefined,
    dueDate: input.dueDate,
    remarks: input.remarks,
  });

  await loan.populate('item', 'name code category availableQuantity');
  sendResponse(res, 201, 'Equipment loan request submitted successfully', loan);
});

export const getMyLoans = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }

  const loans = await EquipmentLoan.find({ borrower: req.user.userId })
    .sort({ createdAt: -1 })
    .populate('item', 'name code category condition location')
    .populate('event', 'title startDate')
    .populate('handledBy', 'name scoutId');

  sendResponse(res, 200, 'Your equipment loans fetched successfully', loans);
});

export const listAllLoans = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = {};
  if (typeof req.query.status === 'string' && req.query.status) {
    filter.status = req.query.status;
  }

  const [loans, total] = await Promise.all([
    EquipmentLoan.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('item', 'name code category availableQuantity totalQuantity')
      .populate('borrower', 'name scoutId role section phone')
      .populate('handledBy', 'name scoutId'),
    EquipmentLoan.countDocuments(filter),
  ]);

  sendResponse(
    res,
    200,
    'Equipment loans fetched successfully',
    loans,
    buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
  );
});

export const updateLoanStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const { status, remarks } = req.body as z.infer<typeof updateLoanStatusSchema>;

  const loan = await EquipmentLoan.findById(id);
  if (!loan) {
    throw ApiError.notFound('Loan record not found');
  }

  const prevStatus = loan.status;
  if (prevStatus !== status) {
    if (status === 'issued' && prevStatus !== 'issued') {
      const updatedItem = await EquipmentItem.findOneAndUpdate(
        { _id: loan.item, availableQuantity: { $gte: loan.quantity } },
        { $inc: { availableQuantity: -loan.quantity } },
        { returnDocument: 'after' },
      );
      if (!updatedItem) {
        throw ApiError.badRequest('Insufficient equipment stock available to issue this loan');
      }
      loan.issuedAt = new Date();
    } else if (status === 'returned' && prevStatus === 'issued') {
      await EquipmentItem.findByIdAndUpdate(loan.item, {
        $inc: { availableQuantity: loan.quantity },
      });
      loan.returnedAt = new Date();
    }
  }

  loan.status = status;
  if (remarks !== undefined) {
    loan.remarks = remarks;
  }
  loan.handledBy = req.user?.userId as unknown as typeof loan.handledBy;
  await loan.save();

  await loan.populate('item', 'name code availableQuantity totalQuantity');
  await loan.populate('borrower', 'name scoutId email');

  sendResponse(res, 200, 'Loan status updated successfully', loan);
});
