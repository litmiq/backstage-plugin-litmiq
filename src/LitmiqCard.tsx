import { useEffect, useState } from 'react';
import { InfoCard, Link, Progress, WarningPanel } from '@backstage/core-components';
import { useEntity } from '@backstage/plugin-catalog-react';
import { fetchGrade, getLitmiqRepo, LITMIQ_REPO_ANNOTATION, type LitmiqGrade } from './api.js';

const COLORS: Record<string, string> = { 'A+': '#15803d', A: '#15803d', B: '#1d4ed8', C: '#a16207', D: '#c2410c', F: '#b91c1c' };
const LEVELS = ['critical', 'high', 'medium', 'low'] as const;

type State = { repo?: string; grade?: LitmiqGrade; error?: string };

/** Entity card with the Litmiq grade of the repository in the litmiq.com/repo annotation. */
export function EntityLitmiqCard() {
  const { entity } = useEntity();
  const repo = getLitmiqRepo(entity);
  const [state, setState] = useState<State>({});

  useEffect(() => {
    if (!repo) return undefined;
    const controller = new AbortController();
    setState({ repo });
    fetchGrade(repo, controller.signal).then(
      grade => setState({ repo, grade }),
      error => {
        if (!controller.signal.aborted) setState({ repo, error: error instanceof Error ? error.message : String(error) });
      },
    );
    return () => controller.abort();
  }, [repo]);

  return (
    <InfoCard title="MCP security" subheader={repo}>
      <Body repo={repo} state={state} />
    </InfoCard>
  );
}

function Body({ repo, state }: { repo?: string; state: State }) {
  if (!repo) {
    return <WarningPanel title="No repository to grade" message={`Set the ${LITMIQ_REPO_ANNOTATION} annotation to a public GitHub repository, as owner/repo.`} />;
  }
  if (state.repo !== repo || (!state.grade && !state.error)) return <Progress />;
  if (state.error) return <WarningPanel title="Could not load the grade" message={state.error} />;
  const { grade, score, severity, scannedAt, url } = state.grade!;
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span
          aria-label={`Grade ${grade}`}
          style={{ background: COLORS[grade] ?? '#475569', color: '#fff', borderRadius: 8, fontSize: 28, fontWeight: 700, lineHeight: '56px', minWidth: 56, textAlign: 'center' }}
        >
          {grade}
        </span>
        <div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>{score} out of 100</div>
          <div>{LEVELS.map(level => `${severity[level]} ${level}`).join(', ')}</div>
        </div>
      </div>
      <p>
        <Link to={url}>View the scorecard</Link>
      </p>
      <small>
        Static review signals, not proof of exploitability.
        {scannedAt ? ` Scanned ${scannedAt.slice(0, 10)}.` : ''}
      </small>
    </>
  );
}
