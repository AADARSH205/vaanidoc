import { ImageResponse } from "next/og";

export const alt = "VaaniDoc: Every patient heard, in their own voice";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f4f5f7",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div>
          <img
            src="/logo.png"
            alt="VaaniDoc logo"
            width={320}
            height={320}
            style={{ display: "block", marginBottom: "8px" }}
          />
          <span
            style={{
              fontSize: "34px",
              fontWeight: 700,
              color: "#111827",
              letterSpacing: "-0.01em",
            }}
          >
            VaaniDoc
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "920px",
          }}
        >
          <span
            style={{
              fontSize: "24px",
              fontWeight: 600,
              color: "#134e96",
            }}
          >
            Pre-consultation voice intake for clinics in India
          </span>
          <span
            style={{
              fontSize: "58px",
              fontWeight: 700,
              color: "#111827",
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            }}
          >
            Every patient heard, in their own voice
          </span>
          <span
            style={{
              fontSize: "26px",
              color: "#4b5563",
              lineHeight: 1.4,
            }}
          >
            Speak naturally in Marathi, Hindi, or English before seeing your doctor.
          </span>
        </div>
      </div>
    ),
    size
  );
}
