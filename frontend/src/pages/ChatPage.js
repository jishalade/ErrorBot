import React, { useEffect, useRef } from "react";
import { useChat } from "../hooks/useChat";
import ChatMessage from "../components/ChatMessage";
import ChatInput from "../components/ChatInput";

export default function ChatPage({ onNavigate }) {
  const { messages, loading, sendMessage, clearChat } = useChat();
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", maxWidth: 860, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ padding: "14px 20px", borderBottom: "1px solid #30363d", display: "flex", alignItems: "center", gap: 12, background: "#0f1117", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: "#1a7f5a22", border: "1px solid #1a7f5a44", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🤖</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#e6edf3" }}>ErrorBot</div>
          <div style={{ fontSize: 12, color: "#3fb950" }}>● AI-Powered Error Resolution</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button onClick={() => onNavigate("db")} style={navBtnStyle}>🗄️ Manage DB</button>
          <button onClick={clearChat} style={navBtnStyle}>🗑️ Clear Chat</button>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 20px 8px" }}>
        {messages.map((msg) => <ChatMessage key={msg.id} msg={msg} />)}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput onSend={sendMessage} loading={loading} />

      <style>{`
        @keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-4px)} }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

const navBtnStyle = {
  background: "#161b22", border: "1px solid #30363d", color: "#e6edf3",
  borderRadius: 7, padding: "7px 13px", fontSize: 13, cursor: "pointer", fontWeight: 500,
};
