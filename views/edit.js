/**
 * View: Edit - Crear/Editar recordatorio
 * Esta vista se renderiza como modal full-screen
 */

import db from '../js/db.js';
import utils from '../js/utils.js';
import scheduler from '../js/scheduler.js';
import router from '../js/router.js';

const editView = {
  currentReminder: null,
  isOpen: false,

  init() {
    // Escuchar evento de apertura
    window.addEventListener('open-edit-view', (e) => {
      this.open(e.detail.reminderId);
    });

    window.addEventListener('close-edit-view', () => {
      this.close();
    });
  },

  async open(reminderId = null) {
    if (this.isOpen) return;

    if (reminderId) {
      this.currentReminder = await db.getReminder(reminderId);
    } else {
      // Nuevo recordatorio con defaults
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);

      this.currentReminder = {
        id: null,
        text: '',
        date: tomorrow.toISOString().split('T')[0],
        time: '09:00',
        priority: 'normal',
        category: 'personal',
        notes: '',
        repeat: {
          enabled: false,
          type: 'none',
          interval: 1,
          endDate: null
        }
      };
    }

    this.render();
    this.isOpen = true;
  },

  render() {
    const container = document.createElement('div');
    container.className = 'view-edit';
    container.id = 'edit-view';

    container.innerHTML = `
      <div class="edit-header">
        <button class="btn-icon" id="btn-close-edit">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        <h1 class="edit-title">${this.currentReminder.id ? 'Editar' : 'Nuevo'} Recordatorio</h1>
        <button class="btn-icon" id="btn-delete-edit" style="opacity: ${this.currentReminder.id ? '1' : '0'}; pointer-events: ${this.currentReminder.id ? 'auto' : 'none'}">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-critical)" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>

      <div class="edit-content">
        <input 
          type="text" 
          class="edit-main-input" 
          id="reminder-text" 
          placeholder="¿Qué tengo que recordar?"
          value="${this.escapeHtml(this.currentReminder.text)}"
          autofocus
        >

        <div class="edit-section">
          <div class="edit-row" id="row-date">
            <div class="edit-row-label">
              📅 Fecha
            </div>
            <div class="edit-row-value">
              <input type="date" id="reminder-date" value="${this.currentReminder.date}" 
                     style="border: none; background: transparent; color: inherit; font-size: inherit;">
            </div>
          </div>

          <div class="edit-row" id="row-time">
            <div class="edit-row-label">
              ⏰ Hora
            </div>
            <div class="edit-row-value">
              <input type="time" id="reminder-time" value="${this.currentReminder.time}"
                     style="border: none; background: transparent; color: inherit; font-size: inherit;">
            </div>
          </div>

          <div class="edit-row" id="row-repeat">
            <div class="edit-row-label">
              🔁 Repetir
            </div>
            <div class="edit-row-value">
              <span id="repeat-value">${this.getRepeatLabel()}</span>
              <span class="edit-row-chevron">›</span>
            </div>
          </div>
        </div>

        <div class="edit-section">
          <label class="form-label">⚠️ Prioridad</label>
          <div class="priority-selector">
            ${['normal', 'important', 'critical'].map(priority => `
              <div class="priority-option">
                <input type="radio" name="priority" value="${priority}" id="priority-${priority}"
                       ${this.currentReminder.priority === priority ? 'checked' : ''}>
                <label for="priority-${priority}" class="priority-label">
                  <div class="priority-icon ${priority}">
                    ${utils.getPriorityIcon(priority)}
                  </div>
                  <span class="priority-text">${this.getPriorityName(priority)}</span>
                </label>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="edit-section">
          <div class="edit-row" id="row-category">
            <div class="edit-row-label">
              📂 Categoría
            </div>
            <div class="edit-row-value">
              <span id="category-value">${utils.getCategoryIcon(this.currentReminder.category)} ${this.currentReminder.category || 'General'}</span>
              <span class="edit-row-chevron">›</span>
            </div>
          </div>
        </div>

        <div class="edit-section">
          <label class="form-label">📝 Notas (opcional)</label>
          <textarea 
            class="form-textarea" 
            id="reminder-notes"
            placeholder="Añade notas adicionales..."
            rows="3"
          >${this.escapeHtml(this.currentReminder.notes)}</textarea>
        </div>
      </div>

      <div class="edit-actions">
        <button class="btn btn-primary btn-block edit-save-btn" id="btn-save">
          Guardar Recordatorio
        </button>
      </div>
    `;

    document.body.appendChild(container);

    // Event listeners
    this.attachEventListeners(container);

    // Animar entrada
    requestAnimationFrame(() => {
      container.classList.add('show');
    });
  },

  attachEventListeners(container) {
    // Cerrar
    container.querySelector('#btn-close-edit').addEventListener('click', () => {
      this.close();
    });

    // Eliminar
    const btnDelete = container.querySelector('#btn-delete-edit');
    if (this.currentReminder.id) {
      btnDelete.addEventListener('click', () => {
        this.confirmDelete();
      });
    }

    // Guardar
    container.querySelector('#btn-save').addEventListener('click', () => {
      this.save();
    });

    // Repeat modal
    container.querySelector('#row-repeat').addEventListener('click', () => {
      this.openRepeatModal();
    });

    // Category modal
    container.querySelector('#row-category').addEventListener('click', () => {
      this.openCategoryModal();
    });

    // Auto-save en inputs
    const autoSaveInputs = ['reminder-text', 'reminder-date', 'reminder-time', 'reminder-notes'];
    const debouncedSave = utils.debounce(() => this.autoSave(), 2000);

    autoSaveInputs.forEach(id => {
      const input = container.querySelector(`#${id}`);
      if (input) {
        input.addEventListener('input', debouncedSave);
      }
    });

    // Priority radio buttons
    container.querySelectorAll('input[name="priority"]').forEach(radio => {
      radio.addEventListener('change', debouncedSave);
    });
  },

  async save() {
    const container = document.getElementById('edit-view');
    
    const text = container.querySelector('#reminder-text').value.trim();
    if (!text) {
      utils.showToast('Escribe qué quieres recordar', 'warning');
      return;
    }

    const date = container.querySelector('#reminder-date').value;
    const time = container.querySelector('#reminder-time').value;
    const priority = container.querySelector('input[name="priority"]:checked').value;
    const notes = container.querySelector('#reminder-notes').value.trim();

    const reminderData = {
      ...this.currentReminder,
      text,
      date,
      time,
      priority,
      notes
    };

    try {
      if (this.currentReminder.id) {
        // Actualizar
        await db.updateReminder(this.currentReminder.id, reminderData);
        utils.showToast('Recordatorio actualizado', 'success');
      } else {
        // Crear nuevo
        await db.addReminder(reminderData);
        utils.showToast('Recordatorio creado', 'success');
      }

      utils.vibrate([100, 50, 100]);

      // Reprogramar scheduler
      await scheduler.rescheduleAll();

      // Cerrar y refrescar
      this.close();
      router.refresh();

    } catch (error) {
      console.error('Error saving reminder:', error);
      utils.showToast('Error al guardar', 'error');
    }
  },

  async autoSave() {
    if (!this.currentReminder.id) {
      // No auto-guardar si es nuevo, solo al presionar "Guardar"
      return;
    }

    // Auto-save para edición
    const container = document.getElementById('edit-view');
    if (!container) return;

    const text = container.querySelector('#reminder-text').value.trim();
    if (!text) return;

    const updates = {
      text,
      date: container.querySelector('#reminder-date').value,
      time: container.querySelector('#reminder-time').value,
      priority: container.querySelector('input[name="priority"]:checked')?.value || 'normal',
      notes: container.querySelector('#reminder-notes').value.trim()
    };

    await db.updateReminder(this.currentReminder.id, updates);
    console.log('Auto-saved');
  },

  async confirmDelete() {
    const confirmed = confirm(`¿Eliminar "${this.currentReminder.text}"?\n\nEsta acción no se puede deshacer.`);
    
    if (confirmed) {
      await db.deleteReminder(this.currentReminder.id);
      scheduler.cancel(this.currentReminder.id);
      utils.showToast('Recordatorio eliminado', 'info');
      
      this.close();
      router.refresh();
    }
  },

  close() {
    const container = document.getElementById('edit-view');
    if (container) {
      container.classList.remove('show');
      setTimeout(() => {
        container.remove();
        this.isOpen = false;
        this.currentReminder = null;
      }, 300);
    }
  },

  openRepeatModal() {
    // Crear modal
    const modal = this.createModal('Repetir', [
      { id: 'none', name: 'Nunca', description: 'No repetir' },
      { id: 'daily', name: 'Diario', description: 'Todos los días' },
      { id: 'weekly', name: 'Semanal', description: 'Cada semana' },
      { id: 'monthly', name: 'Mensual', description: 'Cada mes' },
      { id: 'yearly', name: 'Anual', description: 'Cada año' }
    ], (selectedId) => {
      // Callback cuando se selecciona
      if (selectedId === 'none') {
        this.currentReminder.repeat = {
          enabled: false,
          type: 'none',
          interval: 1,
          endDate: null
        };
      } else {
        this.currentReminder.repeat = {
          enabled: true,
          type: selectedId,
          interval: 1,
          endDate: null
        };
      }

      // Actualizar UI
      const repeatValue = document.getElementById('repeat-value');
      if (repeatValue) {
        repeatValue.textContent = this.getRepeatLabel();
      }

      utils.vibrate([50]);
    });

    document.body.appendChild(modal);
    requestAnimationFrame(() => {
      modal.querySelector('.modal-backdrop').classList.add('show');
      modal.querySelector('.modal').classList.add('show');
    });
  },

  openCategoryModal() {
    const categories = utils.getDefaultCategories();
    
    const modal = this.createModal('Categoría', categories.map(c => ({
      id: c.id,
      name: c.name,
      icon: c.icon
    })), (selectedId) => {
      const category = categories.find(c => c.id === selectedId);
      if (category) {
        this.currentReminder.category = category.id;
        
        const categoryValue = document.getElementById('category-value');
        if (categoryValue) {
          categoryValue.innerHTML = `${category.icon} ${category.name}`;
        }

        utils.vibrate([50]);
      }
    });

    document.body.appendChild(modal);
    requestAnimationFrame(() => {
      modal.querySelector('.modal-backdrop').classList.add('show');
      modal.querySelector('.modal').classList.add('show');
    });
  },

  createModal(title, options, onSelect) {
    const modalContainer = document.createElement('div');
    modalContainer.className = 'modal-container';

    const currentValue = title === 'Repetir' 
      ? this.currentReminder.repeat?.type || 'none'
      : this.currentReminder.category;

    modalContainer.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal">
        <div class="modal-header">
          <h2 class="modal-title">${title}</h2>
          <button class="btn-icon modal-close">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="modal-content">
          <ul class="modal-list">
            ${options.map(option => `
              <li class="modal-list-item ${option.id === currentValue ? 'selected' : ''}" data-id="${option.id}">
                ${option.icon ? `<span style="margin-right: var(--space-2);">${option.icon}</span>` : ''}
                <div style="flex: 1;">
                  <div style="font-weight: var(--font-weight-medium);">${option.name}</div>
                  ${option.description ? `<div style="font-size: var(--font-size-sm); color: var(--text-tertiary);">${option.description}</div>` : ''}
                </div>
              </li>
            `).join('')}
          </ul>
        </div>
      </div>
    `;

    // Event listeners
    const backdrop = modalContainer.querySelector('.modal-backdrop');
    const closeBtn = modalContainer.querySelector('.modal-close');
    const items = modalContainer.querySelectorAll('.modal-list-item');

    const closeModal = () => {
      backdrop.classList.remove('show');
      modalContainer.querySelector('.modal').classList.remove('show');
      setTimeout(() => {
        modalContainer.remove();
      }, 300);
    };

    backdrop.addEventListener('click', closeModal);
    closeBtn.addEventListener('click', closeModal);

    items.forEach(item => {
      item.addEventListener('click', () => {
        const selectedId = item.dataset.id;
        onSelect(selectedId);
        closeModal();
      });
    });

    return modalContainer;
  },


  getRepeatLabel() {
    if (!this.currentReminder.repeat || !this.currentReminder.repeat.enabled) {
      return 'Nunca';
    }

    const labels = {
      daily: 'Diario',
      weekly: 'Semanal',
      monthly: 'Mensual',
      yearly: 'Anual'
    };

    return labels[this.currentReminder.repeat.type] || 'Personalizado';
  },

  getPriorityName(priority) {
    const names = {
      normal: 'Normal',
      important: 'Importante',
      critical: 'Crítico'
    };
    return names[priority] || 'Normal';
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
};

// Auto-inicializar
editView.init();

export default editView;
