/**
 * Notifications - Sistema de notificaciones
 * Gestiona permisos y scheduling
 */

import utils from './utils.js';

const notifications = {
  permission: 'default',
  
  /**
   * Inicializar sistema de notificaciones
   */
  async init() {
    if (!('Notification' in window)) {
      console.warn('Este navegador no soporta notificaciones');
      return false;
    }

    this.permission = Notification.permission;

    // Si ya está concedido, configurar
    if (this.permission === 'granted') {
      await this.setupNotifications();
    }

    return true;
  },

  /**
   * Solicitar permisos
   */
  async requestPermission() {
    if (!('Notification' in window)) {
      utils.showToast('Las notificaciones no están disponibles', 'error');
      return false;
    }

    if (this.permission === 'granted') {
      return true;
    }

    try {
      this.permission = await Notification.requestPermission();
      
      if (this.permission === 'granted') {
        utils.showToast('¡Notificaciones activadas!', 'success');
        utils.vibrate([100, 50, 100]);
        await this.setupNotifications();
        return true;
      } else {
        utils.showToast('Activa las notificaciones para no olvidar tus recordatorios', 'warning', 5000);
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  },

  /**
   * Configurar notificaciones (registrar service worker)
   */
  async setupNotifications() {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;
        console.log('Service Worker ready for notifications');
        return registration;
      } catch (error) {
        console.error('Error setting up notifications:', error);
      }
    }
  },

  /**
   * Mostrar notificación local
   */
  async show(options) {
    if (this.permission !== 'granted') {
      console.warn('No hay permisos para mostrar notificaciones');
      return;
    }

    const defaultOptions = {
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-72.png',
      vibrate: [200, 100, 200],
      requireInteraction: true,
      tag: `reminder-${Date.now()}`
    };

    const notificationOptions = { ...defaultOptions, ...options };

    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(options.title, notificationOptions);
      } else {
        // Fallback a notificación nativa
        new Notification(options.title, notificationOptions);
      }
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  },

  /**
   * Programar notificación para un recordatorio
   */
  async scheduleReminder(reminder) {
    if (this.permission !== 'granted') {
      return;
    }

    const reminderDate = new Date(`${reminder.date}T${reminder.time}`);
    const now = new Date();
    const delay = reminderDate - now;

    // Si es en el futuro
    if (delay > 0) {
      // Enviar mensaje al Service Worker para programar
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'SCHEDULE_NOTIFICATION',
          reminder: reminder
        });
      }

      // También programar localmente (backup)
      setTimeout(() => {
        this.show({
          title: reminder.text,
          body: reminder.notes || `Recordatorio: ${utils.formatTime(reminder.time)}`,
          icon: '/icons/icon-192.png',
          data: reminder,
          actions: [
            { action: 'complete', title: 'Hecho ✓' },
            { action: 'snooze', title: 'Más tarde' }
          ]
        });
      }, delay);

      console.log(`Notificación programada para ${utils.formatDateTime(reminder.date, reminder.time)}`);
    } else {
      // Si ya pasó y no está completado, marcar como pendiente
      console.log('Recordatorio vencido:', reminder.text);
    }
  },

  /**
   * Cancelar notificación programada
   */
  async cancelReminder(reminderId) {
    // En una implementación completa, mantendríamos un registro
    // de los timeouts activos para poder cancelarlos
    console.log('Cancelando notificación:', reminderId);
  },

  /**
   * Programar reintentos automáticos
   */
  async scheduleRetries(reminder, retryCount = 0) {
    const retryDelays = [5, 15, 30]; // minutos
    
    if (retryCount < retryDelays.length) {
      const delay = retryDelays[retryCount] * 60 * 1000; // convertir a ms
      
      setTimeout(() => {
        this.show({
          title: `⏰ Recordatorio (reintento ${retryCount + 1})`,
          body: reminder.text,
          icon: '/icons/icon-192.png',
          data: { ...reminder, retryCount: retryCount + 1 },
          actions: [
            { action: 'complete', title: 'Hecho ✓' },
            { action: 'snooze', title: 'Más tarde' }
          ]
        });
      }, delay);
    }
  },

  /**
   * Badge count (mostrar número de pendientes)
   */
  async updateBadge(count) {
    if ('setAppBadge' in navigator) {
      try {
        if (count > 0) {
          await navigator.setAppBadge(count);
        } else {
          await navigator.clearAppBadge();
        }
      } catch (error) {
        console.error('Error updating badge:', error);
      }
    }
  },

  /**
   * Verificar si hay soporte para notificaciones programadas
   */
  hasScheduledNotificationSupport() {
    return 'serviceWorker' in navigator && 'Notification' in window;
  },

  /**
   * Test notification
   */
  async test() {
    await this.show({
      title: '¡Funciona! 🎉',
      body: 'Las notificaciones están configuradas correctamente',
      icon: '/icons/icon-192.png',
      tag: 'test-notification'
    });
  }
};

export default notifications;
