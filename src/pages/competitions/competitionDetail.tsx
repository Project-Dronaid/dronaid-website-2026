import { useLocation, useParams } from "react-router-dom";
import CompetitionCard from "./competitionCard";
import { competitions } from "./data/competitionsData";

const toSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const CompetitionDetail = () => {
  const { slug } = useParams();
  const location = useLocation();
  const stateDate = (location.state as { date?: string } | null)?.date;

  const competition =
    (stateDate
      ? competitions.find(
          (c) => toSlug(c.name) === slug && c.date === stateDate
        )
      : undefined) ?? competitions.find((c) => toSlug(c.name) === slug);

  if (!competition) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center pt-12">
        Competition not found
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pt-12 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10">
        <CompetitionCard competition={competition} />
      </div>
    </div>
  );
};

export default CompetitionDetail;
