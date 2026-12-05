import type { MetadataRoute } from "next";

/**
 * Web app manifest for the habit tracker.
 *
 * Android Chrome reads this to offer "Add to Home Screen", and the icons
 * referenced here must exist (public/icon-192.png, public/icon-512.png) so
 * the install prompt is not blocked by missing assets.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Habits",
    short_name: "Habits",
    description: "Daily habit tracker with streaks and 30-day heatmap",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
