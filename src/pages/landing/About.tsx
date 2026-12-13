import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useScroll } from "./scrollContext";

const About = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const { register } = useScroll();
  const [embedKey, setEmbedKey] = useState(0);
  const [loadEmbed, setLoadEmbed] = useState(false);

  useEffect(() => {
    register("about", sectionRef.current);
  }, [register]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || loadEmbed) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLoadEmbed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadEmbed]);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="pt-14 pb-12 md:pt-20 md:pb-16 scroll-mt-12 text-white"
    >
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        {/* Section Header */}
        <div className="text-center mb-10 md:mb-12">
          <h2 className="text-3xl md:text-4xl font-light">About Us</h2>
        </div>

        {/* Aligned 2-Column Layout: Left (Who Are We + Vision/Mission) | Right (Instagram Reel) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-stretch">
          {/* Left Column — Clean borderless interior panel */}
          <div className="flex flex-col justify-between gap-7 border border-brand-surface bg-brand-charcoal/85 p-6 sm:p-8">
            {/* Who Are We? */}
            <div>
              <h3 className="text-sm sm:text-base font-semibold uppercase tracking-[0.18em] text-brand-cyan mb-3">
                Who Are We?
              </h3>
              <p className="text-brand-light/85 text-sm sm:text-[15px] leading-relaxed max-w-[60ch]">
                Project DronAid is the official student UAV team of MIT Manipal. We design, build,
                and fly{" "}
                <span className="text-brand-cyan">
                  autonomous aircraft to deliver critical medical supplies
                </span>{" "}
                where ground transport can&apos;t reach in time.
              </p>
            </div>

            {/* Vision & Mission — top-aligned, no internal divider lines */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 items-start">
              <div>
                <h4 className="text-sm sm:text-base font-semibold uppercase tracking-[0.18em] text-brand-cyan mb-2.5">
                  Vision
                </h4>
                <p className="text-brand-light/85 text-sm sm:text-[15px] leading-relaxed">
                  No life lost to delayed medical aid. Making rapid autonomous delivery reliable even
                  in remote and disaster-hit areas.
                </p>
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-semibold uppercase tracking-[0.18em] text-brand-cyan mb-2.5">
                  Mission
                </h4>
                <p className="text-brand-light/85 text-sm sm:text-[15px] leading-relaxed">
                  Engineer dependable autonomous payload-delivery UAVs paired with ground software
                  connecting hospitals directly to patients.
                </p>
              </div>
            </div>

            {/* Quote under Vision & Mission */}
            <div className="pt-1 flex items-center justify-center">
              <blockquote className="text-base sm:text-lg font-light italic tracking-wide text-white/90">
                &ldquo;One Flight Saves Lives.&rdquo;
              </blockquote>
            </div>
          </div>

          {/* Right Column — Full-bleed Instagram Reel with white header & footer clipped off */}
          <div
            className="border border-brand-surface bg-black
                       transition-colors duration-300 hover:border-brand-cyan/60
                       overflow-hidden w-full max-w-[360px] mx-auto lg:mx-0
                       aspect-[5/6] lg:aspect-auto lg:h-auto lg:max-h-[430px] relative group"
          >
            {loadEmbed && (
              <iframe
                key={embedKey}
                src="https://www.instagram.com/reel/DdvGEfkSbIJ/embed/"
                title="Project DronAid Reel"
                scrolling="no"
                className="w-full h-[760px] -mt-[56px] border-0 overflow-hidden bg-black"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                allowFullScreen
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-black z-10"
            />
            <button
              type="button"
              onClick={() => setEmbedKey((k) => k + 1)}
              title="Reset video to play again"
              aria-label="Reset video to play again"
              className="absolute top-2.5 right-2.5 z-10 p-1.5 bg-black/80 border border-brand-surface text-brand-light/80 hover:text-brand-cyan hover:border-brand-cyan transition-colors"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
