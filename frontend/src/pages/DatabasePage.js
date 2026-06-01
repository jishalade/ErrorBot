import React, { useState, useEffect } from "react";
import { getAllErrors, createError, deleteError } from "../utils/api";

export default function DatabasePage({ onNavigate }) {
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [form, setForm] = useState({ title: "", category: "", patterns: "", steps: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    setLoading(true);
    try { const res = await getAllErrors(); setErrors(res.data || []); }
    catch { setMsg({ type: "error", text: "Failed to load errors." }); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.title || !form.category || !form.patterns || !form.steps)
      return setMsg({ type: "error", text: "All fields are required." });
    setSaving(true);
    try {
      await createError({
        title: form.title, category: form.category,
        patterns: form.patterns.split("\n").map(p => p.trim()).filter(Boolean),
        steps: form.steps.split("\n").map(s => s.trim()).filter(Boolean),
      });
      setMsg({ type: "success", text: "Error entry created!" });
      setForm({ title: "", category: "", patterns: "", steps: "" });
      setShowForm(false);
      load();
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.error || "Failed to create." });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try { await deleteError(id); setMsg({ type: "success", text: "Deleted." }); load(); }
    catch { setMsg({ type: "error", text: "Delete failed." }); }
  };

  const CATEGORY_COLORS = {
    "JavaScript": "#f0db4f", "Python": "#3572a5", "Node.js / Network": "#68a063",
    "HTTP / Backend": "#e44d26", "Browser / HTTP": "#264de4", "Java / JVM": "#5382a1",
    "Git / Version Control": "#f05032", "Docker / DevOps": "#0db7ed",
    "C / C++ / System": "#00589c", "Network / Security": "#ff6b6b",
    "JavaScript / Python": "#f0db4f", "Python / Node.js": "#68a063",
  };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <button onClick={() => onNavigate("chat")} style={{ background: "#161b22", border: "1px solid #30363d", color: "#e6edf3", borderRadius: 7, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>← Back to Chat</button>
        <h1 style={{ fontSize: 20, fontWeight: 700, flex: 1 }}>🗄️ Error Knowledge Base</h1>
        <span style={{ fontSize: 13, color: "#8b949e" }}>{errors.length} entries</span>
        <button onClick={() => setShowForm(!showForm)} style={{ background: "#1a7f5a", border: "none", color: "#fff", borderRadius: 7, padding: "8px 16px", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
          {showForm ? "✕ Cancel" : "+ Add Error"}
        </button>
      </div>

      {/* Notification */}
      {msg && (
        <div style={{ padding: "10px 16px", borderRadius: 8, marginBottom: 16, background: msg.type === "error" ? "#3d1a1a" : "#1a3a1f", color: msg.type === "error" ? "#ff7b72" : "#3fb950", border: `1px solid ${msg.type === "error" ? "#6b2020" : "#2a6a35"}`, fontSize: 13 }}>
          {msg.text} <button onClick={() => setMsg(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", float: "right" }}>✕</button>
        </div>
      )}

      {/* Add Form */}
      {showForm && (
        <div style={{ background: "#161b22", border: "1px solid #1a7f5a44", borderRadius: 10, padding: 20, marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16, fontSize: 15, color: "#3fb950" }}>Add New Error Entry</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            {[["title", "Error Title", "TypeError: Cannot read..."], ["category", "Category", "JavaScript"]].map(([k, label, ph]) => (
              <div key={k}>
                <label style={{ fontSize: 12, color: "#8b949e", display: "block", marginBottom: 4 }}>{label} *</label>
                <input value={form[k]} onChange={(e) => setForm(f => ({ ...f, [k]: e.target.value }))} placeholder={ph}
                  style={{ width: "100%", background: "#0f1117", border: "1px solid #30363d", borderRadius: 7, color: "#e6edf3", padding: "8px 12px", fontSize: 13, outline: "none" }} />
              </div>
            ))}
          </div>
          {[["patterns", "Match Patterns (one per line)", "cannot read property\ntypeerror: cannot read"], ["steps", "Resolution Steps (one per line)", "Step 1: Check if variable is initialized\nStep 2: Use optional chaining"]].map(([k, label, ph]) => (
            <div key={k} style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: "#8b949e", display: "block", marginBottom: 4 }}>{label} *</label>
              <textarea value={form[k]} onChange={(e) => setForm(f => ({ ...f, [k]: e.target.value }))} placeholder={ph} rows={4}
                style={{ width: "100%", background: "#0f1117", border: "1px solid #30363d", borderRadius: 7, color: "#e6edf3", padding: "8px 12px", fontSize: 13, resize: "vertical", fontFamily: "JetBrains Mono, monospace", outline: "none" }} />
            </div>
          ))}
          <button onClick={handleCreate} disabled={saving}
            style={{ background: saving ? "#21262d" : "#1a7f5a", border: "none", color: "#fff", borderRadius: 7, padding: "9px 20px", cursor: saving ? "not-allowed" : "pointer", fontWeight: 600, fontSize: 13 }}>
            {saving ? "Saving..." : "💾 Save Entry"}
          </button>
        </div>
      )}

      {/* Error List */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 40, color: "#8b949e" }}>Loading database...</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {errors.map((err) => {
            const color = CATEGORY_COLORS[err.category] || "#8b949e";
            const isOpen = expanded === err.id;
            return (
              <div key={err.id} style={{ background: "#161b22", border: "1px solid #30363d", borderRadius: 10, overflow: "hidden", transition: "border-color .2s", borderColor: isOpen ? "#1a7f5a44" : "#30363d" }}>
                <div onClick={() => setExpanded(isOpen ? null : err.id)}
                  style={{ padding: "14px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "#e6edf3" }}>{err.title}</div>
                    <div style={{ fontSize: 12, color: "#8b949e", marginTop: 2 }}>{err.category} · {err.patterns?.length || 0} patterns · {err.steps?.length || 0} steps</div>
                  </div>
                  <span style={{ fontSize: 12, color: "#8b949e" }}>{new Date(err.created_at).toLocaleDateString()}</span>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(err.id, err.title); }}
                    style={{ background: "none", border: "1px solid #6b2020", color: "#ff7b72", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>Delete</button>
                  <span style={{ color: "#8b949e", fontSize: 16, transition: "transform .2s", transform: isOpen ? "rotate(90deg)" : "none" }}>›</span>
                </div>
                {isOpen && (
                  <div style={{ padding: "0 16px 16px", borderTop: "1px solid #21262d" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, paddingTop: 14 }}>
                      <div>
                        <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 8, fontWeight: 600 }}>MATCH PATTERNS</div>
                        {err.patterns?.map((p, i) => (
                          <div key={i} style={{ fontSize: 12, fontFamily: "JetBrains Mono, monospace", color: "#ff7b72", background: "#0f1117", border: "1px solid #30363d", borderRadius: 5, padding: "4px 8px", marginBottom: 5 }}>{p}</div>
                        ))}
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#8b949e", marginBottom: 8, fontWeight: 600 }}>RESOLUTION STEPS</div>
                        {err.steps?.map((s, i) => (
                          <div key={i} style={{ display: "flex", gap: 8, marginBottom: 6, alignItems: "flex-start" }}>
                            <span style={{ width: 18, height: 18, borderRadius: 4, background: "#1a7f5a", color: "#fff", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>{i + 1}</span>
                            <span style={{ fontSize: 12, color: "#e6edf3", lineHeight: 1.5 }}>{s}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
