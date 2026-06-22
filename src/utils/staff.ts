import type { MetricRange, ProviderType, RankRecord, StaffRecord, WarningLevel } from "@/types/models";

export function getStatsForRange(member: StaffRecord, range: MetricRange) {
  if (range === "weekly") {
    return member.weekly;
  }
  if (range === "monthly") {
    return member.monthly;
  }
  return member.total;
}

export function buildRankSections(ranks: RankRecord[], staff: StaffRecord[]) {
  return [...ranks]
    .sort((first, second) => first.order - second.order)
    .map((rank) => ({
      rank,
      members: staff.filter((member) => member.rankId === rank.id),
    }));
}

export function warningLabel(level: WarningLevel) {
  if (level === 1) {
    return "warning1";
  }
  if (level === 2) {
    return "warning2";
  }
  if (level === 3) {
    return "warning3";
  }
  return "warning0";
}

export function providerIcon(provider: ProviderType) {
  if (provider === "discord") {
    return "D";
  }
  if (provider === "steam") {
    return "S";
  }
  return "E";
}

export function formatDisplayDate(value: string, locale: "ar" | "en") {
  const language = locale === "ar" ? "ar-EG" : "en-US";
  return new Intl.DateTimeFormat(language, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function rankNameById(ranks: RankRecord[], rankId: string) {
  return ranks.find((rank) => rank.id === rankId);
}

export function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
