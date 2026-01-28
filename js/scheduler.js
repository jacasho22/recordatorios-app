/**
 * Scheduler - Programación y gestión de recordatorios
 */

import db from './db.js';
import notifications from './notifications.js';
import utils from './utils.js';

const scheduler = {
  activeTimers: new Map(),

  /**
   * Inicializar scheduler
   */
  async init() {
    console.log('[Scheduler] Initializing...');
    await this.scheduleAll();
    
    // Revisar cada minuto si hay recordatorios pendientes
    setInterval(() => {
      this.checkDue();
    }, 60000); // 1 minuto
  },

  /**
   * Programar todos los recordatorios activos
   */
  async scheduleAll() {
    const reminders = await db.getAllReminders();
    const activeReminders = reminders.filter(r => !r.completed);

    console.log(`[Scheduler] Scheduling ${activeReminders.length} reminders`);

    for (const reminder of activeReminders) {
      await this.schedule(reminder);
    }

    // Actualizar badge
    const pendingCount = activeReminders.filter(r => {
      const reminderDate = new Date(`${r.date}T${r.time}`);
      return reminderDate <= new Date();
    }).length;

    await notifications.updateBadge(pendingCount);
  },

  /**
   * Programar un recordatorio individual
   */
  async schedule(reminder) {
    if (reminder.completed) {
      return;
    }

    const reminderDateTime = new Date(`${reminder.date}T${reminder.time}`);
    const now = new Date();
    const delay = reminderDateTime - now;

    console.log(`[Scheduler] Scheduling "${reminder.text}" for ${utils.formatDateTime(reminder.date, reminder.time)}`);

    // Si es en el futuro, programar
    if (delay > 0 && delay < 86400000 * 30) { // Máximo 30 días adelante
      // Cancelar timer anterior si existe
      if (this.activeTimers.has(reminder.id)) {
        clearTimeout(this.activeTimers.get(reminder.id));
      }

      // Programar nuevo timer
      const timerId = setTimeout(() => {
        this.trigger(reminder);
      }, delay);

      this.activeTimers.set(reminder.id, timerId);

      // También programar en notificaciones
      await notifications.scheduleReminder(reminder);
    } else if (delay <= 0) {
      // Ya pasó, marcar como vencido
      console.log(`[Scheduler] Past due: "${reminder.text}"`);
    }
  },

  /**
   * Trigger (disparar) un recordatorio
   */
  async trigger(reminder) {
    console.log(`[Scheduler] Triggering reminder: ${reminder.text}`);

    // Mostrar notificación
    await notifications.show({
      title: reminder.text,
      body: reminder.notes || `${utils.getCategoryIcon(reminder.category)} ${reminder.category}`,
      icon: '/icons/icon-192.png',
      vibrate: reminder.priority === 'critical' ? [200, 100, 200, 100, 200] : [200, 100, 200],
      tag: `reminder-${reminder.id}`,
      data: reminder,
      actions: [
        { action: 'complete', title: 'Hecho ✓' },
        { action: 'snooze', title: 'Más tarde' }
      ]
    });

    // Programar reintentos si no se completa
    this.scheduleRetries(reminder);

    // Si es repetitivo, crear siguiente instancia
    if (reminder.repeat && reminder.repeat.enabled) {
      await this.createNextOccurrence(reminder);
    }

    // Eliminar de timers activos
    this.activeTimers.delete(reminder.id);
  },

  /**
   * Programar reintentos
   */
  scheduleRetries(reminder, retryCount = 0) {
    const retryDelays = [5, 15, 30]; // minutos
    
    if (retryCount < retryDelays.length) {
      const delay = retryDelays[retryCount] * 60 * 1000;
      
      setTimeout(async () => {
        // Verificar si sigue sin completar
        const current = await db.getReminder(reminder.id);
        if (current && !current.completed) {
          console.log(`[Scheduler] Retry ${retryCount + 1} for: ${reminder.text}`);
          
          await notifications.show({
            title: `⏰ ${reminder.text}`,
            body: `Reintento ${retryCount + 1}`,
            icon: '/icons/icon-192.png',
            tag: `reminder-${reminder.id}-retry-${retryCount}`,
            data: { ...reminder, retryCount: retryCount + 1 }
          });

          // Programar siguiente reintento
          this.scheduleRetries(reminder, retryCount + 1);
        }
      }, delay);
    }
  },

  /**
   * Crear siguiente ocurrencia de recordatorio repetitivo
   */
  async createNextOccurrence(reminder) {
    const nextOccurrence = utils.calculateNextOccurrence(reminder);
    
    if (nextOccurrence) {
      const newReminder = {
        ...reminder,
        id: utils.generateId(),
        date: nextOccurrence.date,
        time: nextOccurrence.time,
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      };

      await db.addReminder(newReminder);
      await this.schedule(newReminder);

      console.log(`[Scheduler] Created next occurrence: ${utils.formatDateTime(newReminder.date, newReminder.time)}`);
    }
  },

  /**
   * Cancelar recordatorio programado
   */
  cancel(reminderId) {
    if (this.activeTimers.has(reminderId)) {
      clearTimeout(this.activeTimers.get(reminderId));
      this.activeTimers.delete(reminderId);
      console.log(`[Scheduler] Cancelled: ${reminderId}`);
    }
  },

  /**
   * Verificar recordatorios vencidos
   */
  async checkDue() {
    const reminders = await db.getAllReminders();
    const now = new Date();

    const dueReminders = reminders.filter(r => {
      if (r.completed) return false;
      
      const reminderDate = new Date(`${r.date}T${r.time}`);
      return reminderDate <= now && reminderDate > new Date(now - 3600000); // Última hora
    });

    if (dueReminders.length > 0) {
      console.log(`[Scheduler] Found ${dueReminders.length} due reminders`);
      
      // Actualizar badge
      await notifications.updateBadge(dueReminders.length);
    }
  },

  /**
   * Reprogramar todos (útil después de cambios)
   */
  async rescheduleAll() {
    // Cancelar todos los timers activos
    this.activeTimers.forEach((timerId) => clearTimeout(timerId));
    this.activeTimers.clear();

    // Reprogramar
    await this.scheduleAll();
  }
};

export default scheduler;
