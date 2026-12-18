import { useEffect, useSyncExternalStore } from 'react';
import { preparedAssetUrl } from '../scene/runtimeAssets';
import { splashPortrait, splashTitle, startLoading, startupSnapshot, subscribeToStartup } from '../scene/startupAssets';
import '../styles/loading-screen.css';

export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const { status, percent } = useSyncExternalStore(subscribeToStartup, startupSnapshot);
  const failed = status === 'failed';
  const ready = status === 'ready';
  const portrait = preparedAssetUrl(splashPortrait);
  const title = preparedAssetUrl(splashTitle);

  useEffect(() => { void startLoading(); }, []);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(onDone, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 550);
    return () => window.clearTimeout(timer);
  }, [ready, onDone]);

  return (
    <main className="startup-viewport">
      <section className="startup-stage" data-status={status} aria-label="I am real! startup">
        <div className="startup-picture" aria-hidden="true"
          style={portrait ? { '--startup-portrait': `url("${portrait}")` } as React.CSSProperties : undefined} />
        <div className="startup-brand">
          {title ? <img src={title} alt="I AM REAL!" /> : <h1>I AM REAL!</h1>}
          <p>Your claim is under review.</p>
        </div>
        <div className="startup-progress">
          <div className="startup-label">
            <span role="status">{failed ? 'ASSET LOAD FAILED' : ready ? 'READY'
              : status === 'finalizing' ? 'FINALIZING' : 'LOADING ASSETS'}</span>
            <span>{percent}%</span>
          </div>
          <div className="startup-track" role="progressbar" aria-label="Loading game assets"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="startup-fill" style={{ width: `${percent}%` }} />
          </div>
          {failed
            ? <button type="button" onClick={() => { void startLoading(); }}>Retry</button>
            : <p className="startup-fullscreen-hint">Press <kbd>F11</kbd> for fullscreen</p>}
        </div>
      </section>
    </main>
  );
}
