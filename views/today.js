/**
 * View: Today - Recordatorios de hoy
 */

import db from '../js/db.js';
import utils from '../js/utils.js';

const todayView = {
  async render(container) {
    const reminders = await db.getTodayReminders();

    container.className = 'view-today';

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
      <div class="empty-state today-empty">
        <div class="empty-icon">🎉</div>
        <h2 class="empty-title">¡Todo listo por hoy!</h2>
        <p class="empty-description">
          No tienes recordatorios pendientes para hoy.
          Disfruta tu día sin preocupations.
        </p>
      </div>
    `;
  },

  createReminderCard(reminder) {
    const card = document.createElement('div');
    card.className = 'reminder-card';
    card.dataset.id = reminder.id;
    card.dataset.priority = reminder.priority || 'normal';
    
    if (reminder.completed) {
      card.classList.add('completed');
    }

    // Verificar si está vencido
    const isPast = utils.isPastDateTime(reminder.date, reminder.time);
    if (isPast && !reminder.completed) {
      card.style.backgroundColor = 'color-mix(in srgb, var(--color-warning) 10%, var(--surface-card))';
    }

    card.innerHTML = `
      <div class="reminder-header">
        <div class="reminder-time">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>${utils.formatTime(reminder.time)}</span>
          ${isPast && !reminder.completed ? '<span style="color: var(--color-warning);">• Vencido</span>' : ''}
        </div>
      </div>
      
      <div class="reminder-text">${this.escapeHtml(reminder.text)}</div>
      
      <div class="reminder-meta">
        <span class="reminder-category">
          ${utils.getCategoryIcon(reminder.category)}
          ${reminder.category || 'General'}
        </span>
        ${reminder.repeat && reminder.repeat.enabled ? `
          <span class="reminder-category">
            🔁 ${this.getRepeatLabel(reminder.repeat)}
          </span>
        ` : ''}
      </div>
      
      ${reminder.notes ? `
        <div class="reminder-notes">${this.escapeHtml(reminder.notes)}</div>
      ` : ''}
    `;

    // Event listeners
    card.addEventListener('click', (e) => {
      // Prevenir si está clickeando en un botón de acción
      if (e.target.closest('.swipe-action')) return;
      
      this.openEditView(reminder.id);
    });

    // Swipe para completar (touch)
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
        // Completar
        await this.completeReminder(reminder.id);
      } else {
        // Volver a posición original
        card.style.transform = 'translateX(0)';
      }
    });

    // Click largo para opciones (mobile)
    let pressTimer;
    card.addEventListener('touchstart', () => {
      pressTimer = setTimeout(() => {
        utils.vibrate([50]);
        this.showOptions(reminder);
      }, 500);
    });

    card.addEventListener('touchend', () => {
      clearTimeout(pressTimer);
    });

    return card;
  },

  async completeReminder(id) {
    await db.completeReminder(id);
    utils.showToast('✓ Recordatorio completado', 'success');
    utils.vibrate([100, 50, 100]);
    
    // Refrescar vista
    const router = (await import('../js/router.js')).default;
    router.refresh();
  },

  openEditView(reminderId) {
    const event = new CustomEvent('open-edit-view', {
      detail: { reminderId }
    });
    window.dispatchEvent(event);
  },

  showOptions(reminder) {
    // TODO: Implementar modal de opciones
    console.log('Mostrar opciones para:', reminder);
  },

  getRepeatLabel(repeat) {
    const labels = {
      daily: 'Diario',
      weekly: 'Semanal',
      monthly: 'Mensual',
      yearly: 'Anual'
    };
    return labels[repeat.type] || 'Repetir';
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

export default todayView;
