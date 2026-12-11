interface AnnouncementInit {
  /** A short title */
  title?: string;

  /** Announcement message */
  message: string;

  /** Announcement type */
  type?: 'error' | 'success' | 'warning' | 'info';

  /** Announcement visibility duration in ms */
  duration?: number;
}

/** Announces the user within toast */
export class Announcement extends Event {
  title: string | undefined;
  message: string;
  severity: AnnouncementInit['type'];
  duration?: number;

  constructor(init: AnnouncementInit) {
    super('announcement');
    this.title = init.title;
    this.message = init.message;
    this.severity = init.type || 'info';
    this.duration = init.duration;
    document.dispatchEvent(this);
  }
}
