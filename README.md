# Notification

A lightweight JavaScript library for displaying in-browser notifications.

## Features

- Default, success, error, and warning notifications
- Automatic dismissal with a configurable duration
- Optional action button
- Pause the dismissal timer while hovering
- Accessible status and alert roles
- Automatically loads the accompanying stylesheet

## Installation

Download or clone this repository and place both `notification.js` and `notification.css` in your project.

```bash
git clone https://github.com/lorinruetsche/notification.git
```

The library is an ES module. Import it from your application:
``` JavaScript
import { showNotification } from "./notification/notification.js";
```

The stylesheet loads automatically the first time you show a notification. You can edit `notification.css` to customize the notification styles. Keep it next to `notification.js`, or use the stylesheetUrl option to point to a different stylesheet.


## Usage
``` JavaScript
import { showNotification } from "./notification/notification.js";

await showNotification("Your changes have been saved.", {
  type: "success",
});
```

## Notification types
``` JavaScript
await showNotification("Something went wrong.", {
  type: "error",
});

await showNotification("Your session will expire soon.", {
  type: "warning",
});

await showNotification("You have a new message.");
```
Supported types are `default`, `success`, `error`, and `warning`.

## Options
``` JavaScript
await showNotification("Appointment saved.", {
  type: "success",
  duration: 6000,
  closeOnClick: false,
  pauseOnHover: true,
  action: {
    label: "View",
    onClick: () => {
      window.location.href = "/appointments";
    },
  },
});
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `string` | `"default"` | Notification style: `"default"`, `"success"`, `"error"`, or `"warning"`. |
| `duration` | `number` | `5000` | Display time in milliseconds. Use `0` to disable automatic dismissal. |
| `action` | `{ label, onClick }` | — | Optional action button. `onClick` can be asynchronous. |
| `closeOnClick` | `boolean` | `true` | Dismiss the notification when its body is clicked. |
| `pauseOnHover` | `boolean` | `true` | Pause the timer while the pointer is over the notification. |
| `stylesheetUrl` | `string` | URL of `notification.css` beside the module | Override the stylesheet location. |
| `containerId` | `string` | `"notification-container"` | ID used for the notification container. |
| `closeLabel` | `string` | `"Close notification"` | Accessible label for the close button. |

`showNotification(message, options)` returns a promise that resolves to the created notification element.

## Global configuration
Use `configureNotifications()` to set defaults for notifications:
``` JavaScript
import {
  configureNotifications,
  showNotification,
} from "./notification/notification.js";

configureNotifications({
  duration: 4000,
  pauseOnHover: true,
});


await showNotification("Welcome back!");
```

Options passed to `showNotification()` override the configured defaults for that notification.

## License
This project is licensed under the MIT License. See LICENSE.