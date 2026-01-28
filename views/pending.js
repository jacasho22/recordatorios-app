/**
 * View: Pending - Recordatorios sin fecha o pospuestos
 */

import db from '../js/db.js';
import utils from '../js/utils.js';

const pendingView = {
  async render(container) {
    const reminders = await db.getPendingReminders();

    container.className = 'view-pending';

    if (reminders.length === 0) {
      container.innerHTML = this.renderEmpty();
    } else {
      container.innerHTML = '';
      reminders.forEach(reminder => {
        const card = this.createReminderCard(reminder);
        container.appendChild(card);
      });
    }
  },

  renderEmpty() {
    return `
      <div class="empty-state pending-empty">
        <div class="empty-icon">✨</div>
        <h2 class="empty-title">¡Todo bajo control!</h2>
        <p class="empty-description">
          No tienes tareas pendientes sin programar.
          ¡Buen trabajo organizándote!
        </p>
      </div>
    `;
  },

  createReminderCard(reminder) {
    const card = document.createElement('div');
    card.className = 'reminder-card';
    card.dataset.id = reminder.id;
    card.dataset.priority = reminder.priority || 'normal';

    const createdAgo = utils.formatRelativeTime(reminder.createdAt);
    const snoozeInfo = reminder.snoozeCount > 0 ? `<br><small style="color: var(--color-warning);">Pospuesto ${reminder.snoozeCount} veces</small>` : '';

    card.innerHTML = `
      <div class="reminder-text">${this.escapeHtml(reminder.text)}</div>
      
      <div class="reminder-meta">
        <span class="reminder-category">
          ${utils.getCategoryIcon(reminder.category)}
          ${reminder.category || 'General'}
        </span>
        <span class="reminder-category" style="color: var(--text-tertiary);">
          📅 ${createdAgo}
        </span>
      </div>
      
      ${reminder.notes ? `
        <div class="reminder-notes">${this.escapeHtml(reminder.notes)}</div>
      ` : ''}
      
      ${snoozeInfo}
    `;

    card.addEventListener('click', () => {
      this.openEditView(reminder.id);
    });

    // Swipe para completar
    let startX = 0;
    let currentX = 0;

    card.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
    });

    card.addEventListener('touchmove', (e) => {
      currentX = e.touches[0].clientX;
      const diff = startX - currentX;
      
      if (diff > 0 && diff < 100) {
        card.style.transform = `translateX(-${diff}px)`;
      }
    });

    card.addEventListener('touchend', async (e) => {
      const diff = startX - currentX;
      
      if (diff > 80) {
        await this.completeReminder(reminder.id);
      } else {
        card.style.transform = 'translateX(0)';
      }
    });

    return card;
  },

  async completeReminder(id) {
    await db.completeReminder(id);
    utils.showToast('✓ Tarea completada', 'success');
    utils.vibrate([100, 50, 100]);
    
    const router = (await import('../js/router.js')).default;
    router.refresh();
  },

  openEditView(reminderId) {
    const event = new CustomEvent('open-edit-view', {
      detail: { reminderId }
    });
    window.dispatchEvent(event);
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

export default pendingView;
