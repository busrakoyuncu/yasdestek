import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/render';
import { ForumPage } from './ForumPage';

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, get: vi.fn(), post: vi.fn(), delete: vi.fn() },
  };
});

import { api, ApiError } from '@/lib/api';

const participant = (groupId: string | null) => ({
  id: 'u1',
  role: 'USER',
  username: 'elif',
  active: true,
  mustChangePassword: false,
  psychologistId: 'p1',
  groupId,
  createdAt: '',
  updatedAt: '',
});

const post = {
  id: 'r2',
  text: 'Babamı bir kış sabahı kaybettim.',
  user: { id: 'u2', username: 'kerem' },
  createdAt: '2026-11-10T10:00:00Z',
  updatedAt: '2026-11-10T10:00:00Z',
  files: [
    { id: 'f1', mimeType: 'image/jpeg', size: 1, createdAt: '' },
    { id: 'f2', mimeType: 'audio/webm', size: 1, createdAt: '' },
  ],
  comments: [
    {
      id: 'c1',
      text: 'Paylaştığın için teşekkürler.',
      author: { id: 'u1', username: 'elif' },
      createdAt: '2026-11-11T10:00:00Z',
      deletedAt: null,
    },
    {
      id: 'c2',
      text: null,
      author: null,
      createdAt: '2026-11-11T11:00:00Z',
      deletedAt: '2026-11-12T10:00:00Z',
    },
  ],
};

const openForum = (
  groupId: string | null,
  posts: unknown[] | null = [post],
) => {
  vi.mocked(api.get).mockImplementation((path: string) => {
    if (path === '/auth/me') return Promise.resolve(participant(groupId));
    if (path === '/modules/m1')
      return Promise.resolve({
        id: 'm1',
        title: 'Sözcüklerin Gücü',
        questions: ['Haberi nasıl aldınız?'],
      });
    if (path === '/groups/g1/forum/m1')
      return posts
        ? Promise.resolve(posts)
        : Promise.reject(new ApiError(500, 'UNKNOWN', ''));
    return Promise.reject(new Error(`unexpected ${path}`));
  });
  return renderApp(
    <ForumPage />,
    '/app/forums/:moduleId',
    undefined,
    '/app/forums/m1',
  );
};

describe('group forum', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it('shows each shared response with its files and comments', async () => {
    openForum('g1');
    const kerem = await screen.findByRole('region', { name: 'kerem' });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Sözcüklerin Gücü' }),
    ).toBeInTheDocument();
    expect(
      within(kerem).getByText('Babamı bir kış sabahı kaybettim.'),
    ).toBeInTheDocument();
    expect(within(kerem).getByRole('img')).toHaveAttribute(
      'src',
      '/api/files/f1',
    );
    expect(within(kerem).getByLabelText('1. ses kaydı')).toHaveAttribute(
      'src',
      '/api/files/f2',
    );

    const comments = within(kerem).getByRole('list', { name: 'Yorumlar' });
    expect(
      within(comments).getByText('Paylaştığın için teşekkürler.'),
    ).toBeInTheDocument();
    expect(within(comments).getByText('elif')).toBeInTheDocument();
    expect(
      within(comments).getByText('Bu yorum kaldırıldı.'),
    ).toBeInTheDocument();
  });

  it('keeps the questions at hand: beside the posts, or folded on a phone', async () => {
    openForum('g1');
    // a wide screen shows them beside the posts...
    const beside = await screen.findByRole('region', {
      name: 'Yönlendirici sorular',
    });
    expect(
      within(beside).getByText('Haberi nasıl aldınız?'),
    ).toBeInTheDocument();
    // ...a phone folds them into one line that opens
    const strip = screen.getByText('Yönlendirici sorular', {
      selector: 'summary',
    });
    expect(strip.closest('details')).not.toHaveAttribute('open');
  });

  it("puts the reader's own response last, named as theirs", async () => {
    const mine = {
      ...post,
      id: 'r1',
      text: 'Annemi bir salı kaybettim.',
      user: { id: 'u1', username: 'elif' },
      files: [],
      comments: [],
    };
    openForum('g1', [mine, post]);
    await screen.findByRole('region', { name: 'kerem' });
    const regions = screen.getAllByRole('region', {
      name: /kerem|Sizin paylaşımınız/,
    });
    expect(regions).toHaveLength(2);
    expect(regions[1]).toHaveAccessibleName('Sizin paylaşımınız');
    expect(
      within(regions[1]).getByText('Annemi bir salı kaybettim.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Yazmaya başlayın' }),
    ).not.toBeInTheDocument();
  });

  it('says so when no one has shared yet, and offers to write', async () => {
    openForum('g1', []);
    expect(
      await screen.findByText(
        'Grup arkadaşlarınızdan bu modülü henüz kimse paylaşmadı.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Yazmaya başlayın' }),
    ).toHaveAttribute('href', '/app/modules/m1');
  });

  it('offers a retry when the forum could not load', async () => {
    openForum('g1', null);
    await screen.findByRole('alert');
    vi.mocked(api.get).mockImplementation((path: string) =>
      Promise.resolve(
        path === '/auth/me'
          ? participant('g1')
          : path === '/modules/m1'
            ? { id: 'm1', title: 'Sözcüklerin Gücü', questions: [] }
            : [post],
      ),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(
      await screen.findByRole('region', { name: 'kerem' }),
    ).toBeInTheDocument();
  });

  it('explains the empty page to a participant without a group', async () => {
    openForum(null);
    expect(
      await screen.findByText(/Henüz bir gruba eklenmediniz/),
    ).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith(
      expect.stringContaining('/forum/'),
    );
  });

  it('leads back to the forum list', async () => {
    openForum('g1');
    expect(
      await screen.findByRole('link', { name: 'Forumlara dön' }),
    ).toHaveAttribute('href', '/app/forums');
  });

  it('adds a comment under a response and shows the forum again', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({});
    openForum('g1');
    const kerem = await screen.findByRole('region', { name: 'kerem' });
    // the field waits behind a quiet button, so no empty box shows
    expect(
      within(kerem).queryByRole('textbox', { name: 'Yorumunuz' }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      within(kerem).getByRole('button', { name: 'Yorum yaz' }),
    );
    const box = within(kerem).getByRole('textbox', { name: 'Yorumunuz' });
    expect(box).toHaveFocus();
    const send = within(kerem).getByRole('button', { name: 'Yorumu gönder' });
    expect(send).toBeDisabled();

    await userEvent.type(box, ' Yanındayım. ');
    await userEvent.click(send);
    expect(api.post).toHaveBeenCalledWith('/responses/r2/comments', {
      text: 'Yanındayım.',
    });
    // sent: the field folds away again
    expect(
      await within(kerem).findByRole('button', { name: 'Yorum yaz' }),
    ).toBeInTheDocument();
    expect(box).not.toBeInTheDocument();
    // fetched once on open, once more after the comment
    expect(
      vi
        .mocked(api.get)
        .mock.calls.filter(([path]) => path.includes('/forum/')),
    ).toHaveLength(2);
  });

  it('invites the first comment under a post that has none', async () => {
    openForum('g1', [{ ...post, comments: [] }]);
    const kerem = await screen.findByRole('region', { name: 'kerem' });
    expect(
      within(kerem).getByRole('button', { name: 'İlk yorumu yazın' }),
    ).toBeInTheDocument();
  });

  it('sends with Enter and starts a new line with Shift and Enter', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({});
    openForum('g1');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Yorum yaz' }),
    );
    const box = screen.getByRole('textbox', { name: 'Yorumunuz' });
    await userEvent.type(box, 'Bir{Shift>}{Enter}{/Shift}iki');
    expect(box).toHaveValue('Bir\niki');
    expect(api.post).not.toHaveBeenCalled();
    await userEvent.type(box, '{Enter}');
    expect(api.post).toHaveBeenCalledWith('/responses/r2/comments', {
      text: 'Bir\niki',
    });
  });

  it('keeps the comment when it could not be sent', async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new ApiError(0, 'NETWORK', ''));
    openForum('g1');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Yorum yaz' }),
    );
    const box = screen.getByRole('textbox', { name: 'Yorumunuz' });
    await userEvent.type(box, 'Yanındayım.{Enter}');
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(box).toHaveValue('Yanındayım.');
  });

  describe('for the counselor', () => {
    const openAsCounselor = () => {
      vi.mocked(api.get).mockImplementation((path: string) => {
        if (path === '/auth/me')
          return Promise.resolve({
            ...participant(null),
            id: 'p1',
            role: 'PSYCHOLOGIST',
            username: 'danisman',
            psychologistId: null,
          });
        if (path === '/modules/m1')
          return Promise.resolve({
            id: 'm1',
            title: 'Sözcüklerin Gücü',
            questions: [],
          });
        if (path === '/groups/g1/forum/m1') return Promise.resolve([post]);
        if (path === '/groups')
          return Promise.resolve([
            { id: 'g1', name: 'Pazartesi grubu', members: [], modules: [] },
          ]);
        return Promise.reject(new Error(`unexpected ${path}`));
      });
      return renderApp(
        <ForumPage />,
        '/psychologist/forums/:groupId/:moduleId',
        undefined,
        '/psychologist/forums/g1/m1',
      );
    };

    it('reads the group without writing comments, back to that group', async () => {
      openAsCounselor();
      const kerem = await screen.findByRole('region', { name: 'kerem' });
      expect(
        within(kerem).queryByRole('button', { name: 'Yorum yaz' }),
      ).not.toBeInTheDocument();
      expect(
        await screen.findByRole('link', { name: 'Pazartesi grubu' }),
      ).toHaveAttribute('href', '/psychologist/groups/g1');
      expect(
        screen.queryByRole('link', { name: 'Yazmaya başlayın' }),
      ).not.toBeInTheDocument();
    });

    it('asks before removing a comment, then removes it', async () => {
      vi.mocked(api.delete).mockResolvedValueOnce(undefined);
      openAsCounselor();
      const remove = await screen.findByRole('button', {
        name: 'elif adlı kişinin yorumunu kaldır',
      });
      // the comment already removed has nothing left to remove
      expect(
        screen.getAllByRole('button', { name: /yorumunu kaldır/ }),
      ).toHaveLength(1);

      await userEvent.click(remove);
      await userEvent.click(
        await screen.findByRole('button', { name: 'Vazgeç' }),
      );
      expect(api.delete).not.toHaveBeenCalled();

      await userEvent.click(remove);
      await userEvent.click(
        await screen.findByRole('button', { name: 'Kaldır' }),
      );
      await waitFor(() =>
        expect(api.delete).toHaveBeenCalledWith('/comments/c1'),
      );
    });
  });
});
