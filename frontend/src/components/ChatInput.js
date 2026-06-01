import React, { useState, useRef } from "react";

export default function ChatInput({ onSend, loading }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef();

  const handleFile = (f) => {
    if (!f || !f.type.startsWith("image/")) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSend = () => {
    if (loading || (!text.trim() && !file)) return;
    onSend(text.trim(), file);
    setText(""); setFile(null); setPreview(null);
  };

  const handleKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } };

  return (
    <div style={{ padding: "12px 16px", borderTop: "1px solid #30363d", background: "#0f1117" }}>
      {/* Drop zone */}
      <div
        onClick={() => fileRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); }}
        style={{
          border: `1.5px dashed ${drag ? "#1a7f5a" : file ? "#1a7f5a" : "#30363d"}`,
          borderRadius: 8, padding: preview ? "8px" : "14px 16px",
          cursor: "pointer", marginBottom: 10, transition: "all .2s",
          background: drag ? "#1a7f5a11" : file ? "#1a7f5a0a" : "transparent",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
        }}
      >
        {preview ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, width: "100%" }}>
            <img src={preview} alt="preview" style={{ height: 56, borderRadius: 6, border: "1px solid #30363d", objectFit: "cover" }} />
            <span style={{ fontSize: 13, color: "#3fb950", flex: 1 }}>✓ {file.name}</span>
            <button onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); }}
              style={{ background: "none", border: "none", color: "#8b949e", cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
          </div>
        ) : (
          <>
            <span style={{ fontSize: 20 }}>📸</span>
            <span style={{ fontSize: 13, color: "#8b949e" }}>Drop error screenshot here or <span style={{ color: "#1a7f5a" }}>click to upload</span></span>
          </>
        )}
      </div>
      <input type="file" ref={fileRef} accept="image/*" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files[0])} />

      {/* Text + Send */}
      <div style={{ display: "flex", gap: 8 }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Or type your error message here... (Enter to send)"
          rows={2}
          style={{
            flex: 1, background: "#161b22", border: "1px solid #30363d", borderRadius: 8,
            color: "#e6edf3", fontSize: 13, padding: "10px 12px", resize: "none",
            fontFamily: "Inter, sans-serif", outline: "none",
          }}
        />
        <button
          onClick={handleSend}
          disabled={loading || (!text.trim() && !file)}
          style={{
            padding: "0 20px", background: loading ? "#21262d" : "#1a7f5a",
            color: loading ? "#8b949e" : "#fff", border: "none", borderRadius: 8,
            fontSize: 14, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", gap: 8, transition: "background .2s", minWidth: 100
          }}
        >
          {loading ? <><Spinner />Analyzing</> : <>🔍 Analyze</>}
        </button>
      </div>
    </div>
  );
}

function Spinner() {
  return <div style={{ width: 14, height: 14, border: "2px solid #8b949e", borderTop: "2px solid transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />;
}
