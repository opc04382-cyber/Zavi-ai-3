export type NotificationTone = "info" | "success" | "error";

export type AppNotificationDetail = {
  id: string;
  message: string;
  tone: NotificationTone;
};

export const APP_NOTIFY_EVENT = "zavi:notify";

export function notifyApp(
  message: string,
  tone: NotificationTone = "info",
): void {
  if (typeof window === "undefined") {
    return;
  }

  const detail: AppNotificationDetail = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    message,
    tone,
  };

  window.dispatchEvent(
    new CustomEvent<AppNotificationDetail>(APP_NOTIFY_EVENT, { detail }),
  );
}
