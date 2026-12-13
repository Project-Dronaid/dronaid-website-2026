import {
  Linkedin,
  Mail,
  User,
  Github,
  Users,
  Shield,
  Cpu,
  Cog,
  Network,
  Code2,
  Briefcase,
  FlaskConical,
  ChevronDown,
  LayoutGrid,
  Square,
  LucideIcon,
} from "lucide-react";
import { motion } from "framer-motion";
import { SubsystemCode, TeamMember } from "../types";
import { useEffect, useMemo, useRef, useState } from "react";

interface Props {
  groupedMembers: Record<string, TeamMember[]>;
}

type FilterKey = "ALL" | "BOARD" | SubsystemCode;

const FILTERS: { key: FilterKey; label: string; icon: LucideIcon }[] = [
  { key: "ALL", label: "All", icon: Users },
  { key: "BOARD", label: "Board", icon: Shield },
  { key: "ECS", label: "Electronics", icon: Cpu },
  { key: "MAD", label: "MAD", icon: Cog },
  { key: "AIA", label: "AI & Automation", icon: Network },
  { key: "Software", label: "Software", icon: Code2 },
  { key: "Management", label: "Management", icon: Briefcase },
  { key: "Research", label: "Research", icon: FlaskConical },
];

const TeamGrid = ({ groupedMembers }: Props) => {
  const [activeFilter, setActiveFilter] = useState<FilterKey>("ALL");
  const [mobileCols, setMobileCols] = useState<1 | 2>(1);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeFilterObj =
    FILTERS.find((f) => f.key === activeFilter) ?? FILTERS[0];
  const ActiveIcon = activeFilterObj.icon;

  const allMembers = useMemo(
    () => Object.values(groupedMembers).flat(),
    [groupedMembers]
  );

  const filteredMembers = useMemo(() => {
    if (activeFilter === "ALL") return allMembers;
    if (activeFilter === "BOARD") {
      return allMembers.filter(
        (m) => m.department === "Executive Board" || m.department === "Board"
      );
    }
    return allMembers.filter((m) => m.subsystem === activeFilter);
  }, [allMembers, activeFilter]);

  return (
    <div
      id="team-section"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16"
    >
      {/* Mobile Subsystem Dropdown + Grid Size Toggle (< sm) */}
      <div className="flex items-stretch gap-2 sm:hidden mb-8">
        <div ref={dropdownRef} className="relative flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setDropdownOpen((o) => !o)}
            aria-expanded={dropdownOpen}
            aria-label="Filter team by subsystem"
            className="w-full h-full flex items-center justify-between px-4 py-3 bg-brand-charcoal/90 border border-brand-surface hover:border-brand-cyan text-white text-sm font-medium tracking-wide transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <ActiveIcon size={15} className="text-brand-cyan shrink-0" />
              <span className="truncate">{activeFilterObj.label}</span>
            </span>
            <ChevronDown
              size={16}
              className={`text-brand-light/70 shrink-0 transition-transform duration-200 ${
                dropdownOpen ? "rotate-180 text-brand-cyan" : ""
              }`}
            />
          </button>

          {dropdownOpen && (
            <div className="absolute left-0 right-0 top-full -mt-px z-30 bg-black border border-brand-surface divide-y divide-brand-surface/60 shadow-2xl">
              {FILTERS.map((filter) => {
                const isActive = activeFilter === filter.key;
                const Icon = filter.icon;
                return (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => {
                      setActiveFilter(filter.key);
                      setDropdownOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm font-medium tracking-wide text-left transition-colors ${
                      isActive
                        ? "bg-brand-cyan text-black"
                        : "bg-brand-charcoal/95 text-brand-light/85 hover:bg-brand-surface/50 hover:text-white"
                    }`}
                  >
                    <Icon size={15} className="shrink-0" />
                    <span>{filter.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Connected 1-col / 2-col Grid Size Toggle */}
        <div className="shrink-0 inline-flex pl-px">
          <button
            type="button"
            onClick={() => setMobileCols(1)}
            aria-label="Single column view"
            aria-pressed={mobileCols === 1}
            className={`-ml-px px-3 flex items-center justify-center border transition-colors ${
              mobileCols === 1
                ? "relative z-10 bg-brand-cyan text-black border-brand-cyan"
                : "bg-brand-charcoal/90 text-brand-light/70 border-brand-surface hover:text-white"
            }`}
          >
            <Square size={15} />
          </button>
          <button
            type="button"
            onClick={() => setMobileCols(2)}
            aria-label="Two column compact view"
            aria-pressed={mobileCols === 2}
            className={`-ml-px px-3 flex items-center justify-center border transition-colors ${
              mobileCols === 2
                ? "relative z-10 bg-brand-cyan text-black border-brand-cyan"
                : "bg-brand-charcoal/90 text-brand-light/70 border-brand-surface hover:text-white"
            }`}
          >
            <LayoutGrid size={15} />
          </button>
        </div>
      </div>

      {/* Desktop/Tablet Connected Equal-Size Subsystem Filter Bar (sm+) */}
      <div className="hidden sm:block mb-10">
        <div className="grid grid-cols-4 lg:grid-cols-8 pl-px pt-px">
          {FILTERS.map((filter) => {
            const isActive = activeFilter === filter.key;
            const Icon = filter.icon;
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => setActiveFilter(filter.key)}
                className={`-ml-px -mt-px inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs sm:text-[13px] font-medium tracking-wide whitespace-nowrap border transition-colors ${
                  isActive
                    ? "relative z-10 bg-brand-cyan text-black border-brand-cyan"
                    : "bg-brand-charcoal/90 text-brand-light/80 border-brand-surface hover:relative hover:z-10 hover:border-brand-cyan hover:text-white"
                }`}
              >
                <Icon size={14} className="shrink-0" />
                <span>{filter.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Team Grid */}
      <div
        key={`${activeFilter}-${mobileCols}`}
        className={`grid ${
          mobileCols === 2 ? "grid-cols-2 gap-3" : "grid-cols-1 gap-6"
        } sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6`}
      >
        {filteredMembers.map((member, index) => (
          <motion.div
            key={`${member.name}-${index}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: Math.min(index * 0.025, 0.25) }}
            whileHover={{ y: -8, scale: 1.03 }}
            className={`
              bg-gray-950 rounded-xl
              flex flex-col items-center justify-center text-center
              border border-black cursor-pointer
              hover:border-white transition-all duration-300
              will-change-transform
              ${mobileCols === 2 ? "p-3.5 h-56 sm:p-6 sm:h-72" : "p-6 h-72"}
            `}
          >
            {/* Profile Image */}
            <motion.div
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0 }}
              className={`
                rounded-full overflow-hidden 
                bg-gray-700 flex items-center justify-center 
                shadow-md shadow-black/30
                ${
                  mobileCols === 2
                    ? "w-20 h-20 mb-2.5 sm:w-28 sm:h-28 sm:mb-4"
                    : "w-28 h-28 mb-4"
                }
              `}
            >
              {member.image ? (
                <img
                  src={member.image}
                  alt={member.name}
                  loading="lazy"
                  decoding="async"
                  width={112}
                  height={112}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={44} className="text-white" />
              )}
            </motion.div>

            {/* Name & Designation */}
            <h3
              className={`font-semibold text-blue-600 mb-1 leading-snug ${
                mobileCols === 2 ? "text-sm sm:text-lg" : "text-lg"
              }`}
            >
              {member.name}
            </h3>
            <p
              className={`text-[#2596be] font-medium ${
                mobileCols === 2
                  ? "text-xs mb-2 sm:text-sm sm:mb-3"
                  : "text-sm mb-3"
              }`}
            >
              {member.designation}
            </p>

            {/* Social Icons */}
            <div className="flex justify-center gap-4">
              {member.linkedin && (
                <motion.a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.2 }}
                  transition={{ duration: 0.15 }}
                  className="text-white hover:text-blue-500 transition-colors"
                >
                  <Linkedin size={19} />
                </motion.a>
              )}

              {member.github && (
                <motion.a
                  href={member.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.2 }}
                  transition={{ duration: 0.15 }}
                  className="text-white hover:text-blue-500 transition-colors"
                >
                  <Github size={19} />
                </motion.a>
              )}

              {member.email && (
                <motion.a
                  href={`mailto:${member.email}`}
                  whileHover={{ scale: 1.2 }}
                  transition={{ duration: 0.15 }}
                  className="text-white hover:text-blue-400 transition-colors"
                >
                  <Mail size={19} />
                </motion.a>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default TeamGrid;
