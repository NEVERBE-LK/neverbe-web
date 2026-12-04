import { ReactNode, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import GlobalProvider from "@/app/(site)/components/GlobalProvider";
import { getSeason } from "@/utils/getSeason";
import {
  getNavigationConfig,
  type NavigationItem,
  type SocialMediaItem,
} from "@/actions/websiteAction";

export default function SiteLayout({ children }: { children?: ReactNode }) {
  const season = getSeason();
  const [navConfig, setNavConfig] = useState<{
    mainNav: NavigationItem[];
    footerNav: NavigationItem[];
    socialLinks: SocialMediaItem[];
  }>({
    mainNav: [],
    footerNav: [],
    socialLinks: [],
  });

  useEffect(() => {
    let active = true;
    getNavigationConfig()
      .then((res) => {
        if (!active || !res) return;
        setNavConfig({
          mainNav: res.mainNav || [],
          footerNav: res.footerNav || [],
          socialLinks: res.socialLinks || [],
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <GlobalProvider
      season={season}
      mainNav={navConfig.mainNav}
      footerNav={navConfig.footerNav}
      socialLinks={navConfig.socialLinks}
    >
      {children ?? <Outlet />}
    </GlobalProvider>
  );
}
