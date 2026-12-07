import { type ReactNode } from "react";
import { ConfigProvider, theme } from "antd";
import Spinner from "./Spinner";
import { designTokens } from "@/config/theme";

export default function CommerceThemeProvider({ children }: { children: ReactNode }) {
  const colors = designTokens.light;
  return (
    <ConfigProvider
      spin={{ indicator: <Spinner /> }}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: colors["v2-accent"],
          colorLink: colors["v2-text-primary"],
          colorLinkHover: colors["v2-text-secondary"],
          colorLinkActive: colors["v2-text-primary"],
          colorBgLayout: colors["v2-bg-void"],
          colorBgContainer: colors["v2-bg-card"],
          colorText: colors["v2-text-primary"],
          colorTextSecondary: colors["v2-text-secondary"],
          colorBorder: colors["color-border-strong"],
          colorError: colors["color-error"],
          colorWarning: colors["color-warning"],
          colorSuccess: colors["color-success"],
          colorInfo: colors["color-info"],
          borderRadius: 10,
          controlHeight: 46,
          fontFamily:
            '"Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          fontSize: 13,
        },
        components: {
          Button: {
            borderRadius: 10,
            controlHeight: 46,
            fontWeight: 600,
            primaryColor: colors["v2-accent-text"],
          },
          Modal: { borderRadiusLG: 16 },
          Drawer: { colorBgElevated: colors["v2-bg-void"] },
          Card: { borderRadiusLG: 14 },
          Input: { borderRadius: 10 },
          Select: { borderRadius: 10 },
          Pagination: { itemSize: 40 },
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
}
