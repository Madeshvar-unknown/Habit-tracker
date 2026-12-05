import { ImageResponse } from "next/og";

// Apple touch icon metadata (180x180, the size iOS expects for home screen).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * Apple touch icon generated at build time.
 *
 * A clean rounded dark #09090b tile with a centered emerald #10b981 checkmark
 * emblem, so iOS "Add to Home Screen" has a native-looking icon with no
 * external image asset required.
 */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
        }}
      >
        <div
          style={{
            width: "72%",
            height: "72%",
            borderRadius: "22%",
            background: "#09090b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="55%"
            height="55%"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 12.55L10.96 18.52L19.05 10.45"
              stroke="#10b981"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
