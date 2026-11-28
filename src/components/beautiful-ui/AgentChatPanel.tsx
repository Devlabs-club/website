"use client";

import React, { useEffect, useRef, useState } from "react";
import ChatMarkdown from "@/components/ChatMarkdown";
import { ThinkingState } from "@/components/beautiful-ui/ThinkingState";
import "@/components/beautiful-ui/agent.css";

/**
 * Adapted from Beautiful UI ChatComposer / Prompt Bar
 * https://www.beautifului.dev/
 */

export type AgentChatMessage = {
  role: "founder" | "assistant";
  content: string;
};

type AgentChatPanelProps = {
  title?: string;
  subtitle?: string;
  messages: AgentChatMessage[];
  loading?: boolean;
  sending?: boolean;
  thinkingSteps?: string[];
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onQuickReply?: (reply: string) => void;
  quickReplies?: string[];
  placeholder?: string;
  endRef?: React.RefObject<HTMLDivElement | null>;
  loadingFallback?: React.ReactNode;
  emptyState?: React.ReactNode;
  showHeader?: boolean;
  voiceEnabled?: boolean;
  className?: string;
  composerClassName?: string;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function AssistantReply({ content }: { content: string }) {
  return (
    <div
      className="flex w-full gap-2.5"
      style={{ animation: "bui-fade-up 400ms cubic-bezier(0.23,1,0.32,1) both" }}
    >
      <span
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#050505] text-white"
        aria-hidden
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
        </svg>
      </span>
      <div className="min-w-0 flex-1 prose prose-sm prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 max-w-none text-[15px] leading-[1.5] text-[var(--bui-ink)] prose-headings:my-2 prose-headings:text-[15px] prose-headings:text-[var(--bui-ink)] prose-strong:text-[var(--bui-ink)] prose-a:text-[#b55f1b]">
        <ChatMarkdown text={content} />
      </div>
    </div>
  );
}

export function AgentChatPanel({
  title = "Chat",
  subtitle,
  messages,
  loading = false,
  sending = false,
  thinkingSteps = [],
  value,
  onChange,
  onSend,
  onQuickReply,
  quickReplies = [],
  placeholder = "Suggest changes…",
  endRef,
  loadingFallback,
  emptyState,
  showHeader = true,
  voiceEnabled = true,
  className = "",
  composerClassName = "",
}: AgentChatPanelProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseValueRef = useRef("");
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [showTopFade, setShowTopFade] = useState(false);
  const canSend = value.trim().length > 0 && !sending && !loading;

  useEffect(() => {
    setVoiceSupported(Boolean(getSpeechRecognitionCtor()));
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const setBottomNode = (node: HTMLDivElement | null) => {
    bottomRef.current = node;
    if (endRef && "current" in endRef) {
      (endRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    }
  };

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  };

  useEffect(() => {
    if (!sending && !loading) inputRef.current?.focus();
  }, [sending, loading]);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    scrollToBottom(loading ? "auto" : "smooth");
  }, [messages, sending, loading, thinkingSteps]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const toggleVoice = () => {
    if (!voiceEnabled || sending || loading) return;
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    if (listening) {
      stopListening();
      return;
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    baseValueRef.current = value.trim() ? `${value.trim()} ` : "";

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalChunk += result[0].transcript;
        else interimChunk += result[0].transcript;
      }
      onChange(`${baseValueRef.current}${finalChunk}${interimChunk}`.replace(/\s+/g, " ").trimStart());
      if (finalChunk) {
        baseValueRef.current = `${baseValueRef.current}${finalChunk}`.replace(/\s+/g, " ");
        if (!baseValueRef.current.endsWith(" ")) baseValueRef.current += " ";
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const showEmpty = !loading && messages.length === 0 && emptyState;

  return (
    <div
      className={`bui-agent flex min-h-0 flex-col overflow-hidden rounded-[22px] border border-[var(--bui-line)] bg-[var(--bui-surface)] shadow-[0_1px_3px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.04)] ${className}`}
    >
      {showHeader ? (
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--bui-line)] p-1.5 pl-2.5">
          <div className="min-w-0 px-1.5 py-1.5">
            <p className="truncate text-[15px] font-semibold text-[var(--bui-ink)]">{title}</p>
            {subtitle ? (
              <p className="mt-0.5 truncate text-[13px] text-[var(--bui-ink-3)]">{subtitle}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-[var(--bui-surface)] from-20% via-[var(--bui-surface)]/75 to-transparent transition-opacity duration-200 ${
            showTopFade ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          ref={scrollRef}
          onScroll={() => {
            const el = scrollRef.current;
            if (!el) return;
            const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
            stickToBottomRef.current = distanceFromBottom < 80;
            setShowTopFade(el.scrollTop > 8);
          }}
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 pt-3 pb-1"
        >
          {loading ? (
            loadingFallback
          ) : showEmpty ? (
            <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-10">{emptyState}</div>
          ) : (
            <>
              {messages.map((item, index) =>
                item.role === "founder" ? (
                  <div key={index} className="flex justify-end pl-14">
                    <div className="rounded-xl bg-[var(--bui-field)] px-3 py-2 text-[15px] leading-[1.45] text-[var(--bui-ink)]">
                      {item.content}
                    </div>
                  </div>
                ) : (
                  <AssistantReply key={index} content={item.content} />
                )
              )}
              {!sending && quickReplies.length > 0 ? (
                <div className="flex flex-wrap gap-2 pl-9" role="group" aria-label="Suggested replies">
                  {quickReplies.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      disabled={sending || loading}
                      onClick={() => onQuickReply?.(reply)}
                      className="rounded-full border border-[var(--bui-line-strong)] bg-white px-3 py-1.5 text-[13px] font-medium text-[var(--bui-ink)] transition hover:border-[var(--bui-brand)] hover:text-[var(--bui-brand)] disabled:opacity-60"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              ) : null}
              {sending ? <ThinkingState steps={thinkingSteps} active /> : null}
            </>
          )}
          <div ref={setBottomNode} />
        </div>
      </div>

      <div className={`mt-auto shrink-0 px-3 pb-3 pt-1.5 ${composerClassName}`}>
        <div
          role="presentation"
          onClick={() => inputRef.current?.focus()}
          className="flex cursor-text flex-col gap-2 rounded-xl border border-[var(--bui-line)] bg-[var(--bui-field)] p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.035)] transition-[border-color,box-shadow] duration-150 focus-within:border-[var(--bui-line-strong)] focus-within:shadow-[0_1px_2px_rgba(0,0,0,0.025)]"
        >
          <textarea
            ref={inputRef}
            value={value}
            rows={1}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && canSend) {
                event.preventDefault();
                stickToBottomRef.current = true;
                if (listening) stopListening();
                onSend();
              }
            }}
            disabled={sending || loading}
            placeholder={placeholder}
            aria-label="Chat prompt"
            className="max-h-40 min-h-[20px] w-full resize-none appearance-none border-0 bg-transparent text-[15px] leading-[1.45] text-[var(--bui-ink)] shadow-none outline-none ring-0 placeholder:text-[var(--bui-ink-3)] focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 disabled:opacity-60"
            style={{ border: "none", outline: "none", boxShadow: "none" }}
          />
          <div className="flex items-center justify-between gap-2">
            {voiceEnabled && voiceSupported ? (
              <button
                type="button"
                aria-label={listening ? "Stop voice typing" : "Start voice typing"}
                aria-pressed={listening}
                disabled={sending || loading}
                onClick={toggleVoice}
                className={`flex size-7 items-center justify-center rounded-[8px] transition ${
                  listening
                    ? "bg-[#ec9149]/15 text-[#c56a12]"
                    : "text-[var(--bui-ink-2)] hover:bg-white hover:text-[var(--bui-ink)]"
                } disabled:opacity-60`}
              >
                {listening ? (
                  <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ec9149]/40" />
                    <span className="relative h-2 w-2 rounded-full bg-[#ec9149]" />
                  </span>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
                    <path d="M12 18v3" />
                  </svg>
                )}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              aria-label="Send"
              disabled={!canSend}
              onClick={() => {
                stickToBottomRef.current = true;
                if (listening) stopListening();
                onSend();
              }}
              className="flex size-7 items-center justify-center rounded-[8px] transition-[background-color,color,transform] duration-200 enabled:active:scale-[0.96] disabled:opacity-70"
              style={{
                background: canSend ? "var(--bui-brand)" : "var(--bui-line-strong)",
                color: canSend ? "var(--bui-brand-ink)" : "var(--bui-ink-2)",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AgentChatPanel;
