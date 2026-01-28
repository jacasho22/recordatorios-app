/**
 * View: Upcoming - Recordatorios próximos
 */

import db from '../js/db.js';
import utils from '../js/utils.js';

const upcomingView = {
  async render(container) {
    const reminders = await db.getUpcomingReminders();

    container.className = 'view-upcoming';

    if (reminders.length === 0) {
      container.innerHTML = this.renderEmpty();
    } else {
      container.innerHTML = '';
      
      // Agrupar por fecha
      const grouped = utils.groupRemindersByDate(reminders);
      
      // Orden de grupos
      const groupOrder = ['Mañana', 'Esta semana', 'Próxima semana', 'Este mes', 'Próximo mes', 'Más adelante'];
      
      groupOrder.forEach(groupName => {
        if (grouped[groupName] && grouped[groupName].length > 0) {
          const section = this.createSection(groupName, grouped[groupName]);
          container.appendChild(section);
        }
      });
    }
  },

  renderEmpty() {
    return `
      <div class="empty-state">
        <div class="empty-icon">📅</div>
        <h2 class="empty-title">Sin recordatorios próximos</h2>
        <p class="empty-description">
          No tienes recordatorios programados para los próximos días.
        </p>
      </div>
    `;
  },

  createSection(title, reminders) {
    const section = document.createElement('div');
    section.className = 'upcoming-group';

    const header = document.createElement('h3');
    header.className = 'section-header';
    header.textContent = title;
    section.appendChild(header);

    reminders.forEach(reminder => {
      const card = this.createReminderCard(reminder);
      section.appendChild(card);
    });

    return section;
  },

  createReminderCard(reminder) {
    const card = document.createElement('div');
    card.className = 'reminder-card';
    card.dataset.id = reminder.id;
    card.dataset.priority = reminder.priority || 'normal';

    card.innerHTML = `
      <div class="reminder-header">
        <div class="reminder-time">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>${utils.formatDate(reminder.date)}, ${utils.formatTime(reminder.time)}</span>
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

    card.addEventListener('click', () => {
      this.openEditView(reminder.id);
    });

    return card;
  },

  openEditView(reminderId) {
    const event = new CustomEvent('open-edit-view', {
      detail: { reminderId }
    });
    window.dispatchEvent(event);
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

export default upcomingView;
