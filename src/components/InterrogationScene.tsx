import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CharacterSpriteState, DeskObjectId, DoorVisualState, SubjectId } from '../contracts';
import { resolveCharacter, resolveDeskObject, resolveDoor, resolveEnvironment, type MasterRect } from '../scene/assets';
import { masterStyle, placeInMaster, stageStyle, subjectPlacement } from '../scene/geometry';
import { playArrival } from '../scene/arrivalMotion';
import '../styles/interrogation-scene.css';

export interface InterrogationSceneProps {
  door?: DoorVisualState;
  subject?: { id: SubjectId; pose: CharacterSpriteState; label: string };
  callPressed?: boolean;
  onCall?: () => void;
  canCall?: boolean;
  onArrivalComplete?: () => void;
  overlays?: ReactNode;
}

function LayerImage({ sources, rect, label = '' }: {
  sources: readonly string[];
  rect?: MasterRect;
  label?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const src = sources[attempt];
  return src ? (
    <img className="scene-art" src={src} alt={label} draggable={false}
      style={rect ? placeInMaster(rect) : undefined} onError={() => setAttempt(attempt + 1)} />
  ) : null;
}

function SubjectLayer({ id, pose, label }: NonNullable<InterrogationSceneProps['subject']>) {
  const resolved = resolveCharacter(id, pose);
  const [attempt, setAttempt] = useState(0);
  const primary = resolved.primary ? [{ src: resolved.primary, pose: resolved.pose }] : [];
  const fallback = resolved.neutral && resolved.neutral !== resolved.primary
    ? [{ src: resolved.neutral, pose: 'neutral' as const }]
    : [];
  const frame = [...primary, ...fallback][attempt];

  return frame ? (
    <img key={frame.src} className="scene-art" src={frame.src} alt={label} draggable={false}
      style={placeInMaster(subjectPlacement(frame.pose))} onError={() => setAttempt(attempt + 1)} />
  ) : null;
}

const deskObjects: readonly { id: DeskObjectId; label: string }[] = [
  { id: 'handbook-closed', label: 'Officer handbook' },
  { id: 'notebook-closed', label: 'Officer notes' },
  { id: 'pencil', label: '' },
  { id: 'officer-id', label: 'Officer identification plaque' },
  { id: 'stamp-green', label: 'Approve stamp' },
  { id: 'stamp-red', label: 'Terminate stamp' },
];

export function InterrogationScene({ door = 'closed', subject, callPressed = false, onCall, canCall, onArrivalComplete, overlays }: InterrogationSceneProps) {
  const subjectLayer = useRef<HTMLDivElement>(null);
  const openingDoor = useRef<HTMLDivElement>(null);
  const callId = callPressed ? 'call-pressed' : 'call-idle';
  const callAsset = resolveDeskObject(callId);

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
          {subject && <SubjectLayer key={`${subject.id}/${subject.pose}`} {...subject} />}
        </div>
        <div className="scene-layer" data-layer="desk"><LayerImage sources={resolveEnvironment('desk')} /></div>
        <div className="scene-layer" data-layer="objects">
          <LayerImage key={callId} sources={callAsset.sources} rect={callAsset.rect} label={onCall ? '' : 'Call button'} />
          {onCall && (
            <button className="scene-call" style={placeInMaster(callAsset.rect)}
              aria-label="Call subject" type="button" disabled={!canCall} onClick={onCall} />
          )}
          {deskObjects.map(({ id, label }) => {
            const asset = resolveDeskObject(id);
            return <LayerImage key={id} sources={asset.sources} rect={asset.rect} label={label} />;
          })}
        </div>
      </div>
      <div className="scene-layer" data-layer="interface">{overlays}</div>
    </div>
  );
}
