/**
 * View: Completed - Recordatorios completados
 */

import db from '../js/db.js';
import utils from '../js/utils.js';

const completedView = {
  async render(container) {
    const reminders = await db.getCompletedReminders();

    container.className = 'view-completed';

    if (reminders.length === 0) {
      container.innerHTML = this.renderEmpty();
    } else {
      container.innerHTML = '';
      
      // Header con botón limpiar
      const header = this.createHeader(reminders.length);
      container.appendChild(header);

      // Agrupar por día
      const grouped = this.groupByCompletionDate(reminders);
      
      Object.entries(grouped).forEach(([date, items]) => {
        const section = this.createSection(date, items);
        container.appendChild(section);
      });
    }
  },

  renderEmpty() {
    return `
      <div class="empty-state">
        <div class="empty-icon">📝</div>
        <h2 class="empty-title">Sin historial todavía</h2>
        <p class="empty-description">
          Los recordatorios que completes aparecerán aquí.
        </p>
      </div>
    `;
  },

  createHeader(count) {
    const header = document.createElement('div');
    header.className = 'completed-header';

    header.innerHTML = `
      <div>
        <h2 class="completed-title">Completados</h2>
        <p style="color: var(--text-tertiary); font-size: var(--font-size-sm);">
          ${count} recordatorio${count !== 1 ? 's' : ''}
        </p>
      </div>
      <button class="btn-ghost btn-sm btn-clear-all">
        🗑️ Limpiar todo
      </button>
    `;

    const btnClear = header.querySelector('.btn-clear-all');
    btnClear.addEventListener('click', () => {
      this.confirmClearAll();
    });

    return header;
  },

  async confirmClearAll() {
    const confirmed = confirm('¿Eliminar todos los recordatorios completados?\n\nEsta acción no se puede deshacer.');
    
    if (confirmed) {
      await db.clearCompleted();
      utils.showToast('Historial borrado', 'info');
      
      const router = (await import('../js/router.js')).default;
      router.refresh();
    }
  },

  createSection(dateLabel, reminders) {
    const section = document.createElement('div');
    
    const header = document.createElement('h3');
    header.className = 'section-header';
    header.textContent = dateLabel;
    section.appendChild(header);

    reminders.forEach(reminder => {
      const card = this.createReminderCard(reminder);
      section.appendChild(card);
    });

    return section;
  },

  createReminderCard(reminder) {
    const card = document.createElement('div');
    card.className = 'reminder-card completed';
    card.dataset.id = reminder.id;

    const completedTime = new Date(reminder.completedAt);
    const timeStr = completedTime.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    card.innerHTML = `
      <div class="reminder-header" style="justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: var(--space-2);">
          <span style="font-size: 20px;">✅</span>
          <span class="reminder-text" style="margin: 0;">${this.escapeHtml(reminder.text)}</span>
        </div>
      </div>
      
      <div class="reminder-meta">
        <span class="reminder-category">
          ${utils.getCategoryIcon(reminder.category)}
          ${reminder.category || 'General'}
        </span>
        <span class="reminder-category" style="color: var(--text-tertiary);">
          ⏰ ${timeStr}
        </span>
      </div>
      
      <button class="btn-ghost btn-sm" style="margin-top: var(--space-3); width: auto;">
        ↻ Reactivar
      </button>
    `;

    const btnReactivate = card.querySelector('.btn-ghost');
    btnReactivate.addEventListener('click', async (e) => {
      e.stopPropagation();
      await this.reactivateReminder(reminder.id);
    });

    return card;
  },

  async reactivateReminder(id) {
    await db.updateReminder(id, {
      completed: false,
      completedAt: null
    });

    utils.showToast('Recordatorio reactivado', 'info');
    
    const router = (await import('../js/router.js')).default;
    const scheduler = (await import('../js/scheduler.js')).default;
    
    // Reprogramar
    const reminder = await db.getReminder(id);
    await scheduler.schedule(reminder);
    
    router.refresh();
  },

  groupByCompletionDate(reminders) {
    const groups = {};

    reminders.forEach(reminder => {
      const date = new Date(reminder.completedAt);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      let groupKey;

      if (this.isSameDay(date, today)) {
        groupKey = 'Hoy';
      } else if (this.isSameDay(date, yesterday)) {
        groupKey = 'Ayer';
      } else if (this.isThisWeek(date)) {
        groupKey = 'Esta semana';
      } else {
        groupKey = 'Anteriores';
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(reminder);
    });

    return groups;
  },

  isSameDay(date1, date2) {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  },

  isThisWeek(date) {
    const now = new Date();
    const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
    weekStart.setHours(0, 0, 0, 0);
    
    return date >= weekStart;
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

export default completedView;
