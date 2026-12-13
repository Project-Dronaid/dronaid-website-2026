import HeroSection from "./sections/heroSection";
import CompetitionsList from "./sections/competitionsList";
import InteractiveGrid from "../../components/InteractiveGrid";
import { competitions } from "./data/competitionsData";
import "./competitions.css";

const Competitions = () => {
  return (
    <div className="competitions-page w-full min-h-screen bg-black text-white pt-12 pb-16">
      <HeroSection />
      <div className="relative bg-black overflow-hidden">
        <InteractiveGrid />
        <div className="relative z-10">
          <CompetitionsList competitions={competitions} />
        </div>
      </div>
    </div>
  );
};

export default Competitions;
