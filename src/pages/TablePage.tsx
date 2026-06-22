import tableLogo from "../../195440.png";
import { t } from "@/data/copy";
import { useAppStore } from "@/store/useAppStore";
import type { MetricRange } from "@/types/models";
import { buildRankSections, formatDisplayDate, getStatsForRange, providerIcon, warningLabel } from "@/utils/staff";

const ranges: MetricRange[] = ["weekly", "monthly", "total"];

export default function TablePage() {
  const locale = useAppStore((state) => state.locale);
  const ranks = useAppStore((state) => state.ranks);
  const tags = useAppStore((state) => state.tags);
  const staff = useAppStore((state) => state.staff);
  const metricRange = useAppStore((state) => state.metricRange);
  const setMetricRange = useAppStore((state) => state.setMetricRange);
  const sections = buildRankSections(ranks, staff);
  const edgeAlign = locale === "ar" ? "text-right" : "text-left";
  const tagAlign = locale === "ar" ? "justify-end" : "justify-start";

  return (
    <div className="relative overflow-hidden">
      <img
        src={tableLogo}
        alt="Nomad Logo"
        className="pointer-events-none fixed left-1/2 top-1/2 z-0 w-[760px] max-w-[95vw] -translate-x-1/2 -translate-y-1/2 opacity-[0.12] mix-blend-screen md:w-[1080px]"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 md:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.45em] text-[#dbc8a7]/70">{t(locale, "table")}</p>
            <h1 className="mt-2 font-serif text-3xl text-white">{t(locale, "members")}</h1>
          </div>
          <div className="flex rounded-full border border-white/10 bg-[#131313] p-1">
            {ranges.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setMetricRange(range)}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  metricRange === range ? "bg-[#c7b28b] text-black" : "text-white/65 hover:text-white"
                }`}
              >
                {t(locale, range)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {sections.map(({ rank, members }) => (
            <section key={rank.id} className="rounded-[28px] border border-white/10 bg-[#101010]/90 p-5 shadow-[0_18px_45px_rgba(0,0,0,0.2)] backdrop-blur-[2px]">
              <div className="mb-4 flex items-center gap-3">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: rank.color }} />
                <h2 className="font-serif text-2xl text-white">{rank.name}</h2>
              </div>

              {members.length ? (
                <div className="overflow-x-auto">
                  <table className="min-w-[980px] md:min-w-[1180px] table-fixed border-separate border-spacing-y-3 text-sm">
                    <thead className="text-white/45">
                      <tr>
                        <th className={`w-[28%] px-3 py-2 md:w-[22%] ${edgeAlign}`}>{t(locale, "name")}</th>
                        <th className={`hidden w-[14%] px-3 py-2 md:table-cell ${edgeAlign}`}>{t(locale, "rank")}</th>
                        <th className="w-[8%] px-3 py-2 text-center">{t(locale, "points")}</th>
                        <th className="w-[8%] px-3 py-2 text-center">{t(locale, "tickets")}</th>
                        <th className="w-[8%] px-3 py-2 text-center">{t(locale, "hours")}</th>
                        <th className="w-[12%] px-3 py-2 text-center">{t(locale, "lastPromotion")}</th>
                        <th className="w-[12%] px-3 py-2 text-center">{t(locale, "lastWarning")}</th>
                        <th className="w-[10%] px-3 py-2 text-center">{t(locale, "warningLevel")}</th>
                        <th className={`w-[14%] px-3 py-2 ${edgeAlign}`}>{t(locale, "tags")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((member) => {
                        const stats = getStatsForRange(member, metricRange);
                        return (
                          <tr key={member.id} className="rounded-2xl bg-white/[0.03] text-white/80">
                            <td className={`rounded-s-2xl px-3 py-4 ${edgeAlign}`}>
                              <div className={`flex items-center gap-3 ${locale === "ar" ? "flex-row-reverse" : ""}`}>
                                <img src={member.avatarUrl} alt={member.name} className="h-11 w-11 rounded-full border border-white/10" />
                                <div className="min-w-0">
                                  <div className="font-medium text-white">{member.name}</div>
                                  <div className="truncate text-xs text-white/45">
                                    {providerIcon(member.provider)} · {member.email}
                                  </div>
                                  <div className="mt-2 md:hidden">
                                    <span
                                      className="inline-flex max-w-full rounded-full px-3 py-1 text-xs font-medium text-black"
                                      style={{ backgroundColor: rank.color }}
                                    >
                                      {rank.name}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className={`hidden px-3 py-4 md:table-cell ${edgeAlign}`}>
                              <span
                                className="inline-flex max-w-full rounded-full px-3 py-1 text-xs font-medium text-black"
                                style={{ backgroundColor: rank.color }}
                              >
                                {rank.name}
                              </span>
                            </td>
                            <td className="px-3 py-4 text-center font-medium">{stats.points}</td>
                            <td className="px-3 py-4 text-center font-medium">{stats.tickets}</td>
                            <td className="px-3 py-4 text-center font-medium">{stats.hours}</td>
                            <td className="px-3 py-4 text-center whitespace-nowrap">{formatDisplayDate(member.lastPromotionAt, locale)}</td>
                            <td className="px-3 py-4 text-center whitespace-nowrap">{formatDisplayDate(member.lastWarningAt, locale)}</td>
                            <td className="px-3 py-4 text-center">{t(locale, warningLabel(member.warningLevel))}</td>
                            <td className={`rounded-e-2xl px-3 py-4 ${edgeAlign}`}>
                              <div className={`flex flex-wrap gap-2 ${tagAlign}`}>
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
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-white/45">{t(locale, "emptyTable")}</p>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
