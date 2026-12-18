import { assetUrl } from '../scene/assets';
import { handbookIllustrations } from '../scene/handbookAssets';
import { useEffect, useRef } from 'react';
import { resolveDocumentSeal } from '../scene/assets';
import { DeskOverlay } from './DeskOverlay';
import { InspectionClose, NotebookChevron } from './InspectionControls';

const TOTAL_SPREADS = 6;

const INDEX_ITEMS = [
  { spread: 1, num: '02', title: 'Your Desk & Basic Controls', tag: 'Start here' },
  { spread: 2, num: '03', title: 'Checking Files & Asking Questions', tag: '5-question rule' },
  { spread: 3, num: '04', title: 'Pinning Clues & Stamping a Verdict', tag: 'Free compare' },
  { spread: 4, num: '05', title: 'Why We Screen & What Androids Are Like', tag: 'Official lore' },
  { spread: 5, num: '06', title: 'Officer Conduct & Final Decisions', tag: 'Standards' },
] as const;

export function Handbook({
  spread,
  onSpreadChange,
  onClose,
}: {
  spread: number;
  onSpreadChange: (next: number) => void;
  onClose: () => void;
}) {
  const current = Math.max(0, Math.min(spread, TOTAL_SPREADS - 1));
  const navRef = useRef({ current, onSpreadChange });
  navRef.current = { current, onSpreadChange };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      const { current: cur, onSpreadChange: setSpread } = navRef.current;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        if (cur > 0) {
          event.preventDefault();
          setSpread(cur - 1);
        }
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        if (cur < TOTAL_SPREADS - 1) {
          event.preventDefault();
          setSpread(cur + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <DeskOverlay label="Officer Induction Handbook" kind="handbook" onClose={onClose}>
      <div className="handbook-shell">
        <div className="handbook-book">
          <output className="handbook-page-num" aria-live="polite">
            {String(current + 1).padStart(2, '0')} / {String(TOTAL_SPREADS).padStart(2, '0')}
          </output>
          <div className="handbook-spread" data-spread={current + 1}>
            {current === 0 && (
              <>
                <section className="handbook-page handbook-page-left handbook-cover">
                  <p className="handbook-kicker">Department of Human Recognition</p>
                  <img className="handbook-seal" src={resolveDocumentSeal('hra')} alt="" draggable={false} />
                  <p className="handbook-slogan">Preserving Humanity</p>
                  <h2>Officer Induction Handbook</h2>
                  <p className="handbook-sub">First-Day Issue · Read before your first interview</p>
                  <p className="handbook-intro">
                    You have been trusted to protect human identity. Your judgement keeps our cities safe.
                    Keep this handbook on your desk during your shift.
                  </p>
                  <dl className="handbook-id-fields">
                    <div>
                      <dt>Issued to</dt>
                      <dd>Authorized Screening Officer</dd>
                    </div>
                    <div>
                      <dt>Officer ID</dt>
                      <dd>HR-012</dd>
                    </div>
                  </dl>
                  <div className="handbook-official-stamp" aria-hidden="true">OFFICIAL ISSUE</div>
                </section>
                <section className="handbook-page handbook-page-right handbook-index">
                  <p className="handbook-kicker">Index / Contents</p>
                  <h3>Inside This Handbook</h3>
                  <p className="handbook-muted">
                    Jump straight to any section below, or use the arrows to read page by page.
                  </p>
                  <ol className="handbook-index-list">
                    {INDEX_ITEMS.map(item => (
                      <li key={item.spread}>
                        <button type="button" onClick={() => onSpreadChange(item.spread)}>
                          <span className="handbook-index-num">{item.num}</span>
                          <span className="handbook-index-title">{item.title}</span>
                          <small>{item.tag}</small>
                        </button>
                      </li>
                    ))}
                  </ol>
                  <p className="handbook-callout">
                    Pages 02 to 04 explain how your desk works. Pages 05 and 06 cover official HRA rules.
                  </p>
                </section>
              </>
            )}

            {current === 1 && (
              <>
                <section className="handbook-page handbook-page-left">
                  <p className="handbook-kicker">Section 01 · Your Desk</p>
                  <h3>Desk Tools</h3>
                  <figure className="handbook-figure">
                    <img src={assetUrl(handbookIllustrations.desk)} alt="Desk objects: Call button, Handbook, Files, Notes, and Stamps" draggable={false} />
                  </figure>
                  <ol className="handbook-steps">
                    <li><strong>Call:</strong> Bring in the next person waiting outside.</li>
                    <li><strong>Handbook:</strong> Open this guide anytime without using questions.</li>
                    <li><strong>Files:</strong> Read all records for the person in front of you.</li>
                    <li><strong>Notes:</strong> Review their answers and your personal journal.</li>
                    <li><strong>Stamps:</strong> Pick Approve (green) or Terminate (red) when ready.</li>
                  </ol>
                </section>
                <section className="handbook-page handbook-page-right">
                  <p className="handbook-kicker">Section 02 · Basic Controls</p>
                  <h3>How an Interview Works</h3>
                  <ul className="handbook-bullets">
                    <li><strong>Start talking:</strong> After someone sits down, click them to begin their introduction.</li>
                    <li><strong>Dialogue shortcuts:</strong> Press <strong>Space</strong> or <strong>Enter</strong> (or click) to show the full line and move on.</li>
                    <li><strong>Flip pages fast:</strong> Use the <strong>Arrow keys</strong> (Up/Down/Left/Right) to move through files and notebook pages.</li>
                    <li><strong>Close anything:</strong> Click <strong>×</strong> or press <strong>Esc</strong>.</li>
                  </ul>
                  <p>
                    Everyone must be screened under the Human Recognition Act, from nurses and clerks to senior officials.
                    Treat each interview as a fresh check from the start.
                  </p>
                  <p className="handbook-callout">
                    Take your time. There is no timer, and reading files or notes never costs a question.
                  </p>
                </section>
              </>
            )}

            {current === 2 && (
              <>
                <section className="handbook-page handbook-page-left">
                  <p className="handbook-kicker">Section 03 · Files</p>
                  <h3>Check Every Page</h3>
                  <figure className="handbook-figure">
                    <img src={assetUrl(handbookIllustrations.files)} alt="File inspection with arrows, question counter, and document question" draggable={false} />
                  </figure>
                  <ul className="handbook-bullets">
                    <li><strong>1. Arrows:</strong> Always check the files behind page 1. Every record is ready from the start.</li>
                    <li><strong>2. Questions left:</strong> Shows how many paid questions you have left for this person.</li>
                    <li><strong>3. Doc questions:</strong> Extra questions about a specific file appear on the right after a short pause.</li>
                  </ul>
                </section>
                <section className="handbook-page handbook-page-right">
                  <p className="handbook-kicker">Section 04 · Questions</p>
                  <h3>The 5-Question Limit</h3>
                  <p>
                    Click the seated person to ask about <strong>Identity</strong>, <strong>Memory</strong>, or <strong>History</strong>.
                  </p>
                  <ul className="handbook-bullets">
                    <li><strong>Shared budget:</strong> You get <strong>5 new questions</strong> per person, shared between talk topics and file questions.</li>
                    <li><strong>Replays are free:</strong> Asking a question you already asked does not use your budget.</li>
                    <li><strong>Saved automatically:</strong> Every answer is written down in your Notes so you can pin it later.</li>
                  </ul>
                  <p>
                    <strong>Why only 5 questions?</strong> Department rules keep interviews brief so officers rely on
                    written records rather than endless questioning.
                  </p>
                  <p className="handbook-callout">
                    Do not ask the exact same question twice expecting a new answer. Compare clues instead.
                  </p>
                </section>
              </>
            )}

            {current === 3 && (
              <>
                <section className="handbook-page handbook-page-left">
                  <p className="handbook-kicker">Section 05 · Pin &amp; Compare</p>
                  <h3>Spot Mismatches</h3>
                  <figure className="handbook-figure">
                    <img src={assetUrl(handbookIllustrations.pins)} alt="Comparing two pinned clues side by side and clicking Enquire" draggable={false} />
                  </figure>
                  <ul className="handbook-bullets">
                    <li><strong>Pin 2 clues:</strong> Click highlighted facts in files or notes (for example: <em>"Born in 1980"</em> and <em>"School built 1995"</em>).</li>
                    <li><strong>Enquire (Free):</strong> Open the pinned stack on your desk and press <strong>Enquire</strong> to confront them. Comparing clues costs <strong>0</strong> questions.</li>
                  </ul>
                  <p className="handbook-callout">
                    Not every mismatch is a lie. Old registries and office errors happen, so hear their side first.
                  </p>
                </section>
                <section className="handbook-page handbook-page-right">
                  <p className="handbook-kicker">Section 06 · Final Verdict</p>
                  <h3>Stamping the Form</h3>
                  <figure className="handbook-figure">
                    <img src={assetUrl(handbookIllustrations.stamp)} alt="Officer Final Determination box stamped Approved" draggable={false} />
                  </figure>
                  <ul className="handbook-bullets">
                    <li><strong>Stamp page 1:</strong> Pick up Approve or Terminate and click the <strong>Officer Final Determination</strong> box.</li>
                    <li><strong>Changed your mind?</strong> Press <strong>Esc</strong> or right-click to put the stamp back before stamping.</li>
                    <li><strong>After stamping:</strong> Close the form when you are ready. The subject will hear your verdict and leave.</li>
                  </ul>
                  <p className="handbook-callout">
                    Verdicts are final and cannot be undone. Double-check your notes before you stamp.
                  </p>
                </section>
              </>
            )}

            {current === 4 && (
              <>
                <section className="handbook-page handbook-page-left">
                  <p className="handbook-kicker">Official Lore · Section 01</p>
                  <h3>Why We Screen</h3>
                  <p>
                    Years ago, the State uncovered a severe threat from rogue artificial individuals living inside
                    human institutions. The Human Recognition Act makes verification mandatory to protect public records and safety.
                  </p>
                  <div className="handbook-redacted">
                    <strong>INCIDENT FILE / EXTRACT</strong>
                    <div><span>Circumstances</span><span className="redacted-bar" aria-label="Redacted" /></div>
                    <div><span>Findings</span><span className="redacted-bar wide" aria-label="Redacted" /></div>
                  </div>
                  <p>
                    Full details of the incident remain sealed. Screening officers are required to follow official State
                    records and never act on street rumors.
                  </p>
                  <p className="handbook-callout">
                    Public Notice: Familiarity does not prove humanity. Apply the same standards to everyone.
                  </p>
                </section>
                <section className="handbook-page handbook-page-right">
                  <p className="handbook-kicker">Official Lore · Section 02</p>
                  <h3>What Androids Are Like</h3>
                  <p>
                    Androids have engineered organic bodies. They breathe, bleed, eat, and sleep. Old stories about
                    metal joints or unnatural voices are false.
                  </p>
                  <ul className="handbook-bullets">
                    <li><strong>Hiding it:</strong> Knows they are artificial and lies to pass.</li>
                    <li><strong>Self-directed:</strong> Claims their own identity outside State assignment.</li>
                    <li><strong>Unaware:</strong> Sincerely believes they were born human, with vivid false memories.</li>
                  </ul>
                  <p>
                    An android can form real habits, feel real stress, and remember a childhood that never happened.
                  </p>
                  <p className="handbook-callout">
                    Neither calmness nor fear proves someone is human. Rely on facts, not emotion.
                  </p>
                </section>
              </>
            )}

            {current === 5 && (
              <>
                <section className="handbook-page handbook-page-left">
                  <p className="handbook-kicker">Official Lore · Section 03</p>
                  <h3>Conduct &amp; Standards</h3>
                  <p>Check every subject against three standards:</p>
                  <ul className="handbook-bullets">
                    <li><strong>01 / Identity:</strong> Name, age, address, ID numbers, and job records.</li>
                    <li><strong>02 / Memory:</strong> Childhood, relationships, and personal stories.</li>
                    <li><strong>03 / History:</strong> Dates, schools, and past workplaces against official files.</li>
                  </ul>
                  <p>
                    <strong>Keep professional distance:</strong> If a subject claims to know you or asks for sympathy,
                    follow the exact same rules as with any stranger.
                  </p>
                  <p className="handbook-callout">
                    Spot the mismatch → Ask → Check the explanation → Decide. Missing records alone do not prove someone is an android.
                  </p>
                </section>
                <section className="handbook-page handbook-page-right">
                  <p className="handbook-kicker">Official Lore · Section 04</p>
                  <h3>Recognition Decisions</h3>
                  <div className="handbook-verdict-card approve">
                    <strong>APPROVE</strong>
                    <span>Human status confirmed. Subject is free to go.</span>
                  </div>
                  <div className="handbook-verdict-card terminate">
                    <strong>TERMINATE</strong>
                    <span>Human status denied. Extermination authorized under the Act.</span>
                  </div>
                  <p>
                    Verdicts cannot be delayed for later review or reversed after stamping. Every decision is logged
                    under your officer number (<strong>HR-012</strong>) at the end of your shift.
                  </p>
                  <p className="handbook-slogan-end">The public relies on your vigilance.</p>
                </section>
              </>
            )}
          </div>
          <nav className="handbook-page-nav" aria-label="Handbook pages">
            <NotebookChevron
              label="Previous handbook spread"
              disabled={current === 0}
              onClick={() => onSpreadChange(current - 1)}
            />
            <NotebookChevron
              forward
              label="Next handbook spread"
              disabled={current === TOTAL_SPREADS - 1}
              onClick={() => onSpreadChange(current + 1)}
            />
          </nav>
        </div>
        <InspectionClose onClose={onClose} label="Close handbook" />
      </div>
    </DeskOverlay>
  );
}
