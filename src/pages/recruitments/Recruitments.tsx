import { ArrowUpRight, Instagram, MapPin, Phone } from "lucide-react";
import InteractiveGrid from "../../components/InteractiveGrid";
import {
  INSTAGRAM_URL,
  RECRUITMENTS_FORM_URL,
  RECRUITMENTS_OPEN,
} from "../../config/recruitments";

const base = import.meta.env.BASE_URL;

const subsystems: {
  code: string;
  name: string;
  eligibleYears: string;
  description: string;
  bgImage?: string;
}[] = [
  {
    code: "ECS",
    name: "Electronics and Control Systems",
    eligibleYears: "1st Years",
    description:
      "Works on onboard flight controllers, power distribution, telemetry, communications, control systems, and propulsion — everything that makes an airframe fly.",
    bgImage: `${base}subsystems/bg-electronics.svg`,
  },
  {
    code: "MAD",
    name: "Manufacturing, Aerodynamics and Design",
    eligibleYears: "1st Years",
    description:
      "End-to-end CAD design, aerodynamic analysis, and fabrication of multi-rotor, fixed-wing, and VTOL drones with a focus on structural integrity and payload systems.",
    bgImage: `${base}subsystems/bg-dfm.svg`,
  },
  {
    code: "AIA",
    name: "AI and Automation",
    eligibleYears: "1st Years",
    description:
      "Develops computer vision models, deep learning pipelines, autonomous navigation, and onboard perception algorithms for real-world UAV missions.",
    bgImage: `${base}subsystems/bg-ai.svg`,
  },
  {
    code: "SW",
    name: "Software",
    eligibleYears: "1st Years",
    description:
      "Builds the mobile and ground-control applications through which users can place orders, track live telemetry, and interact with autonomous drone delivery systems.",
    bgImage: `${base}subsystems/bg-software.svg`,
  },
  {
    code: "RES",
    name: "Research",
    eligibleYears: "1st Years",
    description:
      "Explores emerging UAV technologies, autonomous algorithms, simulations, and experimental prototypes to push the boundaries of next-generation aerial systems.",
  },
  {
    code: "MGMT",
    name: "Management",
    eligibleYears: "1st & 2nd Years",
    description:
      "Handles team coordination, inter-subsystem operations, sponsorships, publicity, outreach, and finance to keep every competition and project on track.",
    bgImage: `${base}subsystems/bg-management.svg`,
  },
];

const recruitmentContacts = [
  { name: "Daniel", phone: "+91 79071 20963", href: "tel:+917907120963" },
  { name: "Asiya", phone: "+91 92076 94454", href: "tel:+919207694454" },
];

const Recruitments = () => {
  return (
    <div className="min-h-screen bg-black text-white pt-12 overflow-x-clip">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-[#084c73] via-[#072b47] to-black py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
            <div>
              {/* Live Open / Closed Status Indicator */}
              <div className="inline-flex items-center gap-2.5 mb-4">
                <span
                  className={`h-2 w-2 rounded-full ${
                    RECRUITMENTS_OPEN ? "bg-brand-emerald" : "bg-brand-red"
                  }`}
                />
                <span
                  className={`text-xs font-mono uppercase tracking-[0.22em] ${
                    RECRUITMENTS_OPEN ? "text-brand-emerald" : "text-brand-red"
                  }`}
                >
                  {RECRUITMENTS_OPEN
                    ? "Recruitments Open"
                    : "Recruitments Closed"}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-light tracking-tight text-white mb-4">
                Join Team DronAid
              </h1>
              <p className="text-brand-light/80 text-base sm:text-lg max-w-2xl leading-relaxed mb-8">
                {RECRUITMENTS_OPEN
                  ? "We design, build, and fly autonomous UAV systems for medical delivery, surveillance, and international competitions. Explore our subsystems and apply to join the team."
                  : "Applications are currently closed for this cycle. Explore our subsystems below and follow us on Instagram to hear when the next recruitment drive opens."}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                {RECRUITMENTS_OPEN ? (
                  <a
                    href={RECRUITMENTS_FORM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-white text-black px-7 py-3 text-sm font-medium tracking-wide hover:bg-brand-cyan hover:text-white transition-colors"
                  >
                    Apply Now
                    <ArrowUpRight size={16} />
                  </a>
                ) : (
                  <span
                    aria-disabled="true"
                    className="inline-flex items-center gap-2 border border-brand-surface bg-brand-charcoal/80 text-brand-muted px-7 py-3 text-sm font-medium tracking-wide cursor-not-allowed select-none"
                  >
                    Applications Closed
                  </span>
                )}

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#E1306C]/45 bg-black/20 text-white/90 px-6 py-3 text-sm font-medium tracking-wide hover:bg-[#E1306C]/15 hover:border-[#E1306C] hover:text-white transition-colors"
                >
                  <Instagram size={16} className="text-[#E1306C]" />
                  @projectdronaid
                </a>
              </div>
            </div>

            <div className="hidden md:flex shrink-0 items-center justify-center">
              <img
                src={`${base}images/o-nobg.webp`}
                alt="Team DronAid Drone Logo"
                className="w-72 lg:w-96 h-auto object-contain select-none pointer-events-none"
              />
            </div>
          </div>
        </section>

      {/* Main Content with smooth fading InteractiveGrid (matches Drones page) */}
      <div className="relative bg-black">
        <InteractiveGrid />
        <div className="relative z-10">
        {/* Workshop Location Strip */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 md:pt-12">
          <div className="border border-brand-surface bg-brand-charcoal/90 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="shrink-0 w-10 h-10 border border-brand-surface bg-black flex items-center justify-center text-brand-cyan">
                <MapPin size={18} />
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-brand-muted mb-1">
                  Our Workshop
                </p>
                <p className="text-base sm:text-lg font-medium text-white">
                  Workshop 4B, Opp. Techshila
                </p>
                <p className="text-sm text-brand-light/70">
                  Manipal Institute of Technology, Manipal
                </p>
              </div>
            </div>

            <p className="text-sm text-brand-muted sm:text-right max-w-sm">
              Drop by our workshop to see our drones up close and meet the
              subsystems in action.
            </p>
          </div>
        </section>

        {/* Subsystems Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <div className="mb-8 md:mb-10">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-brand-cyan mb-2">
              {RECRUITMENTS_OPEN ? "Open Subsystems" : "Our Subsystems"}
            </p>
            <h2 className="text-2xl sm:text-3xl font-light text-white">
              {RECRUITMENTS_OPEN ? "Where You Can Contribute" : "What We Work On"}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subsystems.map((sub, idx) => (
              <div
                key={sub.code}
                className="relative overflow-hidden border border-brand-surface bg-brand-charcoal/90 p-6 sm:p-7 flex flex-col justify-between min-h-[240px] hover:border-brand-cyan/60 transition-colors"
              >
                {/* Crisp monochrome wireframe vector overlay */}
                {sub.bgImage && (
                  <img
                    src={sub.bgImage}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-[0.09] [-webkit-mask-image:linear-gradient(to_top,black_0%,rgba(0,0,0,0.45)_50%,transparent_100%)] [mask-image:linear-gradient(to_top,black_0%,rgba(0,0,0,0.45)_50%,transparent_100%)]"
                  />
                )}

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-xs font-mono uppercase tracking-widest text-brand-muted">
                      0{idx + 1} / {sub.code}
                    </span>
                    {RECRUITMENTS_OPEN && (
                      <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 border border-brand-cyan/40 bg-brand-cyan/10 text-brand-cyan">
                        {sub.eligibleYears}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg sm:text-xl font-semibold uppercase tracking-wider text-brand-cyan mb-3">
                    {sub.name}
                  </h3>

                  <p className="text-sm sm:text-base text-brand-light/80 leading-relaxed">
                    {sub.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Apply / Closed CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-24">
          <div className="border border-brand-surface bg-brand-charcoal/90 p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p
                className={`text-xs font-mono uppercase tracking-[0.2em] mb-2 ${
                  RECRUITMENTS_OPEN ? "text-brand-cyan" : "text-brand-red"
                }`}
              >
                {RECRUITMENTS_OPEN ? "Ready to Fly?" : "Recruitments Closed"}
              </p>
              <h2 className="text-2xl sm:text-3xl font-light text-white mb-2">
                {RECRUITMENTS_OPEN
                  ? "Submit Your Application"
                  : "Catch the Next Recruitment Drive"}
              </h2>
              <p className="text-sm sm:text-base text-brand-light/75 max-w-xl">
                {RECRUITMENTS_OPEN
                  ? "Fill out the recruitment form with your preferred subsystem(s). No prior drone experience is required — curiosity and commitment matter most."
                  : "Applications for the current cycle are closed. Follow @projectdronaid on Instagram to stay updated for the next cycle."}
              </p>

              {RECRUITMENTS_OPEN && (
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-brand-light/80">
                  <span className="uppercase tracking-widest text-brand-muted">
                    Queries:
                  </span>
                  {recruitmentContacts.map((contact) => (
                    <a
                      key={contact.name}
                      href={contact.href}
                      className="inline-flex items-center gap-1.5 hover:text-brand-cyan transition-colors"
                    >
                      <Phone size={12} className="text-brand-cyan" />
                      <span>
                        {contact.name}: {contact.phone}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {RECRUITMENTS_OPEN ? (
              <a
                href={RECRUITMENTS_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center justify-center gap-2 bg-white text-black px-8 py-3.5 text-sm font-medium tracking-wide hover:bg-brand-cyan hover:text-white transition-colors"
              >
                Apply Now
                <ArrowUpRight size={16} />
              </a>
            ) : (
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center justify-center gap-2 border border-[#E1306C]/45 bg-black/20 text-white/90 px-8 py-3.5 text-sm font-medium tracking-wide hover:bg-[#E1306C]/15 hover:border-[#E1306C] hover:text-white transition-colors"
              >
                <Instagram size={16} className="text-[#E1306C]" />
                Follow for Updates
              </a>
            )}
          </div>
        </section>
        </div>
      </div>
    </div>
  );
};

export default Recruitments;
