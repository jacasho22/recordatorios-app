/**
 * Router - SPA simple sin dependencias
 */

import todayView from '../views/today.js';
import upcomingView from '../views/upcoming.js';
import pendingView from '../views/pending.js';
import completedView from '../views/completed.js';

const router = {
  currentView: 'today',
  views: {
    today: todayView,
    upcoming: upcomingView,
    pending: pendingView,
    completed: completedView
  },

  /**
   * Inicializar router
   */
  init() {
    // Escuchar cambios en navegación
    this.setupNavigation();
    
    // Cargar vista inicial
    this.navigate('today');
  },

  /**
   * Configurar event listeners para navegación
   */
  setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        if (view) {
          this.navigate(view);
        }
      });
    });

    // Navegación con botón atrás del navegador
    window.addEventListener('popstate', (e) => {
      if (e.state && e.state.view) {
        this.navigate(e.state.view, false);
      }
    });
  },

  /**
   * Navegar a una vista
   */
  async navigate(viewName, pushState = true) {
    const view = this.views[viewName];
    if (!view) {
      console.error(`Vista no encontrada: ${viewName}`);
      return;
    }

    // Actualizar estado
    this.currentView = viewName;

    // Actualizar URL (opcional, sin reload)
    if (pushState) {
      history.pushState({ view: viewName }, '', `#${viewName}`);
    }

    // Actualizar navegación activa
    this.updateActiveNav(viewName);

    // Actualizar título
    this.updateTitle(viewName);

    // Renderizar vista
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      // Fade out
      mainContent.style.opacity = '0';
      
      setTimeout(async () => {
        // Limpiar contenido
        mainContent.innerHTML = '';
        
        // Renderizar nueva vista
        await view.render(mainContent);
        
        // Fade in
        mainContent.style.opacity = '1';
      }, 150);
    }
  },

  /**
   * Actualizar navegación activa
   */
  updateActiveNav(viewName) {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      if (item.dataset.view === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  },

  /**
   * Actualizar título de página
   */
  updateTitle(viewName) {
    const titles = {
      today: '☀️ Hoy',
      upcoming: '📆 Próximos',
      pending: '⏳ Pendientes',
      completed: '✅ Completados'
    };

    const pageTitle = document.getElementById('page-title');
    if (pageTitle) {
      pageTitle.textContent = titles[viewName] || titles.today;
    }

    // Actualizar document title
    document.title = `${titles[viewName] || 'Recordatorios'} - Recordatorios`;
  },

  /**
   * Refrescar vista actual
   */
  async refresh() {
    await this.navigate(this.currentView, false);
  },

  /**
   * Obtener vista actual
   */
  getCurrentView() {
    return this.currentView;
  }
};

export default router;
