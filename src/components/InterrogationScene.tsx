import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  documentSlot, resolveBlink, resolveCharacter, resolveDeskObject,
  resolveDocumentSeal, resolveDoor, resolveEnvironment, resolveExpressionSources,
} from '../scene/assets';
import { getDeskPlacement } from '../scene/deskPerspective';
import { masterStyle, placeInMaster, stageStyle, subjectPlacement } from '../scene/geometry';
import { playArrival } from '../scene/arrivalMotion';
import { getSeatedContact } from '../scene/seatedContact';
import '../styles/interrogation-scene.css';

export type StampPickupOrigin = {
  rect: { left: number; top: number; width: number; height: number };
  pointerClient: { x: number; y: number };
};

export interface InterrogationSceneProps {
  door?: DoorVisualState;
  subject?: { id: SubjectId; pose: CharacterSpriteState; label: string; eyesClosed?: boolean; blink?: boolean };
  callPressed?: boolean;
  onCall?: () => void;
  canCall?: boolean;
  onArrivalComplete?: () => void;
  onDepartureComplete?: () => void;
  onSubject?: () => void;
  onNotebook?: () => void;
  onDocuments?: () => void;
  evidencePins?: readonly PinnedEvidenceView[];
  onOpenEvidenceComparison?: () => void;
  canPickUpStamp?: boolean;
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

function SubjectLayer({ id, pose, label, eyesClosed, blink, contactLayer }:
  NonNullable<InterrogationSceneProps['subject']> & { contactLayer: HTMLDivElement | null }) {
  const resolved = resolveCharacter(id, pose);
  const [attempt, setAttempt] = useState(0);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const primary = resolved.primary ? [{ src: resolved.primary, pose: resolved.pose }] : [];
  const fallback = resolved.neutral && resolved.neutral !== resolved.primary
    ? [{ src: resolved.neutral, pose: 'neutral' as const }]
    : [];
  const frame = [...primary, ...fallback][attempt];
  if (!frame) return null;
  const rect = subjectPlacement(frame.pose);
  const style = placeInMaster(rect);
  const contact = getSeatedContact(id, frame.pose);
  const blinkSrc = contact && (blink || eyesClosed) && frame.pose === 'neutral' ? resolveBlink(id) : null;

  return (
    <>
      <img key={frame.src} className="scene-art" src={frame.src} alt={label} draggable={false}
        style={style} onLoad={() => setLoadedSrc(frame.src)} onError={() => setAttempt(attempt + 1)} />
      {blinkSrc && loadedSrc === frame.src && contact && (
        <LayerImageWithEyes src={blinkSrc} style={style} eyeMask={contact.eyeMask} fixed={Boolean(eyesClosed)} />
      )}
      {contact && contactLayer && loadedSrc === frame.src && createPortal(
        <>
          {contact.shadows.map(shadow => (
            <div key={shadow[0]} className="seated-contact-shadow" style={placeInMaster(shadow)} />
          ))}
          <img className="scene-art seated-contact-art" src={frame.src} alt="" draggable={false} style={{
            ...style,
            clipPath: `inset(${100 * (contact.edgeY - rect[1]) / rect[3]}% 0 0)`,
          }} />
        </>,
        contactLayer,
      )}
    </>
  );
}

function LayerImageWithEyes({ src, style, eyeMask, fixed }: {
  src: string;
  style: ReturnType<typeof placeInMaster>;
  eyeMask: string;
  fixed: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return failed ? null : (
    <img
      className="scene-art seated-blink-art"
      src={src}
      alt=""
      draggable={false}
      style={{ ...style, maskImage: eyeMask, WebkitMaskImage: eyeMask }}
      data-blink-fixed={fixed}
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

function DeskProp({ id, label, actionLabel, onActivate, enabled = true, hidden = false }: {
  id: DeskObjectId;
  label: string;
  actionLabel?: string;
  onActivate?: (origin: StampPickupOrigin) => void;
  enabled?: boolean;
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
        data-hidden={hidden}
        style={{ ...placeInMaster(placement.rect), transform: `skewX(${shear}rad)` }}
      >
        {!hidden && <LayerImage key={id} sources={resolveDeskObject(id)} label={onActivate ? '' : label} />}
        {onActivate && !hidden && (
          <button
            className="scene-call"
            aria-label={actionLabel}
            type="button"
            disabled={!enabled}
            onPointerDown={event => {
              if (event.clientX !== 0 || event.clientY !== 0) {
                lastPointerRef.current = { x: event.clientX, y: event.clientY };
              }
            }}
            onClick={event => {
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
      style={placeInMaster([586, 764, 336, 130])}
      aria-label={`Open evidence comparison (${pins.length} of 2 pinned)`}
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
    </button>
  );
}

export function InterrogationScene({
  door = 'closed', subject, callPressed = false, onCall, canCall, onArrivalComplete,
  onDepartureComplete, onSubject, onNotebook, onDocuments, evidencePins = [],
  onOpenEvidenceComparison, canPickUpStamp = false, heldStamp = null, onPickUpStamp, onCancelHeldStamp, overlays,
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

  useEffect(() => {
    if (!subjectId) return;
    resolveExpressionSources(subjectId).forEach(src => {
      const image = new Image();
      image.src = src;
    });
  }, [subjectId]);

  useEffect(() => {
    if (onMotionComplete && movingContactLayer) {
      return playArrival(subjectLayer.current, openingDoor.current, seatTransition.current, movingContactLayer, onMotionComplete, departing);
    }
  }, [onMotionComplete, departing, movingContactLayer]);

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
        <div className="scene-layer" data-layer="chair"><LayerImage sources={resolveEnvironment('chair')} /></div>
        <div className="scene-layer" data-layer="subject" data-arriving={Boolean(onArrivalComplete)}
          data-departing={departing} ref={subjectLayer}>
          {subject && <SubjectLayer key={`${subject.id}/${subject.pose}`} {...subject} contactLayer={onMotionComplete ? null : contactLayer} />}
        </div>
        {onMotionComplete && subject && (
          <div className="scene-layer seat-transition" ref={seatTransition} aria-hidden="true">
            <SubjectLayer id={subject.id} pose="neutral" label="" contactLayer={movingContactLayer} />
          </div>
        )}
        <div className="scene-layer" data-layer="desk"><LayerImage sources={resolveEnvironment('desk')} /></div>
        <div className="scene-layer" data-layer="subject-contact" ref={setContactLayer} aria-hidden="true" />
        {onMotionComplete && <div className="scene-layer seat-transition" ref={setMovingContactLayer} aria-hidden="true" />}
        <div className="scene-layer" data-layer="objects">
          <DeskProp id={callId} label="Call button" actionLabel="Call subject" onActivate={onCall} enabled={Boolean(canCall)} />
          {deskObjects.map(({ id, label }) => {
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
                  onActivate={onPickUpStamp ? origin => onPickUpStamp('terminated', origin) : undefined}
                />
              );
            }
            return <DeskProp key={id} id={id} label={label} />;
          })}
          {onSubject && (
            <button type="button" className="subject-hotspot" style={placeInMaster([693, 192, 286, 348])}
              aria-label={`Speak to ${subject?.label ?? 'subject'}`} onClick={onSubject} />
          )}
          {onDocuments && (
            <button type="button" className="document-pile" aria-label="Inspect documents" onClick={onDocuments}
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
