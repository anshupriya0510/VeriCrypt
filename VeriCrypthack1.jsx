import { useState, useEffect, useRef, useCallback } from "react";

// ─── Utility helpers ───────────────────────────────────────────────────────
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max));

const sha256Mock = (name) =>
  Array.from({ length: 64 }, () => "0123456789abcdef"[randInt(0, 16)]).join("");

const EXPLANATIONS = {
  fake: [
    "Face blinking inconsistency detected in frames 12–34",
    "Audio waveform mismatch with lip movement",
    "GAN artifacts found in facial boundary regions",
    "Unnatural skin texture smoothing detected",
    "Lip-sync misalignment (±120ms offset)",
    "Voice pitch anomaly (formant irregularity)",
    "Temporal inconsistency in eye region",
    "Compression artifact pattern matches known GAN output",
    "Face mesh distortion near hairline",
    "Specular highlight inconsistency across frames",
  ],
  real: [
    "Consistent micro-expressions across frames",
    "Natural blink rate (14–17 bpm)",
    "Audio waveform matches lip movement",
    "No GAN artifact signatures detected",
    "Natural skin texture variation present",
    "Voice formants within human range",
  ],
};

const riskFromConfidence = (conf, isF) => {
  if (!isF) return { level: "Safe", color: "#22c55e", bg: "#052e16" };
  if (conf >= 80) return { level: "Critical", color: "#ef4444", bg: "#450a0a" };
  if (conf >= 60) return { level: "High", color: "#f97316", bg: "#431407" };
  if (conf >= 40) return { level: "Medium", color: "#eab308", bg: "#422006" };
  return { level: "Low", color: "#84cc16", bg: "#1a2e05" };
};

const typeIcon = (t) => ({ video: "▶", image: "◼", audio: "♪" })[t] || "◉";

const generateResult = (file) => {
  const isFake = Math.random() > 0.38;
  const conf = isFake ? rand(52, 98) : rand(15, 45);
  const risk = riskFromConfidence(conf, isFake);
  const count = isFake ? randInt(3, 7) : randInt(1, 3);
  const pool = isFake ? EXPLANATIONS.fake : EXPLANATIONS.real;
  const reasons = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
  const ext = file.name?.split(".").pop().toLowerCase() || "mp4";
  const type = ["mp4", "mov", "avi", "webm"].includes(ext)
    ? "video"
    : ["jpg", "jpeg", "png", "gif", "webp"].includes(ext)
      ? "image"
      : "audio";

  return {
    id: Date.now() + Math.random(),
    name: file.name || file,
    type,
    isFake,
    confidence: parseFloat(conf.toFixed(1)),
    risk,
    reasons,
    hash: sha256Mock(file.name || file),
    timestamp: new Date().toISOString(),
    frames: randInt(240, 1800),
    audioSync: isFake ? rand(-200, -50).toFixed(0) + "ms" : "±8ms",
    videoVerdict: isFake && Math.random() > 0.5 ? "FAKE" : "REAL",
    audioVerdict: isFake && Math.random() > 0.4 ? "FAKE" : "REAL",
    duration: rand(5, 180).toFixed(1) + "s",
  };
};

// ─── Sub-components ────────────────────────────────────────────────────────

function Hexagon({ size = 40, color = "#0ff" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <polygon
        points="20,2 36,11 36,29 20,38 4,29 4,11"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        opacity="0.6"
      />
    </svg>
  );
}

function ScanLine() {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: "hidden",
        pointerEvents: "none",
        borderRadius: 8,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          height: 2,
          background:
            "linear-gradient(90deg, transparent, #00ffcc88, #00ffcc, #00ffcc88, transparent)",
          animation: "scanline 2.4s linear infinite",
        }}
      />
    </div>
  );
}

function RiskBadge({ risk, size = "sm" }) {
  const pad = size === "lg" ? "6px 18px" : "3px 10px";
  const fs = size === "lg" ? 14 : 11;
  return (
    <span
      style={{
        padding: pad,
        borderRadius: 4,
        fontSize: fs,
        fontWeight: 700,
        fontFamily: "monospace",
        letterSpacing: 1,
        color: risk.color,
        background: risk.bg,
        border: `1px solid ${risk.color}44`,
        textTransform: "uppercase",
      }}
    >
      {risk.level}
    </span>
  );
}

function ConfidenceMeter({ value, isFake }) {
  const color = isFake
    ? value >= 80
      ? "#ef4444"
      : value >= 60
        ? "#f97316"
        : "#eab308"
    : "#22c55e";
  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 4,
        }}
      >
        <span
          style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}
        >
          CONFIDENCE
        </span>
        <span
          style={{
            fontSize: 13,
            color,
            fontWeight: 700,
            fontFamily: "monospace",
          }}
        >
          {value}%
        </span>
      </div>
      <div
        style={{
          background: "#0f172a",
          borderRadius: 4,
          height: 6,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${value}%`,
            height: "100%",
            borderRadius: 4,
            background: `linear-gradient(90deg, ${color}88, ${color})`,
            transition: "width 0.8s cubic-bezier(0.16,1,0.3,1)",
            boxShadow: `0 0 8px ${color}88`,
          }}
        />
      </div>
    </div>
  );
}

function AudioWaveform({ isFake }) {
  const bars = Array.from({ length: 48 }, (_, i) => ({
    h: rand(20, isFake && i % 7 === 0 ? 90 : 70),
    anomaly: isFake && (i % 11 === 0 || i % 13 === 0),
  }));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, height: 48 }}>
      {bars.map((b, i) => (
        <div
          key={i}
          style={{
            width: 3,
            height: `${b.h}%`,
            borderRadius: 2,
            background: b.anomaly
              ? "#ef4444"
              : isFake
                ? "#f97316aa"
                : "#22c55eaa",
            flexShrink: 0,
          }}
        />
      ))}
    </div>
  );
}

function HeatmapGrid({ isFake }) {
  const cells = Array.from({ length: 120 }, () => ({
    v: isFake
      ? Math.random() > 0.6
        ? rand(0.5, 1)
        : rand(0, 0.3)
      : rand(0, 0.15),
  }));
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(12, 1fr)",
        gap: 2,
        padding: 8,
        background: "#050d1a",
        borderRadius: 6,
      }}
    >
      {cells.map((c, i) => (
        <div
          key={i}
          style={{
            height: 10,
            borderRadius: 2,
            background:
              c.v > 0.7
                ? `rgba(239,68,68,${c.v})`
                : c.v > 0.4
                  ? `rgba(249,115,22,${c.v})`
                  : c.v > 0.15
                    ? `rgba(234,179,8,${c.v})`
                    : `rgba(34,197,94,${c.v + 0.05})`,
          }}
        />
      ))}
    </div>
  );
}

function ResultCard({ r, onReport }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      style={{
        background: "#060f1e",
        border: `1px solid ${r.isFake ? r.risk.color + "55" : "#1e3a2f"}`,
        borderRadius: 10,
        overflow: "hidden",
        boxShadow: r.isFake ? `0 0 20px ${r.risk.color}22` : "none",
        marginBottom: 12,
        transition: "all 0.3s",
      }}
    >
      <div
        style={{
          padding: "14px 18px",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
        onClick={() => setOpen(!open)}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
            background: r.isFake ? r.risk.bg : "#052e16",
            border: `1px solid ${r.isFake ? r.risk.color + "44" : "#16653444"}`,
            color: r.isFake ? r.risk.color : "#22c55e",
          }}
        >
          {typeIcon(r.type)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "#e2e8f0",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {r.name}
          </div>
          <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
            {r.type.toUpperCase()} · {r.duration} ·{" "}
            {new Date(r.timestamp).toLocaleTimeString()}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              fontFamily: "monospace",
              fontWeight: 800,
              fontSize: 15,
              color: r.isFake ? r.risk.color : "#22c55e",
            }}
          >
            {r.isFake ? "FAKE" : "REAL"}
          </span>
          <RiskBadge risk={r.risk} />
          <span style={{ color: "#334155", fontSize: 16 }}>
            {open ? "▲" : "▼"}
          </span>
        </div>
      </div>

      {open && (
        <div style={{ padding: "0 18px 18px", borderTop: "1px solid #0f172a" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              margin: "14px 0",
            }}
          >
            <div>
              <ConfidenceMeter value={r.confidence} isFake={r.isFake} />
              <div
                style={{
                  marginTop: 14,
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                }}
              >
                {[
                  ["Video", r.videoVerdict],
                  ["Audio", r.audioVerdict],
                  ["Frames", r.frames],
                  ["Sync", r.audioSync],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    style={{
                      background: "#0a1628",
                      borderRadius: 6,
                      padding: "8px 10px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        color: "#475569",
                        fontFamily: "monospace",
                      }}
                    >
                      {k}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        fontFamily: "monospace",
                        color:
                          v === "FAKE"
                            ? "#ef4444"
                            : v === "REAL"
                              ? "#22c55e"
                              : "#94a3b8",
                      }}
                    >
                      {v}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: 10,
                  color: "#475569",
                  fontFamily: "monospace",
                  marginBottom: 6,
                }}
              >
                HEATMAP · FAKE REGIONS
              </div>
              <HeatmapGrid isFake={r.isFake} />
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <div
              style={{
                fontSize: 10,
                color: "#475569",
                fontFamily: "monospace",
                marginBottom: 6,
              }}
            >
              AUDIO WAVEFORM ANALYSIS
            </div>
            <div
              style={{
                background: "#050d1a",
                borderRadius: 6,
                padding: "8px 12px",
              }}
            >
              <AudioWaveform isFake={r.isFake} />
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div
              style={{
                fontSize: 10,
                color: "#475569",
                fontFamily: "monospace",
                marginBottom: 8,
              }}
            >
              AI REASONING · EXPLANATIONS
            </div>
            {r.reasons.map((reason, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "flex-start",
                  marginBottom: 5,
                  fontSize: 12,
                  color: "#94a3b8",
                }}
              >
                <span
                  style={{
                    color: r.isFake ? r.risk.color : "#22c55e",
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {r.isFake ? "⚠" : "✓"}
                </span>
                {reason}
              </div>
            ))}
          </div>

          <div
            style={{
              background: "#050d1a",
              borderRadius: 6,
              padding: "8px 12px",
              fontFamily: "monospace",
              fontSize: 10,
              color: "#334155",
              marginBottom: 12,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            SHA-256: {r.hash}
          </div>

          <button
            onClick={() => onReport(r)}
            style={{
              padding: "8px 18px",
              borderRadius: 6,
              border: "1px solid #00ffcc44",
              background: "#00ffcc11",
              color: "#00ffcc",
              fontSize: 12,
              cursor: "pointer",
              fontFamily: "monospace",
              letterSpacing: 1,
            }}
          >
            ⬇ GENERATE EVIDENCE REPORT
          </button>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color = "#64748b", icon, pulse }) {
  return (
    <div
      style={{
        background: "#060f1e",
        border: "1px solid #0f172a",
        borderRadius: 10,
        padding: "16px 20px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {pulse && (
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: color,
            boxShadow: `0 0 10px ${color}`,
            animation: "pulseRing 1.5s ease infinite",
          }}
        />
      )}
      <div
        style={{
          fontSize: 10,
          color: "#334155",
          fontFamily: "monospace",
          letterSpacing: 1,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 800,
          color,
          fontFamily: "monospace",
          marginTop: 4,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 18,
          position: "absolute",
          bottom: 14,
          right: 16,
          opacity: 0.15,
        }}
      >
        {icon}
      </div>
    </div>
  );
}

function AgentStatus({ name, status, color }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 14px",
        background: "#060f1e",
        border: "1px solid #0f172a",
        borderRadius: 8,
        marginBottom: 6,
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 8px ${color}`,
          flexShrink: 0,
          animation: status === "Active" ? "pulseRing 1.5s infinite" : "none",
        }}
      />
      <span
        style={{
          flex: 1,
          fontSize: 12,
          color: "#94a3b8",
          fontFamily: "monospace",
        }}
      >
        {name}
      </span>
      <span style={{ fontSize: 11, color, fontFamily: "monospace" }}>
        {status}
      </span>
    </div>
  );
}

function UploadZone({ onFiles }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handle = useCallback(
    (files) => {
      if (files.length) onFiles(Array.from(files));
    },
    [onFiles],
  );

  return (
    <div
      onClick={() => inputRef.current.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handle(e.dataTransfer.files);
      }}
      style={{
        border: `2px dashed ${dragging ? "#00ffcc" : "#1e3a5f"}`,
        borderRadius: 12,
        padding: "48px 32px",
        textAlign: "center",
        cursor: "pointer",
        transition: "all 0.2s",
        background: dragging ? "#00ffcc08" : "#030d1a",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {dragging && <ScanLine />}
      <div style={{ fontSize: 40, marginBottom: 12 }}>⬆</div>
      <div
        style={{
          color: "#e2e8f0",
          fontSize: 16,
          fontWeight: 600,
          marginBottom: 6,
        }}
      >
        Drag & Drop Files Here
      </div>
      <div style={{ color: "#475569", fontSize: 13, marginBottom: 18 }}>
        Video · Image · Audio — batch supported
      </div>
      <div
        style={{
          display: "inline-block",
          padding: "10px 28px",
          borderRadius: 8,
          background: "#00ffcc",
          color: "#030d1a",
          fontWeight: 700,
          fontSize: 13,
          fontFamily: "monospace",
        }}
      >
        SELECT FILES
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="video/*,image/*,audio/*"
        style={{ display: "none" }}
        onChange={(e) => handle(e.target.files)}
      />
    </div>
  );
}

function AlertBanner({ alert, onDismiss }) {
  if (!alert) return null;
  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 1000,
        background: "#450a0a",
        border: "1px solid #ef4444",
        borderRadius: 10,
        padding: "14px 20px",
        maxWidth: 320,
        boxShadow: "0 0 30px #ef444444",
        animation: "slideIn 0.3s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 700, color: "#ef4444" }}>
          ⚠ DEEPFAKE DETECTED
        </span>
        <button
          onClick={onDismiss}
          style={{
            background: "none",
            border: "none",
            color: "#ef4444",
            cursor: "pointer",
            fontSize: 16,
          }}
        >
          ×
        </button>
      </div>
      <div style={{ marginTop: 6, fontSize: 12, color: "#fca5a5" }}>
        {alert.name}
      </div>
      <div
        style={{
          marginTop: 4,
          fontSize: 13,
          fontFamily: "monospace",
          color: "#ef4444",
        }}
      >
        Confidence: {alert.confidence}% · {alert.risk.level}
      </div>
    </div>
  );
}

function ReportModal({ result, onClose }) {
  if (!result) return null;
  const lines = [
    `VERICRYPT EVIDENCE REPORT`,
    `${"─".repeat(50)}`,
    `File: ${result.name}`,
    `Timestamp: ${result.timestamp}`,
    `Type: ${result.type.toUpperCase()}`,
    `SHA-256: ${result.hash}`,
    ``,
    `VERDICT: ${result.isFake ? "FAKE (DEEPFAKE DETECTED)" : "REAL"}`,
    `Confidence: ${result.confidence}%`,
    `Risk Level: ${result.risk.level.toUpperCase()}`,
    ``,
    `Video Track: ${result.videoVerdict}`,
    `Audio Track: ${result.audioVerdict}`,
    `Audio Sync: ${result.audioSync}`,
    `Total Frames: ${result.frames}`,
    ``,
    `AI REASONING:`,
    ...result.reasons.map((r, i) => `  ${i + 1}. ${r}`),
    ``,
    `${"─".repeat(50)}`,
    `Generated by VeriCrypt Autonomous Detection System`,
    `Agent: Detection Agent v2.4.1`,
  ];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#000000cc",
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#060f1e",
          border: "1px solid #1e3a5f",
          borderRadius: 12,
          padding: 28,
          maxWidth: 580,
          width: "90%",
          maxHeight: "80vh",
          overflow: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <span
            style={{
              color: "#00ffcc",
              fontWeight: 700,
              fontFamily: "monospace",
            }}
          >
            EVIDENCE REPORT
          </span>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "#64748b",
              cursor: "pointer",
              fontSize: 18,
            }}
          >
            ×
          </button>
        </div>
        <pre
          style={{
            fontFamily: "monospace",
            fontSize: 12,
            color: "#94a3b8",
            whiteSpace: "pre-wrap",
            lineHeight: 1.7,
          }}
        >
          {lines.join("\n")}
        </pre>
        <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
          {["PDF Report", "JSON Forensic Log", "Investigation Report"].map(
            (t) => (
              <button
                key={t}
                style={{
                  flex: 1,
                  padding: "8px 4px",
                  borderRadius: 6,
                  border: "1px solid #1e3a5f",
                  background: "#0a1628",
                  color: "#64748b",
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: "monospace",
                }}
              >
                ⬇ {t}
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

const FOLDER_FILES = [
  "newsclip_2024.mp4",
  "interview_raw.mov",
  "profile_photo.jpg",
  "voicemsg.mp3",
  "summit_speech.mp4",
  "id_scan.png",
  "audio_evidence.wav",
  "footage_cam3.avi",
];

const AGENTS = [
  { name: "Monitoring Agent", key: "monitor" },
  { name: "Detection Agent", key: "detect" },
  { name: "Verification Agent", key: "verify" },
  { name: "Response Agent", key: "respond" },
  { name: "Logging Agent", key: "log" },
];

// ─── Main App ──────────────────────────────────────────────────────────────
export default function VeriCrypt() {
  const [page, setPage] = useState("dashboard");
  const [results, setResults] = useState([]);
  const [queue, setQueue] = useState([]);
  const [alert, setAlert] = useState(null);
  const [report, setReport] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    fake: 0,
    real: 0,
    critical: 0,
  });
  const [agentStatus, setAgentStatus] = useState({
    monitor: "Active",
    detect: "Idle",
    verify: "Idle",
    respond: "Standby",
    log: "Active",
  });
  const [activityFeed, setActivityFeed] = useState([
    { msg: "VeriCrypt system initialized", t: Date.now() - 60000, ok: true },
    {
      msg: "Folder monitoring started: /incoming_media/",
      t: Date.now() - 50000,
      ok: true,
    },
    { msg: "All agents online", t: Date.now() - 40000, ok: true },
  ]);
  const [processingFile, setProcessingFile] = useState(null);
  const [folderWatch, setFolderWatch] = useState(true);
  const folderTimerRef = useRef(null);

  const addActivity = useCallback((msg, ok = true) => {
    setActivityFeed((prev) =>
      [{ msg, t: Date.now(), ok }, ...prev].slice(0, 30),
    );
  }, []);

  const processResult = useCallback(
    (res) => {
      setResults((prev) => [res, ...prev]);
      setStats((s) => ({
        total: s.total + 1,
        fake: s.fake + (res.isFake ? 1 : 0),
        real: s.real + (!res.isFake ? 1 : 0),
        critical: s.critical + (res.risk.level === "Critical" ? 1 : 0),
      }));
      addActivity(
        `${res.isFake ? "⚠ FAKE" : "✓ REAL"} · ${res.name} (${res.confidence}%)`,
        !res.isFake,
      );
      if (res.isFake && res.confidence >= 70) setAlert(res);
    },
    [addActivity],
  );

  const processFile = useCallback(
    (file) => {
      const name = file.name || file;
      setQueue((q) => [...q, name]);
      setProcessingFile(name);
      setAgentStatus((a) => ({ ...a, detect: "Running", verify: "Running" }));
      addActivity(`Analyzing: ${name}`);
      setTimeout(
        () => {
          const res = generateResult({ name });
          setQueue((q) => q.filter((n) => n !== name));
          setProcessingFile(null);
          setAgentStatus((a) => ({
            ...a,
            detect: "Idle",
            verify: "Idle",
            respond: res.isFake ? "Alert Sent" : "Standby",
          }));
          processResult(res);
        },
        rand(1200, 2800),
      );
    },
    [addActivity, processResult],
  );

  const handleFiles = useCallback(
    (files) => {
      files.forEach((f, i) => setTimeout(() => processFile(f), i * 600));
    },
    [processFile],
  );

  // Autonomous folder watcher
  useEffect(() => {
    if (!folderWatch) return;
    const run = () => {
      const file = FOLDER_FILES[randInt(0, FOLDER_FILES.length)];
      addActivity(`📂 New file detected: /incoming_media/${file}`);
      processFile(file);
    };
    folderTimerRef.current = setInterval(run, 12000);
    return () => clearInterval(folderTimerRef.current);
  }, [folderWatch, processFile, addActivity]);

  const nav = [
    { id: "dashboard", label: "Dashboard" },
    { id: "upload", label: "Upload" },
    { id: "results", label: "Results" },
    { id: "logs", label: "System Logs" },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#020810",
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
        color: "#e2e8f0",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap');
        @keyframes scanline { 0%{top:-4px} 100%{top:calc(100% + 4px)} }
        @keyframes pulseRing { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes slideIn { from{transform:translateX(120px);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes flicker { 0%,100%{opacity:1} 92%{opacity:1} 93%{opacity:0.7} 94%{opacity:1} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; background: #020810; }
        ::-webkit-scrollbar-thumb { background: #1e3a5f; border-radius: 3px; }
      `}</style>

      {/* Header */}
      <div
        style={{
          borderBottom: "1px solid #0f172a",
          padding: "0 32px",
          display: "flex",
          alignItems: "center",
          height: 56,
          background: "#020810",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginRight: 40,
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "#00ffcc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
              fontWeight: 800,
              color: "#020810",
              animation: "flicker 6s infinite",
            }}
          >
            V
          </div>
          <span
            style={{
              fontFamily: "'Space Mono', monospace",
              fontWeight: 700,
              fontSize: 16,
              color: "#00ffcc",
            }}
          >
            VeriCrypt
          </span>
          <span
            style={{
              fontSize: 10,
              color: "#334155",
              fontFamily: "monospace",
              marginLeft: 4,
            }}
          >
            DEEPFAKE DETECTION
          </span>
        </div>

        <div style={{ display: "flex", gap: 4 }}>
          {nav.map((n) => (
            <button
              key={n.id}
              onClick={() => setPage(n.id)}
              style={{
                padding: "6px 14px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                background: page === n.id ? "#00ffcc15" : "transparent",
                color: page === n.id ? "#00ffcc" : "#475569",
                fontSize: 13,
                fontWeight: 500,
                borderBottom:
                  page === n.id ? "2px solid #00ffcc" : "2px solid transparent",
              }}
            >
              {n.label}
            </button>
          ))}
        </div>

        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <button
            onClick={() => setFolderWatch((f) => !f)}
            style={{
              padding: "5px 12px",
              borderRadius: 6,
              border: `1px solid ${folderWatch ? "#22c55e44" : "#475569"}`,
              background: folderWatch ? "#052e1620" : "transparent",
              color: folderWatch ? "#22c55e" : "#475569",
              fontSize: 11,
              cursor: "pointer",
              fontFamily: "monospace",
            }}
          >
            {folderWatch ? "● FOLDER WATCH" : "○ FOLDER WATCH"}
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#22c55e",
                boxShadow: "0 0 8px #22c55e",
                animation: "pulseRing 1.5s infinite",
              }}
            />
            <span
              style={{
                fontSize: 11,
                color: "#22c55e",
                fontFamily: "monospace",
              }}
            >
              SYSTEM ACTIVE
            </span>
          </div>
        </div>
      </div>

      <div style={{ padding: "28px 32px", maxWidth: 1400, margin: "0 auto" }}>
        {/* ── DASHBOARD ── */}
        {page === "dashboard" && (
          <div>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: "#e2e8f0" }}>
                Live Monitor Dashboard
              </h1>
              <p style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
                Autonomous deepfake detection & response system
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 14,
                marginBottom: 24,
              }}
            >
              <StatCard
                label="TOTAL SCANS"
                value={stats.total}
                color="#64748b"
                icon="◉"
              />
              <StatCard
                label="FAKE DETECTED"
                value={stats.fake}
                color="#ef4444"
                icon="⚠"
                pulse={stats.fake > 0}
              />
              <StatCard
                label="REAL CONTENT"
                value={stats.real}
                color="#22c55e"
                icon="✓"
              />
              <StatCard
                label="CRITICAL ALERTS"
                value={stats.critical}
                color="#f97316"
                icon="🔴"
                pulse={stats.critical > 0}
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 300px",
                gap: 20,
              }}
            >
              {/* Left: Activity + Results */}
              <div>
                {/* Processing status */}
                {processingFile && (
                  <div
                    style={{
                      background: "#060f1e",
                      border: "1px solid #1e3a5f",
                      borderRadius: 10,
                      padding: "14px 18px",
                      marginBottom: 14,
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <ScanLine />
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: "#00ffcc",
                        animation: "pulseRing 0.8s infinite",
                      }}
                    />
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "#00ffcc",
                          fontFamily: "monospace",
                        }}
                      >
                        ANALYZING
                      </div>
                      <div
                        style={{ fontSize: 13, color: "#e2e8f0", marginTop: 2 }}
                      >
                        {processingFile}
                      </div>
                    </div>
                    <div
                      style={{
                        marginLeft: "auto",
                        fontSize: 11,
                        color: "#475569",
                      }}
                    >
                      {queue.length} in queue
                    </div>
                  </div>
                )}

                {/* Recent results */}
                <div
                  style={{
                    marginBottom: 8,
                    fontSize: 11,
                    color: "#334155",
                    fontFamily: "monospace",
                  }}
                >
                  RECENT DETECTIONS
                </div>
                {results.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "48px 32px",
                      background: "#060f1e",
                      borderRadius: 10,
                      border: "1px solid #0f172a",
                      color: "#334155",
                      fontSize: 13,
                    }}
                  >
                    No files processed yet. Upload files or enable folder
                    monitoring.
                  </div>
                ) : (
                  results
                    .slice(0, 5)
                    .map((r) => (
                      <ResultCard key={r.id} r={r} onReport={setReport} />
                    ))
                )}
                {results.length > 5 && (
                  <button
                    onClick={() => setPage("results")}
                    style={{
                      width: "100%",
                      padding: "10px",
                      background: "transparent",
                      border: "1px solid #0f172a",
                      borderRadius: 8,
                      color: "#475569",
                      cursor: "pointer",
                      fontSize: 12,
                      fontFamily: "monospace",
                    }}
                  >
                    VIEW ALL {results.length} RESULTS →
                  </button>
                )}
              </div>

              {/* Right: Agents + Activity */}
              <div
                style={{ display: "flex", flexDirection: "column", gap: 16 }}
              >
                <div
                  style={{
                    background: "#060f1e",
                    border: "1px solid #0f172a",
                    borderRadius: 10,
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      color: "#334155",
                      fontFamily: "monospace",
                      marginBottom: 12,
                    }}
                  >
                    AI AGENTS
                  </div>
                  {AGENTS.map((a) => {
                    const s = agentStatus[a.key];
                    const c =
                      s === "Active" || s === "Running"
                        ? "#22c55e"
                        : s === "Alert Sent"
                          ? "#ef4444"
                          : "#334155";
                    return (
                      <AgentStatus
                        key={a.key}
                        name={a.name}
                        status={s}
                        color={c}
                      />
                    );
                  })}
                </div>

                <div
                  style={{
                    background: "#060f1e",
                    border: "1px solid #0f172a",
                    borderRadius: 10,
                    padding: 16,
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      color: "#334155",
                      fontFamily: "monospace",
                      marginBottom: 12,
                    }}
                  >
                    ACTIVITY FEED
                  </div>
                  <div style={{ maxHeight: 300, overflowY: "auto" }}>
                    {activityFeed.map((a, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          gap: 8,
                          marginBottom: 8,
                          alignItems: "flex-start",
                        }}
                      >
                        <span
                          style={{
                            color: a.ok ? "#22c55e" : "#ef4444",
                            fontSize: 10,
                            marginTop: 1,
                            flexShrink: 0,
                          }}
                        >
                          ●
                        </span>
                        <div>
                          <div style={{ fontSize: 11, color: "#94a3b8" }}>
                            {a.msg}
                          </div>
                          <div style={{ fontSize: 10, color: "#334155" }}>
                            {new Date(a.t).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── UPLOAD ── */}
        {page === "upload" && (
          <div style={{ maxWidth: 680, margin: "0 auto" }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>
              Upload Files
            </h1>
            <p style={{ fontSize: 13, color: "#475569", marginBottom: 24 }}>
              Upload video, image, or audio files for deepfake analysis. Batch
              supported.
            </p>
            <UploadZone onFiles={handleFiles} />
            <div
              style={{
                marginTop: 20,
                display: "grid",
                gridTemplateColumns: "repeat(3,1fr)",
                gap: 10,
              }}
            >
              {[
                "Video (mp4, mov, avi)",
                "Image (jpg, png, webp)",
                "Audio (mp3, wav, m4a)",
              ].map((t) => (
                <div
                  key={t}
                  style={{
                    background: "#060f1e",
                    border: "1px solid #0f172a",
                    borderRadius: 8,
                    padding: "12px 14px",
                    fontSize: 12,
                    color: "#475569",
                  }}
                >
                  ✓ {t}
                </div>
              ))}
            </div>
            {queue.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div
                  style={{
                    fontSize: 11,
                    color: "#334155",
                    fontFamily: "monospace",
                    marginBottom: 8,
                  }}
                >
                  PROCESSING QUEUE ({queue.length})
                </div>
                {queue.map((f, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 14px",
                      background: "#060f1e",
                      border: "1px solid #0f172a",
                      borderRadius: 8,
                      marginBottom: 6,
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    {i === 0 && <ScanLine />}
                    <div
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: i === 0 ? "#00ffcc" : "#334155",
                        animation: i === 0 ? "pulseRing 0.8s infinite" : "none",
                      }}
                    />
                    <span style={{ fontSize: 13, color: "#94a3b8" }}>{f}</span>
                    <span
                      style={{
                        marginLeft: "auto",
                        fontSize: 11,
                        color: "#475569",
                        fontFamily: "monospace",
                      }}
                    >
                      {i === 0 ? "ANALYZING..." : "QUEUED"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── RESULTS ── */}
        {page === "results" && (
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700 }}>
                  Detection Results
                </h1>
                <p style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
                  {results.length} files analyzed · {stats.fake} fake ·{" "}
                  {stats.real} real
                </p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {[
                  ["All", "#64748b"],
                  ["Fake", "#ef4444"],
                  ["Real", "#22c55e"],
                ].map(([l, c]) => (
                  <button
                    key={l}
                    style={{
                      padding: "6px 16px",
                      borderRadius: 6,
                      fontSize: 12,
                      cursor: "pointer",
                      border: `1px solid ${c}44`,
                      background: `${c}11`,
                      color: c,
                      fontFamily: "monospace",
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {results.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "80px 32px",
                  color: "#334155",
                  fontSize: 14,
                }}
              >
                No results yet. Upload files or wait for folder monitoring to
                detect files.
              </div>
            ) : (
              results.map((r) => (
                <ResultCard key={r.id} r={r} onReport={setReport} />
              ))
            )}
          </div>
        )}

        {/* ── LOGS ── */}
        {page === "logs" && (
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>
              System Logs
            </h1>
            <div
              style={{
                background: "#060f1e",
                border: "1px solid #0f172a",
                borderRadius: 10,
                padding: 20,
                fontFamily: "monospace",
                fontSize: 12,
              }}
            >
              <div style={{ marginBottom: 14, display: "flex", gap: 8 }}>
                <span style={{ color: "#334155" }}>●</span>
                <span style={{ color: "#475569" }}>
                  VeriCrypt System Log — {new Date().toLocaleDateString()}
                </span>
              </div>
              {activityFeed.map((a, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: 12,
                    marginBottom: 6,
                    color: a.ok ? "#22c55e" : "#ef4444",
                  }}
                >
                  <span style={{ color: "#334155", flexShrink: 0 }}>
                    {new Date(a.t).toISOString()}
                  </span>
                  <span>{a.msg}</span>
                </div>
              ))}
              {results.map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: "flex",
                    gap: 12,
                    marginBottom: 6,
                    color: "#475569",
                  }}
                >
                  <span style={{ color: "#334155", flexShrink: 0 }}>
                    {new Date(r.timestamp).toISOString()}
                  </span>
                  <span>
                    [{r.isFake ? "FAKE" : "REAL"}] {r.name} · {r.confidence}% ·{" "}
                    {r.risk.level}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <AlertBanner alert={alert} onDismiss={() => setAlert(null)} />
      <ReportModal result={report} onClose={() => setReport(null)} />
    </div>
  );
}
