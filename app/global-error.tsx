"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#fbfaf6",
          color: "#08111f",
          fontFamily: "system-ui, sans-serif",
          padding: 24,
        }}
      >
        <div
          style={{
            maxWidth: 440,
            textAlign: "center",
            border: "1px solid rgba(11,21,38,.08)",
            borderRadius: 28,
            background: "rgba(255,255,255,.85)",
            padding: 32,
          }}
        >
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase", color: "#c44f4f" }}>
            PaisaPulse
          </p>
          <h1 style={{ fontSize: 24, margin: "8px 0 0", letterSpacing: "-.04em" }}>
            The app hit an unexpected error
          </h1>
          <p style={{ fontSize: 13, lineHeight: 1.6, color: "#70819d", marginTop: 8 }}>
            Your data is stored safely. Reload to try again.
            {error.digest ? ` Reference: ${error.digest}.` : ""}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 20,
              height: 44,
              padding: "0 20px",
              borderRadius: 14,
              border: "none",
              background: "#08111f",
              color: "#fbfaf6",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Reload PaisaPulse
          </button>
        </div>
      </body>
    </html>
  );
}
