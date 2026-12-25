/** Annotation that links a catalog entity to a public GitHub repository: owner/repo. */
export const LITMIQ_REPO_ANNOTATION = 'litmiq.com/repo';

const REPO = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}$/;

export type LitmiqGrade = {
  repo: string;
  grade: string;
  score: number;
  severity: { critical: number; high: number; medium: number; low: number };
  scannedAt?: string;
  url: string;
};

type EntityLike = { metadata: { annotations?: Record<string, string> } };

/** The repository named by the annotation, or undefined when it is missing or not in owner/repo form. */
export function getLitmiqRepo(entity: EntityLike): string | undefined {
  const value = entity.metadata.annotations?.[LITMIQ_REPO_ANNOTATION]?.trim();
  return value && REPO.test(value) ? value : undefined;
}

export const isLitmiqAvailable = (entity: EntityLike): boolean =>
  Boolean(entity.metadata.annotations?.[LITMIQ_REPO_ANNOTATION]);

/** Reads a grade from the public Litmiq API. Sends only the repository name. */
export async function fetchGrade(repo: string, signal?: AbortSignal): Promise<LitmiqGrade> {
  const response = await fetch(`https://litmiq.com/api/scan?repo=${encodeURIComponent(repo)}`, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) {
    if (response.status === 404) throw new Error(`${repo} was not found. Only public GitHub repositories can be graded.`);
    if (response.status === 429) throw new Error('Litmiq is busy right now. Try again in a few minutes.');
    throw new Error(`Litmiq returned an error (${response.status}).`);
  }
  const card = await response.json();
  const url = String(card.scorecard_url ?? '');
  return {
    repo: card.full_name ?? repo,
    grade: card.grade,
    score: card.score,
    severity: { critical: 0, high: 0, medium: 0, low: 0, ...card.severity_counts },
    scannedAt: card.scanned_at,
    url: url.startsWith('https://litmiq.com/') ? url : `https://litmiq.com/?repo=${encodeURIComponent(repo)}`,
  };
}
