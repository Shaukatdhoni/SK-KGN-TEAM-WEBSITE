self.addEventListener("install", () => {
  console.log("SK KGN Service Worker Installed");
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});