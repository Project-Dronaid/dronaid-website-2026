import Home from './Home';
import About from './About';
import Subsystems from './Subsystems';
import Sponsors from './Sponsors';
import InteractiveGrid from '../../components/InteractiveGrid';

/**
 * Landing Page
 * Combines all scrollable sections: Home, About, Subsystems, Sponsors
 */
const Landing = () => {
  return (
    <div className="pt-12 bg-brand-black">
      <Home />
      <div className="relative bg-brand-black overflow-hidden">
        <InteractiveGrid />
        <div className="relative z-10">
          <About />
          <Subsystems />
          <Sponsors />
        </div>
      </div>
    </div>
  );
};

export default Landing;
