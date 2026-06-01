import { useState, useCallback, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import { analyzeError, clearChatHistory } from "../utils/api";

const SESSION_KEY = "errorbot_session_id";

export function useChat() {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "bot",
      type: "welcome",
      content: "Hello! I'm **ErrorBot**. Upload a screenshot of any error or type the error message — I'll detect it, search the knowledge base, and walk you through the fix step-by-step.",
      timestamp: new Date(),
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) { sid = uuidv4(); localStorage.setItem(SESSION_KEY, sid); }
    return sid;
  });
  const abortRef = useRef(null);

  const sendMessage = useCallback(async (text, imageFile) => {
    if (loading) return;
    const userMsg = {
      id: uuidv4(), role: "user", type: "message",
      content: text || (imageFile ? "Here is my error screenshot:" : ""),
      image: imageFile ? URL.createObjectURL(imageFile) : null,
      timestamp: new Date(),
    };
    setMessages((m) => [...m, userMsg]);
    setLoading(true);

    const typingId = uuidv4();
    setMessages((m) => [...m, { id: typingId, role: "bot", type: "typing", timestamp: new Date() }]);

    try {
      const formData = new FormData();
      if (imageFile) formData.append("image", imageFile);
      if (text) formData.append("message", text);
      formData.append("session_id", sessionId);

      const result = await analyzeError(formData);
      setMessages((m) => m.filter((msg) => msg.id !== typingId));

      if (result.success) {
        setMessages((m) => [...m, {
          id: uuidv4(), role: "bot", type: "result",
          data: result.data, timestamp: new Date(),
        }]);
      } else {
        setMessages((m) => [...m, { id: uuidv4(), role: "bot", type: "error", content: result.error, timestamp: new Date() }]);
      }
    } catch (err) {
      setMessages((m) => m.filter((msg) => msg.id !== typingId));
      setMessages((m) => [...m, {
        id: uuidv4(), role: "bot", type: "error",
        content: err.response?.data?.error || "Failed to connect to the server. Is the backend running?",
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  }, [loading, sessionId]);

  const clearChat = useCallback(async () => {
    await clearChatHistory(sessionId).catch(() => {});
    setMessages([{
      id: "welcome", role: "bot", type: "welcome",
      content: "Chat cleared! Upload a new error screenshot or type your error below.",
      timestamp: new Date(),
    }]);
  }, [sessionId]);

  return { messages, loading, sessionId, sendMessage, clearChat };
}
