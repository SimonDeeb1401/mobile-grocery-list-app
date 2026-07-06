import { z } from 'zod';
import * as listsController from '../controllers/lists.controller';
import { authenticate } from '../middleware/authenticate';
import { createHandler } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validate';
import { ApiError } from '../lib/errors';
import { ItemCategory, ItemUnit } from '../types';

const createListSchema = z.object({
  name: z.string().min(1).max(200),
  budget: z.number().nonnegative().optional(),
  isTemplate: z.boolean().optional(),
});

const addItemSchema = z.object({
  name: z.string().min(1).max(200),
  quantity: z.number().positive().optional(),
  unit: z.nativeEnum(ItemUnit).optional(),
  category: z.nativeEnum(ItemCategory).optional(),
  notes: z.string().max(1000).optional(),
});

/** POST /api/lists + GET /api/lists */
export const listsRoute = createHandler({
  POST: authenticate(async (req, res) => {
    const body = validateBody(req, createListSchema);
    const list = await listsController.createList(req.userId, body);
    res.status(201).json({ list });
  }),
  GET: authenticate(async (req, res) => {
    const lists = await listsController.getListsForUser(req.userId);
    res.status(200).json({ lists });
  }),
});

/** POST /api/lists/:id/items */
export const listItemsRoute = createHandler({
  POST: authenticate(async (req, res) => {
    const listId = req.query.id;
    if (typeof listId !== 'string') {
      throw ApiError.badRequest('Missing list id');
    }
    const body = validateBody(req, addItemSchema);
    const item = await listsController.addItem(req.userId, listId, body);
    res.status(201).json({ item });
  }),
});
