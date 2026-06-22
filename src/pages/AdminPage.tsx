import { useEffect, useMemo, useState } from "react";
import { t } from "@/data/copy";
import { useAppStore } from "@/store/useAppStore";
import type { RankRecord, StaffRecord, TagRecord } from "@/types/models";
import { formatDisplayDate, rankNameById } from "@/utils/staff";

function SectionTitle({ title, summary }: { title: string; summary: string }) {
  return (
    <div className="mb-5">
      <h2 className="font-serif text-2xl text-white">{title}</h2>
      <p className="mt-2 text-sm leading-7 text-white/60">{summary}</p>
    </div>
  );
}

export default function AdminPage() {
  const locale = useAppStore((state) => state.locale);
  const sessionUser = useAppStore((state) => state.sessionUser);
  const ranks = useAppStore((state) => state.ranks);
  const tags = useAppStore((state) => state.tags);
  const staff = useAppStore((state) => state.staff);
  const actionLogs = useAppStore((state) => state.actionLogs);
  const moderationActions = useAppStore((state) => state.moderationActions);
  const syncStatus = useAppStore((state) => state.syncStatus);
  const addMember = useAppStore((state) => state.addMember);
  const deleteMember = useAppStore((state) => state.deleteMember);
  const promoteMember = useAppStore((state) => state.promoteMember);
  const demoteMember = useAppStore((state) => state.demoteMember);
  const submitDiscordBan = useAppStore((state) => state.submitDiscordBan);
  const setMemberSiteAccess = useAppStore((state) => state.setMemberSiteAccess);
  const updateMember = useAppStore((state) => state.updateMember);
  const addRank = useAppStore((state) => state.addRank);
  const updateRank = useAppStore((state) => state.updateRank);
  const addTag = useAppStore((state) => state.addTag);
  const updateTag = useAppStore((state) => state.updateTag);

  const activeRank = useMemo(() => {
    if (!sessionUser) {
      return null;
    }
    return rankNameById(ranks, sessionUser.rankId);
  }, [ranks, sessionUser]);
  const orderedRanks = useMemo(() => [...ranks].sort((first, second) => first.order - second.order), [ranks]);
  const sortedMembers = useMemo(() => {
    const rankOrderMap = new Map(orderedRanks.map((rank) => [rank.id, rank.order]));
    return [...staff].sort((first, second) => {
      const firstOrder = rankOrderMap.get(first.rankId) ?? 0;
      const secondOrder = rankOrderMap.get(second.rankId) ?? 0;
      if (firstOrder !== secondOrder) {
        return firstOrder - secondOrder;
      }
      return first.name.localeCompare(second.name);
    });
  }, [orderedRanks, staff]);

  const canAccess = Boolean(activeRank?.permissions.accessAdminPanel || sessionUser?.role === "owner" || sessionUser?.role === "manager" || sessionUser?.siteAccess);
  const [memberId, setMemberId] = useState(staff[0]?.id ?? "");
  const [rankId, setRankId] = useState(ranks[0]?.id ?? "");
  const [tagId, setTagId] = useState(tags[0]?.id ?? "");
  const [banReason, setBanReason] = useState("");
  const [banMessage, setBanMessage] = useState("");

  useEffect(() => {
    if (!staff.find((member) => member.id === memberId) && staff[0]) {
      setMemberId(staff[0].id);
    }
    if (!ranks.find((rank) => rank.id === rankId) && ranks[0]) {
      setRankId(ranks[0].id);
    }
    if (!tags.find((tag) => tag.id === tagId) && tags[0]) {
      setTagId(tags[0].id);
    }
  }, [memberId, rankId, ranks, staff, tagId, tags]);

  if (!canAccess) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 md:px-8">
        <div className="rounded-[28px] border border-white/10 bg-[#111111] p-8 text-white/65">{t(locale, "accessDenied")}</div>
      </div>
    );
  }

  const selectedMember = staff.find((member) => member.id === memberId) as StaffRecord;
  const selectedRank = ranks.find((rank) => rank.id === rankId) as RankRecord;
  const selectedTag = tags.find((tag) => tag.id === tagId) as TagRecord;
  const selectedMemberRankIndex = selectedMember ? orderedRanks.findIndex((rank) => rank.id === selectedMember.rankId) : -1;
  const higherRank = selectedMemberRankIndex >= 0 ? orderedRanks[selectedMemberRankIndex + 1] : null;
  const lowerRank = selectedMemberRankIndex > 0 ? orderedRanks[selectedMemberRankIndex - 1] : null;

  function handleDeleteMember() {
    if (!selectedMember) {
      return;
    }
    deleteMember(selectedMember.id);
    const fallback = sortedMembers.find((member) => member.id !== selectedMember.id);
    setMemberId(fallback?.id ?? "");
  }

  function handlePromoteMember() {
    if (!selectedMember || !higherRank) {
      return;
    }
    promoteMember(selectedMember.id);
  }

  function handleDemoteMember() {
    if (!selectedMember || !lowerRank) {
      return;
    }
    demoteMember(selectedMember.id);
  }

  function handleDiscordBan() {
    if (!selectedMember) {
      return;
    }
    const result = submitDiscordBan(selectedMember.id, banReason);
    setBanMessage(result.message);
    if (result.ok) {
      setBanReason("");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.45em] text-[#dbc8a7]/70">{t(locale, "admin")}</p>
          <h1 className="mt-2 font-serif text-3xl text-white">{t(locale, "admin")}</h1>
        </div>
        <div className="rounded-full border border-white/10 bg-[#121212] px-4 py-2 text-sm text-white/65">
          {t(locale, "syncStatus")}: {t(locale, syncStatus === "done" ? "syncDone" : syncStatus === "failed" ? "syncFailed" : "syncIdle")}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-[28px] border border-white/10 bg-[#101010] p-6 xl:col-span-2">
          <SectionTitle title={t(locale, "members")} summary={t(locale, "adminSummary")} />
          <div className="mb-4 flex flex-wrap gap-3">
            <select value={memberId} onChange={(event) => setMemberId(event.target.value)} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white">
              {sortedMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
            <button type="button" onClick={addMember} className="rounded-2xl bg-[#c7b28b] px-4 py-3 text-sm text-black">
              {t(locale, "addMember")}
            </button>
            {selectedMember ? (
              <button
                type="button"
                onClick={handleDeleteMember}
                className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 transition hover:bg-rose-500/15"
              >
                {t(locale, "deleteMember")}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handlePromoteMember}
              disabled={!higherRank}
              className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 transition hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t(locale, "promoteMember")}
            </button>
            <button
              type="button"
              onClick={handleDemoteMember}
              disabled={!lowerRank}
              className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100 transition hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t(locale, "demoteMember")}
            </button>
          </div>

          {selectedMember ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-white/10 bg-black/20 p-4 md:col-span-2">
                <div className="mb-2 text-sm text-[#dbc8a7]">{t(locale, "memberDirectory")}</div>
                <p className="mb-4 text-sm text-white/55">{t(locale, "selectMemberHint")}</p>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {sortedMembers.map((member) => {
                    const memberRank = rankNameById(ranks, member.rankId);
                    const active = member.id === selectedMember.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => setMemberId(member.id)}
                        className={`rounded-2xl border px-4 py-4 text-left transition ${
                          active ? "border-[#c7b28b]/50 bg-[#c7b28b]/10" : "border-white/10 bg-[#0b0b0b]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img src={member.avatarUrl} alt={member.name} className="h-11 w-11 rounded-full border border-white/10" />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-white">{member.name}</div>
                            <div className="truncate text-xs text-white/45">{member.email}</div>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <span
                            className="inline-flex rounded-full px-3 py-1 text-xs font-medium text-black"
                            style={{ backgroundColor: memberRank?.color ?? "#c7b28b" }}
                          >
                            {memberRank?.name ?? member.rankId}
                          </span>
                          <div className="flex items-center gap-2">
                            {member.siteAccess ? <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-200">{t(locale, "accessEnabled")}</span> : null}
                            <span className="text-xs text-white/45">{member.weekly.points} pts</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-black/20 p-4 md:col-span-2">
                <div className="mb-2 text-sm text-[#dbc8a7]">{t(locale, "accessControl")}</div>
                <p className="mb-4 text-sm text-white/55">{t(locale, "accessSummary")}</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setMemberSiteAccess(selectedMember.id, true)}
                    disabled={selectedMember.siteAccess}
                    className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 transition hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {t(locale, "grantAccess")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemberSiteAccess(selectedMember.id, false)}
                    disabled={!selectedMember.siteAccess || selectedMember.role === "owner"}
                    className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 transition hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {t(locale, "revokeAccess")}
                  </button>
                  <div className="rounded-2xl border border-white/10 px-4 py-3 text-sm text-white/70">
                    {selectedMember.siteAccess ? t(locale, "accessEnabled") : t(locale, "accessDisabled")}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {sortedMembers
                    .filter((member) => member.siteAccess)
                    .map((member) => (
                      <span key={member.id} className="rounded-full border border-white/10 bg-[#111111] px-3 py-2 text-xs text-white/80">
                        {member.name}
                      </span>
                    ))}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-black/20 p-4 md:col-span-2">
                <div className="mb-2 text-sm text-[#dbc8a7]">{t(locale, "discordBanPanel")}</div>
                <p className="mb-4 text-sm text-white/55">{t(locale, "discordBanSummary")}</p>
                <label className="block">
                  <span className="mb-2 block text-sm text-white/60">{t(locale, "discordBanReason")}</span>
                  <input
                    value={banReason}
                    onChange={(event) => setBanReason(event.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white"
                    placeholder={t(locale, "discordBanReason")}
                  />
                </label>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDiscordBan}
                    disabled={!selectedMember.externalId}
                    className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 transition hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {t(locale, "discordBanSubmit")}
                  </button>
                  <div className="text-sm text-white/60">{selectedMember.externalId ? selectedMember.externalId : t(locale, "discordBanNoDiscord")}</div>
                </div>
                {banMessage ? <div className="mt-3 text-sm text-[#dbc8a7]">{banMessage}</div> : null}
              </div>

              <label className="block">
                <span className="mb-2 block text-sm text-white/60">{t(locale, "name")}</span>
                <input value={selectedMember.name} onChange={(event) => updateMember(selectedMember.id, { name: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm text-white/60">{t(locale, "email")}</span>
                <input value={selectedMember.email} onChange={(event) => updateMember(selectedMember.id, { email: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm text-white/60">{t(locale, "rank")}</span>
                <select value={selectedMember.rankId} onChange={(event) => updateMember(selectedMember.id, { rankId: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white">
                  {ranks.map((rank) => (
                    <option key={rank.id} value={rank.id}>
                      {rank.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm text-white/60">{t(locale, "warningLevel")}</span>
                <select
                  value={selectedMember.warningLevel}
                  onChange={(event) => updateMember(selectedMember.id, { warningLevel: Number(event.target.value) as 0 | 1 | 2 | 3 })}
                  className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white"
                >
                  <option value={0}>{t(locale, "warning0")}</option>
                  <option value={1}>{t(locale, "warning1")}</option>
                  <option value={2}>{t(locale, "warning2")}</option>
                  <option value={3}>{t(locale, "warning3")}</option>
                </select>
              </label>

              {(["weekly", "monthly", "total"] as const).map((scope) => (
                <div key={scope} className="rounded-3xl border border-white/10 bg-black/20 p-4 md:col-span-2">
                  <div className="mb-3 text-sm text-[#dbc8a7]">{t(locale, scope)}</div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <input
                      type="number"
                      value={selectedMember[scope].points}
                      onChange={(event) => updateMember(selectedMember.id, { [scope]: { ...selectedMember[scope], points: Number(event.target.value) } } as Partial<StaffRecord>)}
                      className="rounded-2xl border border-white/10 bg-[#0b0b0b] px-4 py-3 text-white"
                    />
                    <input
                      type="number"
                      value={selectedMember[scope].tickets}
                      onChange={(event) => updateMember(selectedMember.id, { [scope]: { ...selectedMember[scope], tickets: Number(event.target.value) } } as Partial<StaffRecord>)}
                      className="rounded-2xl border border-white/10 bg-[#0b0b0b] px-4 py-3 text-white"
                    />
                    <input
                      type="number"
                      value={selectedMember[scope].hours}
                      onChange={(event) => updateMember(selectedMember.id, { [scope]: { ...selectedMember[scope], hours: Number(event.target.value) } } as Partial<StaffRecord>)}
                      className="rounded-2xl border border-white/10 bg-[#0b0b0b] px-4 py-3 text-white"
                    />
                  </div>
                </div>
              ))}

              <div className="rounded-3xl border border-white/10 bg-black/20 p-4 md:col-span-2">
                <div className="mb-3 text-sm text-[#dbc8a7]">{t(locale, "assignTag")}</div>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => {
                    const active = selectedMember.tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() =>
                          updateMember(selectedMember.id, {
                            tagIds: active ? selectedMember.tagIds.filter((id) => id !== tag.id) : [...selectedMember.tagIds, tag.id],
                          })
                        }
                        className={`rounded-full px-4 py-2 text-sm ${active ? "text-black" : "border border-white/10 text-white/70"}`}
                        style={active ? { backgroundColor: tag.color } : undefined}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="space-y-6">
          <div className="rounded-[28px] border border-white/10 bg-[#101010] p-6">
            <SectionTitle title={t(locale, "rank")} summary={t(locale, "featureOne")} />
            <div className="mb-4 flex flex-wrap gap-3">
              <select value={rankId} onChange={(event) => setRankId(event.target.value)} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white">
                {ranks.map((rank) => (
                  <option key={rank.id} value={rank.id}>
                    {rank.name}
                  </option>
                ))}
              </select>
              <button type="button" onClick={addRank} className="rounded-2xl bg-[#c7b28b] px-4 py-3 text-sm text-black">
                {t(locale, "addRank")}
              </button>
            </div>

            {selectedRank ? (
              <div className="space-y-3">
                <input value={selectedRank.name} onChange={(event) => updateRank(selectedRank.id, { name: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white" />
                <input value={selectedRank.color} onChange={(event) => updateRank(selectedRank.id, { color: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white" />
                <div className="grid gap-2">
                  {Object.entries(selectedRank.permissions).map(([key, value]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateRank(selectedRank.id, { permissions: { ...selectedRank.permissions, [key]: !value } })}
                      className="flex items-center justify-between rounded-2xl border border-white/10 px-4 py-3 text-sm text-white/75 transition hover:border-[#c7b28b]/40"
                    >
                      <span>{key}</span>
                      <span className={value ? "text-[#dbc8a7]" : "text-white/35"}>{value ? "ON" : "OFF"}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="rounded-[28px] border border-white/10 bg-[#101010] p-6">
            <SectionTitle title={t(locale, "tags")} summary={t(locale, "featureThree")} />
            <div className="mb-4 flex flex-wrap gap-3">
              <select value={tagId} onChange={(event) => setTagId(event.target.value)} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white">
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={addTag} className="rounded-2xl bg-[#c7b28b] px-4 py-3 text-sm text-black">
                {t(locale, "addTag")}
              </button>
            </div>

            {selectedTag ? (
              <div className="space-y-3">
                <input value={selectedTag.label} onChange={(event) => updateTag(selectedTag.id, { label: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white" />
                <input value={selectedTag.color} onChange={(event) => updateTag(selectedTag.id, { color: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white" />
                <div className="rounded-full px-4 py-3 text-center text-sm text-black" style={{ backgroundColor: selectedTag.color }}>
                  {selectedTag.label}
                </div>
              </div>
            ) : null}
          </div>

          <div className="rounded-[28px] border border-white/10 bg-[#101010] p-6">
            <SectionTitle title={t(locale, "activityLog")} summary={t(locale, "activitySummary")} />
            <div className="space-y-3">
              {actionLogs.length ? (
                actionLogs.slice(0, 8).map((entry) => (
                  <div key={entry.id} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-medium text-white">
                        {t(
                          locale,
                          entry.action === "delete"
                            ? "actionDelete"
                            : entry.action === "promote"
                              ? "actionPromote"
                              : entry.action === "demote"
                                ? "actionDemote"
                                : entry.action === "grantAccess"
                                  ? "actionGrantAccess"
                                  : entry.action === "discordBan"
                                    ? "actionDiscordBan"
                                    : "actionRevokeAccess",
                        )}
                      </div>
                      <div className="text-xs text-white/45">{formatDisplayDate(entry.createdAt, locale)}</div>
                    </div>
                    <div className="mt-2 text-sm text-white/70">{entry.targetName}</div>
                    <div className="mt-1 text-xs text-white/45">
                      {entry.actorName} · {entry.details}
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-white/45">{t(locale, "noActivity")}</div>
              )}
            </div>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-[#101010] p-6">
            <SectionTitle title={t(locale, "discordBanPanel")} summary={t(locale, "discordBanSummary")} />
            <div className="space-y-3">
              {moderationActions.length ? (
                moderationActions.slice(0, 8).map((entry) => (
                  <div key={entry.id} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-medium text-white">{entry.targetName}</div>
                      <div className="text-xs text-white/45">
                        {entry.status === "pending" ? t(locale, "discordBanPending") : entry.status === "success" ? t(locale, "discordBanSuccess") : t(locale, "discordBanFailed")}
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-white/55">{entry.reason}</div>
                    <div className="mt-1 text-xs text-white/45">
                      {entry.createdByName} · {formatDisplayDate(entry.createdAt, locale)}
                    </div>
                    {entry.errorMessage ? <div className="mt-2 text-xs text-rose-200">{entry.errorMessage}</div> : null}
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-white/45">{t(locale, "noDiscordBans")}</div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
