import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useScroll } from "./scrollContext";

const ScrollToComponent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { scrollTo } = useScroll();

  useEffect(() => {
    const target = (location.state as { scrollTo?: string } | null)?.scrollTo;
    if (target) {
      scrollTo(target);
      // Clear state so refreshing the page doesn't jump back to this section
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate, scrollTo]);

  return null;
};

export default ScrollToComponent;
