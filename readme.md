## Notifier

A modern alternative to Notistack (or similar).
- Framework-agnostic
- Zero dependencies
- Extra-small size
- Customizable
- ESM only

![example](notifications.png "Title")


### Usage
```js
// Import in your index.js/ts
import { Announcer } from 'light-notifier'
new Announcer({})

// Somewhere in your code
import { Announcement } from 'light-notifier'
new Announcement({ message: 'Default notification' })
// That's all 😎
```

### Configuration
```js
// The announcer itself
import { Announcer } from 'light-notifier'

// Defaults: verticalAlignment = 'bottom', horizontalAlignment = 'end',
// autoHideDuration = infinity (visible until closed)

// top-left
new Announcer({ verticalAlignment: 'top', horizontalAlignment: 'start' })

// top-right
new Announcer({ verticalAlignment: 'top' })

// bottom-left
new Announcer({ horizontalAlignment: 'start' })

// bottom-right with auto-hide
new Announcer({ autoHideDuration: 3000 })


// The announcement
import { Announcement } from 'light-notifier'
new Announcement({
  title: 'Optional title',
  message: 'Notification text',
  type: 'success', // 'error' | 'success' | 'warning' | 'info' (default)
  duration: 3000   // takes precedence over Announcer autoHideDuration
})
```

An announcement is a DOM event: dispatching it via `new Announcement(...)` is enough,
the `Announcer` instance listens on `document` and renders the toast.
The same message is never shown twice while its toast is visible.
Toasts stack at the configured corner: each new one appears above the previous
with a small gap; when one is closed (or auto-hides), the rest realign.

### Customization
```css
/* Somewhere in your css */
[role="alertdialog"].announcement {
    /*  Customize me  */
    &.warning-announcement {  }
    &.error-announcement {  }
    &.success-announcement {  }

    /*  Alignment classes applied from the Announcer config  */
    &.top {  }
    &.bottom {  }
    &.start {  }
    &.end {  }

    header {
        /*  Flexible header: title + close button  */
        h1 {  }
        button {  } /*  Always visible close button  */
    }

    .announcement-message {  }
}
```

### FAQ
- <b>Does it work on {Some-browser-version}</b><br/>
  It works anywhere, where the Popover API is supported. See the [Caniuse](https://caniuse.com/mdn-api_htmlelement_showpopover).<br/>
  Chromium > 114; Safari > 17; Opera > 100; Firefox > 125 e.t.c
- <b>Can I add some html to announcement?</b> <br />
  Not in this library. The announcement should be simple.
  If you need something more complicated, use dialog instead.<br/>
- <b>CommonJS?</b><br/>
  No, the package is ESM only. Use `import` (or dynamic `import()`).

You can open an issue,
or vote for an existing one about adding an icon for announcement,
similar to [Notification](https://developer.mozilla.org/en-US/docs/Web/API/Notification)
