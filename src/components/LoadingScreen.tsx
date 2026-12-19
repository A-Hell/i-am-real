import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { unlockAudio } from '../scene/audio';
import { preparedAssetUrl } from '../scene/runtimeAssets';
import { splashPortrait, splashTitle, startLoading, startupSnapshot, subscribeToStartup } from '../scene/startupAssets';
import '../styles/loading-screen.css';

export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const { status, percent } = useSyncExternalStore(subscribeToStartup, startupSnapshot);
  const [leaving, setLeaving] = useState(false);
  const failed = status === 'failed';
  const ready = status === 'ready';
  const portrait = preparedAssetUrl(splashPortrait);
  const title = preparedAssetUrl(splashTitle);

  useEffect(() => { void startLoading(); }, []);

  const start = useCallback(() => {
    if (!ready || leaving) return;
    unlockAudio();
    setLeaving(true);
  }, [ready, leaving]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onDone, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 550);
    return () => window.clearTimeout(timer);
  }, [leaving, onDone]);

  useEffect(() => {
    if (!ready || leaving) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ready, leaving, start]);

  return (
    <main className="startup-viewport">
      <section className="startup-stage" data-status={status} data-leaving={leaving || undefined} aria-label="I am real! startup">
        <div className="startup-picture" aria-hidden="true"
          style={portrait ? { '--startup-portrait': `url("${portrait}")` } as React.CSSProperties : undefined} />
        <div className="startup-brand">
          {title ? <img src={title} alt="I AM REAL!" /> : <h1>I AM REAL!</h1>}
          <p>Your claim is under review.</p>
        </div>
        <div className="startup-progress">
          {ready ? (
            <button type="button" className="startup-play" onClick={start} disabled={leaving}>
              Press to Play
            </button>
          ) : (
            <>
              <div className="startup-label">
                <span role="status">{failed ? 'ASSET LOAD FAILED'
                  : status === 'finalizing' ? 'FINALIZING' : 'LOADING ASSETS'}</span>
                <span>{percent}%</span>
              </div>
              <div className="startup-track" role="progressbar" aria-label="Loading game assets"
                aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                <div className="startup-fill" style={{ width: `${percent}%` }} />
              </div>
            </>
          )}
          {failed
            ? <button type="button" className="startup-retry" onClick={() => { void startLoading(); }}>Retry</button>
            : <p className="startup-fullscreen-hint">Press <kbd>F11</kbd> for fullscreen</p>}
        </div>
      </section>
    </main>
  );
}
