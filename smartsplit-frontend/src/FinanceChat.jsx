import { useEffect, useRef, useState } from 'react';
import './FinanceChat.css';
import VoiceInput from './VoiceInput.jsx';

const shortcuts = [
  "Show this month's spending",
  'How much budget is left?',
  'Compare this month with last month',
];

export default function FinanceChat({ apiBase }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [reading, setReading] = useState(null);
  const [speechError, setSpeechError] = useState('');
  const speech = useRef(null);
  const log = useRef(null);
  const topic = useRef(null);

  useEffect(() => () => {
    if (speech.current) {
      speech.current = null;
      window.speechSynthesis.cancel();
    }
  }, []);

  function stopReading() {
    if (speech.current) {
      speech.current = null;
      window.speechSynthesis.cancel();
    }
    setReading(null);
    setSpeechError('');
  }

  function readAnswer(item, index) {
    stopReading();
    if (reading === index) return;
    const text = [item.message, ...(item.lines || []).map(line => line.label + ': ' + line.amount)]
      .join('. ').replace(/₹([\d,]+(?:\.\d+)?)/g, (_, number) => number.replaceAll(',', '') + ' rupees');
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('en'));
    const voice = voices.find(v => v.localService && v.lang === 'en-IN') || voices.find(v => v.localService);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'en-IN';
    speech.current = utterance;
    setReading(index);
    utterance.onend = () => {
      if (speech.current === utterance) { speech.current = null; setReading(null); }
    };
    utterance.onerror = () => {
      if (speech.current !== utterance) return;
      speech.current = null;
      setReading(null);
      setSpeechError('Playback failed. Check that your device has an English voice enabled.');
    };
    window.speechSynthesis.speak(utterance);
  }

  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [messages, busy]);

  async function ask(text) {
    const question = text.trim();
    if (busy || listening || !question) return;
    setBusy(true);
    setDraft('');
    setMessages(list => [...list, { question }]);
    try {
      const response = await fetch(`${apiBase}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question, previous: topic.current }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.answer) {
        throw new Error(data?.error || 'Unable to get an answer. Please try again.');
      }
      topic.current = data.topic;
      setMessages(list => [...list, data.answer]);
    } catch (error) {
      const message = error instanceof TypeError ? 'Cannot reach SmartSplit. Check that Spring Boot is running.' : error.message;
      setMessages(list => [...list, { message, error: true }]);
      setDraft(question);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel finance-chat">
      <div className="chat-head">
        <h2>✦ Financial assistant</h2>
        <button type="button" disabled={busy || listening || !messages.length} onClick={() => {
          stopReading();
          topic.current = null;
          setMessages([]);
          setDraft('');
        }}>Clear chat</button>
      </div>
      <div ref={log} role="log" aria-label="Conversation" className="chat-log">
        {!messages.length && <div className="chat-intro">
          <h3>Where did your money go?</h3>
          <p>Ask in English, Hindi or Hinglish. Try “Maine pichle mahine food pe kitna kharch kiya?”</p>
        </div>}
        {messages.map((item, i) => (
          <div key={i} className={item.question ? 'chat-question' : 'chat-answer'}>
            <p role={item.error ? 'alert' : undefined}>{item.question || item.message}</p>
            {!!item.lines?.length && <dl>{item.lines.map(line => (
              <div key={line.label}><dt>{line.label}</dt><dd>{line.amount}</dd></div>
            ))}</dl>}
            {!item.question && !item.error && window.speechSynthesis && (
              <button className="read-answer" type="button" disabled={listening}
                onClick={() => readAnswer(item, i)}>
                {reading === i ? 'Stop reading' : 'Read aloud'}
              </button>
            )}
          </div>
        ))}
        {busy && <p role="status">Checking your records…</p>}
      </div>
      <div className="chat-options">
        {shortcuts.map(q => <button type="button" key={q} disabled={busy || listening} onClick={() => ask(q)}>{q}</button>)}
      </div>
      <form onSubmit={event => { event.preventDefault(); ask(draft); }}>
        <input aria-label="Ask about your finances" maxLength={500} value={draft} readOnly={busy || listening}
          onChange={event => setDraft(event.target.value)} placeholder="Ask about a month or category…" />
        <button disabled={busy || listening || !draft.trim()}>Send ↑</button>
      </form>
      {speechError && <p role="alert">{speechError}</p>}
      <VoiceInput value={draft} onChange={setDraft} limit={500} disabled={busy}
        listening={listening} setListening={active => {
          if (active) stopReading();
          setListening(active);
        }} />
      <small>Shortcuts run locally. Custom questions, category names and the previous topic go to Gemini.
        Avoid sensitive details. Google may use free-tier prompts to improve its products.
        Chat clears when you leave this page.</small>
    </section>
  );
}
