import { pgTable, text, timestamp, uuid, integer, date } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  password: text('password').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Coffee groups table
export const coffeeGroups = pgTable('coffee_groups', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description'),
  createdBy: uuid('created_by').notNull().references(() => users.id, { onDelete: 'cascade' }),
  inviteCode: text('invite_code').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Group members table (many-to-many relationship)
export const groupMembers = pgTable('group_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  groupId: uuid('group_id').notNull().references(() => coffeeGroups.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('member'), // 'admin' or 'member'
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
});

// Coffee offers table - tracks who offered coffee to whom
export const coffeeOffers = pgTable('coffee_offers', {
  id: uuid('id').primaryKey().defaultRandom(),
  groupId: uuid('group_id').notNull().references(() => coffeeGroups.id, { onDelete: 'cascade' }),
  offererId: uuid('offerer_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  receiverId: uuid('receiver_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull().default(1),
  date: date('date').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Pending invitations table
export const pendingInvites = pgTable('pending_invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  groupId: uuid('group_id').notNull().references(() => coffeeGroups.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  invitedBy: uuid('invited_by').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(groupMembers),
  coffeeOffersGiven: many(coffeeOffers, { relationName: 'offerer' }),
  coffeeOffersReceived: many(coffeeOffers, { relationName: 'receiver' }),
}));

export const coffeeGroupsRelations = relations(coffeeGroups, ({ many, one }) => ({
  members: many(groupMembers),
  coffeeOffers: many(coffeeOffers),
  creator: one(users, {
    fields: [coffeeGroups.createdBy],
    references: [users.id],
  }),
}));

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  group: one(coffeeGroups, {
    fields: [groupMembers.groupId],
    references: [coffeeGroups.id],
  }),
  user: one(users, {
    fields: [groupMembers.userId],
    references: [users.id],
  }),
}));

export const coffeeOffersRelations = relations(coffeeOffers, ({ one }) => ({
  group: one(coffeeGroups, {
    fields: [coffeeOffers.groupId],
    references: [coffeeGroups.id],
  }),
  offerer: one(users, {
    fields: [coffeeOffers.offererId],
    references: [users.id],
    relationName: 'offerer',
  }),
  receiver: one(users, {
    fields: [coffeeOffers.receiverId],
    references: [users.id],
    relationName: 'receiver',
  }),
}));

export const pendingInvitesRelations = relations(pendingInvites, ({ one }) => ({
  group: one(coffeeGroups, {
    fields: [pendingInvites.groupId],
    references: [coffeeGroups.id],
  }),
  inviter: one(users, {
    fields: [pendingInvites.invitedBy],
    references: [users.id],
  }),
}));

// Type exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type CoffeeGroup = typeof coffeeGroups.$inferSelect;
export type NewCoffeeGroup = typeof coffeeGroups.$inferInsert;
export type GroupMember = typeof groupMembers.$inferSelect;
export type NewGroupMember = typeof groupMembers.$inferInsert;
export type CoffeeOffer = typeof coffeeOffers.$inferSelect;
export type NewCoffeeOffer = typeof coffeeOffers.$inferInsert;
export type PendingInvite = typeof pendingInvites.$inferSelect;
export type NewPendingInvite = typeof pendingInvites.$inferInsert;
