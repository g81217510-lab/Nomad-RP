export type Locale = "ar" | "en";
export type ProviderType = "email" | "discord" | "steam";
export type WarningLevel = 0 | 1 | 2 | 3;
export type MetricRange = "weekly" | "monthly" | "total";
export type AuthErrorCode = "discordMissingManagement" | "discordNotInServer" | "discordOauthFailed" | "discordConfigMissing" | "discordOauthCancelled";
export type ModerationActionStatus = "pending" | "success" | "failed";

export interface PermissionMap {
  viewTable: boolean;
  viewProfiles: boolean;
  accessAdminPanel: boolean;
  editMembers: boolean;
  editRanks: boolean;
  editTags: boolean;
  editMetrics: boolean;
}

export interface RankRecord {
  id: string;
  name: string;
  color: string;
  order: number;
  permissions: PermissionMap;
}

export interface TagRecord {
  id: string;
  label: string;
  color: string;
}

export interface PeriodStats {
  points: number;
  tickets: number;
  hours: number;
}

export interface StaffRecord {
  id: string;
  externalId?: string;
  name: string;
  avatarUrl: string;
  provider: ProviderType;
  email: string;
  role: "owner" | "manager" | "staff";
  siteAccess: boolean;
  rankId: string;
  tagIds: string[];
  warningLevel: WarningLevel;
  lastPromotionAt: string;
  lastWarningAt: string;
  weekly: PeriodStats;
  monthly: PeriodStats;
  total: PeriodStats;
}

export interface SessionUser {
  id: string;
  externalId?: string;
  name: string;
  avatarUrl: string;
  email: string;
  provider: ProviderType;
  role: StaffRecord["role"];
  siteAccess: boolean;
  rankId: string;
}

export interface ActionLogRecord {
  id: string;
  action: "delete" | "promote" | "demote" | "grantAccess" | "revokeAccess" | "discordBan";
  targetMemberId: string;
  targetName: string;
  actorId: string;
  actorName: string;
  details: string;
  createdAt: string;
}

export interface ModerationActionRecord {
  id: string;
  type: "discordBan";
  status: ModerationActionStatus;
  targetMemberId: string;
  targetDiscordUserId: string;
  targetName: string;
  guildId: string;
  reason: string;
  createdAt: string;
  createdById: string;
  createdByName: string;
  processedAt?: string;
  errorMessage?: string;
}

export interface AppSettings {
  defaultLocale: Locale;
  heroVideoUrl: string;
}

export interface RemotePayload {
  settings?: AppSettings;
  ranks?: RankRecord[];
  tags?: TagRecord[];
  staff?: StaffRecord[];
  actionLogs?: ActionLogRecord[];
  moderationActions?: ModerationActionRecord[];
}

export interface CopyValue {
  ar: string;
  en: string;
}
