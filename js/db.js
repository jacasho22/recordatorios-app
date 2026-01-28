/**
 * Database - Gestión de IndexedDB con LocalForage
 * Abstracción simple para almacenamiento local
 */

// Configuración de LocalForage (inline para evitar dependencia externa)
// En producción, incluir librería completa
const db = {
  _dbName: 'reminders-db',
  _stores: {
    reminders: null,
    settings: null,
    history: null
  },

  /**
   * Inicializar la base de datos
   */
  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this._dbName, 1);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this._db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Store de recordatorios
        if (!db.objectStoreNames.contains('reminders')) {
          const reminderStore = db.createObjectStore('reminders', { keyPath: 'id' });
          reminderStore.createIndex('date', 'date', { unique: false });
          reminderStore.createIndex('completed', 'completed', { unique: false });
          reminderStore.createIndex('priority', 'priority', { unique: false });
        }

        // Store de configuración
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }

        // Store de historial
        if (!db.objectStoreNames.contains('history')) {
          const historyStore = db.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
          historyStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  },

  /**
   * RECORDATORIOS - CRUD
   */

  async getAllReminders() {
    return this._getAll('reminders');
  },

  async getReminder(id) {
    return this._get('reminders', id);
  },

  async addReminder(reminder) {
    // Asegurar ID único
    if (!reminder.id) {
      reminder.id = this._generateId();
    }
    
    // Timestamps
    const now = new Date().toISOString();
    reminder.createdAt = reminder.createdAt || now;
    reminder.updatedAt = now;
    
    // Defaults
    reminder.completed = reminder.completed || false;
    reminder.snoozeCount = reminder.snoozeCount || 0;

    return this._add('reminders', reminder);
  },

  async updateReminder(id, updates) {
    const reminder = await this.getReminder(id);
    if (!reminder) {
      throw new Error('Reminder not found');
    }

    const updated = {
      ...reminder,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    return this._put('reminders', updated);
  },

  async deleteReminder(id) {
    return this._delete('reminders', id);
  },

  async completReminder(id) {
    return this.updateReminder(id, {
      completed: true,
      completedAt: new Date().toISOString()
    });
  },

  async snoozeReminder(id, minutes = 15) {
    const reminder = await this.getReminder(id);
    const now = new Date();
    const snoozeUntil = new Date(now.getTime() + minutes * 60000);

    return this.updateReminder(id, {
      snoozedUntil: snoozeUntil.toISOString(),
      snoozeCount: (reminder.snoozeCount || 0) + 1
    });
  },

  /**
   * FILTROS Y QUERIES
   */

  async getTodayReminders() {
    const all = await this.getAllReminders();
    const today = new Date().toISOString().split('T')[0];

    return all.filter(r => 
      !r.completed && 
      r.date === today
    ).sort((a, b) => a.time.localeCompare(b.time));
  },

  async getUpcomingReminders() {
    const all = await this.getAllReminders();
    const today = new Date().toISOString().split('T')[0];

    return all.filter(r => 
      !r.completed && 
      r.date > today
    ).sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return a.time.localeCompare(b.time);
    });
  },

  async getPendingReminders() {
    const all = await this.getAllReminders();
    
    return all.filter(r => 
      !r.completed && 
      (!r.date || r.snoozeCount > 2)
    ).sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
  },

  async getCompletedReminders() {
    const all = await this.getAllReminders();
    
    return all.filter(r => r.completed)
      .sort((a, b) => 
        new Date(b.completedAt) - new Date(a.completedAt)
      );
  },

  /**
   * CONFIGURACIÓN
   */

  async getSetting(key, defaultValue = null) {
    const setting = await this._get('settings', key);
    return setting ? setting.value : defaultValue;
  },

  async setSetting(key, value) {
    return this._put('settings', { key, value });
  },

  async getSettings() {
    const settings = await this._getAll('settings');
    const obj = {};
    settings.forEach(s => obj[s.key] = s.value);
    return obj;
  },

  /**
   * HISTORIAL
   */

  async addHistory(entry) {
    return this._add('history', {
      ...entry,
      timestamp: new Date().toISOString()
    });
  },

  async getHistory(limit = 50) {
    const all = await this._getAll('history');
    return all
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);
  },

  /**
   * UTILIDADES PRIVADAS
   */

  _getAll(storeName) {
    return new Promise((resolve, reject) => {
      const transaction = this._db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  _get(storeName, key) {
    return new Promise((resolve, reject) => {
      const transaction = this._db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(key);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  _add(storeName, item) {
    return new Promise((resolve, reject) => {
      const transaction = this._db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add(item);

      request.onsuccess = () => resolve(item);
      request.onerror = () => reject(request.error);
    });
  },

  _put(storeName, item) {
    return new Promise((resolve, reject) => {
      const transaction = this._db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(item);

      request.onsuccess = () => resolve(item);
      request.onerror = () => reject(request.error);
    });
  },

  _delete(storeName, key) {
    return new Promise((resolve, reject) => {
      const transaction = this._db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(key);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  _generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * BACKUP Y RESTORE (para futuro export/import)
   */

  async exportData() {
    const reminders = await this.getAllReminders();
    const settings = await this.getSettings();
    
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      reminders,
      settings
    };
  },

  async importData(data) {
    if (data.version !== 1) {
      throw new Error('Unsupported data version');
    }

    // Import settings
    for (const [key, value] of Object.entries(data.settings || {})) {
      await this.setSetting(key, value);
    }

    // Import reminders
    for (const reminder of data.reminders || []) {
      await this.addReminder(reminder);
    }
  },

  /**
   * LIMPIAR DATOS
   */

  async clearCompleted() {
    const completed = await this.getCompletedReminders();
    for (const reminder of completed) {
      await this.deleteReminder(reminder.id);
    }
  },

  async clearAll() {
    const all = await this.getAllReminders();
    for (const reminder of all) {
      await this.deleteReminder(reminder.id);
    }
  }
};

export default db;
