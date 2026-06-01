import React from "react";

const SOURCE_LABELS = {
  database: { label: "Found in Database", color: "#3fb950", bg: "#1a3a1f" },
  ai_generated: { label: "AI Generated", color: "#d29922", bg: "#2d2208" },
  none: { label: "No Match", color: "#8b949e", bg: "#21262d" },
};

function formatTime(d) {
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderMarkdown(text) {
  return text
    .replace(/`([^`]+)`/g, '<code style="background:#161b22;border:1px solid #30363d;border-radius:4px;padding:1px 5px;font-family:JetBrains Mono,monospace;font-size:12px">$1</code>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

export default function ChatMessage({ msg }) {
  if (msg.type === "typing") {
    return (
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 12 }}>
        <BotAvatar />
        <div style={{ background: "#161b22", border: "1px solid #30363d", borderRadius: 10, padding: "12px 16px" }}>
          <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{
                width: 7, height: 7, borderRadius: "50%", background: "#8b949e",
                animation: "bounce 1.2s infinite", animationDelay: `${i * 0.2}s`
              }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (msg.role === "user") {
    return (
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginBottom: 12 }}>
        <div style={{ maxWidth: "75%" }}>
          {msg.image && (
            <div style={{ marginBottom: 6, textAlign: "right" }}>
              <img src={msg.image} alt="uploaded error screenshot" style={{ maxWidth: 260, maxHeight: 180, borderRadius: 8, border: "1px solid #30363d", display: "inline-block" }} />
            </div>
          )}
          {msg.content && (
            <div style={{ background: "#1a7f5a", borderRadius: 10, padding: "10px 14px", fontSize: 14, lineHeight: 1.6, color: "#fff", display: "inline-block" }}>
              {msg.content}
            </div>
          )}
          <div style={{ fontSize: 11, color: "#8b949e", marginTop: 4, textAlign: "right" }}>{formatTime(msg.timestamp)}</div>
        </div>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: "#1a7f5a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "#fff", flexShrink: 0 }}>U</div>
      </div>
    );
  }

  if (msg.type === "welcome" || msg.type === "error" || !msg.data) {
    return (
      <div style={{ display: "flex", gap: 10, marginBottom: 12, alignItems: "flex-start" }}>
        <BotAvatar />
        <div style={{ maxWidth: "80%" }}>
          <div style={{
            background: msg.type === "error" ? "#3d1a1a" : "#161b22",
            border: `1px solid ${msg.type === "error" ? "#6b2020" : "#30363d"}`,
            borderRadius: 10, padding: "12px 16px", fontSize: 14, lineHeight: 1.7,
            color: msg.type === "error" ? "#ff7b72" : "#e6edf3"
          }} dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content || "") }} />
          <div style={{ fontSize: 11, color: "#8b949e", marginTop: 4 }}>{formatTime(msg.timestamp)}</div>
        </div>
      </div>
    );
  }

  const { data } = msg;
  const sourceInfo = SOURCE_LABELS[data.source] || SOURCE_LABELS.none;

  return (
    <div style={{ display: "flex", gap: 10, marginBottom: 12, alignItems: "flex-start" }}>
      <BotAvatar />
      <div style={{ maxWidth: "82%", width: "100%" }}>
        <div style={{ background: "#161b22", border: "1px solid #30363d", borderRadius: 10, padding: "14px 16px" }}>
          {/* Detection info */}
          {data.detected_error && (
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, background: sourceInfo.bg, color: sourceInfo.color, border: `1px solid ${sourceInfo.color}44`, fontWeight: 500 }}>
                ● {sourceInfo.label}
              </span>
              <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, background: "#21262d", color: "#8b949e", border: "1px solid #30363d" }}>
                Confidence: {data.confidence}
              </span>
            </div>
          )}

          {data.detected_error && (
            <div style={{ marginBottom: 12, padding: "8px 12px", background: "#0f1117", borderRadius: 6, border: "1px solid #30363d" }}>
              <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 3 }}>DETECTED ERROR</div>
              <code style={{ fontSize: 12, color: "#ff7b72", fontFamily: "JetBrains Mono, monospace", wordBreak: "break-all" }}>{data.detected_error}</code>
            </div>
          )}

          {data.source === "none" ? (
            <p style={{ fontSize: 14, color: "#8b949e" }}>{data.message}</p>
          ) : data.match && (
            <>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 4 }}>RESOLUTION FOR</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#e6edf3" }}>{data.match.title}</div>
                <div style={{ fontSize: 12, color: "#8b949e", marginTop: 2 }}>Category: {data.match.category}</div>
              </div>

              <div style={{ fontSize: 12, color: "#8b949e", marginBottom: 8, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>Resolution Steps</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(data.match.steps || []).map((step, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <div style={{ width: 22, height: 22, borderRadius: 6, background: "#1a7f5a", color: "#fff", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                    <div style={{ fontSize: 13, lineHeight: 1.65, color: "#e6edf3" }} dangerouslySetInnerHTML={{ __html: renderMarkdown(step) }} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        <div style={{ fontSize: 11, color: "#8b949e", marginTop: 4 }}>{formatTime(msg.timestamp)}</div>
      </div>
    </div>
  );
}

function BotAvatar() {
  return (
    <div style={{ width: 32, height: 32, borderRadius: 8, background: "#161b22", border: "1px solid #30363d", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>🤖</div>
  );
}
