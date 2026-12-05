import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Mic, Loader2, X, Check, Square, RotateCcw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { VOICE_INPUT_MAX_CHARS, VOICE_MAX_CAPTURE_BYTES, VOICE_MAX_CAPTURE_SECONDS, VOICE_MAX_TRANSCRIPT_CHARS } from '../lib/voiceLimits';

type Phase = 'idle' | 'permission' | 'recording' | 'processing' | 'review' | 'error';
const PERMISSION_HINT_MS = 8000;
const METER_BARS = [0.55, 0.85, 1, 0.8, 0.5];

/**
 * Voice input (VOICE-01/02). One control, used in Buddy, hero, home, header search, shop and gift finder.
 * 5 Dec 2026 UX pass: recording shows a stop square + live level bars (not a crossed-out mic, which read
 * as "broken"); the trigger always does the obvious thing (start / stop / close, never a dead or restarting
 * button); a tap outside or Escape closes the panel, except while recording, where only Stop, Done or ✕
 * act, so a stray tap never throws words away; a slow microphone prompt gets a hint. VOICE-02 guarantees
 * (45 s cap, editable transcript before use, immediate cleanup, account-change cancel) are unchanged.
 */
export default function VoiceInputButton({ onTranscript, disabled = false, placement = 'below' }: { onTranscript: (text: string) => void; disabled?: boolean; placement?: 'above' | 'below' }) {
  const { t, isRtl } = useLanguage();
  const { currentUser } = useAuth();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLSpanElement>(null);
  const [supported, setSupported] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState(VOICE_MAX_CAPTURE_SECONDS);
  const [truncated, setTruncated] = useState(false);
  const [slowPermission, setSlowPermission] = useState(false);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const request = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const countdown = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const deadline = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const meter = useRef<{ context: AudioContext; frame: number } | null>(null);
  const generation = useRef(0);
  const busy = useRef(false);

  const stopMeter = useCallback(() => {
    const current = meter.current;
    meter.current = null;
    if (!current) return;
    cancelAnimationFrame(current.frame);
    current.context.close().catch(() => {});
    meterRef.current?.style.setProperty('--voice-level', '0');
  }, []);
  // Live input level so people can see they are being heard. Purely visual: any failure is ignored.
  const startMeter = useCallback((media: MediaStream) => {
    stopMeter();
    try {
      const context = new AudioContext();
      // iOS Safari can create it suspended outside the tap's activation window.
      if (context.state === 'suspended') context.resume().catch(() => {});
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(media).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const tick = () => {
        if (!meter.current) return;
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const value of samples) { const centred = (value - 128) / 128; sum += centred * centred; }
        const level = Math.min(1, Math.sqrt(sum / samples.length) * 4.5);
        meterRef.current?.style.setProperty('--voice-level', level.toFixed(3));
        meter.current.frame = requestAnimationFrame(tick);
      };
      meter.current = { context, frame: requestAnimationFrame(tick) };
    } catch { meter.current = null; }
  }, [stopMeter]);

  const release = useCallback(() => {
    clearTimeout(timer.current); clearInterval(countdown.current); clearTimeout(deadline.current);
    stopMeter();
    request.current?.abort(); request.current = null;
    try { if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop(); }
    catch { /* A device may end concurrently; tracks still have to be released. */ }
    recorder.current = null;
    stream.current?.getTracks().forEach(track => track.stop()); stream.current = null;
  }, [stopMeter]);
  const invalidate = useCallback(() => { generation.current++; busy.current = false; release(); }, [release]);
  const cancel = useCallback((refocus = true) => {
    invalidate(); setDraft(''); setSlowPermission(false); setPhase('idle');
    if (refocus) trigger.current?.focus();
  }, [invalidate]);

  useEffect(() => {
    setSupported(Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext && window.OfflineAudioContext));
    return invalidate;
  }, [invalidate]);
  useEffect(() => { if (disabled) { generation.current++; busy.current = false; release(); setPhase('idle'); } }, [disabled, release]);
  // A change of account must cancel any private in-flight result.
  useEffect(() => { generation.current++; busy.current = false; release(); setPhase('idle'); }, [currentUser?.uid, release]);

  useEffect(() => {
    const stop = () => { generation.current++; busy.current = false; release(); setPhase('idle'); setDraft(''); };
    const hide = () => { if (document.hidden) stop(); };
    window.addEventListener('allbarka:voice-start', stop);
    window.addEventListener('allbarka:voice-cancel', stop);
    document.addEventListener('visibilitychange', hide);
    return () => { window.removeEventListener('allbarka:voice-start', stop); window.removeEventListener('allbarka:voice-cancel', stop); document.removeEventListener('visibilitychange', hide); };
  }, [release]);

  // A tap anywhere outside closes the panel, except while recording (Stop, Done and ✕ stay explicit there).
  useEffect(() => {
    if (phase === 'idle' || phase === 'recording') return;
    const outside = (event: PointerEvent) => {
      const node = root.current;
      if (node && event.target instanceof Node && node.contains(event.target)) return;
      cancel(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [phase, cancel]);

  // If the browser's microphone prompt is ignored, getUserMedia can wait forever: say what to do.
  useEffect(() => {
    if (phase !== 'permission') { setSlowPermission(false); return; }
    const hint = setTimeout(() => setSlowPermission(true), PERMISSION_HINT_MS);
    return () => clearTimeout(hint);
  }, [phase]);

  // The same control sits at different positions in Buddy/hero/shop and RTL.
  // Keep its anchored panel readable even near a narrow viewport edge or at enlarged text.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const align = () => {
      panel.style.left = ''; panel.style.right = '';
      const rect = panel.getBoundingClientRect();
      const left = Math.min(Math.max(rect.left, 16), Math.max(16, window.innerWidth - 16 - rect.width));
      if (left !== rect.left) {
        // Move the layout box itself; a transform can retain its old scroll overflow.
        panel.style.left = `${panel.offsetLeft + left - rect.left}px`;
        panel.style.right = 'auto';
      }
    };
    align();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(align);
    observer?.observe(panel);
    // The document's inherited direction can move the toolbar after this
    // component commits, even if the panel itself keeps the same dimensions.
    const directionObserver = new MutationObserver(align);
    directionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    window.addEventListener('resize', align);
    window.addEventListener('scroll', align, true);
    return () => {
      observer?.disconnect();
      directionObserver.disconnect();
      window.removeEventListener('resize', align);
      window.removeEventListener('scroll', align, true);
    };
  }, [phase, isRtl, placement]);

  const start = async () => {
    if (disabled || busy.current) return;
    window.dispatchEvent(new Event('allbarka:voice-start'));
    const version = ++generation.current;
    busy.current = true; setError(''); setDraft(''); setTruncated(false); setRemaining(VOICE_MAX_CAPTURE_SECONDS); setPhase('permission');
    window.speechSynthesis?.cancel();
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (version !== generation.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media;
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(type => MediaRecorder.isTypeSupported(type));
      const capture = new MediaRecorder(media, mime ? { mimeType: mime } : undefined);
      recorder.current = capture;
      const chunks: Blob[] = []; let bytes = 0;
      capture.ondataavailable = event => {
        if (version !== generation.current || !event.data.size) return;
        bytes += event.data.size;
        if (bytes > VOICE_MAX_CAPTURE_BYTES) { fail('VOICE_AUDIO_TOO_LARGE'); return; }
        chunks.push(event.data);
      };
      const fail = (code: string) => {
        if (version !== generation.current) return;
        generation.current++; busy.current = false; release(); setError(code); setPhase('error');
      };
      capture.onerror = () => fail('VOICE_MIC_UNAVAILABLE');
      capture.onstop = async () => {
        if (version !== generation.current) return;
        clearTimeout(timer.current); clearInterval(countdown.current); stopMeter();
        media.getTracks().forEach(track => track.stop()); stream.current = null; recorder.current = null;
        setPhase('processing');
        const controller = new AbortController(); request.current = controller;
        // Preparation/token work has its own budget; upload gets a fresh deadline.
        deadline.current = setTimeout(() => fail('VOICE_TIMEOUT'), 15000);
        try {
          const { prepareVoiceAudio, transcribeVoiceInput } = await import('../services/voiceInput');
          const prepared = await prepareVoiceAudio(new Blob(chunks, { type: capture.mimeType }), controller.signal);
          const token = await currentUser?.getIdToken();
          if (version !== generation.current || controller.signal.aborted) return;
          clearTimeout(deadline.current);
          deadline.current = setTimeout(() => fail('VOICE_TIMEOUT'), 25000);
          setTruncated(prepared.truncated);
          const text = await transcribeVoiceInput(prepared.audio, controller.signal, token);
          if (version !== generation.current || controller.signal.aborted) return;
          clearTimeout(deadline.current); request.current = null; busy.current = false;
          setDraft(text); setPhase('review');
        } catch (error) { fail(error instanceof Error ? error.message : 'VOICE_PROVIDER_UNAVAILABLE'); }
      };
      capture.start(250); setPhase('recording');
      startMeter(media);
      const startedAt = performance.now();
      countdown.current = setInterval(() => setRemaining(Math.max(0, VOICE_MAX_CAPTURE_SECONDS - Math.floor((performance.now() - startedAt) / 1000))), 250);
      timer.current = setTimeout(() => {
        clearInterval(countdown.current); setRemaining(0);
        if (capture.state === 'recording') capture.stop();
        media.getTracks().forEach(track => track.stop());
      }, VOICE_MAX_CAPTURE_SECONDS * 1000);
    } catch (error) {
      if (version !== generation.current) return;
      generation.current++; busy.current = false; release();
      setError(error instanceof DOMException && error.name === 'NotAllowedError' ? 'VOICE_MIC_DENIED' : 'VOICE_MIC_UNAVAILABLE'); setPhase('error');
    }
  };
  const stopRecording = () => { try { recorder.current?.stop(); } catch { /* already stopping */ } };
  if (!supported) return null;
  const open = phase !== 'idle';
  // The trigger always does the obvious thing: start, stop, or close what is open (never a dead button).
  const label = phase === 'recording' ? t('voice.stop') : phase === 'review' ? t('voice.cancel') : phase === 'idle' ? t('voice.start') : t('voice.close');
  const errors = ['VOICE_INVALID_AUDIO', 'VOICE_AUDIO_TOO_LARGE', 'VOICE_AUDIO_TOO_LONG', 'VOICE_NO_SPEECH', 'VOICE_QUOTA_EXCEEDED', 'VOICE_TIMEOUT', 'VOICE_MIC_DENIED', 'VOICE_MIC_UNAVAILABLE'];
  const errorKey = errors.includes(error) ? error : 'VOICE_PROVIDER_UNAVAILABLE';
  const canRetry = phase === 'error' && errorKey !== 'VOICE_MIC_DENIED';
  return <div ref={root} data-voice-control data-voice-phase={phase} className="relative shrink-0" dir={isRtl ? 'rtl' : 'ltr'}
    onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); cancel(); } }}>
    <button ref={trigger} type="button" aria-label={label} title={label} aria-pressed={phase === 'recording'} aria-expanded={open} aria-controls={id}
      disabled={disabled}
      onClick={() => { if (phase === 'recording') stopRecording(); else if (phase === 'idle') void start(); else cancel(); }}
      className={`voice-trigger focus-ring relative flex h-11 w-11 items-center justify-center rounded-full border text-[var(--color-accent-text)] transition-colors disabled:opacity-50 ${phase === 'recording' ? 'is-recording border-[#C7982F] bg-[#042821] text-[#F3DEA6] dark:bg-[#C7982F] dark:text-[#121615]' : 'border-[var(--color-border)] bg-[var(--color-surface)]'}`}>
      {phase === 'recording' && <span aria-hidden="true" className="voice-trigger-pulse pointer-events-none absolute inset-0 rounded-full" />}
      {phase === 'permission' || phase === 'processing' ? <Loader2 size={18} className="motion-safe:animate-spin" />
        : phase === 'recording' ? <Square size={14} fill="currentColor" strokeWidth={0} />
        : phase === 'review' || phase === 'error' ? <X size={18} />
        : <Mic size={18} />}
    </button>
    {open && <div ref={panelRef} id={id} role="region" aria-label={t('voice.panel')}
      className={`absolute ${placement === 'above' ? 'bottom-full mb-2' : 'top-full mt-2'} end-0 z-50 w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-start text-sm text-[var(--color-text-primary)] shadow-xl`}>
      <div className="flex items-center justify-between gap-2"><span role={phase === 'error' ? 'alert' : 'status'}>{phase === 'error' ? t(`voice.${errorKey}`) : t(`voice.${phase}`)}</span>
        <button type="button" aria-label={t('voice.cancel')} onClick={() => cancel()} className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><X size={17} /></button></div>
      {phase === 'permission' && slowPermission && <p role="status" className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">{t('voice.permissionHint')}</p>}
      {phase === 'recording' && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span ref={meterRef} role="img" aria-label={t('voice.level')} className="voice-meter flex h-7 items-center gap-[3px]" dir="ltr">
          {METER_BARS.map((weight, index) => <span key={index} className="voice-meter-bar w-[3px] rounded-full bg-[#C7982F]" style={{ ['--k' as string]: String(weight) }} />)}
        </span>
        <span role="timer" aria-live="off" aria-label={t('voice.remaining')} className="font-mono tabular-nums" dir="ltr">0:{String(remaining).padStart(2, '0')}</span>
        <button type="button" onClick={stopRecording} className="focus-ring ms-auto inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-[#042821] px-4 text-start text-sm font-semibold text-[#FDFBF7] dark:bg-[#C7982F] dark:text-[#121615]"><Check size={16} className="shrink-0" /><span className="min-w-0 break-words">{t('voice.done')}</span></button>
      </div>}
      {phase === 'permission' || phase === 'recording' ? <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">{t('voice.notice')}</p> : null}
      {phase === 'review' && <><label className="mt-2 block text-xs" htmlFor={`${id}-text`}>{t('voice.edit')}</label>
        {truncated && <p role="status" className="mt-2 text-xs">{t('voice.truncated')}</p>}
        <textarea id={`${id}-text`} dir="auto" value={draft} maxLength={VOICE_MAX_TRANSCRIPT_CHARS} aria-describedby={draft.trim().length > VOICE_INPUT_MAX_CHARS ? `${id}-length` : undefined} onChange={event => setDraft(event.target.value)} className="mt-1 min-h-20 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-base)] p-2 text-base" />
        {draft.trim().length > VOICE_INPUT_MAX_CHARS && <p id={`${id}-length`} role="status" className="mt-1 text-xs">{t('voice.shorten')}</p>}
        <button type="button" disabled={!draft.trim() || draft.trim().length > VOICE_INPUT_MAX_CHARS} onClick={() => { if (!draft.trim() || draft.trim().length > VOICE_INPUT_MAX_CHARS) return; onTranscript(draft.trim()); cancel(); }} className="focus-ring mt-2 flex min-h-11 items-center gap-2 rounded-lg bg-[#1e3a2b] px-4 text-[#fff8e9] disabled:opacity-50"><Check size={16} />{t('voice.use')}</button></>}
      {phase === 'error' && <><p className="mt-1 text-xs">{t('voice.typing')}</p>
        {canRetry && <button type="button" onClick={() => void start()} className="focus-ring mt-2 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-[var(--color-border)] px-4 text-start text-sm font-medium"><RotateCcw size={15} className="shrink-0" /><span className="min-w-0 break-words">{t('voice.retry')}</span></button>}</>}
    </div>}
  </div>;
}
