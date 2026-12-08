
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAOdyFtVEoAeVd1TnWjaXRkPBPTz9oHKQ",
  authDomain: "sk-kgn-team.firebaseapp.com",
  projectId: "sk-kgn-team",
  storageBucket: "sk-kgn-team.firebasestorage.app",
  messagingSenderId: "228612697498",
  appId: "1:228612697498:web:a304b57bf5a59d2933de23"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title =
    payload.notification && payload.notification.title
      ? payload.notification.title
      : "SK KGN TEAM";

  const options = {
    body:
      payload.notification && payload.notification.body
        ? payload.notification.body
        : "Your complaint has an update.",
    icon: "https://www.skkgnteam.in/Logo.jpg",
    data: payload.data || {}
  };

  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    clients.openWindow("https://www.skkgnteam.in/")
  );
});
