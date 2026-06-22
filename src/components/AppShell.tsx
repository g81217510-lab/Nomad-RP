import { Globe, LayoutDashboard, LogOut, User, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import AuthModal from "@/components/AuthModal";
import { t } from "@/data/copy";
import { integrationConfig } from "@/services/firebase";
import { useAppStore } from "@/store/useAppStore";
import { providerIcon, rankNameById } from "@/utils/staff";

export default function AppShell() {
  const location = useLocation();
  const locale = useAppStore((state) => state.locale);
  const sessionUser = useAppStore((state) => state.sessionUser);
  const authErrorCode = useAppStore((state) => state.authErrorCode);
  const authBusy = useAppStore((state) => state.authBusy);
  const ranks = useAppStore((state) => state.ranks);
  const setLocale = useAppStore((state) => state.setLocale);
  const signOut = useAppStore((state) => state.signOut);
  const hydrateRemoteData = useAppStore((state) => state.hydrateRemoteData);
  const completeDiscordSignIn = useAppStore((state) => state.completeDiscordSignIn);
  const setAuthError = useAppStore((state) => state.setAuthError);
  const clearAuthError = useAppStore((state) => state.clearAuthError);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const currentLanguageLabel = locale === "ar" ? t(locale, "arabicNative") : t(locale, "englishNative");

  useEffect(() => {
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    void hydrateRemoteData();
  }, [hydrateRemoteData]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    const state = params.get("state");
    const error = params.get("error");
    if (!code && !error) {
      return;
    }

    if (error) {
      setAuthError("discordOauthCancelled");
      window.history.replaceState({}, document.title, location.pathname);
      return;
    }

    if (!code || !state) {
      return;
    }

    void completeDiscordSignIn(code, state).finally(() => {
      window.history.replaceState({}, document.title, location.pathname);
      setAuthOpen(false);
      setAccountOpen(false);
    });
  }, [completeDiscordSignIn, location.pathname, location.search, setAuthError]);

  const activeRank = useMemo(() => {
    if (!sessionUser) {
      return null;
    }
    return rankNameById(ranks, sessionUser.rankId);
  }, [ranks, sessionUser]);

  const navItems = [
    { to: "/", label: t(locale, "home"), visible: true },
    { to: "/table", label: t(locale, "table"), visible: !!sessionUser },
  ];

  const accountLinks = [
    { to: "/profile", label: t(locale, "profile"), visible: !!sessionUser },
    {
      to: "/admin",
      label: t(locale, "admin"),
      visible: Boolean(activeRank?.permissions.accessAdminPanel || sessionUser?.role === "owner" || sessionUser?.siteAccess),
    },
  ];

  const authErrorMessage =
    authErrorCode === "discordMissingManagement"
      ? t(locale, "discordRoleError")
      : authErrorCode === "discordNotInServer"
        ? t(locale, "discordJoinServerError")
        : authErrorCode === "discordConfigMissing"
          ? t(locale, "discordConfigError")
          : authErrorCode === "discordOauthCancelled"
            ? t(locale, "discordOauthCancelled")
            : authErrorCode === "discordOauthFailed"
              ? t(locale, "discordOauthError")
              : "";

  return (
    <div className="min-h-screen bg-[#090909] text-white">
      <div className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setLanguageOpen((value) => !value);
                setAccountOpen(false);
              }}
              className="flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white transition hover:border-[#c7b28b]/50 hover:text-[#e0cfaa]"
            >
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline" translate="no">{currentLanguageLabel}</span>
            </button>
            {languageOpen ? (
              <div className="absolute mt-3 w-44 rounded-2xl border border-white/10 bg-[#141414] p-2 shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setLocale("en");
                    setLanguageOpen(false);
                  }}
                  className={`block w-full rounded-xl px-3 py-2 text-sm transition hover:bg-white/5 ${locale === "ar" ? "text-right" : "text-left"}`}
                  translate="no"
                >
                  {t(locale, "englishNative")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocale("ar");
                    setLanguageOpen(false);
                  }}
                  className={`block w-full rounded-xl px-3 py-2 text-sm transition hover:bg-white/5 ${locale === "ar" ? "text-right" : "text-left"}`}
                  translate="no"
                >
                  {t(locale, "arabicNative")}
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-3 text-sm">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`rounded-full px-4 py-2 transition ${
                      active ? "bg-[#c7b28b]/15 text-[#e0cfaa]" : "text-white hover:text-[#e0cfaa]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
          </div>

          <div className="relative">
            {!sessionUser ? (
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((value) => !value);
                  setLanguageOpen(false);
                }}
                className="flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm transition hover:border-[#c7b28b]/50"
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">{t(locale, "login")}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((value) => !value);
                  setLanguageOpen(false);
                }}
                className="flex items-center gap-4 rounded-full border border-[#c7b28b]/30 bg-[#161616] px-3 py-2 text-left transition hover:border-[#c7b28b]/60"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c7b28b]/15 text-sm font-semibold text-[#e0cfaa]">
                  {providerIcon(sessionUser.provider)}
                </span>
                <span className="hidden min-w-[120px] text-center sm:block">
                  <span className="block text-sm font-medium text-white">{sessionUser.name}</span>
                  <span className="block text-xs text-white/50">{activeRank?.name}</span>
                </span>
                <img src={sessionUser.avatarUrl} alt={sessionUser.name} className="h-10 w-10 rounded-full border border-white/10 bg-black/30" />
              </button>
            )}

            {accountOpen ? (
              <div className="absolute end-0 mt-3 w-60 rounded-2xl border border-white/10 bg-[#141414] p-2 shadow-2xl">
                {!sessionUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthOpen(true);
                      setAccountOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition hover:bg-white/5"
                  >
                    <UserRound className="h-4 w-4" />
                    <span>{t(locale, "login")}</span>
                  </button>
                ) : (
                  <>
                    {accountLinks
                      .filter((item) => item.visible)
                      .map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition hover:bg-white/5"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      ))}
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        setAccountOpen(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-200 transition hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{t(locale, "logout")}</span>
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <main className="pt-20">
        {authBusy && !sessionUser ? (
          <div className="mx-auto flex min-h-[70vh] max-w-4xl items-center justify-center px-4 py-12 md:px-8">
            <div className="w-full max-w-2xl rounded-[32px] border border-[#c7b28b]/25 bg-[#111111] p-8 text-center">
              <h2 className="font-serif text-3xl text-white">{t(locale, "discordChecking")}</h2>
            </div>
          </div>
        ) : authErrorCode && !sessionUser && location.pathname === "/" ? (
          <div className="mx-auto flex min-h-[70vh] max-w-4xl items-center justify-center px-4 py-12 md:px-8">
            <div className="w-full max-w-2xl rounded-[32px] border border-rose-400/20 bg-[#111111] p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
              <p className="text-xs uppercase tracking-[0.45em] text-rose-200/70">{t(locale, "discordAccessTitle")}</p>
              <h2 className="mt-4 font-serif text-3xl text-white">{t(locale, "discordAccessTitle")}</h2>
              <p className="mt-5 text-base leading-8 text-white/75">{authErrorMessage}</p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <a
                  href={integrationConfig.discordInviteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-[#c7b28b] px-5 py-3 text-sm font-medium text-black transition hover:brightness-110"
                >
                  {t(locale, "joinServer")}
                </a>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="rounded-full border border-white/10 px-5 py-3 text-sm text-white/75 transition hover:border-[#c7b28b]/50 hover:text-white"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <footer className="border-t border-white/10 bg-black/70 px-4 py-6 text-center text-sm text-white/55">
        {t(locale, "footer")}
      </footer>

      <AuthModal
        open={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setAccountOpen(false);
        }}
      />
    </div>
  );
}
