import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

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
          background: "#08111f",
          borderRadius: 40,
          color: "#f6f3ea",
          fontSize: 108,
          fontWeight: 700,
          letterSpacing: -4,
          fontFamily: "sans-serif",
        }}
      >
        P<span style={{ color: "#3fc79a" }}>i</span>
      </div>
    ),
    { ...size },
  );
}
