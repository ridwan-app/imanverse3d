import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type {
  AvatarConfig,
  GradePhaseId,
  PaiPackage,
  PlayerProgress,
} from '../types/pai.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminAccounts = pgTable('admin_accounts', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const teacherAccounts = pgTable('teacher_accounts', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  schoolName: text('school_name').notNull().default(''),
  passwordHash: text('password_hash').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studentProgress = pgTable('student_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  activeFase: text('active_fase').$type<GradePhaseId>().notNull().default('sd-b'),
  progressData: jsonb('progress_data').$type<PlayerProgress>().notNull(),
  customPackage: jsonb('custom_package').$type<PaiPackage | null>(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const classrooms = pgTable('classrooms', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  ownerUserId: integer('owner_user_id').references(() => users.id, {
    onDelete: 'cascade',
  }),
  ownerTeacherId: integer('owner_teacher_id').references(
    () => teacherAccounts.id,
    { onDelete: 'cascade' },
  ),
  title: text('title').notNull(),
  teacherName: text('teacher_name').notNull(),
  fase: text('fase').$type<GradePhaseId>().notNull().default('sd-b'),
  customPackage: jsonb('custom_package').$type<PaiPackage | null>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studentAccounts = pgTable(
  'student_accounts',
  {
    id: serial('id').primaryKey(),
    classroomId: integer('classroom_id')
      .references(() => classrooms.id, { onDelete: 'cascade' })
      .notNull(),
    username: text('username').notNull(),
    displayName: text('display_name').notNull(),
    passwordHash: text('password_hash').notNull(),
    activeFase: text('active_fase').$type<GradePhaseId>().notNull().default('sd-b'),
    progressData: jsonb('progress_data').$type<PlayerProgress | null>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('student_accounts_classroom_username_idx').on(
      table.classroomId,
      table.username,
    ),
  ],
);

export const classroomMembers = pgTable(
  'classroom_members',
  {
    id: serial('id').primaryKey(),
    classroomId: integer('classroom_id')
      .references(() => classrooms.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    studentAccountId: integer('student_account_id').references(
      () => studentAccounts.id,
      { onDelete: 'cascade' },
    ),
    studentId: text('student_id').notNull(),
    name: text('name').notNull(),
    avatar: jsonb('avatar').$type<AvatarConfig>().notNull(),
    level: integer('level').notNull().default(1),
    xp: integer('xp').notNull().default(0),
    coins: integer('coins').notNull().default(60),
    buildingsDone: integer('buildings_done').notNull().default(0),
    avgScore: integer('avg_score').notNull().default(0),
    bestArena: integer('best_arena').notNull().default(0),
    booksCount: integer('books_count').notNull().default(0),
    kavlingCount: integer('kavling_count').notNull().default(0),
    weakTopics: jsonb('weak_topics').$type<string[]>().notNull().default([]),
    lastActive: timestamp('last_active').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('classroom_members_classroom_user_idx').on(
      table.classroomId,
      table.userId,
    ),
    uniqueIndex('classroom_members_classroom_student_acc_idx').on(
      table.classroomId,
      table.studentAccountId,
    ),
  ],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  progress: one(studentProgress, {
    fields: [users.id],
    references: [studentProgress.userId],
  }),
  ownedClassrooms: many(classrooms),
  memberships: many(classroomMembers),
}));

export const teacherAccountsRelations = relations(teacherAccounts, ({ many }) => ({
  ownedClassrooms: many(classrooms),
}));

export const studentProgressRelations = relations(studentProgress, ({ one }) => ({
  user: one(users, {
    fields: [studentProgress.userId],
    references: [users.id],
  }),
}));

export const classroomsRelations = relations(classrooms, ({ one, many }) => ({
  owner: one(users, {
    fields: [classrooms.ownerUserId],
    references: [users.id],
  }),
  ownerTeacher: one(teacherAccounts, {
    fields: [classrooms.ownerTeacherId],
    references: [teacherAccounts.id],
  }),
  studentAccounts: many(studentAccounts),
  members: many(classroomMembers),
}));

export const studentAccountsRelations = relations(
  studentAccounts,
  ({ one, many }) => ({
    classroom: one(classrooms, {
      fields: [studentAccounts.classroomId],
      references: [classrooms.id],
    }),
    memberships: many(classroomMembers),
  }),
);

export const classroomMembersRelations = relations(classroomMembers, ({ one }) => ({
  classroom: one(classrooms, {
    fields: [classroomMembers.classroomId],
    references: [classrooms.id],
  }),
  user: one(users, {
    fields: [classroomMembers.userId],
    references: [users.id],
  }),
  studentAccount: one(studentAccounts, {
    fields: [classroomMembers.studentAccountId],
    references: [studentAccounts.id],
  }),
}));
