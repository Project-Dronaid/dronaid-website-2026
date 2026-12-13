import { Award, MapPin, Calendar, ArrowUpRight, Image as ImageIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Competition } from "../types";

interface CompetitionsListProps {
  competitions: Competition[];
}

const toSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const extractYear = (date: string): string => {
  const match = date.match(/\b(\d{4})\b/);
  return match ? match[1] : "Other";
};

// Per-image focal points so faces aren't cropped and drones sit cleanly in frame
const IMAGE_FOCAL_POINTS: Record<string, string> = {
  "24/UDG2.jpg": "center 24%",
  "23/UAS2.jpg": "center 55%",
  "23/elicit2.jpg": "center 45%",
  "25/quarks2.jpg": "center 28%",
  "24/UAS1.jpg": "center 28%",
  "24/Vayu1.jpg": "center 30%",
};

const getCardCover = (competition: Competition): { src?: string; objectPosition: string } => {
  const images = competition.media?.images ?? [];
  // Prefer the workbench drone shot for UAS Challenge 2023 on the list card to break up group shots
  const benchDrone = images.find((img) => img.endsWith("23/UAS2.jpg"));
  const src = benchDrone ?? images[0];

  if (!src) return { src: undefined, objectPosition: "center 28%" };

  const matchedKey = Object.keys(IMAGE_FOCAL_POINTS).find((suffix) =>
    src.endsWith(suffix)
  );
  return {
    src,
    objectPosition: matchedKey ? IMAGE_FOCAL_POINTS[matchedKey] : "center 28%",
  };
};

const CompetitionsList = ({ competitions }: CompetitionsListProps) => {
  const navigate = useNavigate();

  // Group competitions by year derived from their date field
  const grouped = competitions.reduce<Record<string, Competition[]>>(
    (acc, competition) => {
      const year = extractYear(competition.date);
      if (!acc[year]) acc[year] = [];
      acc[year].push(competition);
      return acc;
    },
    {}
  );

  // Sort years descending (newest first; non-numeric at the end)
  const sortedYears = Object.keys(grouped).sort((a, b) => {
    const numA = Number(a);
    const numB = Number(b);
    if (Number.isNaN(numA) && Number.isNaN(numB)) return a.localeCompare(b);
    if (Number.isNaN(numA)) return 1;
    if (Number.isNaN(numB)) return -1;
    return numB - numA;
  });

  const newestYear = sortedYears[0];

  const handleOpenDetail = (competition: Competition) => {
    navigate(`/competitions/${toSlug(competition.name)}`, {
      state: { date: competition.date },
    });
  };

  return (
    <section className="text-white py-10 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {sortedYears.map((year) => {
          const entries = grouped[year];

          return (
            <div key={year} className="space-y-5">
              {/* Year Heading */}
              <div className="flex items-center gap-4">
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {year}
                </h2>
                <div className="h-px flex-1 bg-brand-surface" />
              </div>

              {/* Compact Vertical Year Grid: 1 col mobile, 2 cols sm, 3 cols lg */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {entries.map((competition, index) => {
                  const isFeatured = year === newestYear && index === 0;
                  const { src: coverImage, objectPosition } = getCardCover(competition);
                  const headlineResult = competition.achievements?.[0]?.trim();

                  return (
                    <article
                      key={`${competition.name}-${competition.date}-${index}`}
                      onClick={() => handleOpenDetail(competition)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleOpenDetail(competition);
                        }
                      }}
                      className={`group cursor-pointer h-full bg-brand-charcoal/90 border border-brand-surface hover:border-brand-cyan transition-colors flex flex-col overflow-hidden ${
                        isFeatured
                          ? "sm:col-span-2 lg:col-span-2 md:grid md:grid-cols-[1.2fr_1fr]"
                          : ""
                      }`}
                    >
                      {/* Compact Photo */}
                      <div
                        className={`relative bg-black overflow-hidden border-b border-brand-surface shrink-0 ${
                          isFeatured
                            ? "h-44 sm:h-52 md:h-auto md:min-h-[210px] md:border-b-0 md:border-r"
                            : "h-36 sm:h-40"
                        }`}
                      >
                        {coverImage ? (
                          <img
                            src={coverImage}
                            alt={competition.name}
                            loading="lazy"
                            decoding="async"
                            style={{ objectPosition }}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-brand-muted">
                            <ImageIcon size={24} strokeWidth={1.25} />
                          </div>
                        )}
                      </div>

                      {/* Compact Card Body — flex-1 so all cards align footers on the same baseline */}
                      <div
                        className={`flex-1 flex flex-col p-4 ${
                          isFeatured ? "md:p-6" : ""
                        }`}
                      >
                        <div>
                          {/* Bold, bright headline result badge */}
                          {headlineResult && (
                            <div className="mb-2.5">
                              <span className="inline-flex items-center gap-1.5 bg-brand-cyan text-black font-bold uppercase tracking-wider px-2.5 py-1 text-[11px]">
                                <Award size={12} strokeWidth={2.5} />
                                {headlineResult}
                              </span>
                            </div>
                          )}

                          {/* Event Name */}
                          <h3
                            className={`font-semibold text-white group-hover:text-brand-cyan transition-colors leading-snug ${
                              isFeatured
                                ? "text-lg sm:text-xl mb-2"
                                : "text-base mb-1.5"
                            }`}
                          >
                            {competition.name}
                          </h3>

                          {/* Location & Date */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-light/80 mt-2">
                            <span className="inline-flex items-center gap-1">
                              <MapPin
                                size={13}
                                className="text-brand-cyan shrink-0"
                              />
                              {competition.location}
                            </span>
                            <span className="inline-flex items-center gap-1 text-brand-muted">
                              <Calendar size={13} className="shrink-0" />
                              {competition.date}
                            </span>
                          </div>
                        </div>

                        {/* View Details cue — pinned to bottom via mt-auto */}
                        <div className="mt-auto pt-4">
                          <div className="pt-3 border-t border-brand-surface flex items-center justify-between text-[11px] uppercase tracking-widest text-brand-light/70 group-hover:text-brand-cyan transition-colors">
                            <span>View details</span>
                            <ArrowUpRight
                              size={14}
                              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default CompetitionsList;
