import { useState } from 'react';
import VoiceInput from './VoiceInput.jsx';

const EXAMPLE_NOTE = 'Kal auto 180 aur chai 40. Aaj lunch ₹220 aur metro ₹35.';

export default function ExpenseInbox({
  apiBase, categories, referenceDate, saveExpense, loadingCategories,
}) {
  const [note, setNote] = useState('');
  const [listening, setListening] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [extracting, setExtracting] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savedCount, setSavedCount] = useState(0);
  const isReviewing = drafts.length > 0;

  async function extractDrafts(event) {
    event.preventDefault();
    if (listening) return;
    setExtracting(true);
    setError('');
    setNotice('');
    setSavedCount(0);

    try {
      const response = await fetch(`${apiBase}/expenses/drafts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: note.trim(), referenceDate }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !Array.isArray(data)) {
        throw new Error(data?.error || 'Could not create drafts. Try again or add expenses manually.');
      }

      setDrafts(data.map((draft, index) => ({
        ...draft,
        id: index,
        amount: draft.amount ?? '',
        categoryId: draft.categoryId ?? '',
        expenseDate: draft.expenseDate ?? '',
      })));

      if (data.length === 0) {
        setNotice('No expenses found. Try including what you paid for and the amounts.');
      }
    } catch (err) {
      setError(err.message || 'Could not create drafts.');
    } finally {
      setExtracting(false);
    }
  }

  function updateDraft(id, field, value) {
    setDrafts((current) => current.map((draft) =>
      draft.id === id ? { ...draft, [field]: value } : draft
    ));
  }

  function removeDraft(id, count) {
    setDrafts((current) => current.filter((draft) => draft.id !== id));
    if (drafts.length === 1 && count > 0) {
      setNote('');
    }
  }

  async function confirmDraft(event, draft) {
    event.preventDefault();
    setSavingId(draft.id);
    setError('');
    try {
      await saveExpense(draft);
      setSavedCount(savedCount + 1);
      removeDraft(draft.id, savedCount + 1);
    } catch (err) {
      setError(err.message || 'Could not save the expense.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="expense-form expense-inbox" aria-labelledby="inbox-heading">
      <h3 id="inbox-heading">AI Expense Inbox</h3>
      <form onSubmit={extractDrafts}>
        <div className="form-field inbox-note">
          <label htmlFor="expense-note">Spending note</label>
          <textarea
            id="expense-note"
            aria-describedby="expense-note-help"
            rows={3}
            maxLength={1500}
            placeholder={EXAMPLE_NOTE}
            value={note}
            readOnly={listening}
            onChange={(event) => setNote(event.target.value)}
            disabled={extracting || isReviewing}
            required
          />
          <VoiceInput value={note} onChange={setNote} limit={1500} disabled={extracting || isReviewing}
            listening={listening} setListening={setListening} />
          <p id="expense-note-help" className="inbox-help">
            Draft up to eight expenses from a note in English, Hindi, or Hinglish. The note,
            date, and category names are sent to Google Gemini. Google may use free-tier submissions to improve its products. Leave out sensitive details.
          </p>
        </div>
        <div className="inbox-actions">
          <button
            type="submit"
            className="add-button"
            disabled={listening || extracting || isReviewing || loadingCategories || !note.trim()}
          >
            {extracting ? 'Creating drafts…' : 'Create expense drafts'}
          </button>
          <button
            type="button"
            className="inbox-secondary"
            disabled={listening || extracting || isReviewing}
            onClick={() => setNote(EXAMPLE_NOTE)}
          >
            Use sample note
          </button>
        </div>
      </form>
      {error && <p className="form-message error" role="alert">{error}</p>}
      <div aria-live="polite">
        {isReviewing && (
          <p className="inbox-help">Review {drafts.length} remaining. Fill in any blank fields before saving.</p>
        )}
        {notice && <p className="inbox-help">{notice}</p>}
        {savedCount > 0 && (
          <p className="form-message success">{savedCount} {savedCount === 1 ? 'expense' : 'expenses'} saved.</p>
        )}
      </div>
      {drafts.map((draft) => (
        <form className="inbox-draft" key={draft.id} onSubmit={(event) => confirmDraft(event, draft)}>
          <fieldset disabled={savingId !== null}>
            <legend>Draft {draft.id + 1}</legend>
            <p className="inbox-source"><q>{draft.source}</q></p>
            <div className="form-grid">
              <label className="form-field">
                Description
                <input
                  value={draft.description}
                  onChange={(event) => updateDraft(draft.id, 'description', event.target.value)}
                  maxLength={255}
                  pattern=".*\S.*"
                  required
                />
              </label>
              <label className="form-field">
                Amount (₹)
                <input
                  type="number"
                  min="0.01"
                  max="99999999.99"
                  step="0.01"
                  value={draft.amount}
                  onChange={(event) => updateDraft(draft.id, 'amount', event.target.value)}
                  required
                />
              </label>
              <label className="form-field">
                Category
                <select
                  value={draft.categoryId}
                  onChange={(event) => updateDraft(draft.id, 'categoryId', event.target.value)}
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Date
                <input
                  type="date"
                  value={draft.expenseDate}
                  max={referenceDate}
                  onChange={(event) => updateDraft(draft.id, 'expenseDate', event.target.value)}
                  required
                />
              </label>
            </div>
            <div className="inbox-actions">
              <button className="add-button" type="submit">
                {savingId === draft.id ? 'Saving…' : 'Save expense'}
              </button>
              <button className="inbox-secondary" type="button" onClick={() => removeDraft(draft.id, savedCount)}>
                Discard
              </button>
            </div>
          </fieldset>
        </form>
      ))}
    </section>
  );
}
