import { sql } from "drizzle-orm";
import { int, json, mysqlEnum, mysqlTable, text, timestamp, tinyint, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** User identifier (openId). Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updatedAt").default(sql`CURRENT_TIMESTAMP`).onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const vocationalAssessments = mysqlTable("vocational_assessments", {
  id: int("id").autoincrement().primaryKey(),
  firstName: varchar("firstName", { length: 80 }),
  lastName: varchar("lastName", { length: 80 }),
  age: int("age"),
  ageGroup: varchar("ageGroup", { length: 20 }),
  sex: varchar("sex", { length: 40 }).notNull(),
  studyIntent: varchar("studyIntent", { length: 100 }).default("No especificado").notNull(),
  locality: varchar("locality", { length: 120 }).default("No informado").notNull(),
  educationStatus: varchar("educationStatus", { length: 100 }).default("No informado").notNull(),
  dataConsent: tinyint("dataConsent").$type<boolean>().default(false).notNull(),
  resultProgram: varchar("resultProgram", { length: 180 }).notNull(),
  resultArea: varchar("resultArea", { length: 100 }).notNull(),
  selections: json("selections").$type<number[] | Record<string, string>>().notNull(),
  scoreSnapshot: json("scoreSnapshot").$type<{ program: string; score: number; area: string }[]>().notNull(),
  questionnaireVersion: varchar("questionnaireVersion", { length: 50 }).default("2026.08-original").notNull(),
  catalogVersion: varchar("catalogVersion", { length: 50 }).default("2026.08-legado-19").notNull(),
  engineVersion: varchar("engineVersion", { length: 50 }).default("2026.10-ids-estables").notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const vocationalAdminActions = mysqlTable("vocational_admin_actions", {
  id: int("id").autoincrement().primaryKey(),
  action: varchar("action", { length: 40 }).notNull(),
  outcome: varchar("outcome", { length: 24 }).notNull(),
  actor: varchar("actor", { length: 64 }).default("admin").notNull(),
  ipAddress: varchar("ipAddress", { length: 45 }),
  metadata: json("metadata").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type VocationalAdminAction = typeof vocationalAdminActions.$inferSelect;
export type InsertVocationalAdminAction = typeof vocationalAdminActions.$inferInsert;

export type VocationalAssessment = typeof vocationalAssessments.$inferSelect;
export type InsertVocationalAssessment = typeof vocationalAssessments.$inferInsert;

export const adminUsers = mysqlTable("admin_users", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["viewer", "admin"]).default("viewer").notNull(),
  createdAt: timestamp("createdAt").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export type AdminUser = typeof adminUsers.$inferSelect;
export type InsertAdminUser = typeof adminUsers.$inferInsert;
