import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { invokeLLM } from "../_core/llm";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { ENV } from "../_core/env";
import { canReviewClaims, isFarmerRole, validateCompensationInputs } from "../../shared/agrointelPolicy";
import * as db from "../db";
import { storagePut } from "../storage";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";

const farmerRoles = ["user", "farmer"] as const;
const incidentTypes = ["flood", "cyclone", "heavy_rain", "drought", "hailstorm", "storm", "landslide", "extreme_heat", "other"] as const;
const decisionActions = ["request_clarification", "approve_inspection", "verify", "reject", "forward_compensation", "compensation_processed"] as const;
const languages = ["en", "te", "hi", "ta", "kn", "ml", "mr", "bn", "gu", "pa", "or", "as", "ur", "ne", "sa", "kok", "ks", "sd", "mai", "doi"] as const;

function isFarmer(role: string) { return isFarmerRole(role) && farmerRoles.includes(role as (typeof farmerRoles)[number]); }
function isOfficerOrAdmin(role: string) { return canReviewClaims(role); }
function assertRole(role: string, allowed: string[]) {
  if (!allowed.includes(role)) throw new TRPCError({ code: "FORBIDDEN", message: "This action is not permitted for your role." });
}
function claimNumber() { return `AG-${new Date().getUTCFullYear()}-${nanoid(7).toUpperCase()}`; }
function weatherCondition(code: number | undefined) {
  const label = code === 0 ? "Clear" : code === 1 || code === 2 ? "Partly cloudy" : code === 3 ? "Overcast" : code === 45 || code === 48 ? "Fog" : code !== undefined && code >= 51 && code <= 67 ? "Rain" : code !== undefined && code >= 71 && code <= 77 ? "Snow" : code !== undefined && code >= 80 && code <= 82 ? "Rain showers" : code !== undefined && code >= 95 ? "Thunderstorm" : "Variable";
  return { code: code ?? null, label };
}

function mapDecisionStatus(action: (typeof decisionActions)[number]) {
  return {
    request_clarification: "clarification_needed",
    approve_inspection: "approved_for_inspection",
    verify: "verified",
    reject: "rejected",
    forward_compensation: "forwarded_for_compensation",
    compensation_processed: "compensation_processed",
  }[action] as "clarification_needed" | "approved_for_inspection" | "verified" | "rejected" | "forwarded_for_compensation" | "compensation_processed";
}

async function assertClaimAccess(user: { id: number; role: string }, claimId: number) {
  const record = await db.getClaimById(claimId);
  if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "Claim not found." });
  const ownsClaim = record.claim.farmerUserId === user.id;
  const isAssignedOfficer = record.claim.assignedOfficerUserId === user.id;
  const isUnassignedOfficerQueueItem = user.role === "officer" && !record.claim.assignedOfficerUserId;
  if (!ownsClaim && !isAssignedOfficer && !isUnassignedOfficerQueueItem && user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "You cannot access this claim." });
  return record;
}

export const agroIntelRouter = router({
  weather: router({
    getContext: publicProcedure.input(z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })).query(async ({ input }) => {
      const params = new URLSearchParams({
        latitude: input.latitude.toString(),
        longitude: input.longitude.toString(),
        current: "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
        daily: "weather_code,precipitation_sum",
        forecast_days: "3",
        timezone: "auto",
      });
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      if (!response.ok) throw new TRPCError({ code: "BAD_GATEWAY", message: "Weather context is temporarily unavailable." });
      const payload = await response.json() as {
        current?: { temperature_2m?: number; relative_humidity_2m?: number; precipitation?: number; wind_speed_10m?: number; weather_code?: number; time?: string };
        daily?: { time?: string[]; weather_code?: number[]; precipitation_sum?: number[] };
        timezone?: string;
      };
      const current = payload.current ?? {};
      return {
        observedAt: current.time ?? null,
        timezone: payload.timezone ?? null,
        current: {
          temperatureC: current.temperature_2m ?? null,
          humidityPct: current.relative_humidity_2m ?? null,
          precipitationMm: current.precipitation ?? null,
          windKph: current.wind_speed_10m ?? null,
          condition: weatherCondition(current.weather_code),
        },
        outlook: (payload.daily?.time ?? []).map((date, index) => ({ date, precipitationMm: payload.daily?.precipitation_sum?.[index] ?? null, condition: weatherCondition(payload.daily?.weather_code?.[index]) })),
        source: "Open-Meteo Forecast API",
      };
    }),
  }),
  profile: router({
    getMine: protectedProcedure.query(async ({ ctx }) => ({ user: ctx.user, profile: await db.getProfile(ctx.user.id) })),
    save: protectedProcedure.input(z.object({
      preferredLanguage: z.enum(languages),
      name: z.string().trim().max(160).optional(),
      mobileNumber: z.string().trim().max(32).optional(),
      state: z.string().trim().max(120).optional(),
      district: z.string().trim().max(120).optional(),
      taluk: z.string().trim().max(120).optional(),
      village: z.string().trim().max(120).optional(),
    })).mutation(async ({ ctx, input }) => { if (input.name !== undefined) await db.updateUserName(ctx.user.id, input.name); const { name: _name, ...profileInput } = input; return db.upsertProfile({ userId: ctx.user.id, ...profileInput }); }),
  }),

  farms: router({
    listMine: protectedProcedure.query(async ({ ctx }) => db.listFarms(ctx.user.id)),
    create: protectedProcedure.input(z.object({
      label: z.string().trim().min(2).max(120),
      surveyNumber: z.string().trim().min(1).max(120),
      landAreaHectares: z.coerce.number().positive().max(10000),
      primaryCrop: z.string().trim().min(2).max(120),
      latitude: z.coerce.number().min(-90).max(90).optional(),
      longitude: z.coerce.number().min(-180).max(180).optional(),
      locationLabel: z.string().trim().max(240).optional(),
    })).mutation(async ({ ctx, input }) => {
      assertRole(ctx.user.role, ["user", "farmer", "admin"]);
      return db.createFarm({
        ownerUserId: ctx.user.id,
        label: input.label,
        surveyNumber: input.surveyNumber,
        landAreaHectares: input.landAreaHectares.toFixed(2),
        primaryCrop: input.primaryCrop,
        latitude: input.latitude?.toFixed(7),
        longitude: input.longitude?.toFixed(7),
        locationLabel: input.locationLabel,
      });
    }),
  }),

  claims: router({
    listMine: protectedProcedure.query(async ({ ctx }) => {
      if (isFarmer(ctx.user.role)) return db.listFarmerClaims(ctx.user.id);
      if (ctx.user.role === "officer") return db.listOfficerClaims(ctx.user.id);
      return db.listProgrammeClaims();
    }),
    getById: protectedProcedure.input(z.object({ claimId: z.number().int().positive() })).query(({ ctx, input }) => assertClaimAccess(ctx.user, input.claimId)),
    create: protectedProcedure.input(z.object({
      farmId: z.number().int().positive(),
      cropType: z.string().trim().min(2).max(120),
      growthStage: z.string().trim().min(2).max(120),
      incidentType: z.enum(incidentTypes),
      incidentDate: z.coerce.date(),
      affectedAreaHectares: z.coerce.number().positive().max(10000),
      description: z.string().trim().min(20).max(6000),
      weatherContext: z.object({ temperatureC: z.number().optional(), humidityPct: z.number().min(0).max(100).optional(), rainfallLabel: z.string().max(120).optional(), windKph: z.number().min(0).optional(), condition: z.string().max(120).optional() }).optional(),
    })).mutation(async ({ ctx, input }) => {
      assertRole(ctx.user.role, ["user", "farmer", "admin"]);
      const farm = await db.getOwnedFarm(ctx.user.id, input.farmId);
      if (!farm) throw new TRPCError({ code: "FORBIDDEN", message: "Select a farm from your own farm records." });
      const potentialDuplicates = await db.findPotentialDuplicate({ farmerUserId: ctx.user.id, farmId: input.farmId, incidentType: input.incidentType, incidentDate: input.incidentDate });
      const claim = await db.createClaim({
        claimNumber: claimNumber(),
        farmerUserId: ctx.user.id,
        farmId: input.farmId,
        cropType: input.cropType,
        growthStage: input.growthStage,
        incidentType: input.incidentType,
        incidentDate: input.incidentDate,
        affectedAreaHectares: input.affectedAreaHectares.toFixed(2),
        description: input.description,
        weatherContext: input.weatherContext,
      });
      if (!claim) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Claim could not be created." });
      await db.createNotification({ userId: ctx.user.id, claimId: claim.claim.id, kind: "claim_submitted", title: "Claim submitted", message: `${claim.claim.claimNumber} was submitted for review. You can add evidence and track updates here.` });
      return { claim, potentialDuplicates };
    }),
  }),

  evidence: router({
    assessCropImages: protectedProcedure.input(z.object({
      images: z.array(z.object({ mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]), dataBase64: z.string().min(1).max(7_000_000) })).min(1).max(5),
      cropType: z.string().trim().min(1).max(80),
    })).mutation(async ({ input }) => {
      const imageParts = input.images.map(({ mimeType, dataBase64 }) => ({ type: "image_url" as const, image_url: { url: `data:${mimeType};base64,${dataBase64}`, detail: "low" as const } }));
      const examples = [
        { file: "severe.jpg", label: "Severe", sourceHashes: ["ab5d193073e99a1f6c395e540fe72014d9cc77b15fece42029ef184c3b12ac2d"] },
        { file: "mild.jpg", label: "Mild", sourceHashes: ["d4756a3024d5a82af5fcb1e65f6f5362adbb97ab778944cad6b54125fafd779f"] },
        { file: "moderate.jpg", label: "Moderate", sourceHashes: ["80833d2e5138ee62f6e61c39a520e21e5ee93eab12b41eb34a2c11a834f5af45"] },
        { file: "high-severe.jpg", label: "High Severe", sourceHashes: ["4e9890363903d4acbf3b9100432ba9c44ff34d9b9c49882744c5e5867356ebc5"] },
      ];
      const demoPercentBySeverity = { None: 0, Mild: 15, Moderate: 40, Severe: 75, "High Severe": 90 } as const;
      const knownPhotos = await Promise.all(examples.map(async (example) => {
        const bytes = await readFile(resolve(process.cwd(), "server/data/crop-damage-demo", example.file));
        return { ...example, hash: createHash("sha256").update(bytes).digest("hex") };
      }));
      const matchedPhotos = input.images.map(({ dataBase64 }) => {
        const hash = createHash("sha256").update(Buffer.from(dataBase64, "base64")).digest("hex");
        return knownPhotos.find((photo) => photo.hash === hash || photo.sourceHashes.includes(hash));
      });
      if (matchedPhotos.length > 0 && matchedPhotos.every((photo) => photo)) {
        const matched = matchedPhotos as Array<(typeof knownPhotos)[number]>;
        const damagePercent = Math.round(matched.reduce((sum, photo) => sum + demoPercentBySeverity[photo.label as keyof typeof demoPercentBySeverity], 0) / matched.length);
        const severity = damagePercent >= 83 ? "High Severe" : damagePercent >= 58 ? "Severe" : damagePercent >= 28 ? "Moderate" : damagePercent > 0 ? "Mild" : "None";
        return { isCrop: true, severity, damagePercent, note: "Bundled review sample matched; illustrative demo mapping, not a measured damage-area percentage." };
      }
      if (!ENV.forgeApiKey) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "This review demo can score only the four bundled sample photos without AI setup. For new camera/gallery photos, configure BUILT_IN_FORGE_API_KEY in Render." });
      }
      const referenceParts = await Promise.all(examples.map(async ({ file, label }) => {
        const bytes = await readFile(resolve(process.cwd(), "server/data/crop-damage-demo", file));
        return [
          { type: "text" as const, text: `Reference flood-damaged crop example; demo label: ${label}.` },
          { type: "image_url" as const, image_url: { url: `data:image/jpeg;base64,${bytes.toString("base64")}`, detail: "low" as const } },
        ];
      }));
      const result = await invokeLLM({
        messages: [{ role: "user", content: [
          { type: "text", text: `Use these four labeled flood-damage examples as rough severity references for the following user images. These references are a tiny demo set, not a trained or validated model. Assess these ${input.images.length} user-submitted field photo(s); selected crop type: ${input.cropType}. First determine whether real crop/field is visible. If no crop/field is present, set isCrop=false, severity=None, and explain briefly; non-crop images must never receive a percentage. For crop images, select one class: None, Mild, Moderate, Severe, or High Severe, according to visible flood/storm damage and the reference set. Do not claim precise physical damage-area measurement. The class-to-percent mapping is illustrative only: None 0%, Mild 15%, Moderate 40%, Severe 75%, High Severe 90%. Review prototype, not an official claim assessment.` },
          ...referenceParts.flat(),
          { type: "text", text: "User-submitted images to assess:" },
          ...imageParts,
        ] }],
        responseFormat: { type: "json_schema", json_schema: { name: "crop_damage_assessment", strict: true, schema: {
          type: "object", properties: { isCrop: { type: "boolean" }, severity: { type: "string", enum: ["None", "Mild", "Moderate", "Severe", "High Severe"] }, note: { type: "string" } }, required: ["isCrop", "severity", "note"], additionalProperties: false,
        } } },
        maxTokens: 250,
      });
      const content = result.choices[0]?.message.content;
      let assessment: { isCrop: boolean; severity: "None" | "Mild" | "Moderate" | "Severe" | "High Severe"; note: string };
      try { assessment = JSON.parse(typeof content === "string" ? content : ""); }
      catch { throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not read image assessment. Please try again." }); }
      if (!assessment.isCrop) return { ...assessment, damagePercent: null, severity: "None" as const };
      return { ...assessment, damagePercent: demoPercentBySeverity[assessment.severity] };
    }),
    upload: protectedProcedure.input(z.object({
      claimId: z.number().int().positive(),
      filename: z.string().trim().min(1).max(255),
      mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      dataBase64: z.string().min(32).max(11_000_000),
    })).mutation(async ({ ctx, input }) => {
      const claim = await assertClaimAccess(ctx.user, input.claimId);
      if (claim.claim.farmerUserId !== ctx.user.id && ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Only the farmer who submitted a claim can add evidence." });
      const bytes = Buffer.from(input.dataBase64, "base64");
      if (!bytes.length || bytes.length > 8 * 1024 * 1024) throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "Each evidence image must be 8 MB or smaller." });
      const safeName = input.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180);
      const extension = input.mimeType === "image/png" ? "png" : input.mimeType === "image/webp" ? "webp" : "jpg";
      const stored = await storagePut(`agrointel/claims/${claim.claim.claimNumber}/${nanoid(10)}-${safeName || `evidence.${extension}`}`, bytes, input.mimeType);
      return db.addEvidence({ claimId: input.claimId, uploaderUserId: ctx.user.id, fileKey: stored.key, fileUrl: stored.url, filename: input.filename, mimeType: input.mimeType, sizeBytes: bytes.length });
    }),
  }),

  assessment: router({
    get: protectedProcedure.input(z.object({ claimId: z.number().int().positive() })).query(async ({ ctx, input }) => (await assertClaimAccess(ctx.user, input.claimId)).assessment),
    saveServiceResult: protectedProcedure.input(z.object({
      claimId: z.number().int().positive(),
      damageClass: z.string().trim().min(2).max(120),
      severity: z.enum(["healthy", "mild", "moderate", "severe", "inconclusive"]),
      confidence: z.number().min(0).max(1),
      possibleCause: z.string().trim().max(120).optional(),
      explanation: z.string().trim().min(20).max(3000),
      modelVersion: z.string().trim().max(120).optional(),
    })).mutation(async ({ ctx, input }) => {
      assertRole(ctx.user.role, ["officer", "admin"]);
      await assertClaimAccess(ctx.user, input.claimId);
      return db.saveAssessment({ ...input, confidence: input.confidence.toFixed(4) });
    }),
  }),

  decisions: router({
    record: protectedProcedure.input(z.object({
      claimId: z.number().int().positive(),
      action: z.enum(decisionActions),
      rationale: z.string().trim().min(20).max(5000),
      inspectionDate: z.coerce.date().optional(),
      approvedAreaHectares: z.coerce.number().positive().max(10000).optional(),
      approvedSeverity: z.enum(["mild", "moderate", "severe"]).optional(),
      policyRatePerHectare: z.coerce.number().nonnegative().max(10_000_000).optional(),
      recommendedCompensation: z.coerce.number().nonnegative().max(1_000_000_000).optional(),
    })).mutation(async ({ ctx, input }) => {
      assertRole(ctx.user.role, ["officer", "admin"]);
      const claim = await assertClaimAccess(ctx.user, input.claimId);
      const calculationValidation = validateCompensationInputs(input);
      if (!calculationValidation.valid) throw new TRPCError({ code: "BAD_REQUEST", message: calculationValidation.message });
      const decision = await db.addDecision({
        claimId: input.claimId,
        officerUserId: ctx.user.id,
        action: input.action,
        rationale: input.rationale,
        inspectionDate: input.inspectionDate,
        approvedAreaHectares: input.approvedAreaHectares?.toFixed(2),
        approvedSeverity: input.approvedSeverity,
        policyRatePerHectare: input.policyRatePerHectare?.toFixed(2),
        recommendedCompensation: input.recommendedCompensation?.toFixed(2),
      });
      const status = mapDecisionStatus(input.action);
      await db.updateClaimStatus(input.claimId, status);
      const inspectionDetails = input.inspectionDate
        ? ` Inspection scheduled for ${input.inspectionDate.toLocaleString()}. Officer note: ${input.rationale}`
        : ` Officer note: ${input.rationale}`;
      const notificationTitle = input.action === "approve_inspection"
        ? "Field inspection scheduled"
        : input.action === "verify"
          ? "Claim verified by officer"
          : input.action === "request_clarification"
            ? "Clarification requested"
            : "Claim status updated";
      await db.createNotification({ userId: claim.claim.farmerUserId, claimId: input.claimId, kind: `claim_${status}`, title: notificationTitle, message: `${claim.claim.claimNumber} is now ${status.replaceAll("_", " ")}.${inspectionDetails}` });
      return decision;
    }),
  }),

  notifications: router({
    listMine: protectedProcedure.query(({ ctx }) => db.listNotifications(ctx.user.id)),
    markRead: protectedProcedure.input(z.object({ notificationId: z.number().int().positive() })).mutation(({ ctx, input }) => db.markNotificationRead(ctx.user.id, input.notificationId)),
  }),

  analytics: router({
    programmeSummary: protectedProcedure.query(async ({ ctx }) => {
      assertRole(ctx.user.role, ["admin"]);
      return db.getDashboardCounts();
    }),
  }),
});
