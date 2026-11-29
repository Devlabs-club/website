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

type SpeechRecognitionResultLike = {
  0: { transcript: string };
  isFinal: boolean;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike> & { length: number };
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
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

function canUseMediaRecorder() {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

/** Chromium forks (Arc, Brave, …) expose SpeechRecognition but can't reach Google's STT. */
function prefersServerStt() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/Brave/i.test(ua) || /\bArc\//i.test(ua)) return true;
  // Arc often spoofs as Chrome; userAgentData brands are the reliable signal.
  const brands = (navigator as Navigator & { userAgentData?: { brands?: Array<{ brand: string }> } })
    .userAgentData?.brands;
  if (Array.isArray(brands) && brands.length > 0) {
    const names = brands.map((b) => b.brand.toLowerCase());
    const isGoogleChrome = names.some((n) => n === "google chrome");
    const isEdge = names.some((n) => n.includes("microsoft edge")) || /\bEdg\//i.test(ua);
    const isChromium = names.some((n) => n.includes("chromium") || n.includes("chrome"));
    if (isChromium && !isGoogleChrome && !isEdge) return true;
  }
  return false;
}

function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function formatFromMime(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes("webm")) return "webm";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("mp4") || lower.includes("m4a")) return "mp4";
  if (lower.includes("wav")) return "wav";
  if (lower.includes("mpeg") || lower.includes("mp3")) return "mp3";
  return "webm";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error("Failed to read audio"));
    reader.readAsDataURL(blob);
  });
}

function micBlockedMessage() {
  return "Mic is blocked for this site. Click the lock icon in the address bar → Site settings → Microphone → Allow, then tap the mic again.";
}

function voiceErrorMessage(code?: string) {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return micBlockedMessage();
    case "audio-capture":
      return "No microphone found. Check your input device.";
    case "network":
      return "This browser can’t use built-in voice typing. Falling back to server transcription…";
    case "no-speech":
      return null;
    default:
      return code ? "Voice typing stopped. Tap the mic to try again." : null;
  }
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
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const baseValueRef = useRef("");
  const wantListeningRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const useServerSttRef = useRef(false);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [showTopFade, setShowTopFade] = useState(false);
  const canSend = value.trim().length > 0 && !sending && !loading;

  useEffect(() => {
    const supported = Boolean(getSpeechRecognitionCtor()) || canUseMediaRecorder();
    setVoiceSupported(supported);
    useServerSttRef.current = prefersServerStt() && canUseMediaRecorder();
  }, []);

  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // ignore
      }
      mediaRecorderRef.current = null;
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (sending || loading) {
      wantListeningRef.current = false;
      if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      try {
        if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
      setListening(false);
    }
  }, [sending, loading]);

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

  const releaseMediaStream = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  };

  const appendTranscript = (text: string) => {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    const nextBase = `${baseValueRef.current}${cleaned} `.replace(/\s+/g, " ");
    baseValueRef.current = nextBase.endsWith(" ") ? nextBase : `${nextBase} `;
    onChange(baseValueRef.current.trimStart());
  };

  const requestMicStream = async (): Promise<MediaStream | null> => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError("This browser can’t access the microphone.");
      return null;
    }

    // Always call getUserMedia on the click gesture so the browser can re-prompt
    // when permission is still "ask". Hard "Block" decisions require site-settings reset.
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      let state = "unknown";
      try {
        const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
        state = status.state;
        status.onchange = () => {
          if (status.state === "granted" || status.state === "prompt") setVoiceError("");
        };
      } catch {
        // Permissions API may be unavailable.
      }
      setVoiceError(
        state === "denied"
          ? micBlockedMessage()
          : "Microphone permission was denied. Tap the mic to try again — or allow access from the lock icon in the address bar."
      );
      return null;
    }
  };

  const transcribeBlob = async (blob: Blob) => {
    if (!blob.size) return;
    setTranscribing(true);
    setVoiceError("");
    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch("/api/founder/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          audioBase64,
          format: formatFromMime(blob.type || pickRecorderMimeType()),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Transcription failed");
      }
      appendTranscript(data.text || "");
    } catch (error) {
      setVoiceError(error instanceof Error ? error.message : "Could not transcribe audio. Tap the mic to try again.");
    } finally {
      setTranscribing(false);
    }
  };

  const stopServerRecording = (shouldTranscribe: boolean) => {
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (!recorder) {
      releaseMediaStream();
      setListening(false);
      return;
    }

    const finish = async () => {
      const mime = recorder.mimeType || pickRecorderMimeType() || "audio/webm";
      const blob = new Blob(mediaChunksRef.current, { type: mime });
      mediaChunksRef.current = [];
      releaseMediaStream();
      setListening(false);
      if (shouldTranscribe) await transcribeBlob(blob);
    };

    recorder.onstop = () => {
      void finish();
    };

    try {
      if (recorder.state === "recording" || recorder.state === "paused") recorder.stop();
      else void finish();
    } catch {
      void finish();
    }
  };

  const startServerRecording = async (existingStream?: MediaStream | null) => {
    if (!canUseMediaRecorder()) {
      setVoiceError("Voice typing isn’t supported in this browser. Try Chrome or Safari.");
      wantListeningRef.current = false;
      return;
    }

    const stream = existingStream || (await requestMicStream());
    if (!stream) {
      wantListeningRef.current = false;
      return;
    }

    mediaStreamRef.current = stream;
    mediaChunksRef.current = [];
    const mimeType = pickRecorderMimeType();
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) mediaChunksRef.current.push(event.data);
    };

    recorder.onerror = () => {
      wantListeningRef.current = false;
      setListening(false);
      releaseMediaStream();
      setVoiceError("Could not record audio. Tap the mic to try again.");
    };

    mediaRecorderRef.current = recorder;
    try {
      recorder.start();
      setListening(true);
      setVoiceError("");
    } catch {
      wantListeningRef.current = false;
      releaseMediaStream();
      mediaRecorderRef.current = null;
      setVoiceError("Could not start voice typing. Tap the mic to try again.");
    }
  };

  const stopListening = () => {
    const wasServer = useServerSttRef.current || Boolean(mediaRecorderRef.current);
    wantListeningRef.current = false;
    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (wasServer) {
      stopServerRecording(true);
      return;
    }
    setListening(false);
  };

  const startRecognition = (existingStream?: MediaStream | null) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || useServerSttRef.current) {
      void startServerRecording(existingStream);
      return;
    }

    // Native speech path doesn't need to keep the probe stream open.
    existingStream?.getTracks().forEach((track) => track.stop());

    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let newlyFinal = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript || "";
        if (!transcript) continue;
        if (result.isFinal) newlyFinal += transcript;
        else interim += transcript;
      }

      if (newlyFinal) {
        const nextBase = `${baseValueRef.current}${newlyFinal}`.replace(/\s+/g, " ");
        baseValueRef.current = nextBase.endsWith(" ") ? nextBase : `${nextBase} `;
      }

      const nextValue = `${baseValueRef.current}${interim}`.replace(/\s+/g, " ").trimStart();
      onChange(nextValue);
      setVoiceError("");
    };

    recognition.onerror = (event) => {
      const code = event.error || "";
      if (code === "aborted") return;
      if (code === "no-speech") {
        // Keep dictation armed; Chrome ends the session after silence.
        return;
      }
      if (code === "network" && canUseMediaRecorder() && wantListeningRef.current) {
        // Arc/Brave/etc: constructor exists but Google STT is unreachable.
        useServerSttRef.current = true;
        try {
          recognition.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
        void startServerRecording();
        return;
      }
      const message = voiceErrorMessage(code);
      if (message) setVoiceError(message);
      wantListeningRef.current = false;
      setListening(false);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (!wantListeningRef.current || sending || loading || useServerSttRef.current) {
        if (!useServerSttRef.current) setListening(false);
        return;
      }
      // Chrome often ends continuous sessions after a pause — restart quietly.
      restartTimerRef.current = window.setTimeout(() => {
        restartTimerRef.current = null;
        if (!wantListeningRef.current || useServerSttRef.current) return;
        startRecognition();
      }, 180);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
      setVoiceError("");
    } catch {
      // Already started or browser rejected — retry once shortly.
      restartTimerRef.current = window.setTimeout(() => {
        restartTimerRef.current = null;
        if (!wantListeningRef.current) return;
        try {
          recognition.start();
          setListening(true);
          setVoiceError("");
        } catch {
          if (canUseMediaRecorder()) {
            useServerSttRef.current = true;
            void startServerRecording();
            return;
          }
          wantListeningRef.current = false;
          setListening(false);
          setVoiceError("Could not start voice typing. Tap the mic to try again.");
        }
      }, 220);
    }
  };

  const toggleVoice = async (event?: React.MouseEvent) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (!voiceEnabled || sending || loading || transcribing) return;

    if (listening || wantListeningRef.current) {
      stopListening();
      return;
    }

    if (!getSpeechRecognitionCtor() && !canUseMediaRecorder()) {
      setVoiceSupported(false);
      setVoiceError("Voice typing isn’t supported in this browser. Try Chrome or Safari.");
      return;
    }

    setVoiceError("");
    baseValueRef.current = value.trim() ? `${value.trim()} ` : "";
    // Re-request mic on every start click (prompts again when browser still allows "ask").
    const stream = await requestMicStream();
    if (!stream) return;

    wantListeningRef.current = true;
    if (useServerSttRef.current || !getSpeechRecognitionCtor()) {
      useServerSttRef.current = true;
      await startServerRecording(stream);
      return;
    }

    startRecognition(stream);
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
            onChange={(event) => {
              // If the founder edits while dictating, keep the committed prefix in sync.
              if (!listening) baseValueRef.current = event.target.value.trim() ? `${event.target.value.trim()} ` : "";
              onChange(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && canSend) {
                event.preventDefault();
                stickToBottomRef.current = true;
                if (listening) stopListening();
                onSend();
              }
            }}
            disabled={sending || loading}
            placeholder={transcribing ? "Transcribing…" : listening ? "Listening…" : placeholder}
            aria-label="Chat prompt"
            className="max-h-40 min-h-[20px] w-full resize-none appearance-none border-0 bg-transparent text-[15px] leading-[1.45] text-[var(--bui-ink)] shadow-none outline-none ring-0 placeholder:text-[var(--bui-ink-3)] focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 disabled:opacity-60"
            style={{ border: "none", outline: "none", boxShadow: "none" }}
          />
          <div className="flex items-center justify-between gap-2">
            {voiceEnabled ? (
              <button
                type="button"
                aria-label={listening ? "Stop voice typing" : "Start voice typing"}
                aria-pressed={listening}
                title={
                  !voiceSupported
                    ? "Voice typing isn’t supported in this browser"
                    : transcribing
                      ? "Transcribing…"
                      : listening
                        ? "Stop voice typing"
                        : "Start voice typing"
                }
                disabled={sending || loading || transcribing || !voiceSupported}
                onClick={(event) => void toggleVoice(event)}
                className={`flex size-7 items-center justify-center rounded-[8px] transition ${
                  listening || transcribing
                    ? "bg-[#ec9149]/15 text-[#c56a12]"
                    : "text-[var(--bui-ink-2)] hover:bg-white hover:text-[var(--bui-ink)]"
                } disabled:opacity-60`}
              >
                {listening || transcribing ? (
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
          {voiceError ? <p className="px-0.5 text-[12px] font-medium text-[#b42318]">{voiceError}</p> : null}
          {transcribing && !voiceError ? (
            <p className="px-0.5 text-[12px] font-medium text-[#c56a12]">Transcribing…</p>
          ) : null}
          {listening && !voiceError && !transcribing ? (
            <p className="px-0.5 text-[12px] font-medium text-[#c56a12]">Listening… tap the mic to stop</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default AgentChatPanel;
