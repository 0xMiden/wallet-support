import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, MouseEvent } from 'react';
import { scanForSecrets } from '../../worker/feedback/src/lib/secret-scan';
import { AskError, MAX_FOLLOW_UPS, MAX_QUESTION_CHARS, answerBlocks, askQuestion } from './ask';
import type { AskErrorKind, AskSource, AskTurn } from './ask';
import logo from './assets/bread-logo.svg';
import { ArrowIcon } from './HelpCenterHome';
import { CONTACT_SUPPORT_URL } from './links';
import type { HelpCenterPlatform } from './types';
import './ask.css';

export const ASSISTANT_NAME = 'Bread Assistant';

interface QuestionEntry { readonly kind: 'question'; readonly text: string }
interface AnswerEntry {
  readonly kind: 'answer';
  readonly answered: boolean;
  readonly text: string;
  readonly sources: readonly AskSource[];
  readonly offerSupport: boolean;
  readonly signature: string;
}
type Entry = QuestionEntry | AnswerEntry;

type Notice = 'kept-back' | 'blocked' | Exclude<AskErrorKind, 'limit' | 'ended'> | null;

const NOTICES: Readonly<Record<Exclude<Notice, null | 'done-for-today'>, string>> = {
  // Caught on this device: it never left it.
  'kept-back':
    "That looks like a recovery phrase or key, so it wasn't sent. Never share it with anyone, including Bread support.",
  // Caught by the server's own check, which runs as well: it reached Bread, but was not answered or kept.
  blocked:
    "That looks like a recovery phrase or key, so it wasn't answered or kept. Never share it with anyone, including Bread support.",
  'rate-limited': "You've asked a lot of questions in the last hour. Try again later, or contact support.",
  busy: `${ASSISTANT_NAME} is busy right now. Try again later, search the Help Center, or contact support.`,
  unavailable: `${ASSISTANT_NAME} isn't available right now. Search the Help Center, or contact support.`,
  invalid: "That question couldn't be sent. Shorten it and try again."
};

/** The notices that point to a person: they carry the Contact Support link too. */
const OFFERS_SUPPORT: ReadonlySet<Notice> = new Set<Notice>(['rate-limited', 'busy', 'done-for-today', 'unavailable']);

/**
 * The daily limit lifts at 00:00 UTC, given in the reader's own clock: that is
 * 9:00 AM in Tokyo and 7:00 PM in New York. Without the time it is a plain busy.
 */
function noticeText(notice: Exclude<Notice, null>, until: Date | null): string {
  if (notice !== 'done-for-today') return NOTICES[notice];
  if (!until) return NOTICES.busy;
  const time = until.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${ASSISTANT_NAME} has answered all the questions it can for today. It's back at ${time}. Until then, search the Help Center or contact support.`;
}

/** A new tab on purpose: the contact form is a page of its own, and opening it here would end the chat. */
function ContactSupportLink() {
  return (
    <a className="help-ask-contact" href={CONTACT_SUPPORT_URL} target="_blank" rel="noopener noreferrer">
      Contact Support<ArrowIcon />
    </a>
  );
}

/**
 * When the panel fills the screen (ask.css): a phone held upright, or a short
 * screen on its side. There it is modal, and the page behind it is made inert.
 */
const FULL_SCREEN = '(max-width: 620px), (max-height: 500px) and (orientation: landscape)';

/** What the server is sent: the conversation so far, never a blocked question. */
function history(entries: readonly Entry[]): AskTurn[] {
  return entries.map(entry =>
    entry.kind === 'question'
      ? { role: 'user', content: entry.text }
      : { role: 'assistant', content: entry.text, signature: entry.signature }
  );
}

function Avatar() {
  return (
    <span className="help-ask-avatar" aria-hidden="true">
      <img src={logo} alt="" />
    </span>
  );
}

function ChatIcon() {
  return (
    <svg className="help-ask-icon" aria-hidden="true" viewBox="0 0 24 24">
      <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
      <path d="M8 11h.01M12 11h.01M16 11h.01" />
    </svg>
  );
}

function CloseIcon() {
  return <svg className="help-ask-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>;
}

function MinimiseIcon() {
  return <svg className="help-ask-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 12h12" /></svg>;
}

/** React 18 does not know `inert` yet; passed as an empty string it is set as a plain attribute. */
const inertWhile = (on: boolean) => (on ? ({ inert: '' } as Record<string, string>) : {});

/**
 * Makes everything on the page except `keep` inert: each sibling of `keep` and
 * of every element above it, up to <body>. Returns the undo. Elements that were
 * already inert are left as they were.
 */
function inertOutside(keep: HTMLElement): () => void {
  const made: Element[] = [];
  for (let node: HTMLElement | null = keep; node && node !== document.body; node = node.parentElement) {
    for (const sibling of Array.from(node.parentElement?.children ?? [])) {
      if (sibling === node || sibling.hasAttribute('inert') || sibling.tagName === 'SCRIPT') continue;
      sibling.setAttribute('inert', '');
      made.push(sibling);
    }
  }
  return () => { for (const element of made) element.removeAttribute('inert'); };
}

/** The focused element is the page itself, or inside `container`: a safe place to move focus from. */
const focusIsIdleOrIn = (container: HTMLElement | null) =>
  document.activeElement === document.body || document.activeElement === null || !!container?.contains(document.activeElement);

/** Browsers without `field-sizing: content` grow the question field by script instead. */
const FIELD_SIZING = typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content');

function fitField(field: HTMLTextAreaElement | null) {
  if (FIELD_SIZING || !field) return;
  field.style.height = 'auto';
  field.style.height = `${field.scrollHeight}px`;
}

function Answer({ entry, onFollowLink }: { readonly entry: AnswerEntry; readonly onFollowLink: (event: MouseEvent<HTMLAnchorElement>, href: string) => void }) {
  return (
    <li className="help-ask-answer">
      <span className="help-center-visually-hidden">{ASSISTANT_NAME}: </span>
      {answerBlocks(entry.text).map((block, index) =>
        block.kind === 'paragraph'
          ? <p key={index}>{block.text}</p>
          : <ol key={index} start={block.start}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ol>
      )}
      {entry.answered && entry.sources.length > 0 ? (
        <div className="help-ask-sources">
          <p className="help-ask-sources-label">From the Help Center</p>
          <ul>
            {entry.sources.map(source => (
              // A bare #route: the page's own address and settings (?platform=, ?q=) stay, so
              // following it is a step inside the Help Center, not a reload that ends the chat.
              <li key={source.id}><a href={source.href} onClick={event => onFollowLink(event, source.href)}>{source.title}</a></li>
            ))}
          </ul>
        </div>
      ) : entry.offerSupport ? (
        <ContactSupportLink />
      ) : null}
    </li>
  );
}

export interface AskAssistantProps {
  readonly platform: HelpCenterPlatform;
}

/**
 * Bread Assistant: a floating "Ask a Question" button that opens a chat panel,
 * answered from the Help Center articles.
 *
 * On a wide screen the panel is not modal, so the article behind it stays
 * readable and usable. Where it fills the screen (a phone, or a short screen on
 * its side) it is modal and the page behind it is inert, as it is behind the
 * "End chat?" question at any size. It is mounted once by the Help Center
 * shell, so the conversation survives opening a cited article.
 *
 * A question is checked for a recovery phrase on this device before it is sent;
 * the server checks again. Answers are plain text, rendered as text, and their
 * links come from the server's own article list. A conversation allows
 * MAX_FOLLOW_UPS questions after the first; the server enforces the same limit
 * and says how many are left.
 */
export function AskAssistant({ platform }: AskAssistantProps) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [limitReached, setLimitReached] = useState(false);
  const [ended, setEnded] = useState(false);
  const [serverLeft, setServerLeft] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  /** When the daily limit lifts, for the done-for-today notice. */
  const [liftsAt, setLiftsAt] = useState<Date | null>(null);
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [fullScreen, setFullScreen] = useState(() => window.matchMedia?.(FULL_SCREEN).matches ?? false);
  // Bumped when a chat ends, so an answer still on its way to the old chat is dropped.
  const conversation = useRef(0);
  const request = useRef<AbortController | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLButtonElement>(null);
  const confirmTitleId = useId();
  const launcherRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const titleId = useId();

  const asked = entries.filter(entry => entry.kind === 'question').length;
  // The server's count once it has given one; until then, the page's own.
  const followUpsLeft = serverLeft ?? Math.max(0, MAX_FOLLOW_UPS - Math.max(0, asked - 1));
  const closed = ended || limitReached || (asked > 0 && followUpsLeft === 0);
  const modal = open && (fullScreen || confirmingEnd);

  // Follows the screen: the panel is modal only while it fills it.
  useEffect(() => {
    const query = window.matchMedia?.(FULL_SCREEN);
    if (!query) return;
    const update = () => setFullScreen(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  // While modal, nothing behind the panel can be reached by Tab, swipe or a screen reader.
  useEffect(() => {
    if (!modal || !panelRef.current) return;
    return inertOutside(panelRef.current);
  }, [modal]);

  // Opening puts the reader in the question field, or on End chat once the chat can take no more.
  useEffect(() => {
    if (!open) return;
    if (closed) endRef.current?.focus();
    else inputRef.current?.focus();
    // Only on opening: later changes move focus themselves.
  }, [open]);

  // The newest message stays in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [entries, pending, notice, open]);

  // The field shrinks back when it is emptied, where the browser cannot size it itself.
  useEffect(() => { fitField(inputRef.current); }, [draft]);

  /** Minimise: the panel goes, the conversation stays for when the reader comes back. */
  const close = () => {
    setOpen(false);
    // Focus goes back to the control that opened the panel, not to the top of the page.
    requestAnimationFrame(() => launcherRef.current?.focus());
  };

  /**
   * Ending a chat clears it, which cannot be undone, so it is confirmed first,
   * but only when there is something to lose: an empty chat just closes.
   */
  const askToEnd = () => {
    if (entries.length === 0 && !limitReached && !ended && !draft.trim()) {
      close();
      return;
    }
    setConfirmingEnd(true);
  };

  const endChat = () => {
    conversation.current += 1;
    // An answer still on its way is no longer wanted: stop it, so it is not paid for or counted.
    request.current?.abort();
    request.current = null;
    setEntries([]);
    setLimitReached(false);
    setEnded(false);
    setServerLeft(null);
    setDraft('');
    setNotice(null);
    setPending(false);
    setConfirmingEnd(false);
    close();
  };

  const keepChatting = () => {
    setConfirmingEnd(false);
    requestAnimationFrame(() => endRef.current?.focus());
  };

  // The safe answer has focus when the question appears.
  useEffect(() => {
    if (confirmingEnd) keepRef.current?.focus();
  }, [confirmingEnd]);

  /**
   * A cited article. On a full screen the panel covers the article, so it steps
   * aside and the article takes focus. An article that is already open does not
   * change the address, so it is brought into view instead.
   */
  const followLink = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    const already = window.location.hash === href;
    if (already) {
      event.preventDefault();
      window.scrollTo({ top: 0 });
    }
    if (!fullScreen) return;
    setOpen(false);
    requestAnimationFrame(() => document.getElementById('help-center-content')?.focus());
  };

  /** After an answer or a refusal: back to the field, unless the reader has moved on. */
  const settleFocus = (nowClosed: boolean) => {
    requestAnimationFrame(() => {
      if (!focusIsIdleOrIn(panelRef.current)) return;
      if (nowClosed) endRef.current?.focus();
      else inputRef.current?.focus();
    });
  };

  const send = async () => {
    const question = draft.trim();
    if (!question || pending || closed) return;

    // Checked here first, so a recovery phrase never leaves this device. It is
    // not shown in the conversation or announced, and the field is cleared.
    if (scanForSecrets(question).length > 0) {
      setDraft('');
      setNotice('kept-back');
      settleFocus(false);
      return;
    }

    const before = entries;
    const thisConversation = conversation.current;
    const controller = new AbortController();
    request.current = controller;
    setNotice(null);
    setPending(true);
    setEntries([...before, { kind: 'question', text: question }]);
    setDraft('');

    let nowClosed = false;
    try {
      const result = await askQuestion(platform, [...history(before), { role: 'user', content: question }], controller.signal);
      if (conversation.current !== thisConversation) return;
      if (result.status === 'blocked') {
        // The question is taken off the screen as well as out of the
        // conversation: a recovery phrase should not stay on display.
        setEntries(before);
        setNotice('blocked');
      } else {
        setEntries([...before, { kind: 'question', text: question }, { kind: 'answer', answered: result.answered, text: result.answer, sources: result.sources, offerSupport: result.offerSupport, signature: result.signature }]);
        if (result.followUpsLeft !== null) {
          setServerLeft(result.followUpsLeft);
          nowClosed = result.followUpsLeft === 0;
        }
      }
    } catch (error) {
      if (conversation.current !== thisConversation) return;
      setEntries(before);
      const kind = error instanceof AskError ? error.kind : 'unavailable';
      if (kind === 'limit') {
        setLimitReached(true);
        nowClosed = true;
      } else if (kind === 'ended') {
        // The server no longer accepts this conversation (it is over a day old, or
        // the service changed its key). Retrying cannot help: the chat has to end.
        setEnded(true);
        nowClosed = true;
      } else {
        setDraft(question);
        setNotice(kind);
        setLiftsAt(error instanceof AskError ? error.until ?? null : null);
      }
    } finally {
      if (conversation.current === thisConversation) {
        request.current = null;
        setPending(false);
        settleFocus(nowClosed);
      }
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send();
  };

  // Enter sends, Shift+Enter starts a new line, as in most chat boxes.
  const onInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  };

  // Esc minimises; while "End chat?" is showing, it answers No. Not while a
  // character is still being composed (Japanese, Chinese, Korean input), where
  // Esc cancels the composition.
  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
    event.stopPropagation();
    if (confirmingEnd) keepChatting();
    else close();
  };

  // Counted down only near the end; a running count from 30 is noise.
  const status = ended
    ? "This chat can't continue. End it to start a new one"
    : asked === 0 || (!closed && followUpsLeft > 5)
      ? null
      : closed
        ? 'That is the limit for this conversation. End the chat to start a new one'
        : `${followUpsLeft} follow-up ${followUpsLeft === 1 ? 'question' : 'questions'} left`;

  return (
    <>
      <button
        ref={launcherRef}
        className="help-ask-launcher"
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        hidden={open}
        onClick={() => setOpen(true)}
      >
        <ChatIcon /><span className="help-ask-launcher-label">Ask a Question</span>
      </button>

      <div
        ref={panelRef}
        id={panelId}
        className={`help-ask${confirmingEnd ? ' is-confirming' : ''}`}
        role="dialog"
        aria-modal={modal ? 'true' : 'false'}
        aria-labelledby={titleId}
        hidden={!open}
        onKeyDown={onPanelKeyDown}
      >
        <div className="help-ask-header" {...inertWhile(confirmingEnd)}>
          <h2 id={titleId}>Ask a Question</h2>
          <button className="help-ask-tool" type="button" onClick={close} title="Minimise">
            <MinimiseIcon /><span className="help-center-visually-hidden">Minimise, and keep the chat</span>
          </button>
          <button ref={endRef} className="help-ask-tool" type="button" onClick={askToEnd} title="End chat">
            <CloseIcon /><span className="help-center-visually-hidden">End chat</span>
          </button>
        </div>

        <div className="help-ask-body" ref={logRef} {...inertWhile(confirmingEnd)}>
          <div className="help-ask-intro">
            <Avatar />
            <p className="help-ask-intro-name">{ASSISTANT_NAME}</p>
            <p className="help-ask-safety" role="note">
              <strong>Never share your recovery phrase.</strong> Bread will never ask for it, or for your password or keys.
            </p>
          </div>

          <ol className="help-ask-log" aria-live="polite" aria-busy={pending}>
            <li className="help-ask-answer">
              <span className="help-center-visually-hidden">{ASSISTANT_NAME}: </span>
              <p>Hi! How can I help you with Bread Wallet today?</p>
            </li>
            {entries.map((entry, index) =>
              entry.kind === 'question' ? (
                <li className="help-ask-question" key={index}>
                  <span className="help-center-visually-hidden">You asked: </span>{entry.text}
                </li>
              ) : (
                <Answer key={index} entry={entry} onFollowLink={followLink} />
              )
            )}
            {pending ? <li className="help-ask-pending">Finding an answer…</li> : null}
          </ol>

          {notice ? (
            <div className="help-ask-notice" role="alert">
              <p>{noticeText(notice, liftsAt)}</p>
              {OFFERS_SUPPORT.has(notice) ? <ContactSupportLink /> : null}
            </div>
          ) : null}
        </div>

        <div className="help-ask-footer" {...inertWhile(confirmingEnd)}>
          <form className="help-ask-form" onSubmit={submit}>
            <label className="help-center-visually-hidden" htmlFor={`${panelId}-input`}>Your question</label>
            <textarea
              id={`${panelId}-input`}
              ref={inputRef}
              rows={1}
              maxLength={MAX_QUESTION_CHARS}
              value={draft}
              onChange={event => setDraft(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder={asked === 0 ? `Ask ${ASSISTANT_NAME} anything` : 'Ask a follow-up question'}
              disabled={closed}
              autoComplete="off"
            />
            <button className="help-ask-submit" type="submit" disabled={pending || closed || !draft.trim()}>
              <span className="help-center-visually-hidden">Send question</span><ArrowIcon />
            </button>
          </form>
          <p className="help-ask-meta">
            {/* Always present, so a change to it is announced: the countdown, the limit, a chat that can't continue. */}
            <span role="status">{status ? `${status}. ` : ''}</span>
            {ASSISTANT_NAME} is AI and can make mistakes. Check the linked articles.
          </p>
        </div>

        {confirmingEnd ? (
          <div className="help-ask-confirm-scrim">
            <div className="help-ask-confirm" role="alertdialog" aria-labelledby={confirmTitleId} aria-describedby={`${confirmTitleId}-note`}>
              <p className="help-ask-confirm-title" id={confirmTitleId}>End chat?</p>
              <p className="help-ask-confirm-note" id={`${confirmTitleId}-note`}>This clears the conversation.</p>
              <div className="help-ask-confirm-actions">
                <button type="button" onClick={endChat}>Yes</button>
                <button ref={keepRef} type="button" onClick={keepChatting}>No</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
