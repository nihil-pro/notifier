import { Announcement } from './Announcement.js';

const style = `
<style>
    [role="alertdialog"].announcement {
        font-family: system-ui;
        min-width: 200px;
        max-width: 300px;
        position: fixed; 
        box-shadow: rgba(99, 99, 99, 0.2) 0 2px 8px 0;
        border-radius: 1rem;
        border: none;
        padding-block: .5rem;
        padding-inline-start: .7rem;
        padding-inline-end: .5rem;
        display: flex;
        flex-direction: column;
        gap: .3rem;
        background-color: Canvas;
        inset: unset;
        & .announcement-message {
          white-space: pre;
          text-wrap: pretty;
        }
        header {
            display: flex;
            align-items: center;
            gap: .5rem;
            h1 {
                flex: 1;
                margin: 0;
                font-size: 1rem;
                font-weight: 600;
            }
            button {
                flex-shrink: 0;
                appearance: none;
                border: none;
                background: none;
                padding: 0;
                color: inherit;
                font-size: 1rem;
                height: 1.5rem;
                width: 1.5rem;
                display: grid;
                place-content: center;
                border-radius: 100%;
                cursor: pointer;
            }
        }
        &.top { top: calc(1rem + var(--stack-offset, 0px)) };
        &.bottom { bottom: calc(1rem + var(--stack-offset, 0px)) };
        &.start { left: 1rem };
        &.end { right: 1rem };
        &.warning-announcement { 
          background-color: #fed945; 
          & > h1 { 
            color: #000;
          }
        }
        &.error-announcement { 
          background-color: #fc3232; 
          color: #fff;
          & > h1 { 
            color: #fff;
          }
        }
        &.success-announcement { 
          background-color: #21ba72; 
          color: #fff;
          & > h1 { 
            color: #fff;
          }
        }
    }
</style>
`

interface AnnouncerConfig {
  /** Defaults to bottom */
  verticalAlignment?: 'top' | 'bottom';

  /** Defaults to end */
  horizontalAlignment?: 'start' | 'end';

  /** Defaults to infinity */
  autoHideDuration?: number;
}

export class Announcer {
  static #once = { once: true };

  vertical: 'top' | 'bottom';
  horizontal: 'start' | 'end';
  duration: AnnouncerConfig['autoHideDuration'];

  constructor(config: AnnouncerConfig) {
    this.vertical = config.verticalAlignment || 'bottom';
    this.horizontal = config.horizontalAlignment || 'end';
    this.duration = config.autoHideDuration;

    // @ts-ignore do not pollute DocumentEventMap
    document.addEventListener('announcement', this.onAnnouncement);

    const range = document.createRange();
    const styles = range.createContextualFragment(style);
    document.head.appendChild(styles);
  }

  onAnnouncement = (event: Announcement) => {
    if (!(event instanceof Announcement)) {
      console.warn('[Announcer]: event were ignored, because is an instance of Announcement', event);
      return;
    }

    if (!Announcer.#isAnnouncementUnique(event.message)) {
      console.warn('[Announcer]: event were ignored, because the same is announcement is visible', event);
      return;
    }

    const { announcement, close } = Announcer.#createAnnouncement(event, this.vertical, this.horizontal);

    let timeout = undefined;
    const duration = event.duration ?? this.duration;
    if (duration !== undefined) {
      timeout = setTimeout(() => {
        Announcer.#dismiss(announcement);
      }, duration)
    }

    close.addEventListener('click', () => {
      clearTimeout(timeout);
      Announcer.#dismiss(announcement);
    }, Announcer.#once);

    Announcer.#appendAnnouncement(announcement);
    announcement.showPopover();
    Announcer.#realign();
  }

  static #dismiss(announcement: HTMLDivElement) {
    announcement.remove();
    Announcer.#realign();
  }

  static #realign() {
    const active = document.querySelectorAll<HTMLDivElement>('[role="alertdialog"].announcement');
    const groups = new Map<string, HTMLDivElement[]>();
    for (const el of active) {
      const key = `${el.classList.contains('top') ? 'top' : 'bottom'}-${el.classList.contains('start') ? 'start' : 'end'}`;
      const group = groups.get(key);
      if (group) {
        group.push(el);
      } else {
        groups.set(key, [el]);
      }
    }

    const gap = parseFloat(getComputedStyle(document.documentElement).fontSize) / 2;
    for (const group of groups.values()) {
      const ordered = group[0].classList.contains('top') ? group.reverse() : group;
      let offset = 0;
      for (const el of ordered) {
        el.style.setProperty('--stack-offset', `${offset}px`);
        offset += el.offsetHeight + gap;
      }
    }
  }

  static #isAnnouncementUnique(message: string) {
    const active = document.querySelectorAll<HTMLDivElement>('[role="alertdialog"].announcement');
    if (active.length === 0) return true;
    let unique = true;
    for (let i = 0; i < active.length; i++) {
      if (active[i].querySelector<HTMLDivElement>('.announcement-message')?.innerText === message) {
        unique = false;
        break;
      }
    }
    return unique;
  }

  static #createAnnouncement(event: Announcement, vertical: 'top' | 'bottom', horizontal: 'start' | 'end') {
    const id = crypto.randomUUID();
    const announcement = document.createElement('div');
    announcement.setAttribute('popover', 'manual');
    announcement.setAttribute('role', 'alertdialog');
    announcement.setAttribute('aria-labelledby', `${id}-title`);
    announcement.setAttribute('aria-describedby', `${id}-description`);
    announcement.setAttribute('aria-modal', 'true');
    announcement.classList.add('announcement', `${event.severity}-announcement`, vertical, horizontal);

    const close = document.createElement('button');
    close.textContent = '✕';

    const title = document.createElement('h1');
    title.textContent = event.title || '';
    title.setAttribute('id', `${id}-title`);

    const description = document.createElement('div');
    description.classList.add('announcement-message');
    description.textContent = event.message;
    description.setAttribute('id', `${id}-description`);

    const header = document.createElement('header');
    header.append(title, close);
    announcement.append(header, description);
    return { announcement, close };
  }

  static #appendAnnouncement(announcement: HTMLDivElement) {
    let node = document.documentElement;
    const dialog = document.querySelector<HTMLDialogElement>('dialog:modal');
    if (dialog) {
      node = dialog;
      dialog.addEventListener('close', () => Announcer.#dismiss(announcement), Announcer.#once);
    }

    node.appendChild(announcement);
  }
}
