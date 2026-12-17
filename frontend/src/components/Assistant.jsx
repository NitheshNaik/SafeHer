import { MessageCircle, SendHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { useApp } from "../lib/AppState.jsx";

const STARTERS = ["Someone is harassing me at work", "How do I file an FIR?", "Which helpline should I call?"];

export default function Assistant() {
  const { features } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const log = useRef(null);
  const field = useRef(null);
  const opener = useRef(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, busy, error, open]);

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    opener.current?.focus();
  };

  const send = async (text) => {
    const question = text.trim();
    if (!question || busy) return;
    const next = [...messages, { role: "user", text: question }];
    setMessages(next);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const { reply } = await api("/chat", { method: "POST", body: { messages: next.slice(-10) } });
      setMessages([...next, { role: "assistant", text: reply }]);
    } catch (problem) {
      // Put the question back so it can be sent again.
      setMessages(messages);
      setInput(question);
      setError(problem.message);
    } finally {
      setBusy(false);
      field.current?.focus();
    }
  };

  return (
    <>
      <button
        ref={opener}
        className={open ? "chat-open hidden" : "chat-open"}
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-label="Ask the assistant"
      >
        <MessageCircle /> <span>Ask</span>
      </button>

      {open && (
        <section className="chat" aria-label="SafeHer assistant" onKeyDown={(e) => e.key === "Escape" && close()}>
          <header>
            <div>
              <h2>Ask SafeHer</h2>
              <p>{features?.aiAssistant ? "AI answers can be wrong. " : ""}In danger? <a href="tel:112">Call 112</a></p>
            </div>
            <button className="icon-btn" onClick={close} aria-label="Close assistant"><X /></button>
          </header>

          <div className="chat-log" ref={log} role="log" tabIndex={0} aria-label="Conversation">
            {messages.length === 0 && (
              <div className="chat-start">
                <p>Ask about safety, your rights, helplines or health.</p>
                {STARTERS.map((text) => (
                  <button key={text} onClick={() => send(text)} disabled={busy}>{text}</button>
                ))}
              </div>
            )}
            {messages.map((message, i) => (
              <p key={i} className={`bubble ${message.role}`}>{message.text}</p>
            ))}
            {busy && <p className="bubble assistant typing" aria-label="Writing a reply"><i /><i /><i /></p>}
            {error && <p className="problem" role="alert">{error}</p>}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <input
              ref={field}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your question"
              aria-label="Your question"
              maxLength={1000}
            />
            <button className="btn" disabled={busy || !input.trim()} aria-label="Send"><SendHorizontal /></button>
          </form>
        </section>
      )}
    </>
  );
}
