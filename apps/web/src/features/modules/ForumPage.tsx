import { useQuery } from '@tanstack/react-query';
import { fileKind } from '@yasdestek/shared';
import {
  ChevronDown,
  ChevronLeft,
  MessageSquare,
  SendHorizontal,
} from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { cn } from 'cn';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useSession } from '@/features/auth/useSession';
import { errorMessage } from '@/lib/errors';
import { toastError, toastSuccess } from '@/lib/toast';
import { groupsQuery } from '@/features/groups/useGroups';
import { fileUrl } from './useFiles';
import {
  forumQuery,
  useAddComment,
  useRemoveComment,
  type ForumPost,
} from './useForum';
import { moduleQuery } from './useModules';

// What a group shared for one module, each response with the comments
// written under it. A participant reads their own group's forum: others
// first, their own last, and a comment box under each. A counselor opens one
// of their groups from the Groups page (the group is in the address), reads,
// and removes comments instead of writing them.
export function ForumPage() {
  const { t } = useTranslation();
  const { moduleId = '', groupId: groupParam } = useParams();
  const { user } = useSession();
  const moderate = groupParam !== undefined;
  const groupId = groupParam ?? user?.groupId ?? '';
  const module = useQuery(moduleQuery(moduleId));
  const forum = useQuery({
    ...forumQuery(groupId, moduleId),
    enabled: groupId !== '',
  });

  // A counselor came from one of their groups: back to it, by its name.
  const groups = useQuery({ ...groupsQuery, enabled: moderate });
  const groupName = groups.data?.find((g) => g.id === groupId)?.name;

  const back = (
    <Link
      to={moderate ? `/psychologist/groups/${groupId}` : '/app/forums'}
      className="inline-flex items-center gap-1 self-start text-sm text-text-secondary hover:text-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden="true" />
      {moderate ? (groupName ?? t('nav.groups')) : t('forum.back')}
    </Link>
  );
  const page = 'flex w-full max-w-2xl flex-col';

  if (!groupId) {
    return (
      <div className={`${page} gap-6`}>
        {back}
        <p className="text-text-secondary">{t('forum.noGroup')}</p>
      </div>
    );
  }
  if (module.isPending || forum.isPending) {
    return (
      <div className={`${page} gap-6`}>
        {back}
        <p className="text-text-secondary" role="status">
          {t('common.loading')}
        </p>
      </div>
    );
  }
  if (module.isError || forum.isError) {
    return (
      <div className={`${page} items-start gap-6`} role="alert">
        {back}
        <p className="text-destructive">
          {errorMessage(module.error ?? forum.error)}
        </p>
        <Button
          variant="outline"
          className="h-10 rounded-full px-4"
          onClick={() => {
            if (module.isError) void module.refetch();
            if (forum.isError) void forum.refetch();
          }}
        >
          {t('common.retry')}
        </Button>
      </div>
    );
  }

  const forumKey = { groupId, moduleId, moderate };
  const others = forum.data.filter((post) => post.user.id !== user?.id);
  const mine = forum.data.find((post) => post.user.id === user?.id);
  // Without a shared response of their own, the way to write one.
  const writeLink = !mine && !moderate && (
    <p className="text-text-secondary">
      {t('forum.notShared')}{' '}
      <Link
        to={`/app/modules/${moduleId}`}
        className="font-medium text-primary underline-offset-4 hover:underline"
      >
        {t('forum.write')}
      </Link>
    </p>
  );

  const questionList = (
    <ol className="border-t border-border">
      {module.data.questions.map((question, index) => (
        <li
          key={index}
          className="flex gap-3 border-b border-border py-2.5 leading-relaxed"
        >
          <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">
            {index + 1}
          </span>
          <span className="text-pretty">{question}</span>
        </li>
      ))}
    </ol>
  );

  return (
    <article className="flex flex-col gap-8">
      {back}
      {/* Like a desk, as on the module page: the brief on the left stays in
          view while the posts scroll on the right. On a phone the brief comes
          first, its questions folded into one quiet line. */}
      <div className="grid gap-10 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:gap-16">
        <div className="flex flex-col gap-7 xl:sticky xl:top-8 xl:self-start">
          <header className="flex flex-col gap-4">
            <h1 className="title-page">{module.data.title}</h1>
            <p className="text-lg leading-relaxed text-pretty text-text-secondary">
              {t(moderate ? 'forum.counselor.lead' : 'forum.lead')}
            </p>
          </header>

          {module.data.questions.length > 0 && (
            <>
              <section
                aria-labelledby="forum-questions"
                className="hidden flex-col gap-3 xl:flex"
              >
                <h2 id="forum-questions" className="font-medium">
                  {t('writing.questions')}
                </h2>
                {questionList}
              </section>
              <details className="group xl:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 border-y border-border text-text-secondary hover:text-foreground [&::-webkit-details-marker]:hidden">
                  {t('writing.questions')}
                  <ChevronDown
                    className="size-4 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                {questionList}
              </details>
            </>
          )}
        </div>

        <div className="flex max-w-[70ch] min-w-0 flex-col gap-12">
          {others.length === 0 ? (
            <p className="text-text-secondary">
              {t(moderate ? 'forum.counselor.empty' : 'forum.empty')}
            </p>
          ) : (
            <ol className="flex flex-col gap-12">
              {others.map((post, index) => (
                <li key={post.id}>
                  <Post post={post} forum={forumKey} first={index === 0} />
                </li>
              ))}
            </ol>
          )}

          {mine ? <Post post={mine} forum={forumKey} own /> : writeLink}
        </div>
      </div>
    </article>
  );
}

// Which forum a post sits in, and whether the reader moderates it.
type ForumKey = { groupId: string; moduleId: string; moderate: boolean };

// One member's response, then the comments under it and a place to add one,
// or for a counselor a way to remove each. The reader's own is named as
// theirs rather than by username.
function Post({
  post,
  forum,
  own = false,
  first = false,
}: {
  post: ForumPost;
  forum: ForumKey;
  own?: boolean;
  // the top of the feed: no line above it
  first?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const headingId = useId();
  const when = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const remove = useRemoveComment(forum.groupId, forum.moduleId);
  const [pending, setPending] = useState<string | null>(null);
  const audio = post.files.filter((f) => fileKind(f.mimeType) === 'audio');
  const images = post.files.filter((f) => fileKind(f.mimeType) === 'image');

  return (
    <section
      aria-labelledby={headingId}
      // a line between posts, none above the first
      className={cn(
        'flex flex-col gap-4',
        !first && 'border-t border-border pt-8',
      )}
    >
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={headingId} className="text-lg font-medium">
          {own ? t('forum.yours') : post.user.username}
        </h2>
        <span className="text-sm text-text-secondary">
          {when.format(new Date(post.updatedAt))}
        </span>
      </header>

      {post.text && (
        <p className="rounded-2xl border border-border bg-surface-raised px-6 py-5 font-body text-[17px] leading-8 whitespace-pre-line dark:bg-surface">
          {post.text}
        </p>
      )}

      {audio.length > 0 && (
        <ul className="flex flex-col gap-2">
          {audio.map((file, index) => (
            <li key={file.id}>
              <audio
                controls
                preload="metadata"
                src={fileUrl(file.id)}
                className="w-full"
                aria-label={t('attachments.recording', { n: index + 1 })}
              />
            </li>
          ))}
        </ul>
      )}

      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((file, index) => (
            <li key={file.id}>
              <a href={fileUrl(file.id)} target="_blank" rel="noreferrer">
                <img
                  src={fileUrl(file.id)}
                  alt={t('attachments.image', { n: index + 1 })}
                  className="aspect-square w-full rounded-2xl border border-border object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      )}

      {(post.comments.length > 0 || !forum.moderate) && (
        <div className="flex flex-col gap-4 border-l border-border pl-5">
          {post.comments.length > 0 && (
            <ul
              aria-label={t('forum.comments')}
              className="flex flex-col gap-4"
            >
              {post.comments.map((comment) => (
                <li
                  key={comment.id}
                  className="group/comment flex flex-col gap-1"
                >
                  {comment.author === null ? (
                    <p className="text-sm text-text-secondary italic">
                      {t('forum.removed')}
                    </p>
                  ) : (
                    <>
                      <div className="flex items-start gap-2">
                        <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-sm">
                          <span className="font-medium">
                            {comment.author.username}
                          </span>
                          <span className="text-text-secondary">
                            {when.format(new Date(comment.createdAt))}
                          </span>
                        </p>
                        {forum.moderate && (
                          // faint until the comment is pointed at or
                          // focused, and always on a touch screen
                          <button
                            type="button"
                            className="-my-1 shrink-0 rounded-md px-1.5 py-1 text-sm text-muted-foreground outline-none transition-opacity hover:text-foreground focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/comment:opacity-100"
                            aria-label={t('forum.counselor.remove.label', {
                              name: comment.author.username,
                            })}
                            onClick={() => setPending(comment.id)}
                          >
                            {t('forum.counselor.remove.short')}
                          </button>
                        )}
                      </div>
                      <p className="font-body leading-relaxed text-pretty whitespace-pre-line">
                        {comment.text}
                      </p>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!forum.moderate && (
            <CommentForm
              responseId={post.id}
              forum={forum}
              first={post.comments.length === 0}
            />
          )}
        </div>
      )}

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('forum.counselor.remove.title')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('forum.counselor.remove.body')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-full px-4">
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-10 rounded-full px-4"
              onClick={() =>
                pending &&
                remove.mutate(pending, {
                  onSuccess: () =>
                    toastSuccess(t('forum.counselor.remove.done')),
                  onError: toastError,
                })
              }
            >
              {t('forum.counselor.remove.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

// Writes a comment at the end of a response's thread. Enter sends, Shift and
// Enter starts a new line, as in messages.
function CommentForm({
  responseId,
  forum,
  first,
}: {
  responseId: string;
  forum: ForumKey;
  // no comments yet: invite the first one
  first: boolean;
}) {
  const { t } = useTranslation();
  const add = useAddComment(forum.groupId, forum.moduleId);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const submit = () => {
    const text = draft.trim();
    if (!text || add.isPending) return;
    add.mutate(
      { responseId, text },
      {
        // sent: the comment shows in its place and the field folds away
        onSuccess: () => {
          setDraft('');
          setOpen(false);
        },
        onError: toastError,
      },
    );
  };

  // The field waits behind a quiet button, so a forum of several posts is
  // not a stack of empty boxes.
  if (!open) {
    return (
      <Button
        variant="ghost"
        className="-ml-2.5 h-9 self-start rounded-lg px-2.5 text-text-secondary"
        onClick={() => setOpen(true)}
      >
        <MessageSquare className="size-4" aria-hidden="true" />
        {t(first ? 'forum.comment.first' : 'forum.comment.open')}
      </Button>
    );
  }
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        // opened on purpose, so the cursor is already there
        autoFocus
        rows={1}
        maxLength={5000}
        placeholder={t('forum.comment.placeholder')}
        aria-label={t('forum.comment.label')}
        className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl font-body text-base md:text-base"
      />
      <Button
        type="submit"
        size="icon"
        className="size-11 shrink-0 rounded-full"
        disabled={!draft.trim() || add.isPending}
        aria-busy={add.isPending}
        aria-label={t('forum.comment.send')}
      >
        <SendHorizontal className="size-5" />
      </Button>
    </form>
  );
}
