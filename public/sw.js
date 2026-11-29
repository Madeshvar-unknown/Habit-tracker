/* Reminder notifications for the habit tracker.
 *
 * The worker only handles a click on a notification: it focuses the app, or
 * opens it, and closes the notification. It never intercepts a request, so it
 * cannot serve a stale page.
 */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of windows) {
        if ("focus" in client) {
          await client.focus();
          return;
        }
      }

      await self.clients.openWindow("/");
    })(),
  );
});
