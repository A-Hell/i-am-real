import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type {
  CharacterSpriteState,
  DeskObjectId,
  DoorVisualState,
  PinnedEvidenceView,
  SubjectId,
  Verdict,
} from '../contracts';
import {
  decodeSprite, documentSlot, resolveBlink, resolveCharacter, resolveDeskObject,
  resolveDocumentSeal, resolveDoor, resolveEnvironment, resolveExpressionSources, resolveHayesDeskSlam,
} from '../scene/assets';
import { getDeskPlacement } from '../scene/deskPerspective';
import { masterStyle, placeInMaster, stageStyle, subjectPlacement } from '../scene/geometry';
import { playArrival, travelPivot } from '../scene/arrivalMotion';
import { getHayesDeskSlamContact, getSeatedContact, buildAboveDeskClipPath } from '../scene/seatedContact';
import { registerSprite } from '../scene/spriteRegistration';
import '../styles/interrogation-scene.css';

export type StampPickupOrigin = {
  rect: { left: number; top: number; width: number; height: number };
  pointerClient: { x: number; y: number };
};

export interface InterrogationSceneProps {
  door?: DoorVisualState;
  subject?: { id: SubjectId; pose: CharacterSpriteState; label: string; eyesClosed?: boolean; blink?: boolean; deskSlam?: boolean };
  callPressed?: boolean;
  onCall?: () => void;
  canCall?: boolean;
  onArrivalComplete?: () => void;
  onDepartureComplete?: () => void;
  onSubject?: () => void;
  onHandbook?: () => void;
  onNotebook?: () => void;
  onDocuments?: () => void;
  documentsDisabled?: boolean;
  documentsLocked?: boolean;
  evidencePins?: readonly PinnedEvidenceView[];
  onOpenEvidenceComparison?: () => void;
  canPickUpStamp?: boolean;
  stampLocked?: boolean;
  onBlockedStamp?: () => void;
  heldStamp?: Verdict | null;
  onPickUpStamp?: (verdict: Verdict, origin: StampPickupOrigin) => void;
  onCancelHeldStamp?: () => void;
  overlays?: ReactNode;
}

function LayerImage({ sources, label = '' }: {
  sources: readonly string[];
  label?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const src = sources[attempt];
  return src ? (
    <img className="scene-art" src={src} alt={label} draggable={false}
      onError={() => setAttempt(attempt + 1)} />
  ) : null;
}

function SubjectLayer({ id, pose, label, eyesClosed, blink, deskSlam, contactLayer }:
  NonNullable<InterrogationSceneProps['subject']> & { contactLayer: HTMLDivElement | null }) {
  const [devSlam, setDevSlam] = useState(() =>
    import.meta.env.DEV && typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('pose') === 'desk-slam',
  );
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const onToggle = (ev: Event) => {
      const detail = (ev as CustomEvent<{ active?: boolean }>).detail;
      setDevSlam(prev => (typeof detail?.active === 'boolean' ? detail.active : !prev));
    };
    window.addEventListener('iar:dev-hayes-slam', onToggle);
    return () => window.removeEventListener('iar:dev-hayes-slam', onToggle);
  }, []);
  const showSlam = id === 'hayes' && (deskSlam || (import.meta.env.DEV && devSlam))
    && pose !== 'entrance' && pose !== 'departure';
  const resolved = resolveCharacter(id, pose);
  const slamSrc = showSlam ? resolveHayesDeskSlam() : null;
  const effectivePrimary = slamSrc ?? resolved.primary;
  const effectivePose = slamSrc ? 'neutral' : resolved.pose;
  const [frame, setFrame] = useState(effectivePrimary ? { src: effectivePrimary, pose: effectivePose } : null);
  const { neutral } = resolved;
  useEffect(() => {
    let active = true;
    async function swap() {
      for (const [src, nextPose] of [[effectivePrimary, effectivePose], [neutral, 'neutral']] as const) {
        if (!src) continue;
        try {
          await decodeSprite(src);
          if (active) {
            setFrame(current => (current?.src === src && current?.pose === nextPose ? current : { src, pose: nextPose }));
          }
          return;
        } catch { /* Try the approved neutral fallback. */ }
      }
      if (active) setFrame(null);
    }
    void swap();
    return () => { active = false; };
  }, [effectivePrimary, neutral, effectivePose]);
  if (!frame) return null;
  const isDeskSlam = Boolean(slamSrc && frame.src === slamSrc);
  const base = subjectPlacement(isDeskSlam ? 'desk-slam' : frame.pose, id);
  const { rect, mirror, filter } = isDeskSlam
    ? { rect: base, mirror: false, filter: undefined }
    : registerSprite(id, frame.pose, base);
  const contact = isDeskSlam ? getHayesDeskSlamContact() : getSeatedContact(id, frame.pose);
  const aboveDeskClip = contact?.aboveDesk ? buildAboveDeskClipPath(rect, contact.edgeY, contact.aboveDeskArms) : undefined;
  const style = {
    ...placeInMaster(rect),
    filter,
    transform: mirror ? 'scaleX(-1)' : undefined,
    clipPath: aboveDeskClip,
  };
  const blinkSrc = !isDeskSlam && contact ? resolveBlink(id) : null;
  const blinkActive = Boolean(blinkSrc && (blink || eyesClosed) && frame.pose === 'neutral');
  const blinkRegistration = registerSprite(id, 'blink', base);
  const blinkElement = blinkSrc && contact ? (
    <LayerImageWithEyes
      src={blinkSrc}
      style={{ ...placeInMaster(blinkRegistration.rect), filter: blinkRegistration.filter }}
      eyeMask={contact.eyeMask}
      active={blinkActive}
      fixed={Boolean(eyesClosed)}
    />
  ) : null;

  if (contact?.aboveDesk) {
    const content = (
      <>
        {contact.shadows.map(shadow => (
          <div key={shadow[0]} className="seated-contact-shadow" style={placeInMaster(shadow)} />
        ))}
        <img className="scene-art" src={frame.src} alt={label} draggable={false} style={style} />
        {blinkElement}
      </>
    );
    return contactLayer ? createPortal(content, contactLayer) : content;
  }

  return (
    <>
      <img className="scene-art" src={frame.src} alt={label} draggable={false} style={style} />
      {blinkElement}
      {contact && contactLayer && createPortal(
        <>
          {contact.shadows.map(shadow => (
            <div key={shadow[0]} className="seated-contact-shadow" style={placeInMaster(shadow)} />
          ))}
          <img className="scene-art seated-contact-art" src={frame.src} alt="" draggable={false} style={{
            ...style,
            maskImage: contact.armMask,
            clipPath: `inset(${100 * (contact.edgeY - rect[1]) / rect[3]}% 0 0)`,
          }} />
        </>,
        contactLayer,
      )}
    </>
  );
}

function LayerImageWithEyes({ src, style, eyeMask, active, fixed }: {
  src: string;
  style: ReturnType<typeof placeInMaster>;
  eyeMask: string;
  active: boolean;
  fixed: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    if (!active || fixed) {
      setBlinking(false);
      return;
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBlinking(false);
      return;
    }
    let cancelled = false;
    let holdTimer: number | undefined;
    let waitTimer: number | undefined;
    const schedule = () => {
      const delayMs = 3000 + Math.random() * 3000;
      waitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setBlinking(true);
        holdTimer = window.setTimeout(() => {
          if (cancelled) return;
          setBlinking(false);
          schedule();
        }, 125);
      }, delayMs);
    };
    schedule();
    return () => {
      cancelled = true;
      if (waitTimer !== undefined) window.clearTimeout(waitTimer);
      if (holdTimer !== undefined) window.clearTimeout(holdTimer);
      setBlinking(false);
    };
  }, [active, fixed]);

  const visible = !failed && active && (fixed || blinking);
  return failed ? null : (
    <img
      className="scene-art seated-blink-art"
      src={src}
      alt=""
      draggable={false}
      style={{ ...style, maskImage: eyeMask, WebkitMaskImage: eyeMask }}
      data-blink-fixed={fixed}
      data-blink-visible={visible}
      onError={() => setFailed(true)}
    />
  );
}

const deskObjects: readonly { id: DeskObjectId; label: string }[] = [
  { id: 'handbook-closed', label: 'Officer handbook' },
  { id: 'notebook-closed', label: 'Officer notes' },
  { id: 'pencil', label: '' },
  { id: 'officer-id', label: 'Officer identification plaque' },
  { id: 'stamp-green', label: 'Approve stamp' },
  { id: 'stamp-red', label: 'Terminate stamp' },
];

function DeskProp({ id, label, actionLabel, tooltip, onActivate, onBlockedActivate, enabled = true, blocked = false, hidden = false }: {
  id: DeskObjectId;
  label: string;
  actionLabel?: string;
  tooltip?: string;
  onActivate?: (origin: StampPickupOrigin) => void;
  onBlockedActivate?: () => void;
  enabled?: boolean;
  blocked?: boolean;
  hidden?: boolean;
}) {
  const propRef = useRef<HTMLDivElement>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const placement = getDeskPlacement(id);
  const shear = Math.atan(-(placement.topOffset ?? 0) / placement.rect[3]);
  return (
    <>
      {!hidden && (
        <div className="desk-contact-shadow" aria-hidden="true" style={{
          ...placeInMaster(placement.shadow),
          transform: placement.shadowAngle ? `rotate(${placement.shadowAngle}deg)` : undefined,
        }} />
      )}
      <div
        ref={propRef}
        className="desk-prop"
        data-prop={id}
        data-hidden={hidden}
        data-has-tooltip={Boolean(tooltip) || undefined}
        tabIndex={tooltip && !hidden ? 0 : undefined}
        aria-label={tooltip && !hidden ? `${label}: ${tooltip}` : undefined}
        style={{ ...placeInMaster(placement.rect), transform: `skewX(${shear}rad)` }}
      >
        {!hidden && <LayerImage key={id} sources={resolveDeskObject(id)} label={onActivate || tooltip ? '' : label} />}
        {tooltip && !hidden && (
          <span className="desk-prop-tooltip" role="tooltip">{tooltip}</span>
        )}
        {onActivate && !hidden && (
          <button
            className="scene-call"
            aria-label={actionLabel}
            type="button"
            disabled={!enabled && !blocked}
            aria-disabled={!enabled && blocked ? 'true' : undefined}
            onPointerDown={event => {
              if (event.clientX !== 0 || event.clientY !== 0) {
                lastPointerRef.current = { x: event.clientX, y: event.clientY };
              }
            }}
            onClick={event => {
              if (!enabled && blocked) {
                onBlockedActivate?.();
                return;
              }
              const target = propRef.current ?? event.currentTarget;
              const r = target.getBoundingClientRect();
              const hasPointer = event.clientX !== 0 || event.clientY !== 0;
              const pointerClient = hasPointer
                ? { x: event.clientX, y: event.clientY }
                : event.detail > 0 && lastPointerRef.current
                  ? lastPointerRef.current
                  : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
              lastPointerRef.current = null;
              onActivate({
                rect: { left: r.left, top: r.top, width: r.width, height: r.height },
                pointerClient,
              });
            }}
          />
        )}
      </div>
    </>
  );
}

function DeskEvidenceStack({
  pins,
  onOpen,
}: {
  pins: readonly PinnedEvidenceView[];
  onOpen: () => void;
}) {
  if (pins.length === 0) return null;
  const topPin = pins[pins.length - 1];
  const hasTwo = pins.length >= 2;
  return (
    <button
      type="button"
      className="desk-evidence-stack"
      data-ready={hasTwo}
      style={placeInMaster([586, 764, 336, 130])}
      aria-label={hasTwo ? 'Compare 2 pinned clues' : `Open evidence comparison (${pins.length} of 2 pinned)`}
      onClick={onOpen}
    >
      {hasTwo && <span className="desk-evidence-slip desk-evidence-slip-back" aria-hidden="true" />}
      <span className="desk-evidence-slip desk-evidence-slip-top" aria-hidden="true">
        <span className="desk-evidence-label">{topPin.displayLabel}</span>
        <span className="desk-evidence-excerpt">
          <span className="evidence-highlight" data-pinned="true">{topPin.displayValue}</span>
        </span>
      </span>
      <span className="desk-evidence-badge" aria-hidden="true">{pins.length}</span>
      {hasTwo && <span className="desk-evidence-ready" aria-hidden="true">Compare</span>}
    </button>
  );
}

export function InterrogationScene({
  door = 'closed', subject, callPressed = false, onCall, canCall, onArrivalComplete,
  onDepartureComplete, onSubject, onHandbook, onNotebook, onDocuments, documentsDisabled = false, documentsLocked = false, evidencePins = [],
  onOpenEvidenceComparison, canPickUpStamp = false, stampLocked = false, onBlockedStamp, heldStamp = null, onPickUpStamp, onCancelHeldStamp, overlays,
}: InterrogationSceneProps) {
  const subjectLayer = useRef<HTMLDivElement>(null);
  const openingDoor = useRef<HTMLDivElement>(null);
  const seatTransition = useRef<HTMLDivElement>(null);
  const [contactLayer, setContactLayer] = useState<HTMLDivElement | null>(null);
  const [movingContactLayer, setMovingContactLayer] = useState<HTMLDivElement | null>(null);
  const callId = callPressed ? 'call-pressed' : 'call-idle';
  const onMotionComplete = onArrivalComplete ?? onDepartureComplete;
  const departing = Boolean(onDepartureComplete);
  const subjectId = subject?.id;
  const lastSeat = useRef<InterrogationSceneProps['subject']>(undefined);

  useLayoutEffect(() => {
    if (!subject || !onMotionComplete) lastSeat.current = subject;
  }, [subject, onMotionComplete]);

  useEffect(() => {
    if (!subjectId) return;
    resolveExpressionSources(subjectId).forEach(src => { void decodeSprite(src).catch(() => {}); });
  }, [subjectId]);

  useEffect(() => {
    if (onMotionComplete && movingContactLayer) {
      return playArrival(subjectLayer.current, openingDoor.current, seatTransition.current, movingContactLayer, onMotionComplete, departing);
    }
  }, [onMotionComplete, departing, movingContactLayer]);

  const chair = <div className="scene-layer" data-layer="chair"><LayerImage sources={resolveEnvironment('chair')} /></div>;
  const standIn = departing && lastSeat.current?.id === subjectId ? lastSeat.current : undefined;
  const isAboveDesk = Boolean(subject && !['mara', 'elias'].includes(subject.id));
  const seatLayer = onMotionComplete && subject ? (
    <div className="scene-layer seat-transition" data-seat-departing={departing} ref={seatTransition} aria-hidden="true">
      <SubjectLayer
        id={subject.id}
        pose={standIn?.pose ?? 'neutral'}
        label=""
        contactLayer={isAboveDesk ? null : movingContactLayer}
      />
    </div>
  ) : null;
  const subjectArt = (
    <div className="scene-layer" data-layer="subject" data-pose={subject?.pose} data-arriving={Boolean(onArrivalComplete)}
      data-departing={departing} ref={subjectLayer} style={onMotionComplete ? { transformOrigin: travelPivot } : undefined}>
      {subject && <SubjectLayer key={`${subject.id}/${onMotionComplete ? subject.pose : 'seated'}`}
        {...subject} contactLayer={onMotionComplete ? null : contactLayer} />}
    </div>
  );

  return (
    <div
      className="interrogation-stage"
      style={stageStyle}
      aria-label="Interrogation room"
      role="region"
      onContextMenu={event => {
        if (heldStamp && onCancelHeldStamp) {
          event.preventDefault();
          onCancelHeldStamp();
        }
      }}
    >
      <div className="scene-master" style={masterStyle}>
        <div className="scene-layer" data-layer="room">
          <LayerImage sources={resolveEnvironment('room')} />
          <LayerImage key={onMotionComplete ? 'closed' : door} sources={resolveDoor(onMotionComplete ? 'closed' : door)} />
          {onMotionComplete && (
            <div ref={openingDoor} className="arrival-door">
              <LayerImage sources={resolveDoor('open')} />
            </div>
          )}
        </div>
        {!onMotionComplete && chair}
        {onMotionComplete ? <div className="scene-layer subject-travel-slot">{subjectArt}</div> : subjectArt}
        {onMotionComplete && chair}
        {!isAboveDesk && seatLayer}
        <div className="scene-layer" data-layer="desk"><LayerImage sources={resolveEnvironment('desk')} /></div>
        {isAboveDesk && seatLayer}
        <div className="scene-layer" data-layer="subject-contact" ref={setContactLayer} aria-hidden="true" />
        {onMotionComplete && <div className="scene-layer seat-transition" data-seat-departing={departing}
          ref={setMovingContactLayer} aria-hidden="true" />}
        <div className="scene-layer" data-layer="objects">
          <DeskProp id={callId} label="Call button" actionLabel="Call subject" onActivate={onCall} enabled={Boolean(canCall)} />
          {deskObjects.map(({ id, label }) => {
            if (id === 'handbook-closed') {
              return <DeskProp key={id} id={id} label={label} actionLabel="Open handbook" onActivate={onHandbook} />;
            }
            if (id === 'notebook-closed') {
              return <DeskProp key={id} id={id} label={label} actionLabel="Open notebook" onActivate={onNotebook} />;
            }
            if (id === 'stamp-green') {
              return (
                <DeskProp
                  key={id}
                  id={id}
                  label={label}
                  actionLabel="Pick up Approve stamp"
                  hidden={heldStamp === 'approved'}
                  enabled={canPickUpStamp && heldStamp === null}
                  blocked={stampLocked && heldStamp === null}
                  onBlockedActivate={onBlockedStamp}
                  onActivate={onPickUpStamp ? origin => onPickUpStamp('approved', origin) : undefined}
                />
              );
            }
            if (id === 'stamp-red') {
              return (
                <DeskProp
                  key={id}
                  id={id}
                  label={label}
                  actionLabel="Pick up Terminate stamp"
                  hidden={heldStamp === 'terminated'}
                  enabled={canPickUpStamp && heldStamp === null}
                  blocked={stampLocked && heldStamp === null}
                  onBlockedActivate={onBlockedStamp}
                  onActivate={onPickUpStamp ? origin => onPickUpStamp('terminated', origin) : undefined}
                />
              );
            }
            if (id === 'officer-id') {
              return <DeskProp key={id} id={id} label={label} tooltip="Officer HR-012" />;
            }
            return <DeskProp key={id} id={id} label={label} />;
          })}
          {onSubject && (
            <button type="button" className="subject-hotspot" style={placeInMaster([693, 192, 286, 348])}
              aria-label={`Speak to ${subject?.label ?? 'subject'}`} onClick={onSubject} />
          )}
          {onDocuments && (
            <button type="button" className="document-pile" aria-label="Inspect documents" disabled={documentsDisabled} aria-disabled={documentsLocked ? 'true' : undefined} onClick={onDocuments}
              style={{ left: `${documentSlot[0] * 100}%`, top: `${documentSlot[1] * 100}%`,
                width: `${documentSlot[2] * 100}%`, height: `${documentSlot[3] * 100}%` }}>
              <span className="document-pile-sheet" aria-hidden="true" />
              <span className="document-pile-sheet" aria-hidden="true" />
              <span className="document-pile-sheet document-pile-top" aria-hidden="true">
                <img src={resolveDocumentSeal('hra')} alt="" draggable={false} />
                <span>General Information</span>
              </span>
            </button>
          )}
          {onOpenEvidenceComparison && (
            <DeskEvidenceStack pins={evidencePins} onOpen={onOpenEvidenceComparison} />
          )}
        </div>
      </div>
      <div className="scene-layer" data-layer="interface">{overlays}</div>
    </div>
  );
}
