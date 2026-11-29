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
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              backgroundColor: "#134e96",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              fontSize: "26px",
              fontWeight: 700,
            }}
          >
            V
          </div>
          <span style={{ fontSize: "34px", fontWeight: 700, color: "#111827" }}>
            VaaniDoc
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "920px" }}>
          <span style={{ fontSize: "24px", fontWeight: 600, color: "#134e96" }}>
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
          <span style={{ fontSize: "26px", color: "#4b5563", lineHeight: 1.4 }}>
            Speak naturally in Marathi, Hindi, or English before seeing your doctor.
          </span>
        </div>

        <div style={{ display: "flex", gap: "16px" }}>
          {["Marathi · मराठी", "Hindi · हिन्दी", "English", "Clinician-reviewed"].map((tag) => (
            <div
              key={tag}
              style={{
                backgroundColor: "#ffffff",
                border: "1px solid #d1d5db",
                borderRadius: "999px",
                padding: "10px 22px",
                fontSize: "20px",
                fontWeight: 600,
                color: "#1f2937",
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
