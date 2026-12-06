import {
  boolean,
  decimal,
  index,
  uniqueIndex,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  passwordHash: varchar("passwordHash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "farmer", "officer", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const userProfiles = mysqlTable("userProfiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  preferredLanguage: varchar("preferredLanguage", { length: 12 }).default("en").notNull(),
  mobileNumber: varchar("mobileNumber", { length: 32 }),
  state: varchar("state", { length: 120 }),
  district: varchar("district", { length: 120 }),
  taluk: varchar("taluk", { length: 120 }),
  village: varchar("village", { length: 120 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("userProfiles_userId_idx").on(table.userId)]);

export const farms = mysqlTable("farms", {
  id: int("id").autoincrement().primaryKey(),
  ownerUserId: int("ownerUserId").notNull(),
  label: varchar("label", { length: 120 }).notNull(),
  surveyNumber: varchar("surveyNumber", { length: 120 }).notNull(),
  landAreaHectares: decimal("landAreaHectares", { precision: 9, scale: 2 }).notNull(),
  primaryCrop: varchar("primaryCrop", { length: 120 }).notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  locationLabel: varchar("locationLabel", { length: 240 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("farms_ownerUserId_idx").on(table.ownerUserId), index("farms_surveyNumber_idx").on(table.surveyNumber)]);

export const claims = mysqlTable("claims", {
  id: int("id").autoincrement().primaryKey(),
  claimNumber: varchar("claimNumber", { length: 32 }).notNull().unique(),
  farmerUserId: int("farmerUserId").notNull(),
  farmId: int("farmId").notNull(),
  assignedOfficerUserId: int("assignedOfficerUserId"),
  cropType: varchar("cropType", { length: 120 }).notNull(),
  growthStage: varchar("growthStage", { length: 120 }).notNull(),
  incidentType: mysqlEnum("incidentType", ["flood", "cyclone", "heavy_rain", "drought", "hailstorm", "storm", "landslide", "extreme_heat", "other"]).notNull(),
  incidentDate: timestamp("incidentDate").notNull(),
  affectedAreaHectares: decimal("affectedAreaHectares", { precision: 9, scale: 2 }).notNull(),
  description: text("description").notNull(),
  weatherContext: json("weatherContext"),
  status: mysqlEnum("status", ["draft", "submitted", "under_review", "clarification_needed", "approved_for_inspection", "verified", "rejected", "forwarded_for_compensation", "compensation_processed"]).default("draft").notNull(),
  statusUpdatedAt: timestamp("statusUpdatedAt").defaultNow().notNull(),
  submittedAt: timestamp("submittedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("claims_farmerUserId_idx").on(table.farmerUserId), index("claims_farmId_idx").on(table.farmId), index("claims_status_idx").on(table.status), index("claims_assignedOfficer_idx").on(table.assignedOfficerUserId)]);

export const claimEvidence = mysqlTable("claimEvidence", {
  id: int("id").autoincrement().primaryKey(),
  claimId: int("claimId").notNull(),
  uploaderUserId: int("uploaderUserId").notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(),
  fileUrl: varchar("fileUrl", { length: 1024 }).notNull(),
  filename: varchar("filename", { length: 255 }).notNull(),
  mimeType: varchar("mimeType", { length: 120 }).notNull(),
  sizeBytes: int("sizeBytes").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("claimEvidence_claimId_idx").on(table.claimId)]);

export const aiAssessments = mysqlTable("aiAssessments", {
  id: int("id").autoincrement().primaryKey(),
  claimId: int("claimId").notNull().unique(),
  damageClass: varchar("damageClass", { length: 120 }).notNull(),
  severity: mysqlEnum("severity", ["healthy", "mild", "moderate", "severe", "inconclusive"]).notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 4 }).notNull(),
  possibleCause: varchar("possibleCause", { length: 120 }),
  explanation: text("explanation").notNull(),
  modelVersion: varchar("modelVersion", { length: 120 }),
  assessedAt: timestamp("assessedAt").defaultNow().notNull(),
}, (table) => [index("aiAssessments_claimId_idx").on(table.claimId)]);

export const claimDecisions = mysqlTable("claimDecisions", {
  id: int("id").autoincrement().primaryKey(),
  claimId: int("claimId").notNull(),
  officerUserId: int("officerUserId").notNull(),
  action: mysqlEnum("action", ["request_clarification", "approve_inspection", "verify", "reject", "forward_compensation", "compensation_processed"]).notNull(),
  rationale: text("rationale").notNull(),
  inspectionDate: timestamp("inspectionDate"),
  approvedAreaHectares: decimal("approvedAreaHectares", { precision: 9, scale: 2 }),
  approvedSeverity: mysqlEnum("approvedSeverity", ["mild", "moderate", "severe"]),
  policyRatePerHectare: decimal("policyRatePerHectare", { precision: 12, scale: 2 }),
  recommendedCompensation: decimal("recommendedCompensation", { precision: 14, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("claimDecisions_claimId_idx").on(table.claimId), index("claimDecisions_officerUserId_idx").on(table.officerUserId)]);

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  claimId: int("claimId"),
  kind: varchar("kind", { length: 80 }).notNull(),
  title: varchar("title", { length: 240 }).notNull(),
  message: text("message").notNull(),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("notifications_userId_idx").on(table.userId), index("notifications_claimId_idx").on(table.claimId)]);

export const passwordResetTokens = mysqlTable(
  "passwordResetTokens",
  {
    id: int("id").autoincrement().primaryKey(),

    userId: int("userId").notNull(),

    tokenHash: varchar("tokenHash", { length: 64 }).notNull(),

    expiresAt: timestamp("expiresAt").notNull(),

    usedAt: timestamp("usedAt"),

    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("passwordResetTokens_tokenHash_idx").on(table.tokenHash),
    index("passwordResetTokens_userId_idx").on(table.userId),
  ]
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type ClaimStatus = typeof claims.$inferSelect["status"];
