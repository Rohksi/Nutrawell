"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchMessages, sendMessage, type ChatMessage } from "@/app/actions/chat";

const time = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export function Chat({ bookingId, canSend }: { bookingId: number; canSend: boolean }) {
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const lastId = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const poll = useCallback(async () => {
    const res = await fetchMessages(bookingId, lastId.current);
    if ("error" in res) return setErr(res.error);
    if (res.length) {
      lastId.current = res[res.length - 1].id;
      setMsgs((m) => [...m, ...res]);
    }
  }, [bookingId]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 4000);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [msgs.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const res = await sendMessage(bookingId, text);
    setSending(false);
    if ("error" in res) return setErr(res.error);
    setText("");
    setErr("");
    poll();
  }

  return (
    <div className="flex flex-col">
      <div ref={box} className="h-80 space-y-3 overflow-y-auto rounded-xl bg-cream p-3">
        {msgs.length === 0 && <p className="pt-24 text-center text-sm text-ink-muted">No messages yet. Say hello.</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${m.mine ? "bg-forest text-cream" : "border border-line bg-white"}`}>
              {!m.mine && <p className="mb-0.5 text-xs font-semibold text-sage">{m.sender}</p>}
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={`mt-1 text-[10px] ${m.mine ? "text-cream/60" : "text-ink-muted"}`}>{time(m.at)}</p>
            </div>
          </div>
        ))}
      </div>
      {canSend ? (
        <form onSubmit={send} className="mt-3 flex gap-2">
          <label htmlFor={`chat-${bookingId}`} className="sr-only">Message</label>
          <input id={`chat-${bookingId}`} value={text} onChange={(e) => setText(e.target.value)} className="input" placeholder="Write a message" />
          <button className="btn-primary" disabled={sending || !text.trim()}>Send</button>
        </form>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">Chat opens once the consult is paid.</p>
      )}
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
    </div>
  );
}
