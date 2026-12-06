import { and, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  aiAssessments,
  claimDecisions,
  claimEvidence,
  claims,
  farms,
  notifications,
  passwordResetTokens,
  userProfiles,
  users,
  type InsertUser,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is unavailable");
  return db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");

  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updates: Record<string, unknown> = {};

  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updates[field] = user[field] ?? null;
    }
  }

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updates.lastSignedIn = user.lastSignedIn;
  }

  if (user.role !== undefined) {
    values.role = user.role;
    updates.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updates.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (!Object.keys(updates).length) updates.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({
    set: updates,
  });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result[0];
}

export async function getUserByEmail(email: string) {
  const db = await requireDb();

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);

  return rows[0] ?? null;
}

export async function getUserById(id: number) {
  const db = await requireDb();

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  return rows[0] ?? null;
}

export async function createLocalUser(input: {
  openId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "farmer" | "officer" | "admin";
}) {
  const db = await requireDb();

  const result = await db.insert(users).values({
    ...input,
    loginMethod: "password",
    lastSignedIn: new Date(),
  });

  return getUserById(Number(result[0].insertId));
}

export async function updateLastSignedIn(userId: number) {
  const db = await requireDb();

  await db
    .update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, userId));
}

export async function setUserRole(userId: number, role: "officer") {
  const db = await requireDb();

  await db
    .update(users)
    .set({ role })
    .where(and(eq(users.id, userId), eq(users.role, "user")));

  return db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
    .then((rows) => rows[0]);
}

export async function updateUserName(userId: number, name: string) {
  const db = await requireDb();

  await db
    .update(users)
    .set({ name: name.trim() || null })
    .where(eq(users.id, userId));
}

export async function getProfile(userId: number) {
  const db = await requireDb();

  const result = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);

  return result[0] ?? null;
}

export async function upsertProfile(input: {
  userId: number;
  preferredLanguage: string;
  mobileNumber?: string;
  state?: string;
  district?: string;
  taluk?: string;
  village?: string;
}) {
  const db = await requireDb();

  await db.insert(userProfiles).values(input).onDuplicateKeyUpdate({
    set: {
      preferredLanguage: input.preferredLanguage,
      mobileNumber: input.mobileNumber ?? null,
      state: input.state ?? null,
      district: input.district ?? null,
      taluk: input.taluk ?? null,
      village: input.village ?? null,
    },
  });

  return getProfile(input.userId);
}

// ================= PASSWORD RESET =================

export async function createPasswordResetToken(input: {
  userId: number;
  tokenHash: string;
  expiresAt: Date;
}) {
  const db = await requireDb();

  // Invalidate previous unused reset tokens.
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(passwordResetTokens.userId, input.userId),
        sql`${passwordResetTokens.usedAt} IS NULL`
      )
    );

  await db.insert(passwordResetTokens).values(input);
}

export async function getPasswordResetToken(tokenHash: string) {
  const db = await requireDb();

  const rows = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.tokenHash, tokenHash))
    .limit(1);

  return rows[0] ?? null;
}

export async function markPasswordResetTokenUsed(id: number) {
  const db = await requireDb();

  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(passwordResetTokens.id, id),
        sql`${passwordResetTokens.usedAt} IS NULL`
      )
    );
}

export async function updateUserPassword(
  userId: number,
  passwordHash: string
) {
  const db = await requireDb();

  await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.id, userId));
}

// ================= FARM FUNCTIONS =================

export async function listFarms(ownerUserId: number) {
  const db = await requireDb();

  return db
    .select()
    .from(farms)
    .where(eq(farms.ownerUserId, ownerUserId))
    .orderBy(desc(farms.updatedAt));
}

export async function createFarm(input: {
  ownerUserId: number;
  label: string;
  surveyNumber: string;
  landAreaHectares: string;
  primaryCrop: string;
  latitude?: string;
  longitude?: string;
  locationLabel?: string;
}) {
  const db = await requireDb();

  const result = await db.insert(farms).values(input);
  const id = Number(result[0].insertId);

  const created = await db
    .select()
    .from(farms)
    .where(eq(farms.id, id))
    .limit(1);

  return created[0];
}

export async function getOwnedFarm(ownerUserId: number, farmId: number) {
  const db = await requireDb();

  const result = await db
    .select()
    .from(farms)
    .where(
      and(
        eq(farms.id, farmId),
        eq(farms.ownerUserId, ownerUserId)
      )
    )
    .limit(1);

  return result[0] ?? null;
}

export async function findPotentialDuplicate(input: {
  farmerUserId: number;
  farmId: number;
  incidentType: typeof claims.$inferInsert.incidentType;
  incidentDate: Date;
}) {
  const db = await requireDb();

  const lower = new Date(input.incidentDate);
  lower.setUTCDate(lower.getUTCDate() - 21);

  const upper = new Date(input.incidentDate);
  upper.setUTCDate(upper.getUTCDate() + 21);

  return db
    .select({
      id: claims.id,
      claimNumber: claims.claimNumber,
      status: claims.status,
      incidentDate: claims.incidentDate,
    })
    .from(claims)
    .where(
      and(
        eq(claims.farmerUserId, input.farmerUserId),
        eq(claims.farmId, input.farmId),
        eq(claims.incidentType, input.incidentType),
        sql`${claims.incidentDate} BETWEEN ${lower} AND ${upper}`,
        ne(claims.status, "rejected")
      )
    );
}

export async function createClaim(input: {
  claimNumber: string;
  farmerUserId: number;
  farmId: number;
  cropType: string;
  growthStage: string;
  incidentType: typeof claims.$inferInsert.incidentType;
  incidentDate: Date;
  affectedAreaHectares: string;
  description: string;
  weatherContext?: Record<string, unknown>;
}) {
  const db = await requireDb();
  const now = new Date();

  const result = await db.insert(claims).values({
    ...input,
    weatherContext: input.weatherContext,
    status: "submitted",
    submittedAt: now,
    statusUpdatedAt: now,
  });

  const id = Number(result[0].insertId);

  return getClaimById(id);
}

export async function getClaimById(claimId: number) {
  const db = await requireDb();

  const record = await db
    .select({ claim: claims, farm: farms })
    .from(claims)
    .innerJoin(farms, eq(claims.farmId, farms.id))
    .where(eq(claims.id, claimId))
    .limit(1);

  if (!record[0]) return null;

  const [evidence, assessment, decisions] = await Promise.all([
    db
      .select()
      .from(claimEvidence)
      .where(eq(claimEvidence.claimId, claimId))
      .orderBy(desc(claimEvidence.createdAt)),

    db
      .select()
      .from(aiAssessments)
      .where(eq(aiAssessments.claimId, claimId))
      .limit(1),

    db
      .select()
      .from(claimDecisions)
      .where(eq(claimDecisions.claimId, claimId))
      .orderBy(desc(claimDecisions.createdAt)),
  ]);

  return {
    ...record[0],
    evidence,
    assessment: assessment[0] ?? null,
    decisions,
  };
}

export async function listFarmerClaims(farmerUserId: number) {
  const db = await requireDb();

  return db
    .select({ claim: claims, farm: farms })
    .from(claims)
    .innerJoin(farms, eq(claims.farmId, farms.id))
    .where(eq(claims.farmerUserId, farmerUserId))
    .orderBy(desc(claims.updatedAt));
}

export async function listOfficerClaims(officerUserId: number) {
  const db = await requireDb();

  return db
    .select({ claim: claims, farm: farms })
    .from(claims)
    .innerJoin(farms, eq(claims.farmId, farms.id))
    .where(
      or(
        eq(claims.assignedOfficerUserId, officerUserId),
        and(
          sql`${claims.assignedOfficerUserId} IS NULL`,
          ne(claims.status, "draft")
        )
      )
    )
    .orderBy(desc(claims.statusUpdatedAt));
}

export async function listProgrammeClaims(
  status?: typeof claims.$inferSelect.status
) {
  const db = await requireDb();

  const query = db
    .select({ claim: claims, farm: farms })
    .from(claims)
    .innerJoin(farms, eq(claims.farmId, farms.id));

  return status
    ? query.where(eq(claims.status, status)).orderBy(desc(claims.statusUpdatedAt))
    : query.orderBy(desc(claims.statusUpdatedAt));
}

export async function addEvidence(input: {
  claimId: number;
  uploaderUserId: number;
  fileKey: string;
  fileUrl: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}) {
  const db = await requireDb();

  const result = await db.insert(claimEvidence).values(input);
  const id = Number(result[0].insertId);

  const created = await db
    .select()
    .from(claimEvidence)
    .where(eq(claimEvidence.id, id))
    .limit(1);

  return created[0];
}

export async function saveAssessment(input: {
  claimId: number;
  damageClass: string;
  severity: typeof aiAssessments.$inferInsert.severity;
  confidence: string;
  possibleCause?: string;
  explanation: string;
  modelVersion?: string;
}) {
  const db = await requireDb();

  await db
    .insert(aiAssessments)
    .values(input)
    .onDuplicateKeyUpdate({
      set: { ...input, assessedAt: new Date() },
    });

  const result = await db
    .select()
    .from(aiAssessments)
    .where(eq(aiAssessments.claimId, input.claimId))
    .limit(1);

  return result[0];
}

export async function addDecision(input: {
  claimId: number;
  officerUserId: number;
  action: typeof claimDecisions.$inferInsert.action;
  rationale: string;
  inspectionDate?: Date;
  approvedAreaHectares?: string;
  approvedSeverity?: typeof claimDecisions.$inferInsert.approvedSeverity;
  policyRatePerHectare?: string;
  recommendedCompensation?: string;
}) {
  const db = await requireDb();

  const result = await db.insert(claimDecisions).values(input);
  const id = Number(result[0].insertId);

  const created = await db
    .select()
    .from(claimDecisions)
    .where(eq(claimDecisions.id, id))
    .limit(1);

  return created[0];
}

export async function updateClaimStatus(
  claimId: number,
  status: typeof claims.$inferSelect.status
) {
  const db = await requireDb();

  await db
    .update(claims)
    .set({ status, statusUpdatedAt: new Date() })
    .where(eq(claims.id, claimId));

  return getClaimById(claimId);
}

export async function createNotification(input: {
  userId: number;
  claimId?: number;
  kind: string;
  title: string;
  message: string;
}) {
  const db = await requireDb();

  await db.insert(notifications).values(input);
}

export async function listNotifications(userId: number) {
  const db = await requireDb();

  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(30);
}

export async function markNotificationRead(
  userId: number,
  notificationId: number
) {
  const db = await requireDb();

  await db
    .update(notifications)
    .set({ read: true })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId)
      )
    );
}

export async function getDashboardCounts() {
  const db = await requireDb();

  // 1. Total farmers, officers and admins
  const userRoleRows = await db
    .select({
      role: users.role,
      count: sql<number>`COUNT(*)`,
    })
    .from(users)
    .groupBy(users.role);

  const roleCounts: Record<string, number> = {};

  for (const row of userRoleRows) {
    roleCounts[row.role] = Number(row.count);
  }

  const farmerCount =
    (roleCounts["user"] ?? 0) + (roleCounts["farmer"] ?? 0);

  const officerCount = roleCounts["officer"] ?? 0;
  const adminCount = roleCounts["admin"] ?? 0;

  // 2. Count claims by status
  const claimStatusRows = await db
    .select({
      status: claims.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(claims)
    .groupBy(claims.status);

  const statusCounts: Record<string, number> = {};

  for (const row of claimStatusRows) {
    statusCounts[row.status] = Number(row.count);
  }

  // 3. Total claims
  const totalClaims = Object.values(statusCounts).reduce(
    (total, count) => total + count,
    0
  );

  // 4. Open claims
  const openStatuses = [
    "submitted",
    "under_review",
    "clarification_needed",
    "approved_for_inspection",
  ];

  const openClaims = openStatuses.reduce(
    (total, status) => total + (statusCounts[status] ?? 0),
    0
  );

  // 5. Monthly claims
  const monthlyClaims = await db
    .select({
      month: sql<string>`DATE_FORMAT(${claims.createdAt}, '%Y-%m')`,
      count: sql<number>`COUNT(*)`,
    })
    .from(claims)
    .groupBy(sql`DATE_FORMAT(${claims.createdAt}, '%Y-%m')`);

  // 6. Monthly farmer registrations
  const monthlyFarmers = await db
    .select({
      month: sql<string>`DATE_FORMAT(${users.createdAt}, '%Y-%m')`,
      count: sql<number>`COUNT(*)`,
    })
    .from(users)
    .where(
      or(
        eq(users.role, "user"),
        eq(users.role, "farmer")
      )
    )
    .groupBy(sql`DATE_FORMAT(${users.createdAt}, '%Y-%m')`);

  // 7. Generate the latest six months
  const months: string[] = [];
  const currentDate = new Date();

  for (let i = 5; i >= 0; i--) {
    const date = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - i,
      1
    );

    const month =
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    months.push(month);
  }

  // 8. Claims monthly chart data
  const claimsByMonth = months.map((month) => ({
    month,
    count: Number(
      monthlyClaims.find((row) => row.month === month)?.count ?? 0
    ),
  }));

  // 9. Farmers monthly chart data
  const farmersByMonth = months.map((month) => ({
    month,
    count: Number(
      monthlyFarmers.find((row) => row.month === month)?.count ?? 0
    ),
  }));

  // 10. Return dashboard statistics
  return {
    farmerCount,
    officerCount,
    adminCount,

    totalClaims,
    openClaims,

    statusCounts,

    submittedClaims: statusCounts["submitted"] ?? 0,
    underReviewClaims: statusCounts["under_review"] ?? 0,
    clarificationNeeded: statusCounts["clarification_needed"] ?? 0,
    approvedForInspection: statusCounts["approved_for_inspection"] ?? 0,
    verifiedClaims: statusCounts["verified"] ?? 0,
    rejectedClaims: statusCounts["rejected"] ?? 0,
    forwardedForCompensation:
      statusCounts["forwarded_for_compensation"] ?? 0,
    compensationProcessed:
      statusCounts["compensation_processed"] ?? 0,

    claimsByMonth,
    farmersByMonth,
  };
}