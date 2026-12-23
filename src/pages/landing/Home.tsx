import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LazyMotion, domAnimation, m, useScroll, useTransform } from 'framer-motion';
import HeroTechMapSvg from './HeroTechMapSvg';

const base = import.meta.env.BASE_URL;

// Module-level flag: play the logo intro only on initial website load,
// not when returning to the landing page from another route.
let hasPlayedHomeIntro = false;

const Home = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const [skipIntro] = useState(() => hasPlayedHomeIntro);
  const [lettersReady, setLettersReady] = useState(() => hasPlayedHomeIntro);
  const logoDelayOffset = skipIntro ? 0 : 2.4;
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );

  useEffect(() => {
    hasPlayedHomeIntro = true;
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  // Smooth scroll-linked parallax & gentle fade into About section
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const bgOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.48]);
  const scrollHintOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0]);

  const letters = [
    { char: 'D', image: `${base}images/d-nobg.webp`, scale: 0.85, xDesktop: -335, xMobile: -121, yDesktop: 0, yMobile: 0, side: 'left', delay: 0.36 },
    { char: 'R', image: `${base}images/r-nobg.webp`, scale: 0.8, xDesktop: -225, xMobile: -81, yDesktop: 0, yMobile: 0, side: 'left', delay: 0.28 },
    { char: 'O', image: `${base}images/o-nobg.webp`, scale: 2.0, xDesktop: -75, xMobile: -33, yDesktop: -38, yMobile: -10, side: 'top', delay: 0 },
    { char: 'N', image: `${base}images/n-nobg.webp`, scale: 0.75, xDesktop: 75, xMobile: 17, yDesktop: 0, yMobile: 0, side: 'right', delay: 0.28 },
    { char: 'A', image: `${base}images/a-nobg.webp`, scale: 1.0, xDesktop: 195, xMobile: 59, yDesktop: 0, yMobile: 0, side: 'right', delay: 0.36 },
    { char: 'I', image: `${base}images/i-nobg.webp`, scale: 0.68, xDesktop: 280, xMobile: 91, yDesktop: 0, yMobile: 0, side: 'right', delay: 0.42 },
    { char: 'D', image: `${base}images/d2.webp`, scale: 0.85, xDesktop: 375, xMobile: 121, yDesktop: 0, yMobile: 0, side: 'right', delay: 0.46 },
  ];

  // Decode all 7 tiny letter images before animating so none pop in mid-flight on mobile
  useEffect(() => {
    if (skipIntro) return;
    let cancelled = false;
    const fallback = setTimeout(() => {
      if (!cancelled) setLettersReady(true);
    }, 600);

    Promise.all(
      letters.map((l) => {
        const img = new Image();
        img.src = l.image;
        return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      })
    ).then(() => {
      if (!cancelled) {
        clearTimeout(fallback);
        setLettersReady(true);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(fallback);
    };
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <section
        ref={sectionRef}
        id="home"
        className="relative min-h-[calc(100dvh-3rem)] flex justify-center items-center bg-brand-black overflow-hidden"
      >
        {/* Background Layer — Isometric 3D Tech Map */}
        <m.div
          aria-hidden="true"
          style={{ y: bgY, opacity: bgOpacity }}
          className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
        >
          <div className="absolute inset-0">
            <HeroTechMapSvg />
          </div>
        </m.div>

        {/* Light seamless bottom fade into the next section */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/95 via-black/35 to-transparent z-[1]"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center w-full">
          {/* DRONAID Logo — Drone hover-land + subtle wordmark reveal */}
          <div className="mb-1 sm:mb-2 flex justify-center items-center h-24 sm:h-28 md:h-36">
            <div className="relative w-full max-w-4xl flex justify-center items-center">
              {letters.map((letter, index) => {
                const finalX = isMobile ? letter.xMobile : letter.xDesktop;
                const finalY = isMobile ? letter.yMobile : letter.yDesktop;
                const isDrone = letter.side === 'top';
                const startX =
                  letter.side === 'left'
                    ? finalX + 6
                    : letter.side === 'right'
                      ? finalX - 6
                      : finalX;
                const startY = isDrone ? finalY - 42 : finalY;

                return (
                  <m.div
                    key={index}
                    initial={
                      skipIntro
                        ? false
                        : {
                            opacity: 0,
                            x: startX,
                            y: startY,
                            scale: isDrone ? 0.94 : 1,
                          }
                    }
                    animate={
                      lettersReady
                        ? {
                            opacity: 1,
                            x: finalX,
                            y: finalY,
                            scale: 1,
                          }
                        : {
                            opacity: 0,
                            x: startX,
                            y: startY,
                            scale: isDrone ? 0.94 : 1,
                          }
                    }
                    transition={
                      skipIntro
                        ? { duration: 0, delay: 0 }
                        : {
                            duration: isDrone ? 1.15 : 1.35,
                            delay: letter.delay + logoDelayOffset,
                            ease: isDrone ? [0.22, 1, 0.36, 1] : 'easeInOut',
                          }
                    }
                    className="absolute will-change-transform"
                  >
                    <img
                      src={letter.image}
                      alt={letter.char}
                      width={144}
                      height={144}
                      className="h-12 sm:h-20 md:h-28 lg:h-36 w-auto object-contain sm:drop-shadow-[0_6px_20px_rgba(0,0,0,0.75)]"
                      style={{ transform: `scale(${letter.scale})` }}
                      loading="eager"
                      decoding="async"
                    />
                  </m.div>
                );
              })}
            </div>
          </div>

          {/* Tagline under DRONAID logo */}
          <m.p
            initial={skipIntro ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              skipIntro
                ? { duration: 0 }
                : { duration: 0.7, delay: 0.65 + logoDelayOffset, ease: [0.22, 1, 0.36, 1] }
            }
            className="text-[11px] sm:text-xs md:text-sm uppercase tracking-[0.28em] text-brand-light/90 font-medium mb-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
          >
            Autonomous UAV Systems · MIT Manipal
          </m.p>

          <m.p
            initial={skipIntro ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              skipIntro
                ? { duration: 0 }
                : { duration: 0.7, delay: 0.72 + logoDelayOffset, ease: [0.22, 1, 0.36, 1] }
            }
            className="text-xs sm:text-[13px] md:text-sm text-white/70 font-normal tracking-wide mb-6 max-w-md mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
          >
            Delivering rapid medical aid when every minute counts.
          </m.p>

          {/* CTA Buttons — solid cyan primary, outlined secondary */}
          <m.div
            initial={skipIntro ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              skipIntro
                ? { duration: 0 }
                : { duration: 0.7, delay: 0.8 + logoDelayOffset, ease: [0.22, 1, 0.36, 1] }
            }
            className="flex flex-col sm:flex-row gap-3 justify-center items-center"
          >
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById('about')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center justify-center
                w-44 sm:w-48 py-2.5 text-xs sm:text-sm
                bg-black/40 hover:bg-white text-white hover:text-black
                border border-white/75 hover:border-white
                font-medium transition-colors"
            >
              About Us
            </a>

            <Link
              to="/competitions"
              className="inline-flex items-center justify-center
                w-44 sm:w-48 py-2.5 text-xs sm:text-sm
                bg-black/40 hover:bg-white text-white hover:text-black
                border border-white/75 hover:border-white
                font-medium transition-colors"
            >
              Our Achievements
            </Link>
          </m.div>
        </div>

        {/* Subtle Scroll Indicator */}
        <m.div
          style={{ opacity: scrollHintOpacity }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10"
        >
          <m.a
            href="#about"
            aria-label="Scroll to About section"
            initial={skipIntro ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              skipIntro
                ? { duration: 0 }
                : { duration: 0.8, delay: 1.1 + logoDelayOffset, ease: 'easeOut' }
            }
            className="flex flex-col items-center gap-1 text-brand-light/55 hover:text-brand-cyan transition-colors"
          >
            <span className="text-[10px] font-mono uppercase tracking-[0.28em]">
              Scroll
            </span>
            <m.span
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <ChevronDown size={15} strokeWidth={1.5} />
            </m.span>
          </m.a>
        </m.div>
      </section>
    </LazyMotion>
  );
};

export default Home;
