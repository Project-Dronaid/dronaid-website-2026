import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import InteractiveGrid from "./components/InteractiveGrid";

export default function NotFound() {
  return (
    <div className="relative min-h-[calc(100dvh-3rem)] bg-black text-white pt-12 flex items-center justify-center overflow-hidden">
      <InteractiveGrid />

      <div className="relative z-10 max-w-lg mx-auto px-6 py-12 text-center border border-brand-surface bg-brand-charcoal/90">
        <p className="text-xs font-mono uppercase tracking-[0.28em] text-brand-cyan mb-3">
          Error 404
        </p>
        <h1 className="text-4xl sm:text-5xl font-light tracking-tight text-white mb-4">
          Page Not Found
        </h1>
        <p className="text-sm sm:text-base text-brand-light/75 leading-relaxed mb-8">
          The page you’re looking for doesn’t exist or may have been moved.
        </p>

        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-white text-black px-7 py-3 text-sm font-medium tracking-wide hover:bg-brand-cyan hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
