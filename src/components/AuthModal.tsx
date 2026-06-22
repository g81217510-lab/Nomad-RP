import { useState } from "react";
import { Disc3, Mail, ShieldEllipsis } from "lucide-react";
import { integrationConfig } from "@/services/firebase";
import { useAppStore } from "@/store/useAppStore";
import type { ProviderType } from "@/types/models";
import { t } from "@/data/copy";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AuthModal({ open, onClose }: AuthModalProps) {
  const locale = useAppStore((state) => state.locale);
  const signInWithEmail = useAppStore((state) => state.signInWithEmail);
  const registerWithEmail = useAppStore((state) => state.registerWithEmail);
  const signInWithProvider = useAppStore((state) => state.signInWithProvider);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  if (!open) {
    return null;
  }

  const buttons: Array<{ provider: ProviderType; title: string; icon: JSX.Element }> = [
    { provider: "steam", title: t(locale, "continueSteam"), icon: <ShieldEllipsis className="h-4 w-4" /> },
    { provider: "discord", title: t(locale, "continueDiscord"), icon: <Disc3 className="h-4 w-4" /> },
  ];

  async function handleSubmit() {
    const action = mode === "login" ? signInWithEmail : registerWithEmail;
    const result = await action({ email, password });
    setMessage(result.message);
    if (result.ok) {
      onClose();
      setEmail("");
      setPassword("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[28px] border border-[#c7b28b]/30 bg-[#121212]/95 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-[#c7b28b]/70">{t(locale, "accountMenu")}</p>
            <h2 className="mt-2 font-serif text-2xl text-white">{t(locale, mode === "login" ? "login" : "createAccount")}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 px-3 py-1 text-sm text-white/70 transition hover:border-[#c7b28b]/40 hover:text-white"
          >
            X
          </button>
        </div>

        <div className="space-y-3">
          {buttons.map((button) => (
            <button
              key={button.provider}
              type="button"
              onClick={async () => {
                if (button.provider === "discord") {
                  setMessage(t(locale, "redirectingDiscord"));
                  await signInWithProvider(button.provider);
                  return;
                }
                await signInWithProvider(button.provider);
                setMessage(t(locale, "loginReady"));
                onClose();
              }}
              className="flex w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-[#c7b28b]/50 hover:bg-[#c7b28b]/10"
            >
              {button.icon}
              <span>{button.title}</span>
            </button>
          ))}
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs uppercase tracking-[0.4em] text-white/45">{t(locale, "or")}</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="space-y-3">
          <label className="block">
            <span className="mb-2 block text-sm text-white/70">{t(locale, "email")}</span>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none transition focus:border-[#c7b28b]/60"
              placeholder="owner@nightstaff.gg"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-white/70">{t(locale, "password")}</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none transition focus:border-[#c7b28b]/60"
              placeholder="123456"
            />
          </label>
          <button
            type="button"
            onClick={handleSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c7b28b] px-4 py-3 text-sm font-medium text-black transition hover:brightness-110"
          >
            <Mail className="h-4 w-4" />
            <span>{t(locale, mode === "login" ? "signInEmail" : "registerEmail")}</span>
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 text-sm">
          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            className="text-[#c7b28b] transition hover:text-white"
          >
            {t(locale, "createAccount")}
          </button>
          <span className="text-white/50">
            {integrationConfig.discordClientId} / {integrationConfig.steamApiKey}
          </span>
        </div>

        <div className="mt-4 rounded-2xl border border-[#c7b28b]/15 bg-[#1b1b1b] p-4 text-sm leading-6 text-white/65">
          <p>{t(locale, "loginHint")}</p>
          <p className="mt-2 text-[#c7b28b]">{message || t(locale, "loginReady")}</p>
        </div>
      </div>
    </div>
  );
}
