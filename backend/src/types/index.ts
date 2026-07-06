import type { NextApiRequest } from 'next';

export enum ListRole {
  Owner = 'owner',
  Editor = 'editor',
  Viewer = 'viewer',
}

export enum ItemUnit {
  Piece = 'piece',
  Kg = 'kg',
  G = 'g',
  L = 'l',
  Ml = 'ml',
  Pack = 'pack',
  Bottle = 'bottle',
  Can = 'can',
  Box = 'box',
  Dozen = 'dozen',
  Bunch = 'bunch',
  Other = 'other',
}

export enum ItemCategory {
  Produce = 'produce',
  Dairy = 'dairy',
  Meat = 'meat',
  Seafood = 'seafood',
  Bakery = 'bakery',
  Frozen = 'frozen',
  Pantry = 'pantry',
  Beverages = 'beverages',
  Snacks = 'snacks',
  Household = 'household',
  PersonalCare = 'personal_care',
  Baby = 'baby',
  Pet = 'pet',
  Other = 'other',
}

export type TokenType = 'access' | 'refresh';

export interface TokenPayload {
  /** User id */
  sub: string;
  type: TokenType;
}

/** A NextApiRequest that has passed the authenticate middleware. */
export interface AuthenticatedRequest extends NextApiRequest {
  userId: string;
}

/** Socket.io event names shared between server and clients. */
export const SocketEvents = {
  ListJoin: 'list:join',
  ListLeave: 'list:leave',
  ItemAdded: 'item:added',
  ItemUpdated: 'item:updated',
  ItemDeleted: 'item:deleted',
} as const;

export const listRoom = (listId: string) => `list:${listId}`;
