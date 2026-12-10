import { z } from "zod";
import {
  DIRECTIONS,
  FOREIGNER_FLAGS,
  HEATING_TYPES,
  LANGUAGES,
  MAINTENANCE_INCLUDES,
  OPTIONS,
  ROOM_TYPES,
} from "./types";
import { AREA_KEYS } from "./areas";

/** Roommi lists residential leases only — anything shorter counts as lodging (Tourism Promotion Act). */
export const MIN_LEASE_MONTHS = 4;

const level = z.enum(["low", "medium", "high"]);

export const checklistSchema = z.object({
  sunlightDirection: z.enum(DIRECTIONS),
  waterPressure: level,
  moldHumidity: z.enum(["none", "minor", "visible"]),
  noiseLevel: level,
  nearestStation: z.string().trim().min(1).max(120),
  walkMinutesToStation: z.number().int().min(0).max(120),
  nearestBusStopMinutes: z.number().int().min(0).max(60),
  heatingType: z.enum(HEATING_TYPES),
  internet: z.enum(["included_fiber", "included_basic", "tenant_contracts"]),
  security: z.object({
    doorLock: z.boolean(),
    cctv: z.boolean(),
    intercom: z.boolean(),
    securityGuard: z.boolean(),
  }),
  notes: z.string().max(500).optional(),
});

/** Validates the landlord "create listing" form (money already converted to KRW). */
export const newListingSchema = z
  .object({
    status: z.enum(["draft", "published"]),
    title: z.string().trim().min(5).max(100),
    description: z.string().trim().min(10).max(2000),
    roomType: z.enum(ROOM_TYPES),
    addressKo: z.string().trim().min(5).max(200),
    areaLabel: z.string().trim().min(2).max(100),
    district: z.enum(AREA_KEYS),
    deposit: z.number().int().min(0).max(2_000_000_000),
    monthlyRent: z.number().int().min(0).max(20_000_000),
    maintenanceFee: z.number().int().min(0).max(2_000_000),
    maintenanceIncludes: z.array(z.enum(MAINTENANCE_INCLUDES)),
    sizeM2: z.number().min(3).max(500),
    floor: z.number().int().min(-1).max(80),
    totalFloors: z.number().int().min(1).max(100),
    availableFrom: z.iso.date(),
    minLeaseMonths: z.number().int().min(MIN_LEASE_MONTHS).max(60),
    maxLeaseMonths: z.number().int().min(MIN_LEASE_MONTHS).max(60).nullable(),
    acceptsForeignStudents: z.boolean(),
    acceptsSemesterLease: z.boolean(),
    furnished: z.boolean(),
    depositNegotiable: z.boolean(),
    landlordLanguages: z.array(z.enum(LANGUAGES)).min(1),
    options: z.array(z.enum(OPTIONS)),
    petsAllowed: z.boolean(),
    smokingAllowed: z.boolean(),
    flags: z.array(z.enum(FOREIGNER_FLAGS)),
    checklist: checklistSchema,
    videoUrl: z.url().optional(),
    photoCount: z.number().int().min(1).max(10),
  })
  .refine((v) => v.floor <= v.totalFloors, { path: ["floor"], message: "Floor is above the building height" })
  .refine((v) => v.monthlyRent > 0 || v.deposit > 0, { path: ["deposit"], message: "Set a deposit or monthly rent" })
  .refine((v) => v.maxLeaseMonths === null || v.maxLeaseMonths >= v.minLeaseMonths, { path: ["maxLeaseMonths"], message: "Max is below min" })
  .refine((v) => !v.acceptsSemesterLease || v.minLeaseMonths <= 6, { path: ["acceptsSemesterLease"], message: "Semester leases need a minimum of 6 months or less" })
  .transform((v) => ({ ...v, isSemiBasement: v.floor < 0 }));

export type NewListingForm = z.input<typeof newListingSchema>;
