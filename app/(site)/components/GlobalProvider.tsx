import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppDispatch, RootState } from "@/redux/store";
import { useDispatch, useSelector } from "react-redux";
import { initializeBag } from "@/redux/bagSlice/bagSlice";
import { AnimatePresence } from "framer-motion";
import dynamic from "@/src/compat/dynamic";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileCheckoutBar from "@/components/MobileCheckoutBar";
import { NavigationItem, SocialMediaItem } from "@/actions/websiteAction";
import { PromotionsProvider } from "@/components/PromotionsProvider";
import RecentlyViewedProvider from "@/components/RecentlyViewedProvider";
import type { SeasonId } from "@/utils/getSeason";
import { SeasonContext } from "@/utils/seasonContext";

const Bag = dynamic(() => import("@/components/Bag"), { ssr: false });
const Menu = dynamic(() => import("@/components/Menu"), { ssr: false });
const SeasonalEffectsCanvas = dynamic(
  () => import("@/components/SeasonalEffectsCanvas"),
  { ssr: false },
);

const SEASONAL_FX_STORAGE_KEY = "neverbe_seasonal_fx";

interface GlobalProviderProps {
  children: ReactNode;
  season: SeasonId | null;
  mainNav?: NavigationItem[];
  footerNav?: NavigationItem[];
  socialLinks?: SocialMediaItem[];
}

const GlobalProvider = ({
  children,
  season,
  mainNav = [],
  footerNav = [],
  socialLinks = [],
}: GlobalProviderProps) => {
  const dispatch: AppDispatch = useDispatch();
  const [fxEnabled, setFxEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return false;
    }
    const stored = window.localStorage.getItem(SEASONAL_FX_STORAGE_KEY);
    return stored === null ? true : stored === "true";
  });

  const toggleFx = useCallback(() => {
    setFxEnabled((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SEASONAL_FX_STORAGE_KEY, String(next));
      }
      return next;
    });
  }, []);

  const showBag = useSelector((state: RootState) => state.bag.showBag);
  const showMenu = useSelector(
    (state: RootState) => state.headerSlice.showMenu,
  );

  useEffect(() => {
    dispatch(initializeBag());
  }, [dispatch]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (season) {
      document.documentElement.setAttribute("data-season", season);
    } else {
      document.documentElement.removeAttribute("data-season");
    }
    return () => {
      document.documentElement.removeAttribute("data-season");
    };
  }, [season]);

  const seasonContextValue = useMemo(
    () => ({ season, fxEnabled, toggleFx }),
    [season, fxEnabled, toggleFx],
  );

  return (
    <SeasonContext.Provider value={seasonContextValue}>
      <div
        className="w-full relative flex flex-col flex-1 min-h-screen"
        data-season={season ?? undefined}
      >
        <PromotionsProvider>
          <RecentlyViewedProvider>
            {season && fxEnabled && (
              <SeasonalEffectsCanvas season={season} enabled={fxEnabled} />
            )}
            <Header
              season={season}
              fxEnabled={fxEnabled}
              onToggleFx={toggleFx}
              mainNav={mainNav}
            />
            <main
              id="main-content"
              className="commerce-content flex-1 flex flex-col w-full"
            >
              {children}
            </main>
            <Footer footerNav={footerNav} socialLinks={socialLinks} />
            <AnimatePresence>{showBag && <Bag />}</AnimatePresence>
            <AnimatePresence>
              {showMenu && <Menu mainNav={mainNav} />}
            </AnimatePresence>
            <MobileCheckoutBar />
          </RecentlyViewedProvider>
        </PromotionsProvider>
      </div>
    </SeasonContext.Provider>
  );
};

export default GlobalProvider;
