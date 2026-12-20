import { useEffect, useState, useSyncExternalStore } from 'react';
import { type GameStoreAdapter, type SubjectId } from '../contracts';
import { ACTIVE_SUBJECT_IDS } from '../data/cases';
import {
  devJumpToHiddenEnding,
  devJumpToNormalEnding,
  devLoadSubject,
  devResetInquiryBalance,
  devRestartCurrentCase,
} from '../engine/devTools';
import { applyDevStoreTransform } from '../store/gameStore';

const SUBJECT_LABELS: Readonly<Record<SubjectId, string>> = {
  mara: 'Mara Ellis',
  elias: 'Elias Ward',
  walter: 'Walter Finch',
  nora: 'Nora Vale',
  victor: 'Victor Hale',
  daniel: 'Daniel Park',
  adrian: 'Adrian Voss',
  clara: 'Clara Bennett',
  simon: 'Simon Crowe',
  rajiv: 'Rajiv Sharma',
  hayes: 'Arthur Hayes',
};

export default function DevPanel({ store }: { store: GameStoreAdapter }) {
  const [open, setOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('mara');
  const view = useSyncExternalStore(store.subscribe, store.getView);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!open) return null;

  return (
    <aside
      aria-label="Developer testing controls"
      data-dev-panel="true"
      style={{
        position: 'fixed',
        top: '12px',
        left: '12px',
        zIndex: 99999,
        width: '280px',
        padding: '10px',
        background: 'rgba(18, 15, 12, 0.94)',
        border: '1px solid #8b714a',
        color: '#e9d9b5',
        font: '12px/1.4 monospace',
        display: 'grid',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>DEV CONTROLS (F2)</strong>
        <button
          type="button"
          onClick={() => setOpen(false)}
          style={{ background: 'transparent', border: '1px solid #8b714a', color: '#e9d9b5', cursor: 'pointer', padding: '1px 6px' }}
        >
          ×
        </button>
      </div>
      <div style={{ fontSize: '11px', color: '#b7a37e' }}>
        phase: {view.phase} | case: {view.caseIndex + 1}/{view.totalCases} | {view.sessionId}
      </div>
      <label style={{ display: 'grid', gap: '4px' }}>
        <span>Subject</span>
        <select
          aria-label="Select subject"
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value as SubjectId)}
          style={{ background: '#262019', color: '#e9d9b5', border: '1px solid #8b714a', padding: '4px' }}
        >
          {ACTIVE_SUBJECT_IDS.map((id, idx) => (
            <option key={id} value={id}>
              {String(idx + 1).padStart(2, '0')} — {SUBJECT_LABELS[id]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={() => applyDevStoreTransform(store, (eng, cat) => devLoadSubject(eng, selectedSubject, cat))}
        style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
      >
        Load selected subject
      </button>
      <button
        type="button"
        onClick={() => applyDevStoreTransform(store, (eng, cat) => devRestartCurrentCase(eng, cat))}
        style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
      >
        Restart current case
      </button>
      <button
        type="button"
        onClick={() => applyDevStoreTransform(store, (eng) => devResetInquiryBalance(eng))}
        style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
      >
        Reset inquiry balance (5)
      </button>
      <div style={{ borderTop: '1px solid #8b714a55', paddingTop: '6px', display: 'grid', gap: '4px' }}>
        <span style={{ fontSize: '11px', color: '#b7a37e' }}>Ending previews (synthetic data if empty):</span>
        <button
          type="button"
          onClick={() => applyDevStoreTransform(store, (eng, cat) => devJumpToNormalEnding(eng, cat, 'ending_credits'))}
          style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
        >
          Jump: Normal ending (credits)
        </button>
        <button
          type="button"
          onClick={() => applyDevStoreTransform(store, (eng, cat) => devJumpToNormalEnding(eng, cat, 'shift_complete'))}
          style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
        >
          Jump: Normal ending (report)
        </button>
        <button
          type="button"
          onClick={() => applyDevStoreTransform(store, (eng, cat) => devJumpToHiddenEnding(eng, cat, 'hidden_ending_finale'))}
          style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
        >
          Jump: Hidden ending (finale)
        </button>
        <button
          type="button"
          onClick={() => applyDevStoreTransform(store, (eng, cat) => devJumpToHiddenEnding(eng, cat, 'shift_complete'))}
          style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
        >
          Jump: Hidden ending (report)
        </button>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('iar:dev-hayes-slam'))}
          style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
        >
          Toggle: Hayes desk-slam pose
        </button>
        <button
          type="button"
          onClick={() => {
            applyDevStoreTransform(store, (eng, cat) => devLoadSubject(eng, 'mara', cat));
            window.dispatchEvent(new CustomEvent('iar:dev-reset-tutorial'));
          }}
          style={{ background: '#2d251b', color: '#e9d9b5', border: '1px solid #8b714a', padding: '5px', cursor: 'pointer' }}
        >
          Replay onboarding tutorial
        </button>
      </div>
    </aside>
  );
}
