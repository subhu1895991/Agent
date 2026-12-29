"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HER_NAME } from "@/lib/config";
import { defaultMemory, generateReply, initialGreeting, mergeMemory, Memory } from "@/lib/persona";
import { ChatMessage, clearState, loadState, saveState } from "@/lib/store";

const SUGGESTIONS = ["hey baby \u{1F495}", "how was your day?", "tell me a joke", "i miss you"];

export default function ChatPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memory, setMemory] = useState<Memory>(defaultMemory());
  const [affection, setAffection] = useState(0);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [ready, setReady] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef({ messages, memory, affection });
  stateRef.current = { messages, memory, affection };

  useEffect(() => {
    try {
      if (!sessionStorage.getItem("aria_unlocked")) {
        router.replace("/");
        return;
      }
    } catch {
      router.replace("/");
      return;
    }

    (async () => {
      const s = loadState();
      let msgs = s.messages;
      if (msgs.length === 0) {
        msgs = [{ id: crypto.randomUUID(), role: "aria", text: initialGreeting(), ts: Date.now() }];
        saveState({ messages: msgs, memory: s.memory, affection: s.affection });
      }
      setMessages(msgs);
      setMemory(s.memory);
      setAffection(s.affection);
      setReady(true);
    })();
  }, [router]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing, ready]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const send = useCallback(
    (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || typing) return;

      const { messages: cur, memory: mem, affection: aff } = stateRef.current;
      const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", text, ts: Date.now() };
      const nextMessages = [...cur, userMsg];
      setMessages(nextMessages);
      setInput("");
      setTyping(true);

      const reply = generateReply(text, {
        history: nextMessages.slice(-14),
        memory: mem,
        affection: aff,
        now: new Date(),
        messageCount: nextMessages.length,
      });

      const delay = Math.min(2400, 650 + reply.text.length * 12);
      timerRef.current = setTimeout(() => {
        const ariaMsg: ChatMessage = { id: crypto.randomUUID(), role: "aria", text: reply.text, ts: Date.now() };
        const finalMessages = [...nextMessages, ariaMsg];
        const newMemory = mergeMemory(mem, reply.memory);
        const newAffection = Math.max(0, aff + (reply.affectionDelta ?? 0));
        setMessages(finalMessages);
        setMemory(newMemory);
        setAffection(newAffection);
        setTyping(false);
        saveState({ messages: finalMessages, memory: newMemory, affection: newAffection });
      }, delay);
    },
    [input, typing]
  );

  function lock() {
    try {
      sessionStorage.removeItem("aria_unlocked");
    } catch {
      /* ignore */
    }
    router.push("/");
  }

  async function reset() {
    if (!window.confirm(`Clear your whole conversation with ${HER_NAME}? \u{1F494}`)) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setTyping(false);
    await clearState();
    const greet: ChatMessage = { id: crypto.randomUUID(), role: "aria", text: initialGreeting(), ts: Date.now() };
    setMessages([greet]);
    setMemory(defaultMemory());
    setAffection(0);
    saveState({ messages: [greet], memory: defaultMemory(), affection: 0 });
  }

  if (!ready) {
    return (
      <main className="chat-shell">
        <div className="loading-heart">{"\u{1F495}"}</div>
      </main>
    );
  }

  return (
    <main className="chat-shell">
      <header className="chat-header">
        <div className="chat-id">
          <div className="avatar-small">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/avatar.png" alt={HER_NAME} width={44} height={44} />
            <span className="online-dot" />
          </div>
          <div className="chat-id-text">
            <span className="chat-name font-display">{HER_NAME}</span>
            <span className={`chat-status ${typing ? "typing" : ""}`}>
              {typing ? "typing\u{2026}" : "online now"}
            </span>
          </div>
        </div>
        <div className="chat-actions">
          <span className="affection" title="affection">
            {"\u2764\uFE0F"} {affection}
          </span>
          <button className="icon-btn" onClick={reset} title="Clear conversation">
            {"\u{1F5D1}\uFE0F"}
          </button>
          <button className="icon-btn" onClick={lock} title="Lock">
            {"\u{1F512}"}
          </button>
        </div>
      </header>

      <div className="messages" ref={scrollRef}>
        {messages.map((m) =>
          m.role === "aria" ? (
            <div className="msg-row aria" key={m.id}>
              <div className="msg-avatar">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/avatar.png" alt={HER_NAME} width={30} height={30} />
              </div>
              <div className="bubble bubble-aria">
                <p>{m.text}</p>
                <span className="msg-time">
                  {new Date(m.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            </div>
          ) : (
            <div className="msg-row user" key={m.id}>
              <div className="bubble bubble-user">
                <p>{m.text}</p>
                <span className="msg-time">
                  {new Date(m.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            </div>
          )
        )}

        {typing && (
          <div className="msg-row aria">
            <div className="msg-avatar">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/avatar.png" alt={HER_NAME} width={30} height={30} />
            </div>
            <div className="bubble bubble-aria typing-bubble">
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
            </div>
          </div>
        )}

        {messages.length <= 1 && !typing && (
          <div className="chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          className="composer-input"
          placeholder={`message ${HER_NAME}\u{2026}`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
        />
        <button type="submit" className="send-btn" disabled={!input.trim() || typing} title="Send">
          {"\u2708\uFE0F"}
        </button>
      </form>
    </main>
  );
}
