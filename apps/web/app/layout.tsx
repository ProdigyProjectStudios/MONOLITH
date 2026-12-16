import "@fontsource-variable/dm-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@xyflow/react/dist/style.css";
import type { Metadata } from "next";
import "./globals.css";
import "./workspace.css";
import "./workspace-motion.css";
export const metadata: Metadata = {
  title: "MONOLITH — Intelligence workspace",
  description:
    "Evidence-linked operational intelligence for Northstar Commerce.",
  icons: { icon: "/mark.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      // The Replit dev preview routes /api to the team API service, so it runs
      // in production runtime. Builds stay "showcase"; preview-team.py swaps it.
      data-runtime={
        process.env.NEXT_PUBLIC_MONOLITH_RUNTIME === "production"
          ? "production"
          : "showcase"
      }
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
