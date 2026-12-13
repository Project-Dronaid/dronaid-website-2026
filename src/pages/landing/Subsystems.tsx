import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const base = import.meta.env.BASE_URL;

const Subsystems = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const subsystems: {
    name: string;
    description: string;
    image: string;
    bgImage?: string;
  }[] = [
    {
      name: "Electronics",
      description:
        "Deals with the onboard components of the drone like flight systems, communications and working, handles control and propulsion. Basically makes a frame functioning.",
      image: `${base}subsystems/electronics.webp`,
      bgImage: `${base}subsystems/bg-electronics.svg`,
    },
    {
      name: "Manufacturing, Aerodynamics and Design",
      description:
        "Involved in the end-to-end design and manufacture of multi-rotor, fixed-wing, and VTOL drones, with particular attention to aerodynamic performance and structural integrity of airframes and payloads.",
      image: `${base}subsystems/dfm.webp`,
      bgImage: `${base}subsystems/bg-dfm.svg`,
    },
    {
      name: "AI and Automation",
      description:
        "This subsystem works on state of the art computer vision models for drones and deep learning.",
      image: `${base}subsystems/ai.webp`,
      bgImage: `${base}subsystems/bg-ai.svg`,
    },
    {
      name: "Software",
      description:
        "Works on developing the mobile application through which the users can place order and the drone delivers it to them autonomously, it works towards providing access to the technology which we create using easy to use mobile apps.",
      image: `${base}subsystems/software.webp`,
      bgImage: `${base}subsystems/bg-software.svg`,
    },
    {
      name: "Management",
      description:
        "Handles team coordination, inter-subsystem activities, publicity, sponsorship and finance.",
      image: `${base}subsystems/management.webp`,
      bgImage: `${base}subsystems/bg-management.svg`,
    },
  ];

  /* ---------------- BACKGROUND IMAGE PRELOADING ---------------- */
  useEffect(() => {
    subsystems.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }, []);
  /* ------------------------------------------------------------- */

  const nextSlide = () =>
    setCurrentIndex((prev) =>
      prev === subsystems.length - 1 ? 0 : prev + 1
    );

  const prevSlide = () =>
    setCurrentIndex((prev) =>
      prev === 0 ? subsystems.length - 1 : prev - 1
    );

  const current = subsystems[currentIndex];

  return (
    <section id="subsystems" className="py-10 md:py-14 text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <h2 className="text-3xl md:text-4xl font-light text-center mb-8 md:mb-10">
          Our Subsystems
        </h2>

        <div className="flex items-center gap-2 sm:gap-4">
          {/* Left Arrow */}
          <button
            onClick={prevSlide}
            className="shrink-0 p-2 md:p-3 bg-brand-charcoal border border-brand-surface hover:border-brand-cyan text-white transition-colors"
            aria-label="Previous subsystem"
          >
            <ChevronLeft size={22} />
          </button>

          {/* Card */}
          <div
            key={currentIndex}
            className="relative overflow-hidden flex-1 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8
                       border border-brand-surface bg-brand-charcoal/90
                       p-4 sm:p-6 md:p-12 min-h-[unset] md:min-h-[420px]
                       transition-all duration-500
                       animate-[fadeSlide_0.5s_ease-out]"
          >
            {/* Optional subtle background texture overlay */}
            {current.bgImage && (
              <img
                src={current.bgImage}
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-[0.09] [-webkit-mask-image:linear-gradient(to_top,black_0%,rgba(0,0,0,0.45)_50%,transparent_100%)] [mask-image:linear-gradient(to_top,black_0%,rgba(0,0,0,0.45)_50%,transparent_100%)]"
              />
            )}

            {/* Image (comes first on mobile) */}
            <div className="relative z-10 flex items-center justify-center order-1 md:order-2">
              <img
                src={current.image}
                alt={current.name}
                className="w-full h-auto md:h-[260px] object-contain md:object-cover
                           border border-brand-surface
                           animate-[fadeIn_0.6s_ease-out]"
              />
            </div>

            {/* Text */}
            <div className="relative z-10 flex flex-col justify-center order-2 md:order-1">
              <h3
                className="text-xl md:text-2xl font-semibold mb-4 md:mb-6
                           text-brand-cyan uppercase tracking-widest"
              >
                {current.name}
              </h3>

              <p className="text-brand-light/80 text-base md:text-lg leading-relaxed">
                {current.description}
              </p>

              <span className="mt-6 md:mt-10 text-xs font-mono text-brand-muted">
                {currentIndex + 1} / {subsystems.length}
              </span>
            </div>
          </div>

          {/* Right Arrow */}
          <button
            onClick={nextSlide}
            className="shrink-0 p-2 md:p-3 bg-brand-charcoal border border-brand-surface hover:border-brand-cyan text-white transition-colors"
            aria-label="Next subsystem"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      </div>

      {/* Animations */}
      <style>
        {`
          @keyframes fadeSlide {
            from {
              opacity: 0;
              transform: translateY(16px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
        `}
      </style>
    </section>
  );
};

export default Subsystems;
