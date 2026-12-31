import { z } from 'zod';

export const USER_ROLES = {
  CITIZEN: 'CITIZEN',
  AUTHORITY: 'AUTHORITY',
  DISTRICT_ADMIN: 'DISTRICT_ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const COMPLAINT_STATUSES = [
  'SUBMITTED',
  'RECEIVED',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_INFORMATION',
  'RESOLVED',
  'CITIZEN_FEEDBACK',
  'CLOSED',
  'REOPENED',
  'ESCALATED',
  'TRANSFERRED',
  'REJECTED',
] as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const PRIORITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const AREA_TYPES = ['URBAN', 'RURAL'] as const;
export type AreaType = (typeof AREA_TYPES)[number];

export const VERIFICATION_STATUSES = [
  'VERIFIED',
  'VERIFICATION_REQUIRED',
  'OUTDATED',
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const INVITATION_STATUSES = [
  'PENDING',
  'REDEEMED',
  'APPROVED',
  'REJECTED',
  'REVOKED',
  'EXPIRED',
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const LANGUAGES = ['en', 'hi'] as const;
export type AppLanguage = (typeof LANGUAGES)[number];

export interface DistrictCodeMeta {
  code: string;
  nameEn: string;
  nameHi: string;
  divisionEn: string;
  divisionHi: string;
}

export const TEN_DISTRICTS_META: DistrictCodeMeta[] = [
  { code: 'GKP', nameEn: 'Gorakhpur', nameHi: 'गोरखपुर', divisionEn: 'Gorakhpur Division', divisionHi: 'गोरखपुर मंडल' },
  { code: 'LKO', nameEn: 'Lucknow', nameHi: 'लखनऊ', divisionEn: 'Lucknow Division', divisionHi: 'लखनऊ मंडल' },
  { code: 'VNS', nameEn: 'Varanasi', nameHi: 'वाराणसी (बनारस)', divisionEn: 'Varanasi Division', divisionHi: 'वाराणसी मंडल' },
  { code: 'PRY', nameEn: 'Prayagraj', nameHi: 'प्रयागराज', divisionEn: 'Prayagraj Division', divisionHi: 'प्रयागराज मंडल' },
  { code: 'MRT', nameEn: 'Meerut', nameHi: 'मेरठ', divisionEn: 'Meerut Division', divisionHi: 'मेरठ मंडल' },
  { code: 'KNP', nameEn: 'Kanpur Nagar', nameHi: 'कानपुर नगर', divisionEn: 'Kanpur Division', divisionHi: 'कानपुर मंडल' },
  { code: 'AYO', nameEn: 'Ayodhya', nameHi: 'अयोध्या', divisionEn: 'Ayodhya Division', divisionHi: 'अयोध्या मंडल' },
  { code: 'AGR', nameEn: 'Agra', nameHi: 'आगरा', divisionEn: 'Agra Division', divisionHi: 'आगरा मंडल' },
  { code: 'MBD', nameEn: 'Moradabad', nameHi: 'मुरादाबाद', divisionEn: 'Moradabad Division', divisionHi: 'मुरादाबाद मंडल' },
  { code: 'BLY', nameEn: 'Bareilly', nameHi: 'बरेली', divisionEn: 'Bareilly Division', divisionHi: 'बरेली मंडल' },
];

export const registerCitizenSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180),
    mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must include an uppercase letter')
      .regex(/[a-z]/, 'Password must include a lowercase letter')
      .regex(/\d/, 'Password must include a number'),
    confirmPassword: z.string(),
    districtId: z.string().min(1),
    preferredLanguage: z.enum(LANGUAGES).default('en'),
    address: z.string().trim().max(300).optional(),
    captchaToken: z.string().min(1, 'CAPTCHA verification is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(180),
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().optional().default(false),
  captchaToken: z.string().min(1, 'CAPTCHA verification is required'),
});

export const createComplaintSchema = z.object({
  districtId: z.string().min(1),
  areaType: z.enum(AREA_TYPES),
  tehsilId: z.string().optional().nullable(),
  blockId: z.string().optional().nullable(),
  wardId: z.string().optional().nullable(),
  gramPanchayatId: z.string().optional().nullable(),
  locality: z.string().trim().min(2).max(200),
  categoryId: z.string().min(1),
  title: z.string().trim().min(5).max(180),
  description: z.string().trim().min(15).max(4000),
  manualAddress: z.string().trim().min(4).max(300),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  preferredLanguage: z.enum(LANGUAGES).default('en'),
  gpsConsentGranted: z.boolean().optional().default(false),
});

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message?: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
