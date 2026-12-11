interface AnnouncementInit {
  /** A short title */
  title?: string;

  /** Announcement message */
  message: string;

  /** Announcement type */
  severity?: 'error' | 'success' | 'warning' | 'info';

  /** Announcement visibility duration in ms */
  duration?: number;
}

/** Announces the user within toast */
export class Announcement extends Event {
  title: string | undefined;
  message: string;
  severity: AnnouncementInit['severity'];
  duration?: number;

  constructor(init: AnnouncementInit) {
    super('announcement');
    this.title = init.title;
    this.message = init.message;
    this.severity = init.severity || 'info';
    this.duration = init.duration;
    document.dispatchEvent(this);
  }
}
