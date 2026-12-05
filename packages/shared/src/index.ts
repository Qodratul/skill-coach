import { z } from "zod";
export const ImprovementItemSchema = z.object({
  title: z.string().min(3),
  problem: z.string().min(10),
  why_it_matters: z.string().min(10),
  example_fix: z.string().min(5),
  location: z.string().optional(),
});
export const ReviewOutputSchema = z.object({
  summary: z.string().min(20),
  scores: z.record(z.string(), z.number().min(1).max(10)),
  strengths: z.array(z.string()).min(2),
  improvements: z.array(ImprovementItemSchema),
  next_steps: z.tuple([z.string(), z.string(), z.string()]),
  comparison: z
    .object({
      score_delta: z.record(z.string(), z.number()).optional(),
      progress_commentary: z.string(),
    })
    .nullable()
    .optional(),
});

export type ReviewOutput = z.infer<typeof ReviewOutputSchema>;

// HTTP contracts. Database status values are normalized only when parsed by clients.
export const ReviewStatusSchema = z.enum([
  "queued",
  "processing",
  "done",
  "failed",
]);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;
export const WireStatusSchema = z
  .enum(["QUEUED", "PROCESSING", "DONE", "FAILED"])
  .transform((status) => ReviewStatusSchema.parse(status.toLowerCase()));
export const SkillTypeSchema = z.enum(["UI", "CODE", "ESSAY"]);
export const SkillFieldSchema = z.enum([
  "UI_UX",
  "SOFTWARE_ENGINEERING",
  "WRITING",
]);
export const CritiqueToneSchema = z.enum(["FRIENDLY", "STANDARD", "BLUNT"]);
export const ApiMetaSchema = z.object({
  requestId: z.string(),
  timestamp: z.string(),
});
export const ApiErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
  meta: ApiMetaSchema.optional(),
});
export const ApiEnvelopeSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
  meta: ApiMetaSchema.optional(),
});
export const LoginInputSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().max(128),
});
export const DeleteAccountInputSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("password"), password: z.string().min(1).max(128) }),
  z.object({ method: z.literal("google"), credential: z.string().min(1).max(10000) }),
]);
export type DeleteAccountInput = z.infer<typeof DeleteAccountInputSchema>;
export const TERMS_VERSION = "terms-v3" as const;
export const PRIVACY_NOTICE_VERSION = "privacy-v3" as const;
export const RegisterInputSchema = z.object({
  email: z.string().email().max(255),
  username: z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(10).max(128),
  displayName: z.string().min(1).max(100),
  termsVersion: z.literal(TERMS_VERSION),
  privacyNoticeVersion: z.literal(PRIVACY_NOTICE_VERSION),
  adultConfirmed: z.literal(true),
});
export const GoogleAuthInputSchema = z.object({
  credential: z.string().min(1).max(10000),
  termsVersion: z.literal(TERMS_VERSION).optional(),
  privacyNoticeVersion: z.literal(PRIVACY_NOTICE_VERSION).optional(),
  adultConfirmed: z.literal(true).optional(),
});
export const AuthUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  username: z.string(),
  displayName: z.string(),
});
export const AccessTokenSchema = z.object({ accessToken: z.string() });
export const TokenPairSchema = AccessTokenSchema.extend({
  refreshToken: z.string().optional(),
});
export const AuthResultSchema = AccessTokenSchema.extend({
  user: AuthUserSchema,
});
export const RegistrationResultSchema = z.object({
  verificationRequired: z.literal(true),
  emailSent: z.boolean(),
});
export const EmailVerificationResultSchema = z.object({
  verified: z.literal(true),
});
export const ResendVerificationResultSchema = z.object({
  requestAccepted: z.literal(true),
});
export const GoogleAuthResultSchema = AuthResultSchema.extend({
  isNewUser: z.boolean(),
});
export const GoogleLinkResultSchema = z.object({ linked: z.literal(true) });
export const ProfileSchema = AuthUserSchema.extend({
  skillField: SkillFieldSchema.nullable(),
  level: z.string().nullable(),
  critiqueTone: CritiqueToneSchema,
  createdAt: z.string().optional(),
  hasGoogleLogin: z.boolean(),
  hasPassword: z.boolean(),
  isAdmin: z.boolean(),
});
export const UpdateProfileInputSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  skillField: SkillFieldSchema.nullable().optional(),
  level: z.string().max(50).nullable().optional(),
  critiqueTone: CritiqueToneSchema.optional(),
});
export const QuotaSchema = z.object({
  used: z.number(),
  limit: z.number(),
  remaining: z.number(),
  purchasedCredits: z.number().int().nonnegative(),
  resetAt: z.string(),
});
export const QuotaPackageSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  reviewCredits: z.number().int().positive(),
  priceIdr: z.number().int().positive(),
});
export const ManualPurchaseStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "REJECTED",
]);
export const PaymentSettingsSchema = z.object({
  bankName: z.string().nullable(),
  accountName: z.string().nullable(),
  accountNumber: z.string().nullable(),
  instructions: z.string().nullable(),
  qrisAvailable: z.boolean(),
});
export const QrisViewSchema = z.object({
  url: z.string().url(),
  expiresIn: z.number().int().positive(),
});
export const QrisUploadSchema = z.object({
  uploadUrl: z.string().url(),
  fileKey: z.string().startsWith("payment-qris/"),
  method: z.literal("PUT"),
  headers: z.object({ "Content-Type": z.string() }),
  expiresIn: z.number().int().positive(),
});
export const ManualPurchaseSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  packageName: z.string(),
  reviewCredits: z.number().int().positive(),
  amountIdr: z.number().int().positive(),
  status: ManualPurchaseStatusSchema,
  bankNameSnapshot: z.string().nullable(),
  accountNameSnapshot: z.string().nullable(),
  accountNumberSnapshot: z.string().nullable(),
  instructionsSnapshot: z.string().nullable(),
  qrisAvailable: z.boolean(),
  payerName: z.string().nullable(),
  transferReference: z.string().nullable(),
  submittedAt: z.string().nullable(),
  adminNote: z.string().nullable(),
  confirmedAt: z.string().nullable(),
  createdAt: z.string(),
});
export const BillingOverviewSchema = z.object({
  purchasedCredits: z.number().int().nonnegative(),
  packages: z.array(QuotaPackageSchema),
  paymentSettings: PaymentSettingsSchema.nullable(),
  purchases: z.array(ManualPurchaseSchema),
});
export const PurchaseActionSchema = z.object({
  alreadyConfirmed: z.boolean().optional(),
  rejected: z.literal(true).optional(),
});
export const AdminQuotaPackageSchema = QuotaPackageSchema.extend({
  active: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export const AdminPurchaseSchema = ManualPurchaseSchema.extend({
  user: z.object({
    email: z.string(),
    displayName: z.string(),
    username: z.string(),
  }),
});
export const AdminPaymentDashboardSchema = z.object({
  packages: z.array(AdminQuotaPackageSchema),
  settings: PaymentSettingsSchema.nullable(),
  purchases: z.array(AdminPurchaseSchema),
  pendingCount: z.number().int().nonnegative(),
});
export const CreateProjectInputSchema = z.object({
  title: z.string().min(1).max(150),
  description: z.string().max(10000).optional(),
  goal: z.string().max(10000).optional(),
  skillType: SkillTypeSchema,
});
export const UpdateProjectInputSchema = z.object({
  title: z.string().min(1).max(150).optional(),
  description: z.string().max(10000).nullable().optional(),
  goal: z.string().max(10000).nullable().optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).optional(),
});
export const ReviewSchema = z.object({
  id: z.string(),
  versionId: z.string(),
  summary: ReviewOutputSchema.shape.summary,
  scores: ReviewOutputSchema.shape.scores,
  strengths: ReviewOutputSchema.shape.strengths,
  improvements: ReviewOutputSchema.shape.improvements,
  nextSteps: ReviewOutputSchema.shape.next_steps,
  comparison: ReviewOutputSchema.shape.comparison,
  model: z.string(),
  promptVersion: z.string(),
  tokensIn: z.number(),
  tokensOut: z.number(),
  costEstimate: z.string(),
  createdAt: z.string(),
});
export const VersionSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  versionNumber: z.number(),
  fileKey: z.string().nullable(),
  fileType: z.string().nullable(),
  textContent: z.string().nullable(),
  status: WireStatusSchema,
  errorMessage: z.string().nullable(),
  createdAt: z.string(),
  review: ReviewSchema.nullable().optional(),
});
export const VersionPreviewSchema = z.object({
  url: z.string().url(),
  fileType: z.string(),
  expiresIn: z.number(),
});
export const ProjectSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  goal: z.string().nullable(),
  skillType: SkillTypeSchema,
  visibility: z.string(),
  createdAt: z.string(),
  _count: z.object({ versions: z.number() }).optional(),
  versions: z.array(VersionSchema).optional(),
});
export const ProjectsPageSchema = z.object({
  items: z.array(ProjectSchema),
  nextCursor: z.string().nullable(),
});
export const FileTypeSchema = z.enum([
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
export const UploadPresignSchema = z.object({
  uploadUrl: z.string().url(),
  method: z.literal("PUT"),
  headers: z.object({
    "Content-Type": z.string(),
    "Content-Length": z.string(),
  }),
  fileKey: z.string(),
  expiresIn: z.number(),
  maxBytes: z.number(),
});
export const CreateVersionInputSchema = z
  .object({
    textContent: z.string().max(500000).optional(),
    fileKey: z.string().max(500).optional(),
    fileType: FileTypeSchema.optional(),
  })
  .refine(
    (v) => Boolean(v.textContent || v.fileKey),
    "textContent atau fileKey wajib diisi",
  )
  .refine(
    (v) => !v.fileKey || Boolean(v.fileType),
    "fileType wajib diisi saat menggunakan fileKey",
  );
export const RetryVersionSchema = z.object({
  id: z.string(),
  status: WireStatusSchema,
});
export const ProgressSchema = z.array(
  z.object({
    versionId: z.string(),
    versionNumber: z.number(),
    createdAt: z.string(),
    scores: z.record(z.string(), z.number()).optional(),
  }),
);
export const FeedbackInputSchema = z.object({
  helpful: z.boolean(),
  comment: z.string().max(2000).optional(),
});
export const FeedbackSchema = z.object({
  id: z.string(),
  reviewId: z.string(),
  userId: z.string(),
  helpful: z.boolean(),
  comment: z.string().nullable(),
  createdAt: z.string(),
});
export const PublicReviewSchema = z.object({
  id: z.string(),
  summary: ReviewOutputSchema.shape.summary,
  scores: ReviewOutputSchema.shape.scores,
  strengths: ReviewOutputSchema.shape.strengths,
  improvements: ReviewOutputSchema.shape.improvements,
  nextSteps: ReviewOutputSchema.shape.next_steps,
  comparison: ReviewOutputSchema.shape.comparison,
  createdAt: z.string(),
});
export const PublicVersionSchema = z.object({
  id: z.string(),
  versionNumber: z.number(),
  createdAt: z.string(),
  review: PublicReviewSchema.nullable(),
});
export const PublicProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  goal: z.string().nullable(),
  skillType: SkillTypeSchema,
  createdAt: z.string(),
  versions: z.array(PublicVersionSchema),
});
export const PortfolioSchema = z.object({
  username: z.string(),
  displayName: z.string(),
  skillField: SkillFieldSchema.nullable(),
  projects: z.array(PublicProjectSchema),
});
export const PublicProjectStorySchema = z.object({
  username: z.string(),
  displayName: z.string(),
  project: PublicProjectSchema,
});
export const DeletedSchema = z.object({ deleted: z.literal(true) });
export const AccountExportSchema = z.record(z.string(), z.unknown());
export const LoggedOutSchema = z.object({ loggedOut: z.literal(true) });
export type LoginInput = z.infer<typeof LoginInputSchema>;
export type RegisterInput = z.infer<typeof RegisterInputSchema>;
export type GoogleAuthInput = z.infer<typeof GoogleAuthInputSchema>;
export type TokenPair = z.infer<typeof TokenPairSchema>;
export type AccessToken = z.infer<typeof AccessTokenSchema>;
export type AuthResult = z.infer<typeof AuthResultSchema>;
export type Profile = z.infer<typeof ProfileSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>;
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectInputSchema>;
export type CreateVersionInput = z.infer<typeof CreateVersionInputSchema>;
export type FeedbackInput = z.infer<typeof FeedbackInputSchema>;
export type Version = z.infer<typeof VersionSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Review = z.infer<typeof ReviewSchema>;
export type PublicProject = z.infer<typeof PublicProjectSchema>;
export type PublicProjectStory = z.infer<typeof PublicProjectStorySchema>;
