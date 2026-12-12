import { ImageResponse } from "next/og";
export const alt = "Roommi · Homes for international students in Korea";
export const size = { width: 1200, height: 630 };
export default function Preview() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#171a22",
          color: "#faf7f2",
          width: "100%",
          height: "100%",
        }}
      >
        <div style={{ fontSize: 48, color: "#fc997b", marginBottom: 65 }}>Roommi · Korea</div>
        <div style={{ fontSize: 96, fontWeight: 700 }}>Your home near campus,</div>
        <div style={{ fontSize: 96, color: "#fc997b" }}>in your language.</div>
      </div>
    ),
    size,
  );
}
