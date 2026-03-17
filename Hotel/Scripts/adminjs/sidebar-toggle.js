/**
 * SIDEBAR HAMBURGER TOGGLE
 * Sistema de Control del Sidebar Responsive
 * ═════════════════════════════════════════════════════════════════════════════
 */

(function () {
    'use strict';

    // Configuración
    const CONFIG = {
        storageKey: 'sidebarState',
        mobileBreakpoint: 768,
        animationDuration: 400
    };

    // Estado
    let isSidebarOpen = false;

    /**
     * INICIALIZAR - Configurar sidebar en carga
     */
    function init() {
        const containerFluid = document.querySelector('.container-fluid');
        const hamburgerBtn = document.querySelector('.hamburger-btn');
        const overlay = document.querySelector('.container-fluid::before');

        if (!containerFluid || !hamburgerBtn) {
            console.warn('⚠️ Sidebar HTML no encontrado');
            return;
        }

        // Restaurar estado previo en mobile
        if (isMobile()) {
            const savedState = localStorage.getItem(CONFIG.storageKey);
            if (savedState === 'open') {
                openSidebar(containerFluid, hamburgerBtn);
            }
        }

        // Event Listeners
        hamburgerBtn.addEventListener('click', () => toggleSidebar(containerFluid, hamburgerBtn));

        // Cerrar sidebar al hacer clic en overlay (mobile)
        if (containerFluid) {
            containerFluid.addEventListener('click', (e) => {
                if (e.target === containerFluid && isMobile() && isSidebarOpen) {
                    closeSidebar(containerFluid, hamburgerBtn);
                }
            });
        }

        // Cerrar sidebar al hacer clic en un link (mobile)
        document.querySelectorAll('.sidebar .menu a').forEach(link => {
            link.addEventListener('click', () => {
                if (isMobile() && isSidebarOpen) {
                    closeSidebar(containerFluid, hamburgerBtn);
                }
            });
        });

        // Manejar resize de ventana
        window.addEventListener('resize', debounce(() => {
            handleResponsive(containerFluid, hamburgerBtn);
        }, 250));

        // Marcar enlace activo
        markActiveLink();
    }

    function toggleSidebar(container, btn) {
        const sidebar = document.getElementById('sidebar');

        if (isMobile()) {
            // Mobile: usar overlay
            if (isSidebarOpen) {
                closeSidebar(container, btn);
            } else {
                openSidebar(container, btn);
            }
        } else {
            // Desktop: collapse con clase
            if (sidebar.classList.contains('collapsed')) {
                sidebar.classList.remove('collapsed');
                container.classList.remove('expanded');
            } else {
                sidebar.classList.add('collapsed');
                container.classList.add('expanded');
            }
        }
    }

    /**
     * ABRIR SIDEBAR
     */
    function openSidebar(container, btn) {
        isSidebarOpen = true;
        container.classList.add('sidebar-open');
        document.body.style.overflow = 'hidden'; // Prevenir scroll

        // Actualizar ícono
        if (btn.querySelector('i')) {
            btn.querySelector('i').classList.remove('fa-bars');
            btn.querySelector('i').classList.add('fa-xmark');
        }

        localStorage.setItem(CONFIG.storageKey, 'open');
    }

    /**
     * CERRAR SIDEBAR
     */
    function closeSidebar(container, btn) {
        isSidebarOpen = false;
        container.classList.remove('sidebar-open');
        document.body.style.overflow = ''; // Restaurar scroll

        // Actualizar ícono
        if (btn.querySelector('i')) {
            btn.querySelector('i').classList.add('fa-bars');
            btn.querySelector('i').classList.remove('fa-xmark');
        }

        localStorage.setItem(CONFIG.storageKey, 'closed');
    }

    /**
     * MANEJAR RESPONSIVE
     */
    function handleResponsive(container, btn) {
        if (!isMobile() && isSidebarOpen) {
            closeSidebar(container, btn);
        }
    }

    /**
     * MARCAR ENLACE ACTIVO
     */
    function markActiveLink() {
        const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
        document.querySelectorAll('.sidebar .menu a').forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === currentPage) {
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

    function debounce(fn, delay) {
        let timeoutId;
        return function (...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => fn(...args), delay);
        };
    }

    // Iniciar cuando el DOM esté listo
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Exportar para acceso global si es necesario
    window.SidebarToggle = {
        open: () => {
            const container = document.querySelector('.container-fluid');
            const btn = document.querySelector('.hamburger-btn');
            openSidebar(container, btn);
        },
        close: () => {
            const container = document.querySelector('.container-fluid');
            const btn = document.querySelector('.hamburger-btn');
            closeSidebar(container, btn);
        },
        toggle: () => {
            const container = document.querySelector('.container-fluid');
            const btn = document.querySelector('.hamburger-btn');
            toggleSidebar(container, btn);
        },
        isMobileView: isMobile
    };
})();
