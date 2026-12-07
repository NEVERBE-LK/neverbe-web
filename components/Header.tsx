import BrandLogo from "@/components/BrandLogo";

import Link from "@/src/compat/Link";
import { usePathname } from "@/src/compat/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  Search,
  ShoppingBag,
  Menu,
  Heart,
} from "lucide-react";
import { showBag } from "@/redux/bagSlice/bagSlice";
import { toggleMenu } from "@/redux/headerSlice/headerSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import type { NavigationItem } from "@/actions/websiteAction";
import SeasonalBanner from "@/components/SeasonalBanner";
import type { SeasonId } from "@/utils/getSeason";

const defaults: NavigationItem[] = [
  { title: "New arrivals", link: "/collections/new-arrivals" },
  { title: "Men", link: "/collections/products?gender=men" },
  { title: "Women", link: "/collections/products?gender=women" },
  { title: "Explore", link: "/collections/products" },
  { title: "Offers", link: "/collections/offers" },
];

export default function Header({
  season,
  fxEnabled = true,
  onToggleFx = () => {},
  mainNav = [],
}: {
  season: SeasonId | null;
  fxEnabled?: boolean;
  onToggleFx?: () => void;
  mainNav?: NavigationItem[];
}) {
  const dispatch = useDispatch<AppDispatch>();
  const bag = useSelector((state: RootState) => state.bag.bag);
  const menuOpen = useSelector(
    (state: RootState) => state.headerSlice.showMenu,
  );
  const pathname = usePathname();
  const links = mainNav.length ? mainNav : defaults;
  return (
    <header className="sport-header">
      <SeasonalBanner
        season={season}
        fxEnabled={fxEnabled}
        onToggleFx={onToggleFx}
      />
      <div className="sport-nav">
        <Link href="/" className="sport-wordmark" aria-label="neverbe. home">
          <BrandLogo variant="short" />
        </Link>
        <nav className="sport-desktop-nav" aria-label="Main navigation">
          {links.map((item) => (
            <Link
              key={item.link}
              href={item.link}
              aria-current={pathname === item.link ? "page" : undefined}
            >
              {item.title}
            </Link>
          ))}
        </nav>
        <div className="sport-nav-actions">
          <form action="/search" role="search" className="sport-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              name="q"
              aria-label="Search products"
              placeholder="Search products"
              required
            />
          </form>
          <Link
            href="/search"
            className="sport-icon sport-mobile-search"
            aria-label="Search products"
          >
            <Search size={21} />
          </Link>
          <Link
            href="/wishlist"
            className="sport-icon sport-account"
            aria-label="Saved favourites"
          >
            <Heart size={21} />
          </Link>
          <button
            type="button"
            className="sport-icon sport-bag"
            onClick={() => dispatch(showBag())}
            aria-label={`Open shopping bag, ${bag.length} items`}
          >
            <ShoppingBag size={21} />
            {bag.length > 0 && <span>{bag.length}</span>}
          </button>
          <button
            type="button"
            className="sport-icon sport-mobile-menu"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            onClick={() => dispatch(toggleMenu(true))}
          >
            <Menu size={23} />
          </button>
        </div>
      </div>
      <nav className="sport-mobile-links" aria-label="Quick shop">
        {links.map((item) => (
          <Link href={item.link} key={item.link}>
            {item.title}
          </Link>
        ))}
      </nav>
    </header>
  );
}
