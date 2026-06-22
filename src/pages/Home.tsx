import { ArrowRight, Disc3, ShieldEllipsis } from "lucide-react";
import { Link } from "react-router-dom";
import heroVideo from "../../1590282048710458303.mov";
import { t } from "@/data/copy";
import { integrationConfig } from "@/services/firebase";
import { useAppStore } from "@/store/useAppStore";

export default function Home() {
  const locale = useAppStore((state) => state.locale);
  const sessionUser = useAppStore((state) => state.sessionUser);

  const features = [t(locale, "featureOne"), t(locale, "featureTwo"), t(locale, "featureThree")];

  return (
    <div className="pb-20">
      <section className="relative isolate overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(199,178,139,0.18),transparent_35%),linear-gradient(180deg,rgba(0,0,0,0.3),rgba(0,0,0,0.95))]" />
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover opacity-35"
          src={heroVideo}
        />
        <div className="relative mx-auto flex min-h-[82vh] max-w-7xl flex-col justify-end px-4 py-14 md:px-8">
          <div className="max-w-3xl">
            <h1 className="font-serif text-4xl leading-tight text-white md:text-6xl">{t(locale, "nomadTitle")}</h1>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={sessionUser ? "/table" : "/"}
                className="inline-flex items-center gap-2 rounded-full bg-[#c7b28b] px-6 py-3 text-sm font-medium text-black transition hover:brightness-110"
              >
                <span>{t(locale, sessionUser ? "heroPrimary" : "heroSecondary")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-5 py-3 text-sm text-white/70">
                <Disc3 className="h-4 w-4 text-[#5865f2]" />
                <span>{integrationConfig.discordClientId}</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-5 py-3 text-sm text-white/70">
                <ShieldEllipsis className="h-4 w-4 text-[#e0cfaa]" />
                <span>{integrationConfig.steamApiKey}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-16 md:grid-cols-3 md:px-8">
        {features.map((feature) => (
          <article
            key={feature}
            className="rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.28)]"
          >
            <div className="h-1 w-16 rounded-full bg-[#c7b28b]" />
            <h2 className="mt-5 font-serif text-2xl text-white">{feature}</h2>
            <p className="mt-3 text-sm leading-7 text-white/65">{t(locale, "adminSummary")}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
