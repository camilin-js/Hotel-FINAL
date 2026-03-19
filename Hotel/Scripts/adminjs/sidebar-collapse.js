/**
 * ═════════════════════════════════════════════════════════════════════════════════
 * SIDEBAR COLLAPSE - Sistema Unificado de Colapso para Admin Panel
 * ═════════════════════════════════════════════════════════════════════════════════
 * 
 * USO: Incluir este archivo DESPUÉS de jQuery o al final del body.
 * Este archivo inicializa el colapso del sidebar para TODAS las vistas admin.
 * 
 * FUNCIONALIDAD:
 * - Desktop (≥769px): Sidebar colapsa usando margin-left negativo
 * - Mobile (<768px): Sidebar se desliza desde la izquierda como drawer
 * 
 * COMO USAR:
 * 1. Incluir sidebar-collapse.css antes de cerrar </head>
 * 2. Incluir sidebar-collapse.js antes de cerrar </body>
 * 3. Asegurar que el HTML tenga: .container-fluid > .sidebar + .main-content
 * 4. El botón debe tener la clase .hamburger-btn
 * ═════════════════════════════════════════════════════════════════════════════════
 */

(function() {
    'use strict';

    const CONFIG = {
        mobileBreakpoint: 768,
        storageKey: 'sidebarCollapsed',
        animationDuration: 300
    };

    let isSidebarCollapsed = false;

    /**
     * INICIALIZACIÓN PRINCIPAL
     */
    function init() {
        const container = document.querySelector('.container-fluid');
        const sidebar = document.querySelector('.sidebar');
        const hamburgerBtn = document.querySelector('.hamburger-btn');
        
        if (!container || !sidebar || !hamburgerBtn) {
            console.warn('SidebarCollapse: Elementos no encontrados');
            return;
        }

        // Restaurar estado si existe en localStorage
        restoreState(container, sidebar);

        // Event listener para el botón hamburger
        hamburgerBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleSidebar(container, sidebar);
        });

        // Cerrar sidebar al hacer clic fuera (solo en mobile)
        container.addEventListener('click', function(e) {
            if (isMobile() && isSidebarCollapsed && e.target === container) {
                closeSidebar(container, sidebar);
            }
        });

        // Cerrar sidebar al redimensionar ventana
        window.addEventListener('resize', debounce(function() {
            handleResize(container, sidebar);
        }, 100));

        // Marcar enlace activo en el menú
        markActiveLink();
    }

    /**
     * TOGGLE SIDEBAR
     */
    function toggleSidebar(container, sidebar) {
        if (isMobile()) {
            // MOBILE: drawer deslizante
            if (isSidebarCollapsed) {
                openMobileSidebar(container, sidebar);
            } else {
                closeMobileSidebar(container, sidebar);
            }
        } else {
            // DESKTOP: colapso con margin
            toggleDesktopCollapse(container, sidebar);
        }
    }

    /**
     * SIDEBAR EN DESKTOP (colapso con margin)
     */
    function toggleDesktopCollapse(container, sidebar) {
        if (container.classList.contains('sidebar-collapsed')) {
            container.classList.remove('sidebar-collapsed');
            isSidebarCollapsed = false;
            saveState(false);
        } else {
            container.classList.add('sidebar-collapsed');
            isSidebarCollapsed = true;
            saveState(true);
        }
    }

    /**
     * SIDEBAR EN MOBILE (drawer)
     */
    function openMobileSidebar(container, sidebar) {
        container.classList.add('sidebar-mobile-open');
        sidebar.classList.add('active');
        isSidebarCollapsed = false;
        
        // Crear overlay si no existe
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            container.appendChild(overlay);
        }
        overlay.classList.add('active');
        
        // Prevenir scroll del body
        document.body.style.overflow = 'hidden';
        
        // Cerrar al hacer clic en overlay
        overlay.addEventListener('click', function() {
            closeMobileSidebar(container, sidebar);
        });
    }

    function closeMobileSidebar(container, sidebar) {
        container.classList.remove('sidebar-mobile-open');
        sidebar.classList.remove('active');
        isSidebarCollapsed = true;
        
        // Quitar overlay
        const overlay = document.querySelector('.sidebar-overlay');
        if (overlay) {
            overlay.classList.remove('active');
        }
        
        // Restaurar scroll del body
        document.body.style.overflow = '';
    }

    /**
     * MANEJAR REDIMENSION DE VENTANA
     */
    function handleResize(container, sidebar) {
        if (!isMobile()) {
            // Cambiando a desktop: cerrar mobile sidebar si está abierto
            if (container.classList.contains('sidebar-mobile-open')) {
                closeMobileSidebar(container, sidebar);
            }
        }
    }

    /**
     * PERSISTENCIA DE ESTADO
     */
    function saveState(collapsed) {
        try {
            localStorage.setItem(CONFIG.storageKey, collapsed ? 'true' : 'false');
        } catch (e) {
            // localStorage no disponible
        }
    }

    function restoreState(container, sidebar) {
        try {
            const saved = localStorage.getItem(CONFIG.storageKey);
            if (saved === 'true') {
                container.classList.add('sidebar-collapsed');
                isSidebarCollapsed = true;
            }
        } catch (e) {
            // localStorage no disponible
        }
    }

    /**
     * MARCAR ENLACE ACTIVO
     */
    function markActiveLink() {
        const currentPath = window.location.pathname.toLowerCase();
        const links = document.querySelectorAll('.sidebar .menu a');
        
        links.forEach(link => {
            link.classList.remove('active');
            const href = link.getAttribute('href');
            if (href && currentPath.includes(href.toLowerCase().split('/').pop())) {
                link.classList.add('active');
            }
        });
    }

    /**
     * UTILIDADES
     */
    function isMobile() {
        return window.innerWidth <= CONFIG.mobileBreakpoint;
    }

    function debounce(func, wait) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    /**
     * EXPORTAR API GLOBAL
     */
    window.SidebarCollapse = {
        toggle: function() {
            const container = document.querySelector('.container-fluid');
            const sidebar = document.querySelector('.sidebar');
            if (container && sidebar) {
                toggleSidebar(container, sidebar);
            }
        },
        collapse: function() {
            const container = document.querySelector('.container-fluid');
            const sidebar = document.querySelector('.sidebar');
            if (container && sidebar && !isMobile()) {
                container.classList.add('sidebar-collapsed');
                isSidebarCollapsed = true;
                saveState(true);
            }
        },
        expand: function() {
            const container = document.querySelector('.container-fluid');
            const sidebar = document.querySelector('.sidebar');
            if (container && sidebar && !isMobile()) {
                container.classList.remove('sidebar-collapsed');
                isSidebarCollapsed = false;
                saveState(false);
            }
        },
        isCollapsed: function() {
            return isSidebarCollapsed;
        }
    };

    // Inicializar cuando el DOM esté listo
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
