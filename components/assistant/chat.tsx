"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
  source?: "paisapulse-engine" | "ai-enhanced";
}

const starterPrompts = [
  "Where did my money go this month?",
  "How much did I spend on food?",
  "What was my biggest expense this week?",
  "How much can I safely spend today?",
  "How much can I save by reducing food delivery?",
  "Compare my spending this month with last month",
];

export function AssistantChat({
  initialMessages,
  userName,
}: {
  initialMessages: Array<{ role: "user" | "assistant"; content: string }>;
  userName: string;
}) {
  const [messages, setMessages] = useState<Message[]>(
    initialMessages.length > 0
      ? initialMessages.map((message) => ({
          role: message.role,
          content: message.content,
          source: "paisapulse-engine",
        }))
      : [
          {
            role: "assistant",
            content: `Hi ${userName.split(" ")[0]}. I’m your PaisaPulse assistant. I can only see your own transactions — and I’ll never invent a number. Ask me where your money went, how a category is doing, or how much is safe to spend today.`,
            source: "paisapulse-engine",
          },
        ],
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(starterPrompts);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setInput("");
    setLoading(true);
    setMessages((current) => [...current, { role: "user", content: trimmed }]);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const payload = (await response.json()) as {
        answer?: string;
        suggestions?: string[];
        source?: "paisapulse-engine" | "ai-enhanced";
        error?: string;
      };
      if (!response.ok || !payload.answer) {
        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content:
              payload.error ??
              "I couldn’t read your data just now. Nothing was changed. Please try again.",
            source: "paisapulse-engine",
          },
        ]);
        return;
      }
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: payload.answer!,
          source: payload.source,
        },
      ]);
      if (payload.suggestions?.length) setSuggestions(payload.suggestions);
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            "I couldn’t reach your ledger just now. No numbers were changed. Please check your connection and try again.",
          source: "paisapulse-engine",
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col rounded-3xl border border-ink-950/[0.07] bg-white/80 shadow-card backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-ink-950/[0.06] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ink-950 text-emerald-400">
            <Sparkles className="h-4 w-4" />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
          </span>
          <div>
            <p className="text-[13px] font-bold text-ink-950">PaisaPulse Assistant</p>
            <p className="text-[10px] text-ink-400">
              Grounded in your ledger · no invented numbers
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[9.5px] font-bold text-emerald-700">
          <ShieldCheck className="h-3 w-3" /> Private
        </span>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={cn(
              "flex items-start gap-2.5",
              message.role === "user" ? "flex-row-reverse" : "",
            )}
          >
            <span
              className={cn(
                "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                message.role === "user"
                  ? "bg-ink-950 text-cream-50"
                  : "bg-emerald-50 text-emerald-700",
              )}
            >
              {message.role === "user" ? (
                <UserRound className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
            </span>
            <div
              className={cn(
                "max-w-[86%] rounded-2xl px-4 py-3 text-[12.5px] leading-[1.7] sm:max-w-[76%]",
                message.role === "user"
                  ? "rounded-tr-md bg-ink-950 text-cream-50"
                  : "rounded-tl-md bg-cream-100/80 text-ink-700",
              )}
            >
              <p className="whitespace-pre-wrap">{message.content}</p>
              {message.role === "assistant" ? (
                <p className="mt-2.5 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-300">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  {message.source === "ai-enhanced"
                    ? "AI-enhanced · grounded facts"
                    : "Grounded in your transactions"}
                </p>
              ) : null}
            </div>
          </div>
        ))}

        {loading ? (
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-2xl rounded-tl-md bg-cream-100/80 px-4 py-3">
              <div className="flex items-center gap-2 text-[11.5px] text-ink-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Reading your transactions…
              </div>
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <div className="border-t border-ink-950/[0.06] px-4 pb-4 pt-3 sm:px-6">
        <div className="mb-2.5 flex gap-1.5 overflow-x-auto no-scrollbar">
          {suggestions.slice(0, 4).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => ask(suggestion)}
              disabled={loading}
              className="shrink-0 rounded-full border border-ink-950/[0.08] bg-white px-3 py-1.5 text-[10px] font-semibold text-ink-500 transition hover:border-emerald-500/30 hover:text-emerald-700 disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void ask(input);
          }}
          className="flex items-end gap-2"
        >
          <div className="relative flex-1">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void ask(input);
                }
              }}
              rows={1}
              maxLength={600}
              placeholder="Ask about your money…"
              className="max-h-32 min-h-11 w-full resize-none rounded-2xl border border-ink-950/10 bg-white px-4 py-3 pr-12 text-[12.5px] leading-relaxed outline-none transition placeholder:text-ink-400 focus:border-emerald-500/40 focus:ring-4 focus:ring-emerald-500/10"
            />
            <span className="pointer-events-none absolute bottom-2.5 right-3 text-[8.5px] text-ink-300">
              {input.length}/600
            </span>
          </div>
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink-950 text-cream-50 shadow-[0_8px_24px_rgba(8,17,31,.18)] transition hover:bg-ink-800 disabled:opacity-40"
            aria-label="Send question"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </form>
        <p className="mt-2 text-center text-[9px] text-ink-300">
          Answers use only your recorded transactions. PaisaPulse never fabricates
          a merchant or amount.
        </p>
      </div>
    </div>
  );
}
