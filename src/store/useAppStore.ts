import { create } from "zustand";
import { persist } from "zustand/middleware";
import { t } from "@/data/copy";
import { demoPasswords, seedRanks, seedSettings, seedStaff, seedTags } from "@/data/seed";
import { beginDiscordOauth, discordAvatarUrl, finishDiscordOauth, hasManagementRole } from "@/services/discord";
import { integrationConfig, loadRemoteData, remoteRegister, remoteSignIn, saveRemoteData } from "@/services/firebase";
import type {
  ActionLogRecord,
  AppSettings,
  AuthErrorCode,
  Locale,
  MetricRange,
  ModerationActionRecord,
  PermissionMap,
  ProviderType,
  RankRecord,
  SessionUser,
  StaffRecord,
  TagRecord,
} from "@/types/models";
import { createId, rankNameById } from "@/utils/staff";

interface LoginPayload {
  email: string;
  password: string;
}

interface AppStore {
  locale: Locale;
  metricRange: MetricRange;
  settings: AppSettings;
  ranks: RankRecord[];
  tags: TagRecord[];
  staff: StaffRecord[];
  actionLogs: ActionLogRecord[];
  moderationActions: ModerationActionRecord[];
  sessionUser: SessionUser | null;
  authErrorCode: AuthErrorCode | null;
  authBusy: boolean;
  syncStatus: "idle" | "done" | "failed";
  setLocale: (locale: Locale) => void;
  setMetricRange: (range: MetricRange) => void;
  hydrateRemoteData: () => Promise<void>;
  signInWithEmail: (payload: LoginPayload) => Promise<{ ok: boolean; message: string }>;
  registerWithEmail: (payload: LoginPayload) => Promise<{ ok: boolean; message: string }>;
  signInWithProvider: (provider: ProviderType) => Promise<void>;
  completeDiscordSignIn: (code: string, state: string) => Promise<{ ok: boolean; code?: AuthErrorCode }>;
  setAuthError: (code: AuthErrorCode | null) => void;
  clearAuthError: () => void;
  signOut: () => void;
  submitDiscordBan: (memberId: string, reason: string) => { ok: boolean; message: string };
  addMember: () => void;
  deleteMember: (id: string) => void;
  promoteMember: (id: string) => void;
  demoteMember: (id: string) => void;
  setMemberSiteAccess: (id: string, enabled: boolean) => void;
  updateMember: (id: string, patch: Partial<StaffRecord>) => void;
  addRank: () => void;
  updateRank: (id: string, patch: Partial<RankRecord>) => void;
  addTag: () => void;
  updateTag: (id: string, patch: Partial<TagRecord>) => void;
}

async function syncSnapshot(
  settings: AppSettings,
  ranks: RankRecord[],
  tags: TagRecord[],
  staff: StaffRecord[],
  actionLogs: ActionLogRecord[],
  moderationActions: ModerationActionRecord[],
) {
  return saveRemoteData({ settings, ranks, tags, staff, actionLogs, moderationActions });
}

function toSessionUser(member: StaffRecord): SessionUser {
  return {
    id: member.id,
    externalId: member.externalId,
    name: member.name,
    avatarUrl: member.avatarUrl,
    email: member.email,
    provider: member.provider,
    role: member.role,
    siteAccess: member.siteAccess,
    rankId: member.rankId,
  };
}

function defaultPermissions(): PermissionMap {
  return {
    viewTable: true,
    viewProfiles: true,
    accessAdminPanel: false,
    editMembers: false,
    editRanks: false,
    editTags: false,
    editMetrics: false,
  };
}

function getSafeStaffList(staff: StaffRecord[]) {
  return staff.length ? staff : seedStaff;
}

function normalizeRankName(name: string) {
  const prefix = "𝐍𝐓 | ";
  const rawName = name.replace(/^𝐍𝐓\s*\|\s*/u, "").trim();
  return `${prefix}${rawName || "New Rank"}`;
}

function normalizeMemberName(name: string) {
  const prefix = "𝐍𝐓 | ";
  const rawName = name.replace(/^𝐍𝐓\s*\|\s*/u, "").trim();
  return `${prefix}${rawName}`;
}

function normalizeRanks(ranks: RankRecord[]) {
  return ranks.map((rank) => ({
    ...rank,
    name: normalizeRankName(rank.name),
  }));
}

function normalizeStaffList(staff: StaffRecord[]) {
  return staff.map((member) => ({
    ...member,
    name: normalizeMemberName(member.name),
    siteAccess: member.siteAccess ?? (member.role === "owner" || member.role === "manager"),
  }));
}

function createActionLog(
  sessionUser: SessionUser | null,
  action: ActionLogRecord["action"],
  target: Pick<StaffRecord, "id" | "name">,
  details: string,
) {
  return {
    id: createId("log"),
    action,
    targetMemberId: target.id,
    targetName: target.name,
    actorId: sessionUser?.id ?? "system",
    actorName: sessionUser?.name ?? "System",
    details,
    createdAt: new Date().toISOString(),
  } satisfies ActionLogRecord;
}

function pushActionLog(actionLogs: ActionLogRecord[], entry: ActionLogRecord) {
  return [entry, ...actionLogs].slice(0, 50);
}

function getAdminRankId(ranks: RankRecord[]) {
  return ranks.find((rank) => rank.permissions.accessAdminPanel)?.id ?? ranks[ranks.length - 1]?.id ?? ranks[0]?.id ?? "support";
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      locale: seedSettings.defaultLocale,
      metricRange: "weekly",
      settings: seedSettings,
      ranks: seedRanks,
      tags: seedTags,
      staff: seedStaff,
      actionLogs: [],
      moderationActions: [],
      sessionUser: null,
      authErrorCode: null,
      authBusy: false,
      syncStatus: "idle",
      setLocale: (locale) => set({ locale }),
      setMetricRange: (metricRange) => set({ metricRange }),
      setAuthError: (authErrorCode) => set({ authErrorCode }),
      clearAuthError: () => set({ authErrorCode: null }),
      hydrateRemoteData: async () => {
        const payload = await loadRemoteData();
        if (!payload) {
          set({ syncStatus: "failed" });
          return;
        }
        const safeRanks = normalizeRanks(payload.ranks?.length ? payload.ranks : get().ranks);
        const safeTags = payload.tags?.length ? payload.tags : get().tags;
        const safeStaff = normalizeStaffList(payload.staff?.length ? payload.staff : getSafeStaffList(get().staff));
        const safeActionLogs = payload.actionLogs ?? get().actionLogs;
        const safeModerationActions = payload.moderationActions ?? get().moderationActions;
        set({
          settings: payload.settings ?? get().settings,
          ranks: safeRanks,
          tags: safeTags,
          staff: safeStaff,
          actionLogs: safeActionLogs,
          moderationActions: safeModerationActions,
          syncStatus: "done",
        });
      },
      signInWithEmail: async ({ email, password }) => {
        const remoteUser = await remoteSignIn(email, password);
        const safeStaff = normalizeStaffList(getSafeStaffList(get().staff));
        const member = safeStaff.find((entry) => entry.email.toLowerCase() === email.toLowerCase());
        if (remoteUser && member) {
          set({ sessionUser: toSessionUser(member), authErrorCode: null });
          return { ok: true, message: t(get().locale, "login") };
        }
        if (member && demoPasswords[email] === password) {
          set({ sessionUser: toSessionUser(member), authErrorCode: null });
          return { ok: true, message: t(get().locale, "login") };
        }
        if (demoPasswords[email] === password) {
          const fallbackMember = safeStaff.find((entry) => entry.role === "owner") ?? safeStaff[0];
          if (fallbackMember) {
            set({ staff: safeStaff, sessionUser: toSessionUser(fallbackMember), authErrorCode: null });
            return { ok: true, message: t(get().locale, "login") };
          }
        }
        return { ok: false, message: t(get().locale, "loginReady") };
      },
      registerWithEmail: async ({ email, password }) => {
        const existing = get().staff.find((entry) => entry.email.toLowerCase() === email.toLowerCase());
        if (existing) {
          return { ok: false, message: "Already exists" };
        }
        await remoteRegister(email, password);
        const rank = get().ranks[0];
        const member: StaffRecord = {
          id: createId("staff"),
          name: normalizeMemberName(email.split("@")[0]),
          avatarUrl: `https://api.dicebear.com/9.x/glass/svg?seed=${encodeURIComponent(email)}`,
          provider: "email",
          email,
          role: "staff",
          siteAccess: false,
          rankId: rank.id,
          tagIds: [],
          warningLevel: 0,
          lastPromotionAt: new Date().toISOString(),
          lastWarningAt: new Date().toISOString(),
          weekly: { points: 0, tickets: 0, hours: 0 },
          monthly: { points: 0, tickets: 0, hours: 0 },
          total: { points: 0, tickets: 0, hours: 0 },
        };
        const nextStaff = [...get().staff, member];
        const ok = await syncSnapshot(get().settings, get().ranks, get().tags, nextStaff, get().actionLogs, get().moderationActions);
        set({ staff: nextStaff, sessionUser: toSessionUser(member), authErrorCode: null, syncStatus: ok ? "done" : "failed" });
        return { ok: true, message: t(get().locale, "createAccount") };
      },
      signInWithProvider: async (provider) => {
        if (provider === "discord") {
          set({ authErrorCode: null });
          await beginDiscordOauth();
          return;
        }
        const safeStaff = getSafeStaffList(get().staff);
        const member = normalizeStaffList(safeStaff).find((entry) => entry.provider === provider) ?? safeStaff[0];
        if (!member) {
          return;
        }
        set({ staff: safeStaff, sessionUser: toSessionUser(member), authErrorCode: null });
      },
      completeDiscordSignIn: async (code, state) => {
        set({ authBusy: true, authErrorCode: null });
        try {
          const { profile, member } = await finishDiscordOauth(code, state);
          const managementCheck = hasManagementRole(member);
          if (managementCheck === null) {
            set({ sessionUser: null, authBusy: false, authErrorCode: "discordConfigMissing" });
            return { ok: false, code: "discordConfigMissing" };
          }
          if (!member) {
            set({ sessionUser: null, authBusy: false, authErrorCode: "discordNotInServer" });
            return { ok: false, code: "discordNotInServer" };
          }
          if (!managementCheck) {
            set({ sessionUser: null, authBusy: false, authErrorCode: "discordMissingManagement" });
            return { ok: false, code: "discordMissingManagement" };
          }

          const safeStaff = normalizeStaffList(getSafeStaffList(get().staff));
          const matchedMember =
            safeStaff.find((entry) => entry.externalId === profile.id) ??
            safeStaff.find((entry) => entry.email.toLowerCase() === (profile.email ?? "").toLowerCase());
          const adminRankId = getAdminRankId(get().ranks);
          const nextMember: StaffRecord =
            matchedMember ?? {
              id: createId("staff"),
              externalId: profile.id,
              name: normalizeMemberName(profile.global_name ?? profile.username),
              avatarUrl: discordAvatarUrl(profile),
              provider: "discord",
              email: profile.email ?? `discord-${profile.id}@nightstaff.gg`,
              role: "manager",
              siteAccess: true,
              rankId: adminRankId,
              tagIds: [],
              warningLevel: 0,
              lastPromotionAt: new Date().toISOString(),
              lastWarningAt: new Date().toISOString(),
              weekly: { points: 0, tickets: 0, hours: 0 },
              monthly: { points: 0, tickets: 0, hours: 0 },
              total: { points: 0, tickets: 0, hours: 0 },
            };

          const updatedMember: StaffRecord = {
            ...nextMember,
            externalId: profile.id,
            name: normalizeMemberName(profile.global_name ?? profile.username),
            avatarUrl: discordAvatarUrl(profile),
            provider: "discord",
            email: profile.email ?? nextMember.email,
            role: nextMember.role === "owner" ? "owner" : "manager",
            siteAccess: true,
            rankId: nextMember.rankId || adminRankId,
          };

          const staff = normalizeStaffList(
            matchedMember
              ? safeStaff.map((entry) => (entry.id === matchedMember.id ? { ...entry, ...updatedMember } : entry))
              : [...safeStaff, updatedMember],
          );
          const ok = await syncSnapshot(get().settings, get().ranks, get().tags, staff, get().actionLogs, get().moderationActions);
          set({
            staff,
            sessionUser: toSessionUser(updatedMember),
            authBusy: false,
            authErrorCode: null,
            syncStatus: ok ? "done" : "failed",
          });
          return { ok: true };
        } catch {
          set({ sessionUser: null, authBusy: false, authErrorCode: "discordOauthFailed" });
          return { ok: false, code: "discordOauthFailed" };
        }
      },
      submitDiscordBan: (memberId, reason) => {
        const targetMember = get().staff.find((entry) => entry.id === memberId);
        const actor = get().sessionUser;
        if (!targetMember?.externalId) {
          return { ok: false, message: t(get().locale, "discordBanNoDiscord") };
        }
        const moderationAction: ModerationActionRecord = {
          id: createId("mod"),
          type: "discordBan",
          status: "pending",
          targetMemberId: targetMember.id,
          targetDiscordUserId: targetMember.externalId,
          targetName: targetMember.name,
          guildId: integrationConfig.discordGuildId || "1225576614805635154",
          reason: reason.trim() || "Banned from site control panel",
          createdAt: new Date().toISOString(),
          createdById: actor?.id ?? "system",
          createdByName: actor?.name ?? "System",
        };
        const moderationActions = [moderationAction, ...get().moderationActions].slice(0, 100);
        const actionLogs = pushActionLog(
          get().actionLogs,
          createActionLog(actor, "discordBan", targetMember, `${targetMember.name} queued for Discord ban`),
        );
        set({ moderationActions, actionLogs });
        void syncSnapshot(get().settings, get().ranks, get().tags, get().staff, actionLogs, moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
        return { ok: true, message: t(get().locale, "discordBanQueued") };
      },
      signOut: () => set({ sessionUser: null, authErrorCode: null, authBusy: false }),
      addMember: () => {
        const fallbackRank = get().ranks[0];
        const nextMember: StaffRecord = {
          id: createId("staff"),
          name: normalizeMemberName(""),
          avatarUrl: "https://api.dicebear.com/9.x/glass/svg?seed=NewMember",
          provider: "email",
          email: `member-${Date.now()}@nightstaff.gg`,
          role: "staff",
          siteAccess: false,
          rankId: fallbackRank.id,
          tagIds: [],
          warningLevel: 0,
          lastPromotionAt: new Date().toISOString(),
          lastWarningAt: new Date().toISOString(),
          weekly: { points: 0, tickets: 0, hours: 0 },
          monthly: { points: 0, tickets: 0, hours: 0 },
          total: { points: 0, tickets: 0, hours: 0 },
        };
        const staff = [...get().staff, nextMember];
        set({ staff });
        void syncSnapshot(get().settings, get().ranks, get().tags, staff, get().actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      deleteMember: (id) => {
        const targetMember = get().staff.find((member) => member.id === id);
        if (!targetMember) {
          return;
        }
        const staff = get().staff.filter((member) => member.id !== id);
        const sessionUser = get().sessionUser?.id === id ? null : get().sessionUser;
        const actionLogs = pushActionLog(
          get().actionLogs,
          createActionLog(get().sessionUser, "delete", targetMember, `${targetMember.name} removed from staff list`),
        );
        set({ staff, sessionUser, actionLogs });
        void syncSnapshot(get().settings, get().ranks, get().tags, staff, actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      promoteMember: (id) => {
        const orderedRanks = [...get().ranks].sort((first, second) => first.order - second.order);
        const targetMember = get().staff.find((member) => member.id === id);
        if (!targetMember) {
          return;
        }
        const currentIndex = orderedRanks.findIndex((rank) => rank.id === targetMember.rankId);
        const nextRank = currentIndex >= 0 ? orderedRanks[currentIndex + 1] : null;
        if (!nextRank) {
          return;
        }
        const staff = get().staff.map((member) => (member.id === id ? { ...member, rankId: nextRank.id, lastPromotionAt: new Date().toISOString() } : member));
        const current = get().sessionUser;
        const sessionUser = current?.id === id ? { ...current, rankId: nextRank.id } : current;
        const actionLogs = pushActionLog(
          get().actionLogs,
          createActionLog(get().sessionUser, "promote", targetMember, `${targetMember.name} promoted to ${nextRank.name}`),
        );
        set({ staff, sessionUser, actionLogs });
        void syncSnapshot(get().settings, get().ranks, get().tags, staff, actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      demoteMember: (id) => {
        const orderedRanks = [...get().ranks].sort((first, second) => first.order - second.order);
        const targetMember = get().staff.find((member) => member.id === id);
        if (!targetMember) {
          return;
        }
        const currentIndex = orderedRanks.findIndex((rank) => rank.id === targetMember.rankId);
        const previousRank = currentIndex > 0 ? orderedRanks[currentIndex - 1] : null;
        if (!previousRank) {
          return;
        }
        const staff = get().staff.map((member) => (member.id === id ? { ...member, rankId: previousRank.id } : member));
        const current = get().sessionUser;
        const sessionUser = current?.id === id ? { ...current, rankId: previousRank.id } : current;
        const actionLogs = pushActionLog(
          get().actionLogs,
          createActionLog(get().sessionUser, "demote", targetMember, `${targetMember.name} demoted to ${previousRank.name}`),
        );
        set({ staff, sessionUser, actionLogs });
        void syncSnapshot(get().settings, get().ranks, get().tags, staff, actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      setMemberSiteAccess: (id, enabled) => {
        const targetMember = get().staff.find((member) => member.id === id);
        if (!targetMember) {
          return;
        }
        const staff = get().staff.map((member) => (member.id === id ? { ...member, siteAccess: enabled } : member));
        const current = get().sessionUser;
        const sessionUser = current?.id === id ? { ...current, siteAccess: enabled } : current;
        const actionLogs = pushActionLog(
          get().actionLogs,
          createActionLog(
            get().sessionUser,
            enabled ? "grantAccess" : "revokeAccess",
            targetMember,
            enabled ? `${targetMember.name} can now control the site` : `${targetMember.name} lost site control access`,
          ),
        );
        set({ staff, sessionUser, actionLogs });
        void syncSnapshot(get().settings, get().ranks, get().tags, staff, actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      updateMember: (id, patch) => {
        const staff = normalizeStaffList(
          get().staff.map((member) => (member.id === id ? { ...member, ...patch, name: patch.name ? normalizeMemberName(patch.name) : member.name } : member)),
        );
        const current = get().sessionUser;
        const updatedCurrent =
          current?.id === id
            ? {
                ...current,
                ...patch,
                name: patch.name ? normalizeMemberName(patch.name) : current.name,
                rankId: patch.rankId ?? current.rankId,
                siteAccess: patch.siteAccess ?? current.siteAccess,
              }
            : current;
        set({ staff, sessionUser: updatedCurrent ?? current });
        void syncSnapshot(get().settings, get().ranks, get().tags, staff, get().actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      addRank: () => {
        const ranks = [
          ...normalizeRanks(get().ranks),
          {
            id: createId("rank"),
            name: normalizeRankName("New Rank"),
            color: "#c8b38b",
            order: get().ranks.length + 1,
            permissions: defaultPermissions(),
          },
        ];
        set({ ranks });
        void syncSnapshot(get().settings, ranks, get().tags, get().staff, get().actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      updateRank: (id, patch) => {
        const ranks = normalizeRanks(
          get().ranks.map((rank) => (rank.id === id ? { ...rank, ...patch, name: patch.name ? normalizeRankName(patch.name) : rank.name } : rank)),
        );
        set({ ranks });
        void syncSnapshot(get().settings, ranks, get().tags, get().staff, get().actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      addTag: () => {
        const tags = [...get().tags, { id: createId("tag"), label: "New Tag", color: "#ffbd43" }];
        set({ tags });
        void syncSnapshot(get().settings, get().ranks, tags, get().staff, get().actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
      updateTag: (id, patch) => {
        const tags = get().tags.map((tag) => (tag.id === id ? { ...tag, ...patch } : tag));
        set({ tags });
        void syncSnapshot(get().settings, get().ranks, tags, get().staff, get().actionLogs, get().moderationActions).then((ok) => set({ syncStatus: ok ? "done" : "failed" }));
      },
    }),
    {
      name: "luka-staff-console",
      partialize: (state) => ({
        locale: state.locale,
        metricRange: state.metricRange,
        settings: state.settings,
        ranks: state.ranks,
        tags: state.tags,
        staff: state.staff,
        actionLogs: state.actionLogs,
        moderationActions: state.moderationActions,
        sessionUser: state.sessionUser,
      }),
      merge: (persisted, current) => {
        const next = { ...current, ...(persisted as Partial<AppStore>) };
        next.ranks = normalizeRanks(next.ranks);
        next.staff = normalizeStaffList(next.staff);
        if (next.sessionUser) {
          next.sessionUser = {
            ...next.sessionUser,
            name: normalizeMemberName(next.sessionUser.name),
          };
        }
        const activeRank = next.sessionUser ? rankNameById(next.ranks, next.sessionUser.rankId) : null;
        if (!activeRank && next.sessionUser) {
          next.sessionUser = null;
        }
        next.authErrorCode = null;
        next.authBusy = false;
        return next;
      },
    },
  ),
);
