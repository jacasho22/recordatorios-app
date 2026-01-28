/**
 * App - Punto de entrada principal
 */

import db from './db.js';
import router from './router.js';
import notifications from './notifications.js';
import scheduler from './scheduler.js';
import utils from './utils.js';
import '../views/edit.js'; // Auto-init edit view

const app = {
  /**
   * Inicializar aplicación
   */
  async init() {
    console.log('🚀 Iniciando app...');

    try {
      // Mostrar loading
      this.showLoading(true);

      // 1. Registrar Service Worker
      await this.registerServiceWorker();

      // 2. Inicializar base de datos
      await db.init();
      console.log('✓ Base de datos inicializada');

      // 3. Aplicar tema guardado
      this.applyTheme();

      // 4. Inicializar sistema de notificaciones
      await notifications.init();
      console.log('✓ Notificaciones inicializadas');

      // 5. Inicializar scheduler
      await scheduler.init();
      console.log('✓ Scheduler inicializado');

      // 6. Configurar event listeners globales
      this.setupEventListeners();

      // 7. Inicializar router
      router.init();
      console.log('✓ Router inicializado');

      // 8. Verificar si hay recordatorios (onboarding)
      await this.checkFirstRun();

      // Ocultar loading
      this.showLoading(false);

      console.log('✅ App lista');

    } catch (error) {
      console.error('❌ Error inicializando app:', error);
      utils.showToast('Error al iniciar la aplicación', 'error');
    }
  },

  /**
   * Registrar Service Worker
   */
  async registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('✓ Service Worker registrado:', registration);

        // Escuchar mensajes del SW
        navigator.serviceWorker.addEventListener('message', this.handleSWMessage.bind(this));

        // Actualización disponible
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              utils.showToast('Nueva versión disponible. Recarga la página.', 'info', 5000);
            }
          });
        });

        return registration;
      } catch (error) {
        console.error('Error registrando Service Worker:', error);
      }
    }
  },

  /**
   * Manejar mensajes del Service Worker
   */
  handleSWMessage(event) {
    const { type, action, data } = event.data;

    console.log('[App] SW Message:', type, action);

    if (type === 'notification-action') {
      this.handleNotificationAction(action, data);
    }
  },

  /**
   * Manejar acciones desde notificaciones
   */
  async handleNotificationAction(action, reminderData) {
    console.log('[App] Notification action:', action, reminderData);

    switch (action) {
      case 'complete':
        await db.completeReminder(reminderData.id);
        utils.showToast('✓ Recordatorio completado', 'success');
        utils.vibrate([100, 50, 100]);
        router.refresh();
        scheduler.cancel(reminderData.id);
        break;

      case 'snooze':
        await db.snoozeReminder(reminderData.id, 15);
        utils.showToast('⏰ Recordatorio pospuesto 15 min', 'info');
        router.refresh();
        scheduler.rescheduleAll();
        break;

      default:
        // Abrir recordatorio
        router.navigate('today');
    }
  },

  /**
   * Aplicar tema
   */
  applyTheme() {
    const theme = utils.getPreferredTheme();
    utils.setTheme(theme);

    // Escuchar cambios de tema del sistema
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      const savedTheme = utils.getFromLocalStorage('theme');
      if (!savedTheme || savedTheme === 'auto') {
        utils.setTheme(e.matches ? 'dark' : 'light');
      }
    });
  },

  /**
   * Setup event listeners globales
   */
  setupEventListeners() {
    // Botón nuevo recordatorio
    const btnNew = document.getElementById('btn-new-reminder');
    if (btnNew) {
      btnNew.addEventListener('click', () => {
        this.openEditView();
      });
    }

    // Visibilidad de página (para actualizar cuando vuelve)
    document.addEventListener('visibilitychange', async () => {
      if (!document.hidden) {
        // Actualizar vista al volver
        router.refresh();
        // Verificar notificaciones pendientes
        await scheduler.checkDue();
      }
    });

    // Eventos de teclado
    document.addEventListener('keydown', (e) => {
      // Cmd/Ctrl + N = Nuevo recordatorio
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault();
        this.openEditView();
      }

      // ESC = Cerrar modal/vista
      if (e.key === 'Escape') {
        this.closeEditView();
      }
    });
  },

  /**
   * Verificar primera ejecución
   */
  async checkFirstRun() {
    const reminders = await db.getAllReminders();
    
    if (reminders.length === 0) {
      const isFirstRun = utils.getFromLocalStorage('firstRun', true);
      
      if (isFirstRun) {
        // Mostrar onboarding
        setTimeout(() => {
          this.showOnboarding();
        }, 1000);
        
        utils.saveToLocalStorage('firstRun', false);
      }
    }
  },

  /**
   * Mostrar onboarding
   */
  showOnboarding() {
    utils.showToast('¡Bienvenido! Crea tu primer recordatorio', 'info', 5000);
    
    // Solicitar permisos de notificación después de 2 segundos
    setTimeout(async () => {
      const hasPermission = await notifications.requestPermission();
      if (hasPermission) {
        // Test notification
        setTimeout(() => {
          notifications.test();
        }, 1000);
      }
    }, 2000);
  },

  /**
   * Abrir vista de edición (nuevo recordatorio)
   */
  openEditView(reminderId = null) {
    // Dispatchar evento personalizado
    const event = new CustomEvent('open-edit-view', {
      detail: { reminderId }
    });
    window.dispatchEvent(event);
  },

  /**
   * Cerrar vista de edición
   */
  closeEditView() {
    const event = new CustomEvent('close-edit-view');
    window.dispatchEvent(event);
  },

  /**
   * Mostrar/ocultar loading
   */
  showLoading(show) {
    const loader = document.getElementById('loading-spinner');
    if (loader) {
      loader.classList.toggle('hidden', !show);
    }
  },

  /**
   * Actualizar app completa
   */
  async refresh() {
    await scheduler.rescheduleAll();
    await router.refresh();
  }
};

// Iniciar app cuando el DOM esté listo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => app.init());
} else {
  app.init();
}

// Exportar para debugging
window.app = app;
window.db = db;
window.router = router;
window.notifications = notifications;
window.scheduler = scheduler;
window.utils = utils;

export default app;
