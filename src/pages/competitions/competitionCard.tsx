import {
  Calendar,
  MapPin,
  Image as ImageIcon,
  ChevronLeft,
  Award,
} from "lucide-react";
import { Competition } from "./types";
import { useNavigate } from "react-router-dom";

interface CompetitionCardProps {
  competition: Competition;
}

const extractYear = (date: string): string | null => {
  const match = date.match(/\b(\d{4})\b/);
  return match ? match[1] : null;
};

const CompetitionCard = ({ competition }: CompetitionCardProps) => {
  const images = competition.media?.images ?? [];
  const achievements = competition.achievements ?? [];
  const year = extractYear(competition.date);
  const navigate = useNavigate();

  return (
    <div className="w-full">
      {/* Main Two-Column Card */}
      <div className="w-full bg-brand-charcoal border border-brand-surface grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr]">
        {/* LEFT — CONTENT */}
        <div className="flex flex-col">
          {/* Back Button */}
          <div className="px-5 sm:px-8 py-4 border-b border-brand-surface">
            <button
              onClick={() => navigate("/competitions")}
              className="group inline-flex items-center gap-2 text-brand-light hover:text-brand-cyan tracking-widest text-xs sm:text-sm uppercase font-medium transition-colors"
            >
              <ChevronLeft
                size={16}
                strokeWidth={2}
                className="group-hover:-translate-x-1 transition-transform"
              />
              Return to Competitions
            </button>
          </div>

          {/* Content Body */}
          <div className="p-5 sm:p-8 lg:p-10 space-y-8">
            {/* TITLE & METADATA */}
            <header className="space-y-5">
              {year && (
                <p className="text-brand-cyan text-xs sm:text-sm uppercase tracking-widest font-semibold">
                  {year}
                </p>
              )}

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight leading-tight">
                {competition.name}
              </h1>

              {/* Period & Location — high-contrast, mobile-readable labels */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-2">
                <div className="border border-brand-surface bg-black/50 p-4 space-y-1.5">
                  <p className="text-xs sm:text-sm uppercase tracking-widest text-brand-light font-semibold">
                    Period
                  </p>
                  <div className="flex items-center gap-2.5 text-white">
                    <Calendar size={16} className="text-brand-cyan shrink-0" />
                    <span className="text-base font-medium">
                      {competition.date}
                    </span>
                  </div>
                </div>

                <div className="border border-brand-surface bg-black/50 p-4 space-y-1.5">
                  <p className="text-xs sm:text-sm uppercase tracking-widest text-brand-light font-semibold">
                    Location
                  </p>
                  <div className="flex items-center gap-2.5 text-white">
                    <MapPin size={16} className="text-brand-cyan shrink-0" />
                    <span className="text-base font-medium">
                      {competition.location}
                    </span>
                  </div>
                </div>
              </div>
            </header>

            {/* KEY MILESTONES — clean typographic list directly under title */}
            {achievements.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xs sm:text-sm uppercase tracking-widest text-brand-light flex items-center gap-2.5 font-semibold">
                  <Award size={18} className="text-brand-cyan shrink-0" />
                  Key Milestones
                </h2>

                <ul className="divide-y divide-brand-surface border-t border-b border-brand-surface">
                  {achievements.map((achievement, i) => (
                    <li
                      key={i}
                      className="py-3.5 flex items-center gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-brand-cyan shrink-0"
                      />
                      <p
                        className={`leading-snug ${
                          i === 0
                            ? "text-white font-semibold text-lg sm:text-xl"
                            : "text-brand-light font-medium text-base sm:text-lg"
                        }`}
                      >
                        {achievement}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* DESCRIPTION — below milestones */}
            <section>
              <p className="text-brand-light/85 text-base leading-relaxed">
                {competition.description}
              </p>
            </section>
          </div>
        </div>

        {/* RIGHT — GALLERY */}
        <div className="border-t lg:border-t-0 lg:border-l border-brand-surface p-5 sm:p-8 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs sm:text-sm uppercase tracking-widest text-brand-light font-semibold">
              Gallery
            </h2>
            {images.length > 0 && (
              <span className="text-xs font-mono text-brand-muted">
                {images.length} {images.length === 1 ? "Photo" : "Photos"}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-4">
            {images.length > 0 ? (
              images.map((img, i) => (
                <div
                  key={i}
                  className="relative aspect-video overflow-hidden border border-brand-surface bg-black"
                >
                  <img
                    src={img}
                    alt={`${competition.name} photo ${i + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))
            ) : (
              <div className="h-44 bg-black/50 border border-brand-surface flex items-center justify-center">
                <ImageIcon size={28} strokeWidth={1.25} className="text-brand-muted" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompetitionCard;
