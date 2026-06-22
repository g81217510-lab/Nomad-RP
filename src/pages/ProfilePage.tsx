import { t } from "@/data/copy";
import { useAppStore } from "@/store/useAppStore";
import type { MetricRange } from "@/types/models";
import { formatDisplayDate, getStatsForRange, rankNameById } from "@/utils/staff";

const ranges: MetricRange[] = ["weekly", "monthly", "total"];

export default function ProfilePage() {
  const locale = useAppStore((state) => state.locale);
  const sessionUser = useAppStore((state) => state.sessionUser);
  const staff = useAppStore((state) => state.staff);
  const tags = useAppStore((state) => state.tags);
  const ranks = useAppStore((state) => state.ranks);
  const metricRange = useAppStore((state) => state.metricRange);
  const setMetricRange = useAppStore((state) => state.setMetricRange);

  if (!sessionUser) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 md:px-8">
        <div className="rounded-[28px] border border-white/10 bg-[#111111] p-8 text-white/65">{t(locale, "noSession")}</div>
      </div>
    );
  }

  const member = staff.find((entry) => entry.id === sessionUser.id);
  const rank = rankNameById(ranks, sessionUser.rankId);

  if (!member || !rank) {
    return null;
  }

  const stats = getStatsForRange(member, metricRange);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-[32px] border border-white/10 bg-[#101010] p-7">
          <div className="flex flex-wrap items-center gap-5">
            <img src={member.avatarUrl} alt={member.name} className="h-24 w-24 rounded-full border border-white/10" />
            <div>
              <p className="text-xs uppercase tracking-[0.45em] text-[#dbc8a7]/70">{t(locale, "profile")}</p>
              <h1 className="mt-2 font-serif text-3xl text-white">{member.name}</h1>
              <div className="mt-3 inline-flex rounded-full px-4 py-2 text-sm font-medium text-black" style={{ backgroundColor: rank.color }}>
                {rank.name}
              </div>
            </div>
          </div>

          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/65">{t(locale, "profileSummary")}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            {ranges.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setMetricRange(range)}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  metricRange === range ? "bg-[#c7b28b] text-black" : "border border-white/10 text-white/65"
                }`}
              >
                {t(locale, range)}
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="rounded-3xl border border-white/10 bg-black/20 p-5">
              <p className="text-xs uppercase tracking-[0.35em] text-white/45">{t(locale, "points")}</p>
              <p className="mt-3 text-3xl text-white">{stats.points}</p>
            </article>
            <article className="rounded-3xl border border-white/10 bg-black/20 p-5">
              <p className="text-xs uppercase tracking-[0.35em] text-white/45">{t(locale, "tickets")}</p>
              <p className="mt-3 text-3xl text-white">{stats.tickets}</p>
            </article>
            <article className="rounded-3xl border border-white/10 bg-black/20 p-5">
              <p className="text-xs uppercase tracking-[0.35em] text-white/45">{t(locale, "hours")}</p>
              <p className="mt-3 text-3xl text-white">{stats.hours}</p>
            </article>
          </div>
        </section>

        <section className="rounded-[32px] border border-white/10 bg-[#101010] p-7">
          <h2 className="font-serif text-2xl text-white">{t(locale, "permissions")}</h2>
          <div className="mt-5 space-y-3">
            {Object.entries(rank.permissions).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between rounded-2xl border border-white/10 px-4 py-3 text-sm">
                <span className="text-white/60">{key}</span>
                <span className={value ? "text-[#dbc8a7]" : "text-white/35"}>{value ? "ON" : "OFF"}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">
              <div>{t(locale, "lastPromotion")}</div>
              <div className="mt-2 text-white">{formatDisplayDate(member.lastPromotionAt, locale)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">
              <div>{t(locale, "lastWarning")}</div>
              <div className="mt-2 text-white">{formatDisplayDate(member.lastWarningAt, locale)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/70">
              <div>{t(locale, "tags")}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {member.tagIds.map((tagId) => {
                  const tag = tags.find((entry) => entry.id === tagId);
                  if (!tag) {
                    return null;
                  }
                  return (
                    <span key={tag.id} className="rounded-full px-3 py-1 text-xs text-black" style={{ backgroundColor: tag.color }}>
                      {tag.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
