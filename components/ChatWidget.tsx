import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { getTriageAdvice } from '../services/geminiService';

const ASSISTANT_NAME = 'OP Bot';
const HINT_KEY = 'opbot-hint-dismissed';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

const WELCOME: Message = {
  id: 'welcome',
  role: 'assistant',
  text:
    `Hi! I'm ${ASSISTANT_NAME}. Describe your symptoms and I'll suggest which specialist to see, how urgent it is, and what to ask the doctor.\n\n` +
    `For emergencies, please call emergency services or go to the nearest hospital.`,
  timestamp: Date.now(),
};

const ChatWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const dismissed = localStorage.getItem(HINT_KEY);
    if (!dismissed) {
      const t = setTimeout(() => setShowHint(true), 900);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) {
      setUnread(0);
      setShowHint(false);
      localStorage.setItem(HINT_KEY, '1');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      const original = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [open]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await getTriageAdvice(trimmed);
      const botMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: reply || 'Sorry, I did not get a response.',
        timestamp: Date.now(),
      };
      setMessages((m) => [...m, botMsg]);
      if (!open) setUnread((u) => u + 1);
    } catch {
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: 'Something went wrong. Please try again in a moment.',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    send(input);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  function clearChat() {
    if (!confirm('Clear the conversation?')) return;
    setMessages([{ ...WELCOME, timestamp: Date.now() }]);
  }

  const suggestions = ['Headache for 3 days', 'Chest pain', 'Skin rash'];

  const markdownComponents = {
    p: ({ children }: any) => <p className="mb-1.5 last:mb-0">{children}</p>,
    strong: ({ children }: any) => (
      <strong className="font-semibold text-slate-900">{children}</strong>
    ),
    em: ({ children }: any) => <em className="italic">{children}</em>,
    ul: ({ children }: any) => (
      <ul className="list-disc ml-4 mb-1.5 space-y-0.5">{children}</ul>
    ),
    ol: ({ children }: any) => (
      <ol className="list-decimal ml-4 mb-1.5 space-y-0.5">{children}</ol>
    ),
    li: ({ children }: any) => <li>{children}</li>,
    h1: ({ children }: any) => (
      <h1 className="font-semibold text-base mb-1.5">{children}</h1>
    ),
    h2: ({ children }: any) => (
      <h2 className="font-semibold text-sm mb-1.5">{children}</h2>
    ),
    h3: ({ children }: any) => (
      <h3 className="font-semibold text-sm mb-1">{children}</h3>
    ),
    code: ({ children }: any) => (
      <code className="bg-slate-100 rounded px-1 py-0.5 text-[11px] font-mono">
        {children}
      </code>
    ),
    a: ({ href, children }: any) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-indigo-600 underline"
      >
        {children}
      </a>
    ),
  };

  return (
    <>
      {/* Hint pill — desktop only */}
      {!open && showHint && (
        <div
          className="
            hidden sm:flex
            fixed z-50 right-6 bottom-24
            items-center gap-2
            bg-white border border-slate-200
            rounded-full pl-3 pr-4 py-2
            shadow-lg shadow-indigo-500/10
            animate-bounce-slow
            cursor-pointer
            group
          "
          onClick={() => setOpen(true)}
          role="button"
          aria-label="Open AI chat"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
          <span className="text-xs font-medium text-slate-700 group-hover:text-indigo-600 transition-colors">
            Chat with {ASSISTANT_NAME}
          </span>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="text-indigo-600">
            <path d="M12 21l-8-10h6V3h4v8h6z" />
          </svg>
        </div>
      )}

      {/* Floating button */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close chat' : 'Open chat'}
        className={`fixed z-[70] right-4 bottom-4 sm:right-5 sm:bottom-5 w-12 h-12 sm:w-11 sm:h-11 rounded-full shadow-lg flex items-center justify-center text-white transition-all duration-200 ${
          open ? 'bg-slate-700 hover:bg-slate-800' : 'bg-indigo-600 hover:bg-indigo-700'
        } ${!open && showHint ? 'ring-4 ring-indigo-500/15 animate-pulse-slow' : ''}`}
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        )}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center border-2 border-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Panel — mobile + desktop */}
      {open && (
        <>
          {/* MOBILE */}
          <div className="sm:hidden fixed z-[60] left-0 right-0 top-0 bottom-[72px] bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-indigo-600 text-white shrink-0">
              <div className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="8" width="16" height="12" rx="3" />
                  <path d="M12 8V4M8 4h8M9 13h.01M15 13h.01M9 16h6" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold leading-tight truncate text-xs">{ASSISTANT_NAME}</p>
                <p className="text-[10px] text-indigo-100 leading-tight flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-emerald-400" />
                  Online
                </p>
              </div>
              <button
                onClick={clearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-1 rounded-md hover:bg-white/15 transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 bg-slate-50">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-1.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[9px] font-semibold ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-indigo-600'
                    }`}
                  >
                    {m.role === 'user' ? 'U' : '🤖'}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-2.5 py-2 text-[13px] leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-sm whitespace-pre-wrap'
                        : 'bg-white text-slate-700 border border-slate-200 rounded-tl-sm'
                    }`}
                  >
                    {m.role === 'assistant' ? (
                      <ReactMarkdown components={markdownComponents}>{m.text}</ReactMarkdown>
                    ) : (
                      m.text
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex gap-1.5">
                  <div className="w-5 h-5 shrink-0 rounded-full bg-white border border-slate-200 text-indigo-600 flex items-center justify-center text-[9px] font-semibold">
                    🤖
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-3 py-2 flex items-center gap-1">
                    <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              {messages.length === 1 && !loading && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={onSubmit}
              className="border-t border-slate-200 p-2 flex items-end gap-1.5 bg-white shrink-0"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                placeholder="Type a message…"
                disabled={loading}
                className="flex-1 resize-none max-h-16 p-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-[13px]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="shrink-0 w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white flex items-center justify-center transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13" />
                  <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </form>
          </div>

          {/* DESKTOP */}
          <div className="hidden sm:flex fixed z-[60] right-5 bottom-20 w-[380px] h-[560px] max-h-[80vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex-col overflow-hidden">
            <div className="flex items-center gap-2.5 px-4 py-3 bg-indigo-600 text-white shrink-0">
              <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="8" width="16" height="12" rx="3" />
                  <path d="M12 8V4M8 4h8M9 13h.01M15 13h.01M9 16h6" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold leading-tight truncate text-sm">{ASSISTANT_NAME}</p>
                <p className="text-[11px] text-indigo-100 leading-tight flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-emerald-400" />
                  Online
                </p>
              </div>
              <button
                onClick={clearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-1.5 rounded-md hover:bg-white/15 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 bg-slate-50">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[10px] font-semibold ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-indigo-600'
                    }`}
                  >
                    {m.role === 'user' ? 'U' : '🤖'}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-sm whitespace-pre-wrap'
                        : 'bg-white text-slate-700 border border-slate-200 rounded-tl-sm'
                    }`}
                  >
                    {m.role === 'assistant' ? (
                      <ReactMarkdown components={markdownComponents}>{m.text}</ReactMarkdown>
                    ) : (
                      m.text
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex gap-2">
                  <div className="w-6 h-6 shrink-0 rounded-full bg-white border border-slate-200 text-indigo-600 flex items-center justify-center text-[10px] font-semibold">
                    🤖
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-3 py-2 flex items-center gap-1">
                    <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              {messages.length === 1 && !loading && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={onSubmit}
              className="border-t border-slate-200 p-3 flex items-end gap-2 bg-white shrink-0"
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                placeholder="Type a message…"
                disabled={loading}
                className="flex-1 resize-none max-h-24 p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="shrink-0 w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white flex items-center justify-center transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13" />
                  <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </form>
          </div>
        </>
      )}

      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        .animate-bounce-slow { animation: bounce-slow 1.6s ease-in-out infinite; }
        @keyframes pulse-slow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(99,102,241,0.35); }
          50% { box-shadow: 0 0 0 10px rgba(99,102,241,0); }
        }
        .animate-pulse-slow { animation: pulse-slow 2s ease-in-out infinite; }
      `}</style>
    </>
  );
};

export default ChatWidget;