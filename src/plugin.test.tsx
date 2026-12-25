import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { EntityLitmiqCard, getLitmiqRepo, isLitmiqAvailable } from './index';
import plugin from './alpha';
import type { Entity } from '@backstage/catalog-model';

const entity = (repo?: string): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'x', annotations: repo ? { 'litmiq.com/repo': repo } : {} },
});
const show = (repo?: string) =>
  render(
      <MemoryRouter>
        <EntityProvider entity={entity(repo)}>
          <EntityLitmiqCard />
        </EntityProvider>
      </MemoryRouter>,
  );
const reply = (status: number, body: unknown) =>
  vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('reads the annotation and rejects malformed values', () => {
  expect(getLitmiqRepo(entity('microsoft/playwright-mcp'))).toBe('microsoft/playwright-mcp');
  expect(getLitmiqRepo(entity('https://evil.example/a?b'))).toBeUndefined();
  expect(isLitmiqAvailable(entity())).toBe(false);
});

it('shows the grade and links to the scorecard', async () => {
  const fetchMock = reply(200, {
    full_name: 'o/r', grade: 'B', score: 81, severity_counts: { critical: 0, high: 1, medium: 2, low: 3 },
    scorecard_url: 'https://litmiq.com/score/o/r/', scanned_at: '2026-12-25T00:00:00+00:00',
  });
  vi.stubGlobal('fetch', fetchMock);
  show('o/r');
  expect(await screen.findByText('81 out of 100')).toBeTruthy();
  expect(screen.getByLabelText('Grade B')).toBeTruthy();
  expect(screen.getByText('0 critical, 1 high, 2 medium, 3 low')).toBeTruthy();
  expect(screen.getByRole('link', { name: /View the scorecard/ }).getAttribute('href')).toBe('https://litmiq.com/score/o/r/');
  expect(fetchMock.mock.calls[0][0]).toBe('https://litmiq.com/api/scan?repo=o%2Fr');
});

it('ignores scorecard links that leave litmiq.com', async () => {
  vi.stubGlobal('fetch', reply(200, { grade: 'A', score: 90, scorecard_url: 'https://evil.example/' }));
  show('o/r');
  expect((await screen.findByRole('link', { name: /View the scorecard/ })).getAttribute('href')).toBe('https://litmiq.com/?repo=o%2Fr');
});

it('explains a missing repository', async () => {
  vi.stubGlobal('fetch', reply(404, {}));
  show('o/missing');
  expect(await screen.findByText(/Only public GitHub repositories/)).toBeTruthy();
});

it('exports a plugin for the new frontend system', () => {
  expect(plugin.pluginId ?? (plugin as { id?: string }).id).toBe('litmiq');
});
