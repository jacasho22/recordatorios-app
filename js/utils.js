/**
 * Utils - Funciones utilitarias
 */

const utils = {
  /**
   * FORMAT FECHA Y HORA
   */

  formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Resetear horas para comparación
    const resetTime = (d) => new Date(d.setHours(0, 0, 0, 0));
    const dateReset = resetTime(new Date(date));
    const todayReset = resetTime(new Date(today));
    const tomorrowReset = resetTime(new Date(tomorrow));

    if (dateReset.getTime() === todayReset.getTime()) {
      return 'Hoy';
    } else if (dateReset.getTime() === tomorrowReset.getTime()) {
      return 'Mañana';
    } else {
      const options = { weekday: 'short', day: 'numeric', month: 'short' };
      return date.toLocaleDateString('es-ES', options);
    }
  },

  formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    return `${hours}:${minutes}`;
  },

  formatDateTime(dateString, timeString) {
    return `${this.formatDate(dateString)} ${this.formatTime(timeString)}`;
  },

  formatRelativeTime(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Ahora mismo';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays < 7) return `Hace ${diffDays} días`;
    if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} semanas`;
    return `Hace ${Math.floor(diffDays / 30)} meses`;
  },

  /**
   * VALIDACIONES
   */

  isValidDate(dateString) {
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date);
  },

  isValidTime(timeString) {
    const regex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return regex.test(timeString);
  },

  isPastDateTime(dateString, timeString) {
    const reminderDate = new Date(`${dateString}T${timeString}`);
    return reminderDate < new Date();
  },

  /**
   * GENERADORES
   */

  generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * AGRUPACIÓN
   */

  groupRemindersByDate(reminders) {
    const groups = {};

    reminders.forEach(reminder => {
      let groupKey = '';
      const date = new Date(reminder.date);
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Resetear horas
      const resetTime = (d) => new Date(d.setHours(0, 0, 0, 0));
      const dateReset = resetTime(new Date(date));
      const todayReset = resetTime(new Date(today));
      const tomorrowReset = resetTime(new Date(tomorrow));

      const dayDiff = Math.floor((dateReset - todayReset) / (1000 * 60 * 60 * 24));

      if (dayDiff === 0) {
        groupKey = 'Hoy';
      } else if (dayDiff === 1) {
        groupKey = 'Mañana';
      } else if (dayDiff <= 7) {
        groupKey = 'Esta semana';
      } else if (dayDiff <= 14) {
        groupKey = 'Próxima semana';
      } else if (dayDiff <= 30) {
        groupKey = 'Este mes';
      } else if (dayDiff <= 60) {
        groupKey = 'Próximo mes';
      } else {
        groupKey = 'Más adelante';
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(reminder);
    });

    return groups;
  },

  /**
   * PRIORIDADES
   */

  getPriorityIcon(priority) {
    const icons = {
      normal: '⭕',
      important: '🟡',
      critical: '🔴'
    };
    return icons[priority] || icons.normal;
  },

  getPriorityColor(priority) {
    const colors = {
      normal: 'var(--color-primary)',
      important: 'var(--color-warning)',
      critical: 'var(--color-critical)'
    };
    return colors[priority] || colors.normal;
  },

  /**
   * CATEGORÍAS (default)
   */

  getDefaultCategories() {
    return [
      { id: 'salud', name: 'Salud', icon: '💊' },
      { id: 'casa', name: 'Casa', icon: '🏡' },
      { id: 'trabajo', name: 'Trabajo', icon: '💼' },
      { id: 'personal', name: 'Personal', icon: '👤' },
      { id: 'compras', name: 'Compras', icon: '🛒' },
      { id: 'finanzas', name: 'Finanzas', icon: '💰' },
      { id: 'otros', name: 'Otros', icon: '📌' }
    ];
  },

  getCategoryIcon(categoryId) {
    const category = this.getDefaultCategories().find(c => c.id === categoryId);
    return category ? category.icon : '📌';
  },

  /**
   * REPETICIONES
   */

  getRepeatOptions() {
    return [
      { id: 'none', name: 'Nunca', description: 'No repetir' },
      { id: 'daily', name: 'Diario', description: 'Todos los días' },
      { id: 'weekly', name: 'Semanal', description: 'Cada semana' },
      { id: 'monthly', name: 'Mensual', description: 'Cada mes' },
      { id: 'yearly', name: 'Anual', description: 'Cada año' },
      { id: 'custom', name: 'Personalizado', description: 'Configurar manualmente' }
    ];
  },

  calculateNextOccurrence(reminder) {
    if (!reminder.repeat || !reminder.repeat.enabled) {
      return null;
    }

    const currentDate = new Date(`${reminder.date}T${reminder.time}`);
    const now = new Date();

    // Si ya pasó, calcular siguiente
    if (currentDate < now) {
      let nextDate = new Date(currentDate);

      switch (reminder.repeat.type) {
        case 'daily':
          nextDate.setDate(nextDate.getDate() + (reminder.repeat.interval || 1));
          break;
        case 'weekly':
          nextDate.setDate(nextDate.getDate() + 7 * (reminder.repeat.interval || 1));
          break;
        case 'monthly':
          nextDate.setMonth(nextDate.getMonth() + (reminder.repeat.interval || 1));
          break;
        case 'yearly':
          nextDate.setFullYear(nextDate.getFullYear() + (reminder.repeat.interval || 1));
          break;
      }

      // Verificar fecha de fin
      if (reminder.repeat.endDate) {
        const endDate = new Date(reminder.repeat.endDate);
        if (nextDate > endDate) {
          return null; // Ya terminó la repetición
        }
      }

      return {
        date: nextDate.toISOString().split('T')[0],
        time: reminder.time
      };
    }

    return null;
  },

  /**
   * DOM HELPERS
   */

  createElement(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    
    Object.entries(attrs).forEach(([key, value]) => {
      if (key === 'className') {
        el.className = value;
      } else if (key === 'dataset') {
        Object.entries(value).forEach(([dataKey, dataValue]) => {
          el.dataset[dataKey] = dataValue;
        });
      } else if (key.startsWith('on')) {
        const event = key.substring(2).toLowerCase();
        el.addEventListener(event, value);
      } else {
        el.setAttribute(key, value);
      }
    });

    children.forEach(child => {
      if (typeof child === 'string') {
        el.appendChild(document.createTextNode(child));
      } else if (child instanceof Node) {
        el.appendChild(child);
      }
    });

    return el;
  },

  /**
   * TOAST NOTIFICATIONS
   */

  showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = {
      success: '✓',
      error: '✗',
      info: 'ℹ',
      warning: '⚠'
    };

    const toast = this.createElement('div', {
      className: `toast ${type}`
    }, [
      this.createElement('span', { className: 'toast-icon' }, [icons[type] || icons.info]),
      this.createElement('div', { className: 'toast-content' }, [
        this.createElement('div', { className: 'toast-message' }, [message])
      ])
    ]);

    container.appendChild(toast);

    // Auto-remove
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-20px)';
      setTimeout(() => container.removeChild(toast), 300);
    }, duration);
  },

  /**
   * VIBRACIÓN (hápticos iOS)
   */

  vibrate(pattern = [200]) {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  },

  /**
   * CLIPBOARD
   */

  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      this.showToast('Copiado al portapapeles', 'success');
      this.vibrate([50]);
    } catch (err) {
      this.showToast('Error al copiar', 'error');
    }
  },

  /**
   * STORAGE HELPERS
   */

  saveToLocalStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Error saving to localStorage:', e);
    }
  },

  getFromLocalStorage(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.error('Error reading from localStorage:', e);
      return defaultValue;
    }
  },

  /**
   * DEBOUNCE
   */

  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  /**
   * THEME
   */

  getPreferredTheme() {
    const saved = this.getFromLocalStorage('theme');
    if (saved) return saved;
    
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  },

  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.saveToLocalStorage('theme', theme);
  }
};

export default utils;
