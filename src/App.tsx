import { Routes, Route } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Landing from "./pages/landing/Landing";
import ScrollToComponent from "./pages/landing/scrollToComponent";
import { ScrollProvider } from "./pages/landing/scrollContext";
import ScrollToTop from "./components/scrollToTop";

const Drones = lazy(() => import("./pages/drones/drone"));
const Team = lazy(() => import("./pages/team/Team"));
const Contact = lazy(() => import("./pages/Contact"));
const Recruitments = lazy(() => import("./pages/recruitments/Recruitments"));
const Competitions = lazy(() => import("./pages/competitions/competitions"));
const CompetitionDetail = lazy(
  () => import("./pages/competitions/competitionDetail")
);
const NotFound = lazy(() => import("./notFound"));

function PageFallback() {
  return (
    <div className="min-h-screen bg-black pt-12 flex items-center justify-center">
      <span className="text-xs font-mono uppercase tracking-[0.25em] text-brand-muted">
        Loading…
      </span>
    </div>
  );
}

function App() {
  // ✅ GLOBAL mobile viewport height fix (correct hook usage)
  useEffect(() => {
    const setVh = () => {
      document.documentElement.style.setProperty(
        "--vh",
        `${window.innerHeight * 0.01}px`
      );
    };

    setVh();
    window.addEventListener("resize", setVh);
    return () => window.removeEventListener("resize", setVh);
  }, []);

  return (
    <ScrollProvider>
      <div className="min-h-screen bg-black text-white">
        <Navbar />
        <ScrollToTop />
        <ScrollToComponent />

        <main>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/drones" element={<Drones />} />
              <Route path="/team" element={<Team />} />
              <Route path="/competitions" element={<Competitions />} />
              <Route
                path="/competitions/:slug"
                element={<CompetitionDetail />}
              />
              <Route path="/recruitments" element={<Recruitments />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>

        <Footer />
      </div>
    </ScrollProvider>
  );
}

export default App;
