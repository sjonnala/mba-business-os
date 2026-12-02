import { useEffect, useRef, type CSSProperties } from 'react';
import { Icon } from './Icon';

/** The five things a first-time visitor needs, in reading order. Kept as data so a test can check it stays at five. */
export const GUIDE_STEPS: { title: string; body: string }[] = [
  {
    title: 'Mind map',
    body: 'Start here. Click the hub, a pillar or a course to open its overview, then a concept dot to read it. Threads to related concepts appear only around what you focus on, and Auto-fit brings the whole map back.',
  },
  {
    title: '104 concepts',
    body: 'Each concept card gives the 10-K hook, the 20/80 rule, a reality check, eight lenses and a boardroom drill. Mark it reviewed or mastered and the map tracks your progress.',
  },
  {
    title: '5 labs',
    body: 'The 3-statement linker, DCF and WACC studio, cap table, ops bottleneck and AI unit economics labs recalculate as you move an input. Inputs sit on the left, live outputs on the right.',
  },
  {
    title: 'Case Gym',
    body: 'Three-minute drills, answered out loud. Reveal the CFO or founder answer and the trap, then grade Again, Good or Easy. Spaced repetition brings back what you miss; each grade shows when you will see it next.',
  },
  {
    title: 'ELT playbook and routine',
    body: 'The 5-minute routine tab logs one concept a day against a real decision. The ELT operating ritual playbook, a companion document in the knowledge bank rather than a tab here, sets the weekly cadence those entries feed.',
  },
];

interface QuickGuideProps {
  onClose: () => void;
}

/** 60-second onboarding modal. Enters from scale(0.96) and opacity 0 (never scale(0)); Escape or the scrim closes it. */
export function QuickGuide({ onClose }: QuickGuideProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-layer">
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="guide-title">
        <header className="modal-head">
          <div>
            <p className="eyebrow">60-second quick guide</p>
            <h2 id="guide-title">How to use MBA Business OS</h2>
          </div>
          <button ref={closeRef} type="button" className="icon" onClick={onClose} aria-label="Close quick guide">
            <Icon name="close" size={18} />
          </button>
        </header>
        <ol className="guide-steps">
          {GUIDE_STEPS.map((s, i) => (
            <li key={s.title} style={{ '--i': i } as CSSProperties}>
              <span className="guide-num">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <footer className="modal-foot">
          <button type="button" className="primary" onClick={onClose}>
            Start with the mind map
          </button>
        </footer>
      </div>
    </div>
  );
}
