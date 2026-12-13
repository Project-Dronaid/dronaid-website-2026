import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { droneProjects } from "./data/droneData";
import { DroneProject } from "./types";
import InteractiveGrid from "../../components/InteractiveGrid";

interface DroneMeta {
  order: number;
  category: string;
  objectPosition?: string;
}

// Progression from simplest multirotor to most advanced VTOL
const DRONE_META: Record<string, DroneMeta> = {
  "Murphy Mark IV": {
    order: 1,
    category: "Quadcopter · AI Testbed",
    objectPosition: "center 48%",
  },
  Atlas: {
    order: 2,
    category: "Quadcopter · Heavy Testbed",
    objectPosition: "center 50%",
  },
  "Murphy Mark VI": {
    order: 3,
    category: "Hexacopter · AI & Automation",
    objectPosition: "center 48%",
  },
  Icarus: {
    order: 4,
    category: "Hexacopter · Scouting",
    objectPosition: "center 54%",
  },
  Phoenix: {
    order: 5,
    category: "Hexacopter · Payload Delivery",
    objectPosition: "center 50%",
  },
  Akira: {
    order: 6,
    category: "Hexacopter · Medical Cold-Chain",
    objectPosition: "center 50%",
  },
  Vayu: {
    order: 7,
    category: "Fixed-Wing UAV",
    objectPosition: "center 52%",
  },
  "4+1 VTOL Keish": {
    order: 8,
    category: "4+1 Hybrid VTOL",
    objectPosition: "center 52%",
  },
  NEERU: {
    order: 9,
    category: "Twin-Motor Fixed-Wing UAV",
    objectPosition: "center 58%",
  },
};

const parseSpec = (
  raw: string
): { label: string; value: string; unit: string } => {
  const [rawLabel, rawVal = ""] = raw.split(":").map((s) => s.trim());
  const lower = rawLabel.toLowerCase();
  let label = rawLabel;
  if (lower === "mtow") label = "MTOW";
  else if (lower === "wingspan") label = "Wingspan";
  else if (lower === "flight time") label = "Flight Time";
  else if (lower === "payload capacity") label = "Payload";

  if (lower === "cold storage") {
    const csMatch = rawVal.match(/^(.*)\s+(Minutes)$/i);
    if (csMatch) {
      return { label, value: csMatch[1], unit: "Minutes" };
    }
    return { label, value: rawVal, unit: "" };
  }

  const numMatch = rawVal.match(/^([0-9,]+(?:\.[0-9]+)?)\s*(.*)$/);
  if (numMatch) {
    const unit = numMatch[2]
      .replace(/^millimetres$/i, "Millimeters")
      .replace(/^metres$/i, "Meters")
      .replace(/^grams$/i, "Grams")
      .replace(/^kilometers$/i, "Kilometers")
      .replace(/^minutes$/i, "Minutes");

    return {
      label,
      value: numMatch[1],
      unit,
    };
  }

  return { label, value: rawVal, unit: "" };
};

const Drones = () => {
  const orderedDrones: DroneProject[] = useMemo(() => {
    return [...droneProjects].sort((a, b) => {
      const orderA = DRONE_META[a.name]?.order ?? 99;
      const orderB = DRONE_META[b.name]?.order ?? 99;
      return orderB - orderA;
    });
  }, []);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeDrone = orderedDrones[activeIndex];
  const activeMeta = DRONE_META[activeDrone.name] ?? {
    order: 99,
    category: "UAV Platform",
    objectPosition: "center center",
  };

  /* ------------------ Typing Animation Logic ------------------ */
  const prefixText = "Pioneering the Future of ";
  const boldText = "Aerial Solutions";
  const fullText = prefixText + boldText;
  const [typedLength, setTypedLength] = useState(0);

  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      index++;
      setTypedLength(index);
      if (index >= fullText.length) clearInterval(interval);
    }, 60);

    return () => clearInterval(interval);
  }, [fullText.length]);

  const typedPrefix = prefixText.slice(0, Math.min(typedLength, prefixText.length));
  const typedBold =
    typedLength > prefixText.length
      ? boldText.slice(0, typedLength - prefixText.length)
      : "";
  /* ----------------------------------------------------------- */

  const prevDrone = () =>
    setActiveIndex((i) => (i === 0 ? orderedDrones.length - 1 : i - 1));
  const nextDrone = () =>
    setActiveIndex((i) => (i === orderedDrones.length - 1 ? 0 : i + 1));

  // Keyboard arrow support for stepping through the hangar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prevDrone();
      else if (e.key === "ArrowRight") nextDrone();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [orderedDrones.length]);

  const parsedSpecs = activeDrone.specs.map(parseSpec);

  return (
    <div className="bg-black text-white pt-12">
      {/* ---------------- TYPING HERO SECTION ---------------- */}
      <section className="relative py-14 sm:py-20 flex flex-col justify-center items-center px-4 sm:px-6 bg-gradient-to-b from-[#084c73] via-[#072b47] to-black">
        <div className="text-center space-y-3 sm:space-y-4 max-w-4xl mx-auto">
          <p className="text-xs sm:text-sm tracking-[0.28em] uppercase text-brand-light/85 font-medium">
            One Flight Saves Lives
          </p>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-light leading-tight tracking-tight text-white">
            {typedPrefix}
            <span className="font-semibold">{typedBold}</span>
            {typedLength < fullText.length && (
              <span className="animate-pulse ml-1 font-extralight">|</span>
            )}
          </h1>

          <p className="text-brand-light/85 text-sm sm:text-base md:text-lg font-light pt-1 max-w-2xl mx-auto leading-relaxed">
            Advanced drones engineered for medical delivery, surveillance, and
            groundbreaking infrastructure mapping.
          </p>
        </div>
      </section>

      {/* ---------------- HANGAR SELECTOR SECTION ---------------- */}
      <section
        id="fleet-hangar"
        className="relative min-h-screen lg:h-[calc(100dvh-3rem)] scroll-mt-12 bg-black overflow-x-hidden lg:overflow-hidden flex flex-col"
      >
        <InteractiveGrid />

        <div className="relative z-10 flex-1 min-h-0 flex flex-col max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Compact Hangar Header */}
        <header className="shrink-0 flex items-center justify-between gap-3 pb-3 mb-3">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white leading-none">
            Our Fleet
          </h1>

          {/* Hangar Step Controls */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono tracking-widest text-brand-muted mr-1">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(orderedDrones.length).padStart(2, "0")}
            </span>
            <button
              onClick={prevDrone}
              aria-label="Previous drone"
              className="p-1.5 bg-brand-charcoal border border-brand-surface hover:border-brand-cyan text-white transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={nextDrone}
              aria-label="Next drone"
              className="p-1.5 bg-brand-charcoal border border-brand-surface hover:border-brand-cyan text-white transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </header>

        {/* MAIN HANGAR STAGE: Hero Drone + Live Spec Datasheet */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] border border-brand-surface bg-brand-charcoal/95 overflow-hidden">
          {/* LEFT — HERO DRONE VIEWPORT */}
          <div className="relative bg-black h-52 sm:h-72 lg:h-full min-h-0 overflow-hidden border-b lg:border-b-0 lg:border-r border-brand-surface">
            <motion.div
              key={activeDrone.name}
              initial={{ opacity: 0.25 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="relative w-full h-full"
            >
              {activeDrone.image && (
                <img
                  src={activeDrone.image}
                  alt={activeDrone.name}
                  style={{ objectPosition: activeMeta.objectPosition ?? "center center" }}
                  className="w-full h-full object-cover"
                />
              )}
            </motion.div>
          </div>

          {/* RIGHT — LIVE ENGINEERING DATASHEET (stable height, no layout jump) */}
          <div className="flex flex-col justify-between p-5 sm:p-6 lg:p-7 min-h-[270px] lg:min-h-0 overflow-hidden">
            <motion.div
              key={activeDrone.name}
              initial={{ opacity: 0.25, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="flex-1 min-h-0 flex flex-col justify-between gap-3"
            >
                {/* Title & Description */}
                <div className="space-y-1.5">
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-white tracking-tight leading-tight">
                    {activeDrone.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-brand-light/85 leading-snug">
                    {activeDrone.description}
                  </p>
                </div>

                {/* Row-wise Stats Section */}
                <div className="shrink-0">
                  <div className="divide-y divide-brand-surface border-t border-b border-brand-surface">
                    {parsedSpecs.map((spec, idx) => (
                      <div
                        key={idx}
                        className="py-3 sm:py-3.5 flex items-baseline justify-between gap-3"
                      >
                        <span className="text-xs uppercase tracking-widest text-brand-light/75 font-semibold">
                          {spec.label}
                        </span>
                        <div className="flex items-baseline gap-1.5">
                          <span
                            className={`font-bold text-white leading-none tracking-tight ${
                              spec.unit ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
                            }`}
                          >
                            {spec.value}
                          </span>
                          {spec.unit && (
                            <span className="text-xs sm:text-sm font-medium text-brand-cyan">
                              {spec.unit}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
          </div>
        </div>

        {/* HANGAR THUMBNAIL STRIP */}
        <div className="shrink-0 mt-4 lg:mt-5">
          <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
            {orderedDrones.map((drone, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={drone.name}
                  onClick={() => setActiveIndex(index)}
                  className={`group text-left bg-brand-charcoal border transition-colors overflow-hidden focus:outline-none ${
                    isActive
                      ? "border-brand-cyan"
                      : "border-brand-surface hover:border-brand-light/50 opacity-70 hover:opacity-100"
                  }`}
                >
                  <div className="relative h-10 sm:h-12 bg-black overflow-hidden border-b border-brand-surface">
                    {drone.image && (
                      <img
                        src={drone.image}
                        alt={drone.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <span
                      className={`absolute top-1 left-1 px-1 py-0.5 text-[9px] font-mono font-bold leading-none ${
                        isActive
                          ? "bg-brand-cyan text-black"
                          : "bg-black/80 text-brand-light/80"
                      }`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="px-2 py-1.5">
                    <p
                      className={`text-[11px] font-medium truncate ${
                        isActive ? "text-brand-cyan" : "text-white"
                      }`}
                    >
                      {drone.name}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </section>
    </div>
  );
};

export default Drones;
