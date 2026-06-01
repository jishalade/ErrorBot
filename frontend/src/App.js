import React, { useState } from "react";
import ChatPage from "./pages/ChatPage";
import DatabasePage from "./pages/DatabasePage";

export default function App() {
  const [page, setPage] = useState("chat");
  return page === "chat"
    ? <ChatPage onNavigate={setPage} />
    : <DatabasePage onNavigate={setPage} />;
}
