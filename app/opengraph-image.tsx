import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Habits: track daily habits, streaks and consistency";

/**
 * The social card. It shows the app's own shape: the paper ground, the ink
 * wordmark, and a year of punched squares in the accent green.
 */
export default function OpengraphImage() {
  // One row of seven days for sixteen weeks: the same card the app keeps.
  const cells = Array.from({ length: 7 * 16 }, (_, index) => index);
  const level = (index: number): string => {
    if (index % 11 === 0) return "#d7d5c9";
    if (index % 5 === 0) return "#e4e2d6";
    if (index % 3 === 0) return "#6ee7b7";
    if (index % 2 === 0) return "#34d399";
    return "#10b981";
  };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#efeee8",
          color: "#191a15",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            borderBottom: "2px solid #d7d5c9",
            paddingBottom: 28,
          }}
        >
          <div style={{ fontSize: 92, fontWeight: 700, letterSpacing: -0.04 }}>
            Habits
          </div>
          <div
            style={{
              marginTop: 14,
              fontSize: 26,
              letterSpacing: 4,
              color: "#5e5f55",
              textTransform: "uppercase",
            }}
          >
            A year of check-ins, one square at a time
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "row", gap: 14 }}>
          {cells.map((index) => (
            <div
              key={index}
              style={{
                width: 44,
                height: 44,
                borderRadius: 3,
                background: level(index),
              }}
            />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
