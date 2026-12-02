import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/render';
import { ForumListPage } from './ForumListPage';

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return { ...actual, api: { ...actual.api, get: vi.fn() } };
});

import { api } from '@/lib/api';

// The participant's modules carry their own response state: shared, a
// draft, or none.
const module = (id: string, title: string, responses: unknown[]) => ({
  id,
  title,
  responses,
});
const modules = [
  module('m1', 'Sözcüklerin Gücü', [
    { published: true, updatedAt: '2026-11-20T10:00:00Z' },
  ]),
  module('m2', 'Mektup Yazma', [
    { published: false, updatedAt: '2026-11-21T10:00:00Z' },
  ]),
  module('m3', 'Gelecek', []),
];

describe('forum list', () => {
  beforeEach(() => {
    vi.mocked(api.get)
      .mockReset()
      .mockImplementation(() => Promise.resolve(modules));
  });

  it('lists a forum per module and says whether the reader shared there', async () => {
    renderApp(<ForumListPage />, '/app/forums');
    const rows = await screen.findAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Sözcüklerin GücüPaylaştınız',
      // a draft is not in the forum yet
      'Mektup YazmaHenüz paylaşmadınız',
      'GelecekHenüz paylaşmadınız',
    ]);
    expect(within(rows[1]).getByRole('link')).toHaveAttribute(
      'href',
      '/app/forums/m2',
    );
  });
});
