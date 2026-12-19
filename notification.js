/**
 * Notification library
 *
 * Usage:
 *   showNotification("Saved");
 *
 *   showNotification("Could not save", {
 *     type: "error",
 *     duration: 6000,
 *   });
 *
 *   showNotification("Appointment saved", {
 *     type: "success",
 *     action: {
 *       label: "View",
 *       onClick: () => {
 *         window.location.href = "/appointments";
 *       },
 *     },
 *   });
 *
 * Options:
 *   type           "default", "success", "error", or "warning". Default: "default".
 *   duration       Display time in milliseconds. Default: 5000.
 *   action         Optional { label, onClick } action button.
 *   closeOnClick   Dismiss when the notification body is clicked. Default: true.
 *   pauseOnHover   Pause on hover and restart with the full duration on leave.
 *                  Default: true.
 *
 * The stylesheet is loaded automatically on first use. By default, it is
 * expected next to this JavaScript file.
 */

const DEFAULTS = Object.freeze({
  type: "default",
  duration: 5000,
  closeOnClick: true,
  pauseOnHover: true,
  stylesheetUrl: new URL("./notification.css", import.meta.url).href,
  containerId: "notification-container",
  closeLabel: "Close notification",
});

const VALID_TYPES = new Set(["default", "success", "error", "warning"]);
const REMOVE_ANIMATION_FALLBACK_MS = 400;

let settings = { ...DEFAULTS };
let stylesheetPromise;

export function configureNotifications(options = {}) {
  settings = {
    ...settings,
    ...options,
  };

  // If the stylesheet URL changes, allow the new stylesheet to be loaded.
  if (options.stylesheetUrl) {
    stylesheetPromise = undefined;
  }
}

function loadStylesheet() {
  if (stylesheetPromise) return stylesheetPromise;

  const href = new URL(settings.stylesheetUrl, import.meta.url).href;
  const existingLink = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .find((link) => link.href === href);

  if (existingLink) {
    stylesheetPromise = Promise.resolve();
    return stylesheetPromise;
  }

  stylesheetPromise = new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = resolve;
    link.onerror = () => {
      stylesheetPromise = undefined;
      reject(new Error(`Could not load notification stylesheet: ${href}`));
    };

    document.head.append(link);
  });

  return stylesheetPromise;
}

function getContainer() {
  let container = document.getElementById(settings.containerId);

  if (!container) {
    container = document.createElement("div");
    container.id = settings.containerId;
    container.setAttribute("aria-live", "polite");
    container.setAttribute("aria-relevant", "additions");
    document.body.append(container);
  }

  return container;
}

function removeNotification(notification) {
  if (notification.classList.contains("removing")) return;

  notification.classList.add("removing");

  let fallbackTimer;

  const finishRemoval = (event) => {
    if (event && event.target !== notification) return;

    clearTimeout(fallbackTimer);
    notification.remove();
  };

  notification.addEventListener("animationend", finishRemoval);
  fallbackTimer = setTimeout(
    () => finishRemoval(),
    REMOVE_ANIMATION_FALLBACK_MS,
  );
}

function createButton(className, label, text) {
  const button = document.createElement("button");
  button.className = className;
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.textContent = text;
  return button;
}

function normalizeOptions(options) {
  const normalized = {
    ...settings,
    ...options,
  };

  normalized.type = VALID_TYPES.has(normalized.type)
    ? normalized.type
    : "default";

  normalized.duration = Number.isFinite(normalized.duration)
    ? Math.max(0, normalized.duration)
    : settings.duration;

  return normalized;
}

/**
 * Shows a notification.
 *
 * @param {string} message Message text. It is rendered as text, not HTML.
 * @param {object} [options] Notification options.
 * @param {"default"|"success"|"error"|"warning"} [options.type="default"]
 * @param {number} [options.duration=5000] Display duration in milliseconds.
 * @param {{label: string, onClick: Function}} [options.action]
 * @param {boolean} [options.closeOnClick=true]
 * @param {boolean} [options.pauseOnHover=true]
 * @returns {Promise<HTMLElement>} The created notification element.
 */
export async function showNotification(message, options = {}) {
  if (document.readyState === "loading" || !document.body || !document.head) {
    await new Promise((resolve) => {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });
  }

  const config = normalizeOptions(options);

  await loadStylesheet();

  const container = getContainer();
  const notification = document.createElement("div");
  const content = document.createElement("div");
  const messageElement = document.createElement("span");
  const closeButton = createButton(
    "close-btn",
    config.closeLabel,
    "×",
  );
  const progressBar = document.createElement("div");
  const progressIndicator = document.createElement("div");

  notification.className = `notification ${config.type}`;
  notification.setAttribute(
    "role",
    config.type === "error" ? "alert" : "status",
  );

  content.className = "notification-content";

  messageElement.className = "notification-message";
  messageElement.textContent = String(message);

  content.append(messageElement, closeButton);
  notification.append(content);

  const actionIsValid =
    config.action &&
    typeof config.action.label === "string" &&
    typeof config.action.onClick === "function";

  if (actionIsValid) {
    const actions = document.createElement("div");
    const actionButton = document.createElement("button");

    actions.className = "notification-actions";
    actionButton.className = "notification-action";
    actionButton.type = "button";
    actionButton.textContent = config.action.label;

    actionButton.addEventListener("click", async (event) => {
      event.stopPropagation();
      clearTimeout(timeoutId);
      actionButton.disabled = true;

      try {
        await config.action.onClick();
        dismiss();
      } catch (error) {
        console.error("Notification action failed:", error);
        actionButton.disabled = false;
        if (!isPaused) startTimer();
      }
    });

    actions.append(actionButton);
    notification.append(actions);
  }

  progressBar.className = "progress-bar";
  progressBar.setAttribute("aria-hidden", "true");

  progressIndicator.className = "progress-indicator";
  progressBar.append(progressIndicator);
  notification.append(progressBar);

  container.append(notification);

  let timeoutId;
  let isPaused = false;
  let isDismissing = false;

  function dismiss() {
    if (isDismissing) return;

    isDismissing = true;
    clearTimeout(timeoutId);
    removeNotification(notification);
  }

  function resetProgress() {
    progressIndicator.style.animation = "none";
    progressIndicator.style.transform = "scaleX(1)";
    void progressIndicator.offsetWidth;
  }

  function startTimer() {
    clearTimeout(timeoutId);
    isPaused = false;

    resetProgress();

    progressIndicator.style.transform = "";
    progressIndicator.style.animation =
      `notification-shrink ${config.duration}ms linear forwards`;

    timeoutId = setTimeout(dismiss, config.duration);
  }

  closeButton.addEventListener("click", (event) => {
    event.stopPropagation();
    dismiss();
  });

  if (config.closeOnClick) {
    notification.addEventListener("click", dismiss);
  }

  if (config.pauseOnHover) {
    notification.addEventListener("mouseenter", () => {
      if (isDismissing) return;

      isPaused = true;
      clearTimeout(timeoutId);
      resetProgress();
    });

    notification.addEventListener("mouseleave", () => {
      if (isDismissing || !isPaused) return;

      startTimer();
    });
  }

  startTimer();

  return notification;
}