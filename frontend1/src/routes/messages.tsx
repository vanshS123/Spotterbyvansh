import { createFileRoute } from "@tanstack/react-router";
import { Send, Search, MoreVertical } from "lucide-react";
import { useState } from "react";
import AppLayout from "@/components/AppLayout";

export const Route = createFileRoute("/messages")({
  component: MessagesPage,
});

const colors = {
  bg: "#0a0e1a",
  panel: "rgba(20, 25, 40, 0.85)",
  ink: "#f1f5f9",
  mute: "#94a3b8",
  line: "rgba(51, 65, 85, 0.5)",
  accent: "#2563eb",
  accentSoft: "rgba(59, 130, 246, 0.15)",
};

interface Message {
  id: string;
  sender: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unread: boolean;
}

interface ChatMessage {
  id: string;
  text: string;
  sender: "me" | "other";
  time: string;
}

const mockConversations: Message[] = [
  {
    id: "1",
    sender: "Dispatch Center",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=120&h=120&fit=crop",
    lastMessage: "Your next pickup is confirmed for 8 AM tomorrow",
    time: "10:30 AM",
    unread: true,
  },
  {
    id: "2",
    sender: "Fleet Manager",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&fit=crop",
    lastMessage: "Great job on the last delivery! Keep it up.",
    time: "Yesterday",
    unread: false,
  },
  {
    id: "3",
    sender: "Maintenance Team",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop",
    lastMessage: "Your truck inspection is scheduled for Friday",
    time: "2 days ago",
    unread: false,
  },
];

const mockChat: ChatMessage[] = [
  { id: "1", text: "Hi, checking on the pickup schedule", sender: "me", time: "10:15 AM" },
  { id: "2", text: "Your next pickup is confirmed for 8 AM tomorrow", sender: "other", time: "10:30 AM" },
  { id: "3", text: "Location: 1234 Industrial Pkwy, Indianapolis", sender: "other", time: "10:30 AM" },
  { id: "4", text: "Perfect, I'll be there on time", sender: "me", time: "10:32 AM" },
];

function MessagesPage() {
  const [selectedConversation, setSelectedConversation] = useState<Message>(mockConversations[0]);
  const [messageText, setMessageText] = useState("");

  const handleSend = () => {
    if (messageText.trim()) {
      // In a real app, this would send the message
      setMessageText("");
    }
  };

  return (
    <AppLayout>
      <div style={{ padding: 24, height: "calc(100vh - 120px)", background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)" }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, color: colors.ink }}>Messages</h1>
          <p style={{ fontSize: 14, color: colors.mute, margin: "4px 0 0 0" }}>
            Stay connected with your team
          </p>
        </div>

        {/* Messages Layout */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "360px 1fr",
            gap: 16,
            height: "calc(100% - 80px)",
          }}
        >
          {/* Conversations List */}
          <div
            style={{
              background: "rgba(20, 25, 40, 0.85)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              borderRadius: 16,
              border: "1px solid rgba(51, 65, 85, 0.5)",
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Search */}
            <div style={{ padding: 16, borderBottom: `1px solid ${colors.line}` }}>
              <div style={{ position: "relative" }}>
                <Search
                  size={16}
                  style={{ position: "absolute", left: 12, top: 10, color: colors.mute }}
                />
                <input
                  placeholder="Search conversations..."
                  style={{
                    width: "100%",
                    padding: "8px 12px 8px 36px",
                    border: `1px solid ${colors.line}`,
                    borderRadius: 8,
                    fontSize: 13,
                    outline: "none",
                    background: "rgba(15, 23, 42, 0.6)",
                    color: colors.ink,
                  }}
                />
              </div>
            </div>

            {/* Conversation Items */}
            <div style={{ flex: 1, overflowY: "auto" }}>
              {mockConversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv)}
                  style={{
                    padding: 16,
                    borderBottom: `1px solid ${colors.line}`,
                    cursor: "pointer",
                    background:
                      selectedConversation.id === conv.id ? colors.accentSoft : "transparent",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    if (selectedConversation.id !== conv.id) {
                      e.currentTarget.style.background = "#14212dff";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedConversation.id !== conv.id) {
                      e.currentTarget.style.background = "transparent";
                    }
                  }}
                >
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                    <img
                      src={conv.avatar}
                      alt={conv.sender}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        objectFit: "cover",
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 4,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: conv.unread ? 700 : 600,
                            fontSize: 14,
                          }}
                        >
                          {conv.sender}
                        </div>
                        <div style={{ fontSize: 11, color: colors.mute }}>{conv.time}</div>
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          color: colors.mute,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          fontWeight: conv.unread ? 600 : 400,
                        }}
                      >
                        {conv.lastMessage}
                      </div>
                    </div>
                    {conv.unread && (
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: colors.accent,
                          marginTop: 6,
                        }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chat Area */}
          <div
            style={{
              background: "rgba(20, 25, 40, 0.85)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              borderRadius: 16,
              border: "1px solid rgba(51, 65, 85, 0.5)",
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Chat Header */}
            <div
              style={{
                padding: 16,
                borderBottom: `1px solid ${colors.line}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <img
                  src={selectedConversation.avatar}
                  alt={selectedConversation.sender}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    {selectedConversation.sender}
                  </div>
                  <div style={{ fontSize: 12, color: colors.mute }}>Active now</div>
                </div>
              </div>
              <button
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  border: `1px solid ${colors.line}`,
                  background: "transparent",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  color: colors.ink,
                }}
              >
                <MoreVertical size={16} />
              </button>
            </div>

            {/* Messages */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              {mockChat.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    display: "flex",
                    justifyContent: msg.sender === "me" ? "flex-end" : "flex-start",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "60%",
                      padding: "10px 14px",
                      borderRadius: 12,
                      background: msg.sender === "me" ? colors.accent : "#162c42ff",
                      color: msg.sender === "me" ? "#151a42ff" : colors.ink,
                    }}
                  >
                    <div style={{ fontSize: 14 }}>{msg.text}</div>
                    <div
                      style={{
                        fontSize: 11,
                        marginTop: 4,
                        opacity: 0.7,
                      }}
                    >
                      {msg.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Message Input */}
            <div
              style={{
                padding: 16,
                borderTop: `1px solid ${colors.line}`,
                display: "flex",
                gap: 12,
              }}
            >
              <input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Type a message..."
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  border: `1px solid ${colors.line}`,
                  borderRadius: 10,
                  fontSize: 14,
                  outline: "none",
                  background: "rgba(15, 23, 42, 0.6)",
                  color: colors.ink,
                }}
              />
              <button
                onClick={handleSend}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: colors.accent,
                  color: "#fff",
                  border: "none",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                }}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
