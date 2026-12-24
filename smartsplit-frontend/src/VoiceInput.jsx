import { useEffect, useRef, useState } from 'react';
import './Voice.css';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const errors = {
  'not-allowed': 'Allow microphone access in your browser’s site settings, then try again.',
  'service-not-allowed': 'Speech recognition is blocked in this browser. Try Chrome or type instead.',
  'audio-capture': 'Check that your microphone is connected and enabled.',
  'no-speech': 'No speech detected. Try again closer to the microphone.',
  network: 'Speech recognition could not connect. Check your internet connection or type instead.',
  'language-not-supported': 'This language is unavailable in your browser. Select another language or type instead.',
};

function preferredLanguage() {
  try { return localStorage.getItem('smartSplitVoice') === 'hi-IN' ? 'hi-IN' : 'en-IN'; }
  catch { return 'en-IN'; }
}

function transcript(results, choice = 0) {
  return results.map(result => (result[choice] || result[0]).transcript.trim())
    .join(' ').trim().replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 2406));
}

export default function VoiceInput({ value, onChange, limit, disabled, listening, setListening }) {
  const session = useRef(null);
  const [lang, setLang] = useState(preferredLanguage);
  const [status, setStatus] = useState('');
  const [review, setReview] = useState(null);

  useEffect(() => () => {
    const active = session.current;
    session.current = null;
    if (active) {
      clearTimeout(active.timer);
      active.mic.abort();
    }
  }, []);

  function start() {
    if (session.current) return;
    setReview(null);
    const mic = new Recognition();
    const active = { mic, results: [] };
    session.current = active;
    setListening(true);
    setStatus('Starting microphone…');
    mic.lang = lang;
    mic.continuous = false;
    mic.interimResults = true;
    mic.maxAlternatives = 3;

    function finish(error) {
      if (session.current !== active) return;
      session.current = null;
      clearTimeout(active.timer);
      setListening(false);
      if (error) {
        setStatus(error);
        return;
      }
      const final = active.results.filter(result => result.isFinal);
      const results = final.length === active.results.length ? final : active.results;
      const heard = transcript(results);
      if (!heard) {
        setStatus(errors['no-speech']);
        return;
      }
      const prefix = value.trimEnd() ? value.trimEnd() + ' ' : '';
      const options = [...new Set([0, 1, 2].map(i => transcript(results, i)))]
        .filter(text => text && prefix.length + text.length <= limit);
      if (!options.length || prefix.length + heard.length > limit) {
        setStatus('That exceeds the character limit. Shorten the text and try again.');
        return;
      }
      const uncertain = results.some(r => !r.isFinal || (r[0].confidence > 0 && r[0].confidence < 0.8));
      setReview({ prefix, options, selected: heard, original: value, uncertain });
      onChange(prefix + heard);
      setStatus('');
    }

    mic.onstart = () => {
      if (session.current === active) setStatus('Listening… Speak now.');
    };
    mic.onresult = event => {
      if (session.current !== active) return;
      active.results = Array.from(event.results);
      setStatus(transcript(active.results) || 'Listening…');
    };
    mic.onerror = event => finish(errors[event.error] || 'Listening stopped. Try again or type instead.');
    mic.onend = () => finish();
    active.cancel = () => {
      finish('Dictation cancelled.');
      mic.abort();
    };
    active.timer = setTimeout(() => {
      finish('Listening timed out. Please try a shorter phrase.');
      mic.abort();
    }, 45000);
    try { mic.start(); }
    catch { finish('Could not start the microphone. Check permissions and try again.'); }
  }

  if (!Recognition || !window.isSecureContext) {
    return <small>Voice input needs a supported browser on HTTPS or localhost. You can still type.</small>;
  }

  return (
    <div className="voice">
      <div className="voice-controls">
        <button type="button" className="mic" aria-pressed={listening} disabled={disabled}
          onClick={() => listening ? session.current?.mic.stop() : start()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="9" y="2" width="6" height="13" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" />
          </svg>
          {listening ? 'Stop' : 'Dictate'}
        </button>
        {listening
          ? <button type="button" onClick={() => session.current?.cancel()}>Cancel</button>
          : <select aria-label="Voice input language" value={lang} disabled={disabled}
              onChange={event => {
                setLang(event.target.value);
                setStatus('');
                try { localStorage.setItem('smartSplitVoice', event.target.value); } catch { /* Session only */ }
              }}>
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">हिन्दी (भारत)</option>
            </select>}
      </div>
      <div role="status" className="voice-status">
        {status || (review && value === review.prefix + review.selected && !disabled
          ? <div>
              {review.uncertain ? 'Uncertain transcript. Check the wording and amounts.' : 'Review the wording and amounts before submitting.'}
              <div className="voice-controls">
                {review.options.filter(text => text !== review.selected).map(text =>
                  <button key={text} type="button" onClick={() => {
                    setReview({ ...review, selected: text });
                    onChange(review.prefix + text);
                  }}>{text}</button>)}
                <button type="button" onClick={() => { onChange(review.original); setReview(null); }}>Undo dictation</button>
              </div>
            </div>
          : 'Your browser may send audio to its speech service. Dictation only fills the text field.')}
      </div>
    </div>
  );
}
