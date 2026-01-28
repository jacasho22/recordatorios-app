/**
 * Service Worker - PWA offline support y notificaciones
 * Version: 1.0.0
 */

const CACHE_NAME = "reminders-v1";
const OFFLINE_URL = "/recordatorios-app/offline.html";

// Base path para GitHub Pages
const BASE_PATH = "/recordatorios-app";

// Archivos esenciales para cachear
const ESSENTIAL_FILES = [
  `${BASE_PATH}/`,
  `${BASE_PATH}/index.html`,
  `${BASE_PATH}/manifest.json`,
  `${BASE_PATH}/css/tokens.css`,
  `${BASE_PATH}/css/base.css`,
  `${BASE_PATH}/css/components.css`,
  `${BASE_PATH}/css/views.css`,
  `${BASE_PATH}/js/app.js`,
  `${BASE_PATH}/js/router.js`,
  `${BASE_PATH}/js/db.js`,
  `${BASE_PATH}/js/notifications.js`,
  `${BASE_PATH}/js/scheduler.js`,
  `${BASE_PATH}/js/utils.js`,
];

// ===================================
// INSTALACIÓN DEL SERVICE WORKER
// ===================================

self.addEventListener("install", (event) => {
  console.log("[SW] Installing...");

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log("[SW] Caching essential files");
        return cache.addAll(ESSENTIAL_FILES);
      })
      .then(() => {
        console.log("[SW] Installation complete");
        // Forzar activación inmediata
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error("[SW] Installation failed:", error);
      }),
  );
});

// ===================================
// ACTIVACIÓN
// ===================================

self.addEventListener("activate", (event) => {
  console.log("[SW] Activating...");

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        // Eliminar caches antiguos
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => {
              console.log("[SW] Deleting old cache:", name);
              return caches.delete(name);
            }),
        );
      })
      .then(() => {
        console.log("[SW] Activation complete");
        // Tomar control de todas las páginas inmediatamente
        return self.clients.claim();
      }),
  );
});

// ===================================
// FETCH (Estrategia Cache-First)
// ===================================

self.addEventListener("fetch", (event) => {
  // Solo interceptar GET requests
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Si está en caché, devolver inmediatamente
      if (cachedResponse) {
        return cachedResponse;
      }

      // Si no, intentar fetch de red
      return fetch(event.request)
        .then((response) => {
          // Cachear respuestas válidas
          if (response && response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return response;
        })
        .catch(() => {
          // Si falla, intentar devolver página offline
          return caches.match(OFFLINE_URL);
        });
    }),
  );
});

// ===================================
// NOTIFICACIONES
// ===================================

// Mostrar notificación
self.addEventListener("push", (event) => {
  console.log("[SW] Push received");

  const data = event.data ? event.data.json() : {};

  const options = {
    body: data.body || "Tienes un recordatorio pendiente",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-72.png",
    vibrate: [200, 100, 200],
    tag: data.tag || "reminder-notification",
    requireInteraction: true,
    actions: [
      {
        action: "complete",
        title: "Hecho ✓",
        icon: "/icons/check.png",
      },
      {
        action: "snooze",
        title: "Más tarde",
        icon: "/icons/snooze.png",
      },
    ],
    data: data,
  };

  event.waitUntil(
    self.registration.showNotification(data.title || "Recordatorio", options),
  );
});

// Click en notificación
self.addEventListener("notificationclick", (event) => {
  console.log("[SW] Notification clicked:", event.action);

  event.notification.close();

  const action = event.action;
  const reminderData = event.notification.data;

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // Si ya hay una ventana abierta, enfocarla
        for (let client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            return client.focus().then(() => {
              // Enviar mensaje con la acción
              client.postMessage({
                type: "notification-action",
                action: action,
                data: reminderData,
              });
            });
          }
        }

        // Si no, abrir nueva ventana
        if (clients.openWindow) {
          return clients.openWindow("/").then((client) => {
            // Esperar a que cargue antes de enviar mensaje
            client.postMessage({
              type: "notification-action",
              action: action,
              data: reminderData,
            });
          });
        }
      }),
  );
});

// ===================================
// BACKGROUND SYNC (para futuras features)
// ===================================

self.addEventListener("sync", (event) => {
  console.log("[SW] Background sync:", event.tag);

  if (event.tag === "sync-reminders") {
    event.waitUntil(syncReminders());
  }
});

async function syncReminders() {
  // Aquí iría la lógica de sincronización con backend (futuro)
  console.log("[SW] Syncing reminders...");
}

// ===================================
// PERIODIC BACKGROUND SYNC (Futuro)
// ===================================

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "check-reminders") {
    event.waitUntil(checkDueReminders());
  }
});

async function checkDueReminders() {
  // Verificar recordatorios pendientes y mostrar notificaciones
  console.log("[SW] Checking due reminders...");

  // Esta función se ejecutará periódicamente en segundo plano
  // para verificar si hay recordatorios que deben notificarse
}

// ===================================
// MENSAJES DESDE LA APP
// ===================================

self.addEventListener("message", (event) => {
  console.log("[SW] Message received:", event.data);

  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (event.data && event.data.type === "SCHEDULE_NOTIFICATION") {
    // Programar notificación
    const { reminder } = event.data;
    scheduleNotification(reminder);
  }
});

function scheduleNotification(reminder) {
  // Calcular tiempo hasta la notificación
  const now = new Date();
  const reminderTime = new Date(reminder.date + "T" + reminder.time);
  const delay = reminderTime - now;

  if (delay > 0) {
    // Programar notificación (limitación: solo funciona mientras SW está activo)
    setTimeout(() => {
      self.registration.showNotification(reminder.text, {
        body: reminder.notes || "Recordatorio programado",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-72.png",
        vibrate: [200, 100, 200],
        tag: `reminder-${reminder.id}`,
        requireInteraction: true,
        actions: [
          { action: "complete", title: "Hecho ✓" },
          { action: "snooze", title: "Más tarde" },
        ],
        data: reminder,
      });
    }, delay);
  }
}
