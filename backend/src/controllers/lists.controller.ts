import { Types } from 'mongoose';
import { ApiError } from '../lib/errors';
import { getIO } from '../lib/socket';
import { List, type IItem, type IList } from '../models/List';
import { ListMember, type IListMember } from '../models/ListMember';
import { ItemCategory, ItemUnit, ListRole, SocketEvents, listRoom } from '../types';

export interface CreateListInput {
  name: string;
  budget?: number;
  isTemplate?: boolean;
}

export interface AddItemInput {
  name: string;
  quantity?: number;
  unit?: ItemUnit;
  category?: ItemCategory;
  notes?: string;
}

function toObjectId(id: string, what: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid ${what} id`);
  }
  return new Types.ObjectId(id);
}

export async function createList(userId: string, input: CreateListInput): Promise<IList> {
  const ownerId = toObjectId(userId, 'user');
  const list = await List.create({
    name: input.name,
    ownerId,
    budget: input.budget,
    isTemplate: input.isTemplate ?? false,
  });
  try {
    await ListMember.create({
      listId: list._id,
      userId: ownerId,
      role: ListRole.Owner,
    });
  } catch (err) {
    // Keep List and ListMember consistent if the membership write fails.
    await List.deleteOne({ _id: list._id });
    throw err;
  }
  return list;
}

export async function getListsForUser(userId: string): Promise<Array<{ list: IList; role: ListRole }>> {
  const memberships = await ListMember.find({ userId: toObjectId(userId, 'user') }).lean<IListMember[]>();
  if (memberships.length === 0) return [];

  const roleByListId = new Map(memberships.map((m) => [m.listId.toString(), m.role]));
  const lists = await List.find({ _id: { $in: memberships.map((m) => m.listId) } }).lean<IList[]>();
  return lists.map((list) => ({
    list,
    role: roleByListId.get(list._id.toString()) ?? ListRole.Viewer,
  }));
}

export async function requireMembership(
  userId: string,
  listId: string,
  allowedRoles?: ListRole[]
): Promise<IListMember> {
  const membership = await ListMember.findOne({
    listId: toObjectId(listId, 'list'),
    userId: toObjectId(userId, 'user'),
  });
  if (!membership) {
    throw ApiError.forbidden('You are not a member of this list');
  }
  if (allowedRoles && !allowedRoles.includes(membership.role)) {
    throw ApiError.forbidden('Your role does not allow this action');
  }
  return membership;
}

export async function addItem(userId: string, listId: string, input: AddItemInput): Promise<IItem> {
  await requireMembership(userId, listId, [ListRole.Owner, ListRole.Editor]);

  const list = await List.findById(toObjectId(listId, 'list'));
  if (!list) {
    throw ApiError.notFound('List not found');
  }

  list.items.push({
    name: input.name,
    quantity: input.quantity ?? 1,
    unit: input.unit ?? ItemUnit.Piece,
    category: input.category ?? ItemCategory.Other,
    notes: input.notes,
    checked: false,
    addedBy: toObjectId(userId, 'user'),
    checkedBy: null,
    version: 0,
  });
  await list.save();

  const item = list.items[list.items.length - 1];

  // Real-time sync: everyone in this list's room sees the new item immediately.
  getIO()
    .to(listRoom(listId))
    .emit(SocketEvents.ItemAdded, { listId, item: item.toJSON() });

  return item;
}
