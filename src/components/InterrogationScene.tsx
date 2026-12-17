import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { CharacterSpriteState, DeskObjectId, DoorVisualState, SubjectId } from '../contracts';
import { resolveBlink, resolveCharacter, resolveDeskObject, resolveDoor, resolveEnvironment } from '../scene/assets';
import { getDeskPlacement } from '../scene/deskPerspective';
import { masterStyle, placeInMaster, stageStyle, subjectPlacement } from '../scene/geometry';
import { playArrival } from '../scene/arrivalMotion';
import { getSeatedContact } from '../scene/seatedContact';
import '../styles/interrogation-scene.css';

export interface InterrogationSceneProps {
  door?: DoorVisualState;
  subject?: { id: SubjectId; pose: CharacterSpriteState; label: string; eyesClosed?: boolean };
  callPressed?: boolean;
  onCall?: () => void;
  canCall?: boolean;
  onArrivalComplete?: () => void;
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

function SubjectLayer({ id, pose, label, eyesClosed, contactLayer }:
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
  const blink = contact && eyesClosed && frame.pose === 'neutral' ? resolveBlink(id) : null;

  return (
    <>
      <img key={frame.src} className="scene-art" src={frame.src} alt={label} draggable={false}
        style={style} onLoad={() => setLoadedSrc(frame.src)} onError={() => setAttempt(attempt + 1)} />
      {blink && loadedSrc === frame.src && (
        <LayerImageWithEyes src={blink} style={style} />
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

function LayerImageWithEyes({ src, style }: { src: string; style: ReturnType<typeof placeInMaster> }) {
  const [failed, setFailed] = useState(false);
  return failed ? null : <img className="scene-art seated-blink-art" src={src} alt="" draggable={false}
    style={style} onError={() => setFailed(true)} />;
}

const deskObjects: readonly { id: DeskObjectId; label: string }[] = [
  { id: 'handbook-closed', label: 'Officer handbook' },
  { id: 'notebook-closed', label: 'Officer notes' },
  { id: 'pencil', label: '' },
  { id: 'officer-id', label: 'Officer identification plaque' },
  { id: 'stamp-green', label: 'Approve stamp' },
  { id: 'stamp-red', label: 'Terminate stamp' },
];

function DeskProp({ id, label, onCall, canCall }: {
  id: DeskObjectId;
  label: string;
  onCall?: () => void;
  canCall?: boolean;
}) {
  const placement = getDeskPlacement(id);
  const shear = Math.atan(-(placement.topOffset ?? 0) / placement.rect[3]);
  return (
    <>
      <div className="desk-contact-shadow" aria-hidden="true" style={{
        ...placeInMaster(placement.shadow),
        transform: placement.shadowAngle ? `rotate(${placement.shadowAngle}deg)` : undefined,
      }} />
      <div className="desk-prop" style={{ ...placeInMaster(placement.rect), transform: `skewX(${shear}rad)` }}>
        <LayerImage key={id} sources={resolveDeskObject(id)} label={onCall ? '' : label} />
        {onCall && (
          <button className="scene-call" aria-label="Call subject" type="button" disabled={!canCall} onClick={onCall} />
        )}
      </div>
    </>
  );
}

export function InterrogationScene({ door = 'closed', subject, callPressed = false, onCall, canCall, onArrivalComplete, overlays }: InterrogationSceneProps) {
  const subjectLayer = useRef<HTMLDivElement>(null);
  const openingDoor = useRef<HTMLDivElement>(null);
  const [contactLayer, setContactLayer] = useState<HTMLDivElement | null>(null);
  const callId = callPressed ? 'call-pressed' : 'call-idle';

  useEffect(() => {
    if (onArrivalComplete) return playArrival(subjectLayer.current, openingDoor.current, onArrivalComplete);
  }, [onArrivalComplete]);

  return (
    <div className="interrogation-stage" style={stageStyle} aria-label="Interrogation room" role="region">
      <div className="scene-master" style={masterStyle}>
        <div className="scene-layer" data-layer="room">
          <LayerImage sources={resolveEnvironment('room')} />
          <LayerImage key={onArrivalComplete ? 'closed' : door} sources={resolveDoor(onArrivalComplete ? 'closed' : door)} />
          {onArrivalComplete && (
            <div ref={openingDoor} className="arrival-door">
              <LayerImage sources={resolveDoor('open')} />
            </div>
          )}
        </div>
        <div className="scene-layer" data-layer="chair"><LayerImage sources={resolveEnvironment('chair')} /></div>
        <div className="scene-layer" data-layer="subject" data-arriving={Boolean(onArrivalComplete)} ref={subjectLayer}>
          {subject && <SubjectLayer key={`${subject.id}/${subject.pose}`} {...subject} contactLayer={contactLayer} />}
        </div>
        <div className="scene-layer" data-layer="desk"><LayerImage sources={resolveEnvironment('desk')} /></div>
        <div className="scene-layer" data-layer="subject-contact" ref={setContactLayer} aria-hidden="true" />
        <div className="scene-layer" data-layer="objects">
          <DeskProp id={callId} label="Call button" onCall={onCall} canCall={canCall} />
          {deskObjects.map(({ id, label }) => <DeskProp key={id} id={id} label={label} />)}
        </div>
      </div>
      <div className="scene-layer" data-layer="interface">{overlays}</div>
    </div>
  );
}
