"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import { EmptyState } from "@/components/ui";
import type { Message } from "@/lib/types";

const POLL_MS = 30_000;

export function MessagesThread({
  ownerId,
  selfSender,
  counterpartyName,
}: {
  ownerId: string;
  selfSender: "owner" | "admin";
  counterpartyName: string;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/messages?ownerId=${encodeURIComponent(ownerId)}`);
      if (!res.ok) throw new Error("load");
      const json = (await res.json()) as { messages: Message[] };
      setMessages(json.messages);
      setError(null);
    } catch {
      setError("Couldn't load messages.");
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function send() {
    const body = input.trim();
    if (!body) return;
    setSending(true);
    setError(null);
    // Optimistic append.
    const optimistic: Message = {
      id: `temp-${Date.now()}`,
      owner_id: ownerId,
      sender: selfSender,
      body,
      read_at: null,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, optimistic]);
    setInput("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerId, body }),
      });
      if (!res.ok) throw new Error("send");
      await load();
    } catch {
      setError("Message failed to send. Try again.");
      setMessages((m) => m.filter((x) => x.id !== optimistic.id));
      setInput(body);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="ll-card flex h-[70vh] flex-col p-0">
      <div className="border-b border-charcoal/5 px-5 py-3">
        <p className="font-heading font-bold text-charcoal">
          {selfSender === "admin" ? counterpartyName : "LiveLuxe Team"}
        </p>
        <p className="text-xs text-charcoal/50">
          {selfSender === "admin" ? "Owner conversation" : "We typically reply within a day"}
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {loading ? (
          <p className="text-center text-sm text-charcoal/40">Loading conversation…</p>
        ) : messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            description="Say hello — send your first message below."
            icon="✉"
          />
        ) : (
          messages.map((m) => {
            const mine = m.sender === selfSender;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                    mine
                      ? "bg-brass text-white"
                      : "bg-canvas text-charcoal ring-1 ring-charcoal/5"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={`mt-1 text-[10px] ${mine ? "text-white/60" : "text-charcoal/40"}`}>
                    {formatDate(m.created_at, "d MMM, h:mm a")}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error ? (
        <p className="px-5 pb-1 text-xs text-red-600">{error}</p>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-end gap-2 border-t border-charcoal/5 p-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          placeholder="Write a message…"
          className="ll-input max-h-32 flex-1 resize-none"
        />
        <button type="submit" disabled={sending || !input.trim()} className="ll-btn-primary">
          {sending ? "…" : "Send"}
        </button>
      </form>
    </div>
  );
}
