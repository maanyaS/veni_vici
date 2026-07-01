import React, { useState, useCallback } from "react";

// Inline SVG icons (replaces lucide-react, which was imported but not installed).
const Icon = ({ size = 18, children, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    {children}
  </svg>
);

const Rocket = (props) => (
  <Icon {...props}>
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
    <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
    <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
  </Icon>
);

const X = (props) => (
  <Icon {...props}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Icon>
);

const Satellite = (props) => (
  <Icon {...props}>
    <path d="M13 7 9 3 5 7l4 4" />
    <path d="m17 11 4 4-4 4-4-4" />
    <path d="m8 12 4 4" />
    <path d="m16 8 3-3" />
    <path d="M9 21a6 6 0 0 0-6-6" />
  </Icon>
);

const HistoryIcon = (props) => (
  <Icon {...props}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </Icon>
);

const Loader2 = (props) => (
  <Icon {...props}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </Icon>
);

// NASA's original Mars Rover Photos API (api.nasa.gov/mars-photos) was
// decommissioned, so we use NASA's live Perseverance raw-images feed instead.
// No API key is required for this endpoint.
const ROVERS = ["perseverance"];
const FEED_URL =
  "https://mars.nasa.gov/rss/api/?feed=raw_images&category=mars2020&feedtype=json";
const PAGE_SIZE = 50;

let totalImagesCache = null;

async function getTotalImages() {
  if (totalImagesCache != null) return totalImagesCache;
  const res = await fetch(`${FEED_URL}&num=1&page=0`);
  if (!res.ok) throw new Error(`feed ${res.status}`);
  const data = await res.json();
  totalImagesCache = data.total_images || 0;
  return totalImagesCache;
}

// Normalize a raw-feed image into the shape the UI expects.
function normalize(img) {
  const files = img.image_files || {};
  const instrument = img.camera?.instrument || "UNKNOWN";
  // Pull the human-friendly camera name out of the title, e.g.
  // "Mars Perseverance Sol 1905: Left Navigation Camera (Navcam)".
  const fullName = (img.title?.split(":")[1] || instrument).trim();
  return {
    id: img.imageid,
    img_src: files.large || files.medium || files.full_res || files.small,
    rover: { name: "perseverance" },
    camera: { name: instrument, full_name: fullName },
    sol: img.sol,
    earth_date: (img.date_taken_utc || "").slice(0, 10),
  };
}

async function fetchRandomPhoto(bannedRovers, bannedCameras) {
  const availableRovers = ROVERS.filter((r) => !bannedRovers.includes(r));
  if (availableRovers.length === 0) return { error: "no-rovers" };

  const total = await getTotalImages();
  if (!total) return { error: "not-found" };
  const maxPage = Math.max(0, Math.floor(total / PAGE_SIZE) - 1);

  // Grab a few random pages and return a random non-banned image.
  for (let attempt = 0; attempt < 6; attempt++) {
    const page = Math.floor(Math.random() * (maxPage + 1));
    try {
      const res = await fetch(`${FEED_URL}&num=${PAGE_SIZE}&page=${page}`);
      if (!res.ok) continue;
      const data = await res.json();
      const photos = (data.images || [])
        .map(normalize)
        .filter((p) => p.img_src && !bannedCameras.includes(p.camera.name));
      if (photos.length > 0) {
        return photos[Math.floor(Math.random() * photos.length)];
      }
    } catch (e) {
      continue;
    }
  }
  return { error: "not-found" };
}

const roverLabel = (r) => r.charAt(0).toUpperCase() + r.slice(1);

export default function MarsDiscover() {
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [bannedRovers, setBannedRovers] = useState([]);
  const [bannedCameras, setBannedCameras] = useState([]);
  const [history, setHistory] = useState([]);

  const handleDiscover = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    const result = await fetchRandomPhoto(bannedRovers, bannedCameras);
    setLoading(false);

    if (result.error === "no-rovers") {
      setErrorMsg("Every rover is banned. Remove one from the ban list to keep exploring.");
      return;
    }
    if (result.error === "not-found") {
      setErrorMsg("Couldn't find a fresh shot with these filters. Try again, or ease up on the ban list.");
      return;
    }

    setCurrent(result);
    setHistory((prev) => [result, ...prev].slice(0, 40));
  }, [bannedRovers, bannedCameras]);

  const toggleRoverBan = (rover) => {
    setBannedRovers((prev) =>
      prev.includes(rover) ? prev.filter((r) => r !== rover) : [...prev, rover]
    );
  };

  const toggleCameraBan = (camera) => {
    setBannedCameras((prev) =>
      prev.includes(camera) ? prev.filter((c) => c !== camera) : [...prev, camera]
    );
  };

  return (
    <div className="vv-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=JetBrains+Mono:wght@400;600&display=swap');

        .vv-root {
          --rust: #c1440e;
          --rust-deep: #8a3210;
          --sand: #e9e2d3;
          --sand-dim: #d8cfba;
          --ink: #241a12;
          --cream: #f5ede0;
          --space: #14100d;
          font-family: 'Space Grotesk', sans-serif;
          width: 100%;
          min-height: 100vh;
          background-color: var(--space);
          background-image:
            radial-gradient(circle at 15% 20%, rgba(193,68,14,0.25) 0, transparent 22%),
            radial-gradient(circle at 80% 15%, rgba(193,68,14,0.18) 0, transparent 18%),
            radial-gradient(circle at 60% 70%, rgba(138,50,16,0.3) 0, transparent 25%),
            radial-gradient(circle at 30% 85%, rgba(193,68,14,0.15) 0, transparent 20%),
            linear-gradient(160deg, #1b140f 0%, #100c09 100%);
          display: flex;
          flex-wrap: wrap;
          box-sizing: border-box;
          color: var(--cream);
        }
        .vv-root * { box-sizing: border-box; }

        .vv-panel {
          background: var(--sand);
          color: var(--ink);
          width: 260px;
          min-width: 220px;
          max-height: 100vh;
          overflow-y: auto;
          padding: 20px 16px;
          flex-shrink: 0;
        }
        .vv-panel h2 {
          font-size: 1.15rem;
          font-weight: 700;
          text-align: center;
          margin: 0 0 14px 0;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .vv-main {
          flex: 1;
          min-width: 320px;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 32px 24px;
        }

        .vv-card {
          background: rgba(20, 15, 11, 0.86);
          border: 1px solid rgba(193,68,14,0.35);
          border-radius: 18px;
          max-width: 640px;
          width: 100%;
          padding: 36px 32px 32px;
          text-align: center;
          box-shadow: 0 20px 60px rgba(0,0,0,0.45);
        }

        .vv-title {
          font-size: 2.4rem;
          font-weight: 700;
          margin: 0 0 8px 0;
          letter-spacing: -0.01em;
        }
        .vv-title span { color: var(--rust); }
        .vv-subtitle {
          font-size: 1rem;
          font-weight: 500;
          color: var(--sand-dim);
          margin: 0 0 14px 0;
        }
        .vv-emoji-row { font-size: 1.4rem; margin-bottom: 22px; letter-spacing: 4px; }

        .vv-discover-btn {
          background: var(--ink);
          color: var(--cream);
          border: 1px solid rgba(193,68,14,0.5);
          border-radius: 999px;
          padding: 12px 26px;
          font-family: 'Space Grotesk', sans-serif;
          font-weight: 700;
          font-size: 1rem;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: transform 0.15s ease, background 0.15s ease;
        }
        .vv-discover-btn:hover { background: var(--rust-deep); transform: translateY(-1px); }
        .vv-discover-btn:disabled { opacity: 0.6; cursor: default; transform: none; }

        .vv-error {
          margin-top: 18px;
          color: #f2b8a0;
          font-size: 0.9rem;
          font-weight: 500;
        }

        .vv-result {
          margin-top: 28px;
          text-align: left;
        }
        .vv-photo {
          width: 100%;
          border-radius: 12px;
          display: block;
          border: 1px solid rgba(193,68,14,0.3);
          margin-bottom: 18px;
          background: #000;
        }
        .vv-attrs {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .vv-attr {
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.82rem;
          padding: 8px 12px;
          border-radius: 8px;
          background: rgba(233,226,211,0.08);
          border: 1px solid rgba(233,226,211,0.18);
        }
        .vv-attr b { color: var(--sand-dim); font-weight: 600; margin-right: 4px; }
        .vv-attr-clickable {
          cursor: pointer;
          background: rgba(193,68,14,0.16);
          border-color: rgba(193,68,14,0.5);
          transition: background 0.15s ease;
        }
        .vv-attr-clickable:hover { background: rgba(193,68,14,0.32); }

        .vv-hint {
          margin-top: 4px;
          font-size: 0.72rem;
          color: var(--sand-dim);
          opacity: 0.7;
        }

        .vv-empty {
          margin-top: 24px;
          font-size: 0.85rem;
          color: var(--sand-dim);
          font-style: italic;
        }

        .vv-ban-empty, .vv-history-empty {
          font-size: 0.85rem;
          text-align: center;
          color: #6b5f4d;
          margin-top: 8px;
        }

        .vv-chip-group { margin-bottom: 18px; }
        .vv-chip-label {
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          font-weight: 700;
          color: #6b5f4d;
          margin-bottom: 6px;
        }
        .vv-chip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          background: var(--ink);
          color: var(--cream);
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.78rem;
          padding: 7px 10px;
          border-radius: 8px;
          margin-bottom: 6px;
          cursor: pointer;
        }
        .vv-chip:hover { background: var(--rust-deep); }

        .vv-history-item {
          display: flex;
          gap: 10px;
          align-items: center;
          padding: 8px 4px;
          border-bottom: 1px solid rgba(107,95,77,0.15);
        }
        .vv-history-thumb {
          width: 52px;
          height: 52px;
          object-fit: cover;
          border-radius: 6px;
          flex-shrink: 0;
          background: #000;
        }
        .vv-history-meta {
          font-size: 0.72rem;
          line-height: 1.3;
          font-family: 'JetBrains Mono', monospace;
        }
        .vv-history-meta .rover { font-weight: 700; text-transform: capitalize; }

        @media (max-width: 900px) {
          .vv-root { flex-direction: column; }
          .vv-panel { width: 100%; max-height: 220px; }
          .vv-main { padding: 20px 14px; }
        }
      `}</style>

      <aside className="vv-panel">
        <h2><HistoryIcon size={18} /> Where we've roamed</h2>
        {history.length === 0 && (
          <p className="vv-history-empty">Your discovered transmissions will show up here.</p>
        )}
        {history.map((p) => (
          <div className="vv-history-item" key={p.id}>
            <img className="vv-history-thumb" src={p.img_src} alt="" />
            <div className="vv-history-meta">
              <div className="rover">{p.rover.name}</div>
              <div>{p.camera.name} · Sol {p.sol}</div>
            </div>
          </div>
        ))}
      </aside>

      <main className="vv-main">
        <div className="vv-card">
          <h1 className="vv-title">Trekkin' on <span>Mars</span></h1>
          <p className="vv-subtitle">Discover raw transmissions from rovers exploring the red planet.</p>
          <div className="vv-emoji-row">🚀 🛰️ 🪐 🔴 🛸 🌌 🤖 🪨 🚀</div>

          <button className="vv-discover-btn" onClick={handleDiscover} disabled={loading}>
            {loading ? <Loader2 size={18} className="vv-spin" style={{ animation: "spin 1s linear infinite" }} /> : <Rocket size={18} />}
            {loading ? "Transmitting..." : "Discover!"}
          </button>
          <style>{`@keyframes spin { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }`}</style>

          {errorMsg && <p className="vv-error">{errorMsg}</p>}

          {!current && !errorMsg && (
            <p className="vv-empty">No transmissions received yet. Hit Discover to make contact.</p>
          )}

          {current && !current.error && (
            <div className="vv-result">
              <img className="vv-photo" src={current.img_src} alt={`Photo from ${current.rover.name} rover`} />
              <div className="vv-attrs">
                <span
                  className="vv-attr vv-attr-clickable"
                  onClick={() => toggleRoverBan(current.rover.name)}
                  title="Click to ban this rover"
                >
                  <b>Rover:</b>{roverLabel(current.rover.name)}
                </span>
                <span
                  className="vv-attr vv-attr-clickable"
                  onClick={() => toggleCameraBan(current.camera.name)}
                  title="Click to ban this camera"
                >
                  <b>Camera:</b>{current.camera.full_name}
                </span>
                <span className="vv-attr">
                  <b>Earth date:</b>{current.earth_date}
                </span>
                <span className="vv-attr">
                  <b>Sol:</b>{current.sol}
                </span>
              </div>
              <p className="vv-hint">Click "Rover" or "Camera" to ban it from future results.</p>
            </div>
          )}
        </div>
      </main>

      <aside className="vv-panel">
        <h2><Satellite size={18} /> Ban list</h2>

        {bannedRovers.length === 0 && bannedCameras.length === 0 && (
          <p className="vv-ban-empty">Click a rover or camera name on a result to ban it.</p>
        )}

        {bannedRovers.length > 0 && (
          <div className="vv-chip-group">
            <div className="vv-chip-label">Rovers</div>
            {bannedRovers.map((r) => (
              <div className="vv-chip" key={r} onClick={() => toggleRoverBan(r)}>
                {roverLabel(r)} <X size={13} />
              </div>
            ))}
          </div>
        )}

        {bannedCameras.length > 0 && (
          <div className="vv-chip-group">
            <div className="vv-chip-label">Cameras</div>
            {bannedCameras.map((c) => (
              <div className="vv-chip" key={c} onClick={() => toggleCameraBan(c)}>
                {c} <X size={13} />
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}