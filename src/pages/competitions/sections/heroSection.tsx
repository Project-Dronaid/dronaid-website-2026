const CompetitionHero = () => {
  return (
    <section className="relative text-white bg-gradient-to-b from-[#084c73] via-[#072b47] to-black">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 sm:pt-16 sm:pb-20">
        <div className="w-full">
          <p className="text-xs sm:text-sm tracking-[0.28em] uppercase text-brand-light/75 mb-4">
            Global Competitive Track Record
          </p>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-light leading-tight text-white mb-5">
            Engineering Success{" "}
            <span className="font-normal">
              Across International Competitions
            </span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-brand-light/85 font-light leading-relaxed">
            A showcase of our performance in international UAV, aerospace, and
            innovation challenges — where real-world flight capability, design
            excellence, and execution define outcomes.
          </p>
        </div>
      </div>
    </section>
  );
};

export default CompetitionHero;
