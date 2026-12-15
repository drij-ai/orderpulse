import { useState } from "react";
import {
  Heart,
  MessageSquare,
  Send,
  Search,
  Star,
  MessageSquarePlus,
  PlusCircle
} from "lucide-react";

export function CommunityView({
  posts = [],
  sideFilter,
  onSideFilterChange,
  searchQuery,
  onSearchChange,
  onCreatePost,
  onToggleLike,
  onAddComment
}) {
  const [form, setForm] = useState({
    author: "Drij Savaj",
    symbol: "",
    side: "bull",
    setup: "Order Block",
    zone: "",
    title: "",
    notes: ""
  });
  const [commentInputs, setCommentInputs] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function handlePostSubmit(e) {
    e.preventDefault();
    if (!form.symbol.trim() || !form.title.trim()) return;
    setSubmitting(true);
    try {
      await onCreatePost({
        ...form,
        symbol: form.symbol.toUpperCase().trim()
      });
      setForm((prev) => ({
        ...prev,
        symbol: "",
        zone: "",
        title: "",
        notes: ""
      }));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCommentSubmit(e, postId) {
    e.preventDefault();
    const text = (commentInputs[postId] || "").trim();
    if (!text) return;
    await onAddComment(postId, { author: "Drij Savaj", text });
    setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Share Setup Form */}
      <form
        onSubmit={handlePostSubmit}
        className="op-card"
        style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px" }}>
          <PlusCircle size={17} color="var(--accent)" />
          <span>Share Order Block Setup or Trade Idea</span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "10px"
          }}
        >
          <input
            type="text"
            placeholder="Your Name"
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />
          <input
            type="text"
            placeholder="Symbol (e.g. SBIN)"
            value={form.symbol}
            onChange={(e) => setForm({ ...form, symbol: e.target.value })}
            required
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />
          <select
            value={form.side}
            onChange={(e) => setForm({ ...form, side: e.target.value })}
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          >
            <option value="bull">Bullish OB</option>
            <option value="bear">Bearish OB</option>
          </select>
          <input
            type="text"
            placeholder="OB Zone (e.g. 836.2 - 838.4)"
            value={form.zone}
            onChange={(e) => setForm({ ...form, zone: e.target.value })}
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />
        </div>

        <input
          type="text"
          placeholder="Setup headline (e.g. Demand retest with OI build-up)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
          style={{
            padding: "9px 12px",
            borderRadius: "8px",
            border: "1px solid var(--border-color)",
            backgroundColor: "var(--bg-main)",
            color: "var(--text-primary)",
            fontSize: "13px"
          }}
        />

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Execution notes, invalidation level, or target logic..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            style={{
              flex: 1,
              minWidth: "220px",
              padding: "9px 12px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "9px 16px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "var(--accent)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            {submitting ? "Posting..." : "Publish Setup"}
          </button>
        </div>
      </form>

      {/* Filter & Search Bar */}
      <div
        className="op-card"
        style={{
          padding: "12px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px"
        }}
      >
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {[
            { id: "all", label: "All Ideas" },
            { id: "bull", label: "Bullish" },
            { id: "bear", label: "Bearish" }
          ].map((tab) => {
            const active = sideFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSideFilterChange(tab.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  cursor: "pointer",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  backgroundColor: active ? "var(--accent)" : "transparent",
                  color: active ? "#ffffff" : "var(--text-secondary)"
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            padding: "6px 11px",
            borderRadius: "8px",
            border: "1px solid var(--border-color)",
            backgroundColor: "var(--bg-main)",
            minWidth: "210px"
          }}
        >
          <Search size={14} color="var(--text-secondary)" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search symbol or trader..."
            style={{
              border: "none",
              outline: "none",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: "13px",
              width: "100%"
            }}
          />
        </div>
      </div>

      {/* Posts Feed */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {posts.map((post) => {
          const isBull = post.side === "bull";
          return (
            <div key={post.id} className="op-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 700, fontSize: "15px" }}>{post.symbol}</span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "6px",
                      backgroundColor: isBull ? "var(--bull-bg)" : "var(--bear-bg)",
                      color: isBull ? "var(--bull)" : "var(--bear)"
                    }}
                  >
                    {isBull ? "BULLISH" : "BEARISH"}
                  </span>
                  {post.zone && post.zone !== "-" && (
                    <span style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                      Zone: <strong>{post.zone}</strong>
                    </span>
                  )}
                </div>

                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  {post.author} • {post.createdAt}
                </div>
              </div>

              <div style={{ fontWeight: 700, fontSize: "14.5px" }}>{post.title}</div>
              {post.notes && (
                <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{post.notes}</p>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: "14px", paddingTop: "4px" }}>
                <button
                  type="button"
                  onClick={() => onToggleLike(post.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    background: "var(--bg-main)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "8px",
                    padding: "5px 10px",
                    color: post.likedByUser ? "var(--bear)" : "var(--text-secondary)",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  <Heart size={14} fill={post.likedByUser ? "var(--bear)" : "none"} />
                  <span>{post.likes}</span>
                </button>

                <span style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "12.5px", color: "var(--text-secondary)" }}>
                  <MessageSquare size={14} />
                  <span>{(post.comments || []).length} comments</span>
                </span>
              </div>

              {/* Comments List & Input */}
              <div
                style={{
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "10px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px"
                }}
              >
                {(post.comments || []).map((c) => (
                  <div
                    key={c.id}
                    style={{
                      backgroundColor: "var(--bg-main)",
                      borderRadius: "8px",
                      padding: "8px 11px",
                      fontSize: "12.5px"
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>{c.author}</span>{" "}
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>({c.time})</span>
                    <div style={{ color: "var(--text-secondary)", marginTop: "2px" }}>{c.text}</div>
                  </div>
                ))}

                <form onSubmit={(e) => handleCommentSubmit(e, post.id)} style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="Add a reply or risk note..."
                    value={commentInputs[post.id] || ""}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    style={{
                      flex: 1,
                      padding: "7px 10px",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)",
                      backgroundColor: "var(--bg-main)",
                      color: "var(--text-primary)",
                      fontSize: "12.5px"
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: "7px 12px",
                      borderRadius: "8px",
                      border: "none",
                      backgroundColor: "var(--bg-card-hover)",
                      color: "var(--text-primary)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center"
                    }}
                  >
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FeedbackView({ items = [], onSubmitFeedback }) {
  const [form, setForm] = useState({
    author: "Drij Savaj",
    category: "UI/UX",
    rating: 5,
    message: ""
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.message.trim()) return;
    setSubmitting(true);
    try {
      await onSubmitFeedback(form);
      setForm((prev) => ({ ...prev, message: "" }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "820px" }}>
      <form
        onSubmit={handleSubmit}
        className="op-card"
        style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "14px" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "15px" }}>
          <MessageSquarePlus size={18} color="var(--accent)" />
          <span>Submit Terminal Feedback &amp; Feature Requests</span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: "10px"
          }}
        >
          <input
            type="text"
            placeholder="Your Name"
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            style={{
              padding: "9px 11px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          />

          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            style={{
              padding: "9px 11px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          >
            <option value="UI/UX">UI/UX &amp; Mobile</option>
            <option value="Scanner">Order Block Scanner</option>
            <option value="Journal">Trading Journal</option>
            <option value="Feature Request">Feature Request</option>
            <option value="Bug">Bug Report</option>
          </select>

          <select
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
            style={{
              padding: "9px 11px",
              borderRadius: "8px",
              border: "1px solid var(--border-color)",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              fontSize: "13px"
            }}
          >
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {r} / 5 Rating
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={3}
          placeholder="What should we improve next in OrderPulse?"
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          required
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            border: "1px solid var(--border-color)",
            backgroundColor: "var(--bg-main)",
            color: "var(--text-primary)",
            fontSize: "13px",
            resize: "vertical"
          }}
        />

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "9px 18px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "var(--bull)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer"
            }}
          >
            {submitting ? "Sending..." : "Send Feedback"}
          </button>
        </div>
      </form>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {items.map((item) => (
          <div key={item.id} className="op-card" style={{ padding: "14px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontWeight: 700, fontSize: "13.5px" }}>{item.author}</span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: "999px",
                    backgroundColor: "var(--accent-bg)",
                    color: "var(--accent)"
                  }}
                >
                  {item.category}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "var(--text-secondary)" }}>
                <Star size={14} fill="#f59e0b" color="#f59e0b" />
                <span>{item.rating}/5</span>
                <span style={{ marginLeft: "6px", color: "var(--text-muted)" }}>{item.createdAt}</span>
              </div>
            </div>

            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "8px" }}>
              {item.message}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}