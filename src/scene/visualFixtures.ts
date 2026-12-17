import type { InterrogationSceneProps } from '../components/InterrogationScene';

const roomViews = {
  empty: { door: 'closed' },
  seated: { door: 'closed', subject: { id: 'mara', pose: 'neutral', label: 'Seated subject' } },
  'open-door': { door: 'open' },
} satisfies Record<string, InterrogationSceneProps>;

export function getVisualFixture(search: URLSearchParams): InterrogationSceneProps | null {
  const view = search.get('view');
  if (view === 'mara-contact') {
    const pose = search.get('pose');
    const seatedPose = pose === 'irritated' || pose === 'relieved' || pose === 'shocked' ? pose : 'neutral';
    return { ...roomViews.seated, subject: { ...roomViews.seated.subject, pose: seatedPose, eyesClosed: pose === 'blink' } };
  }
  if (view === 'seated') return roomViews.seated;
  if (view === 'open-door') return roomViews['open-door'];
  return view === 'empty' ? roomViews.empty : null;
}
