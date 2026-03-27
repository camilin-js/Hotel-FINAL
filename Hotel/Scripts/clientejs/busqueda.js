document.addEventListener('DOMContentLoaded', function () {
    const searchInput = document.getElementById('search-input');
    const searchClear = document.getElementById('search-clear');
    const searchBtn = document.getElementById('search-btn');
    const destinationsGrid = document.getElementById('destinations-grid');
    const cards = destinationsGrid ? destinationsGrid.querySelectorAll('.card') : [];
    const resultsCount = document.getElementById('results-count');
    const emptyState = document.getElementById('empty-state');
    const viewGrid = document.getElementById('view-grid');
    const viewList = document.getElementById('view-list');
    const sortSelect = document.getElementById('sort-select');
    const loadMoreBtn = document.getElementById('load-more-btn');
    const resetBtn = document.getElementById('reset-btn');
    const modalOverlay = document.getElementById('modal-overlay');
    const modalClose = document.getElementById('modal-close');
    const filterToggle = document.getElementById('filter-toggle');
    const filtersPanel = document.getElementById('filters-panel');

    if (filterToggle && filtersPanel) {
        filterToggle.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            filtersPanel.classList.toggle('active');
            this.classList.toggle('active');
            initLucide();
        });
    }

    let activeFilters = {
        search: '',
        categoria: 'todos',
        presupuesto: 'todos',
        clima: 'todos',
        actividad: 'todas',
        sort: 'relevancia'
    };

    function initLucide() {
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    function initChips() {
        const filterGroups = ['filter-categoria', 'filter-presupuesto', 'filter-clima', 'filter-actividad'];

        filterGroups.forEach(groupId => {
            const group = document.getElementById(groupId);
            if (!group) return;

            const chips = group.querySelectorAll('.chip');
            chips.forEach(chip => {
                chip.addEventListener('click', function () {
                    chips.forEach(c => c.classList.remove('active'));
                    this.classList.add('active');

                    const filterType = groupId.replace('filter-', '');
                    activeFilters[filterType] = this.dataset.value;

                    applyFilters();
                    updateActiveFiltersUI();
                });
            });
        });
    }

    function updateActiveFiltersUI() {
        const activeFiltersContainer = document.getElementById('active-filters');
        const activeChipsContainer = document.getElementById('active-chips');
        const clearAllBtn = document.getElementById('clear-all-btn');

        if (!activeFiltersContainer || !activeChipsContainer) return;

        const filterLabels = {
            categoria: 'Tipo',
            presupuesto: 'Precio',
            clima: 'Vista',
            actividad: 'Servicios'
        };

        let hasActiveFilters = false;
        let html = '';

        Object.keys(filterLabels).forEach(key => {
            if (activeFilters[key] && activeFilters[key] !== 'todos' && activeFilters[key] !== 'todas') {
                hasActiveFilters = true;
                html += `
                    <span class="active-chip">
                        ${filterLabels[key]}: ${activeFilters[key]}
                        <button onclick="removeFilter('${key}')" aria-label="Quitar filtro">
                            <i data-lucide="x"></i>
                        </button>
                    </span>
                `;
            }
        });

        if (activeFilters.search) {
            hasActiveFilters = true;
            html += `
                <span class="active-chip">
                    Búsqueda: "${activeFilters.search}"
                    <button onclick="removeFilter('search')" aria-label="Quitar filtro">
                        <i data-lucide="x"></i>
                    </button>
                </span>
            `;
        }

        if (hasActiveFilters) {
            activeFiltersContainer.style.display = 'flex';
            activeChipsContainer.innerHTML = html;
        } else {
            activeFiltersContainer.style.display = 'none';
        }

        // Actualizar contador en el botón de filtros
        let count = 0;
        Object.keys(filterLabels).forEach(key => {
            if (activeFilters[key] && activeFilters[key] !== 'todos' && activeFilters[key] !== 'todas') {
                count++;
            }
        });

        if (filterToggle) {
            const countBadge = count > 0 ? `<span class="filter-count">${count}</span>` : '';
            filterToggle.innerHTML = `<i data-lucide="sliders-horizontal"></i> Filtros ${countBadge}`;
        }

        initLucide();
    }

    window.removeFilter = function (filterKey) {
        if (filterKey === 'search') {
            activeFilters.search = '';
            if (searchInput) searchInput.value = '';
            if (searchClear) searchClear.style.display = 'none';
        } else {
            activeFilters[filterKey] = filterKey === 'actividad' ? 'todas' : 'todos';

            const groupId = `filter-${filterKey}`;
            const group = document.getElementById(groupId);
            if (group) {
                const chips = group.querySelectorAll('.chip');
                chips.forEach(chip => {
                    if (chip.dataset.value === activeFilters[filterKey]) {
                        chip.classList.add('active');
                    } else {
                        chip.classList.remove('active');
                    }
                });
            }
        }

        applyFilters();
        updateActiveFiltersUI();
    };

    let currentPage = 1;
    const itemsPerPage = 12;

    function applyFilters() {
        currentPage = 1;
        let visibleCount = 0;

        cards.forEach(card => {
            const categoria = card.dataset.categoria || '';
            const presupuesto = card.dataset.presupuesto || '';
            const clima = card.dataset.clima || '';
            const actividad = card.dataset.actividad || '';
            const title = card.querySelector('h3') ? card.querySelector('h3').textContent.toLowerCase() : '';
            const location = card.querySelector('.location') ? card.querySelector('.location').textContent.toLowerCase() : '';

            const searchMatch = !activeFilters.search ||
                title.includes(activeFilters.search.toLowerCase()) ||
                location.includes(activeFilters.search.toLowerCase());

            const categoriaMatch = activeFilters.categoria === 'todos' || categoria === activeFilters.categoria;
            const presupuestoMatch = activeFilters.presupuesto === 'todos' || presupuesto === activeFilters.presupuesto;
            const climaMatch = activeFilters.clima === 'todos' || clima === activeFilters.clima;
            const actividadMatch = activeFilters.actividad === 'todas' || actividad === activeFilters.actividad;

            if (searchMatch && categoriaMatch && presupuestoMatch && climaMatch && actividadMatch) {
                card.dataset.matches = 'true';
                visibleCount++;
            } else {
                card.dataset.matches = 'false';
                card.classList.add('hidden');
            }
        });

        sortResults();

        if (resultsCount) {
            resultsCount.textContent = visibleCount;
        }

        if (emptyState) {
            emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
        }
    }

    function sortResults() {
        const cardArray = Array.from(cards).filter(card => card.dataset.matches === 'true');

        cards.forEach(card => card.classList.add('hidden'));

        cardArray.sort((a, b) => {
            const priceA = parseInt(a.dataset.price) || 0;
            const priceB = parseInt(b.dataset.price) || 0;
            const ratingA = parseFloat(a.dataset.rating) || 0;
            const ratingB = parseFloat(b.dataset.rating) || 0;

            switch (activeFilters.sort) {
                case 'precio-asc':
                    return priceA - priceB;
                case 'precio-desc':
                    return priceB - priceA;
                case 'rating':
                    return ratingB - ratingA;
                default:
                    return 0;
            }
        });

        const totalItems = cardArray.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage);

        if (totalPages > 0 && currentPage > totalPages) {
            currentPage = totalPages;
        }

        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;

        cardArray.forEach((card, index) => {
            if (index >= startIndex && index < endIndex) {
                card.classList.remove('hidden');
            }
            destinationsGrid.appendChild(card);
        });

        renderPagination(totalPages);
    }
    
    function renderPagination(totalPages) {
        let paginationWrapper = document.getElementById('pagination-wrapper') || document.getElementById('load-more-wrapper');
        if (!paginationWrapper) return;
        
        paginationWrapper.id = 'pagination-wrapper';
        paginationWrapper.className = 'pagination-wrapper';
        paginationWrapper.innerHTML = '';
        
        if (totalPages <= 0) return;
        
        const paginationContainer = document.createElement('div');
        paginationContainer.className = 'custom-pagination';
        
        const prevBtn = document.createElement('button');
        prevBtn.className = 'page-btn prev-btn' + (currentPage === 1 ? ' disabled' : '');
        prevBtn.innerHTML = '<i data-lucide="chevron-left"></i> Ant';
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                if(destinationsGrid) destinationsGrid.scrollIntoView({behavior: 'smooth', block: 'start'});
                sortResults();
            }
        });
        paginationContainer.appendChild(prevBtn);
        
        for (let i = 1; i <= totalPages; i++) {
            const btn = document.createElement('button');
            btn.className = 'page-btn num-btn' + (i === currentPage ? ' active' : '');
            btn.textContent = i;
            btn.addEventListener('click', () => {
                currentPage = i;
                if(destinationsGrid) destinationsGrid.scrollIntoView({behavior: 'smooth', block: 'start'});
                sortResults();
            });
            paginationContainer.appendChild(btn);
        }
        
        const nextBtn = document.createElement('button');
        nextBtn.className = 'page-btn next-btn' + (currentPage === totalPages ? ' disabled' : '');
        nextBtn.innerHTML = 'Sig <i data-lucide="chevron-right"></i>';
        nextBtn.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                if(destinationsGrid) destinationsGrid.scrollIntoView({behavior: 'smooth', block: 'start'});
                sortResults();
            }
        });
        paginationContainer.appendChild(nextBtn);
        
        paginationWrapper.appendChild(paginationContainer);
        initLucide();
    }

    if (searchInput) {
        searchInput.addEventListener('input', function () {
            activeFilters.search = Validador.sanitizarInput(this, 30);
            searchClear.style.display = this.value ? 'flex' : 'none';
            applyFilters();
            updateActiveFiltersUI();
        });

        searchInput.addEventListener('keypress', function (e) {
            const allowedChars = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s\-_]$/;
            if (!allowedChars.test(e.key)) {
                e.preventDefault();
                return false;
            }
            if (e.key === 'Enter') {
                applyFilters();
            }
        });
    }

    if (searchClear) {
        searchClear.addEventListener('click', function () {
            if (searchInput) {
                searchInput.value = '';
                activeFilters.search = '';
                this.style.display = 'none';
                applyFilters();
                updateActiveFiltersUI();
            }
        });
    }

    // Validaciones de fechas en la búsqueda de habitaciones
    const searchCheckin = document.getElementById('search-checkin');
    const searchCheckout = document.getElementById('search-checkout');

    // Fecha máxima = hoy + 60 días (igual que en detalle.js)
    const maxDiasBusqueda = 60;
    const maxDateBusqueda = new Date();
    maxDateBusqueda.setDate(maxDateBusqueda.getDate() + maxDiasBusqueda);
    const fechaMaxBusqueda = maxDateBusqueda.toISOString().split('T')[0];

    // Aplicar max a los inputs de fecha
    if (searchCheckin) {
        searchCheckin.max = fechaMaxBusqueda;
    }
    if (searchCheckout) {
        searchCheckout.max = fechaMaxBusqueda;
    }

    if (searchCheckin && searchCheckout) {
        // Actualizar min de checkout cuando cambia checkin
        searchCheckin.addEventListener('change', function() {
            searchCheckout.min = this.value;
            if (searchCheckout.value && searchCheckout.value <= this.value) {
                const tomorrow = new Date(this.value);
                tomorrow.setDate(tomorrow.getDate() + 1);
                searchCheckout.value = tomorrow.toISOString().split('T')[0];
            }
        });

        // Búsqueda automática cuando se selecciona el checkout
        searchCheckout.addEventListener('change', function() {
            if (searchCheckin.value && this.value) {
                // Validar que checkout > checkin
                if (this.value > searchCheckin.value) {
                    window.location.href = '/Habitaciones/Habitaciones?fechaEntrada=' + searchCheckin.value + '&fechaSalida=' + this.value;
                } else {
                    alert('La fecha de salida debe ser posterior a la fecha de entrada');
                    const tomorrow = new Date(searchCheckin.value);
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    searchCheckout.value = tomorrow.toISOString().split('T')[0];
                    // Reintentar búsqueda con la fecha corregida
                    setTimeout(function() {
                        window.location.href = '/Habitaciones/Habitaciones?fechaEntrada=' + searchCheckin.value + '&fechaSalida=' + searchCheckout.value;
                    }, 100);
                }
            }
        });
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', function () {
            const checkinInput = document.getElementById('search-checkin');
            const checkoutInput = document.getElementById('search-checkout');
            
            const checkin = checkinInput ? checkinInput.value : null;
            const checkout = checkoutInput ? checkoutInput.value : null;
            
            let hasError = false;
            let errorMessage = '';

            // Validar check-in obligatorio
            if (!checkin) {
                hasError = true;
                errorMessage = 'Selecciona una fecha de entrada';
            }
            
            // Validar check-out obligatorio
            if (!checkout && !hasError) {
                hasError = true;
                errorMessage = 'Selecciona una fecha de salida';
            }
            
            // Validar que check-out sea posterior a check-in
            if (checkin && checkout && checkout <= checkin) {
                hasError = true;
                errorMessage = 'La fecha de salida debe ser posterior a la fecha de entrada';
            }

            if (hasError) {
                alert(errorMessage);
                return;
            }

            if (checkin && checkout) {
                window.location.href = '/Habitaciones/Habitaciones?fechaEntrada=' + checkin + '&fechaSalida=' + checkout;
            } else {
                const hoy = new Date().toISOString().split('T')[0];
                const manana = new Date();
                manana.setDate(manana.getDate() + 1);
                const mananaStr = manana.toISOString().split('T')[0];
                
                window.location.href = '/Habitaciones/Habitaciones?fechaEntrada=' + hoy + '&fechaSalida=' + mananaStr;
            }
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', function () {
            activeFilters.sort = this.value;
            applyFilters();
        });
    }

    if (viewGrid && viewList) {
        viewGrid.addEventListener('click', function () {
            this.classList.add('active');
            viewList.classList.remove('active');
            if (destinationsGrid) {
                destinationsGrid.classList.remove('list-view');
            }
        });

        viewList.addEventListener('click', function () {
            this.classList.add('active');
            viewGrid.classList.remove('active');
            if (destinationsGrid) {
                destinationsGrid.classList.add('list-view');
            }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', function () {
            activeFilters = {
                search: '',
                categoria: 'todos',
                presupuesto: 'todos',
                clima: 'todos',
                actividad: 'todas',
                sort: 'relevancia'
            };

            if (searchInput) searchInput.value = '';
            if (searchClear) searchClear.style.display = 'none';
            if (sortSelect) sortSelect.value = 'relevancia';

            const filterGroups = ['filter-categoria', 'filter-presupuesto', 'filter-clima', 'filter-actividad'];
            filterGroups.forEach(groupId => {
                const group = document.getElementById(groupId);
                if (group) {
                    const chips = group.querySelectorAll('.chip');
                    chips.forEach(chip => {
                        if (chip.dataset.value === 'todos' || chip.dataset.value === 'todas') {
                            chip.classList.add('active');
                        } else {
                            chip.classList.remove('active');
                        }
                    });
                }
            });

            applyFilters();
            updateActiveFiltersUI();
        });
    }

    const favoriteBtns = document.querySelectorAll('.favorite-btn');
    favoriteBtns.forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            this.classList.toggle('active');
            const icon = this.querySelector('i');
            if (icon) {
                if (this.classList.contains('active')) {
                    icon.setAttribute('data-lucide', 'heart');
                } else {
                    icon.setAttribute('data-lucide', 'heart');
                }
                initLucide();
            }
        });
    });

    window.openDetails = function (id) {
        const card = document.querySelector(`.favorite-btn[data-id="${id}"]`)?.closest('.card');
        if (!card) return;

        const title = card.querySelector('.card-title-row h3')?.textContent || '';
        const image = card.querySelector('.card-image img')?.src || '';
        const location = card.querySelector('.card-body .location')?.innerHTML || '';
        const description = card.querySelector('.card-body .description')?.textContent || '';
        const tags = card.querySelector('.card-body .card-tags')?.innerHTML || '';
        const rating = card.querySelector('.card-title-row .rating')?.textContent || '';
        const price = card.querySelector('.card-footer .price')?.innerHTML || '';
        const category = card.querySelector('.badge.category')?.textContent || '';

        const modalTitle = document.getElementById('modal-title');
        const modalImg = document.getElementById('modal-img');
        const modalLocation = document.getElementById('modal-location');
        const modalDesc = document.getElementById('modal-desc');
        const modalTags = document.getElementById('modal-tags');
        const modalRating = document.getElementById('modal-rating');
        const modalPrice = document.getElementById('modal-price');
        const modalBadge = document.getElementById('modal-badge');

        if (modalTitle) modalTitle.textContent = title;
        if (modalImg) {
            modalImg.src = image;
            modalImg.alt = title;
        }
        if (modalLocation) modalLocation.innerHTML = location;
        if (modalDesc) modalDesc.textContent = description;
        if (modalTags) modalTags.innerHTML = tags;
        if (modalRating) modalRating.textContent = rating;
        if (modalPrice) modalPrice.innerHTML = price;
        if (modalBadge) modalBadge.textContent = category;

        if (modalOverlay) {
            modalOverlay.classList.add('open');
            document.body.style.overflow = 'hidden';
            initLucide();
        }
    };

    if (modalClose) {
        modalClose.addEventListener('click', function () {
            if (modalOverlay) {
                modalOverlay.classList.remove('open');
                document.body.style.overflow = '';
            }
        });
    }

    if (modalOverlay) {
        modalOverlay.addEventListener('click', function (e) {
            if (e.target === this) {
                this.classList.remove('open');
                document.body.style.overflow = '';
            }
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('open')) {
            modalOverlay.classList.remove('open');
            document.body.style.overflow = '';
        }
    });

    initLucide();
    initChips();
    applyFilters();
    
    // ═════════════════════════════════════════════════════════════
    // CONSULTA AUTOMÁTICA DE HABITACIONES DISPONIBLES (cada 60 seg)
    // ═════════════════════════════════════════════════════════════
    
    function actualizarHabitacionesDisponibles() {
        const checkin = document.getElementById('search-checkin');
        const checkout = document.getElementById('search-checkout');
        
        const fechaEntrada = checkin ? checkin.value : null;
        const fechaSalida = checkout ? checkout.value : null;
        
        $.ajax({
            url: '/habitaciones/GetHabitacionesDisponibles',
            type: 'GET',
            data: { 
                fechaEntrada: fechaEntrada, 
                fechaSalida: fechaSalida 
            },
            success: function(response) {
                if (response.success && response.data) {
                    console.log('Habitaciones disponibles:', response.data.length);
                    actualizarGridHabitaciones(response.data);
                } else {
                    console.log('Error en respuesta:', response);
                }
            },
            error: function(xhr, status, error) {
                console.error('Error al actualizar habitaciones:', error);
            }
        });
    }
    
    function actualizarGridHabitaciones(habitacionesDisponibles) {
        const tarjetas = document.querySelectorAll('.habitacion-card');
        const resultsCount = document.getElementById('results-count');
        
        // Crear set de IDs disponibles para búsqueda rápida (convertir a string para comparar)
        const idsDisponibles = new Set(habitacionesDisponibles.map(h => String(h.id)));
        
        let countVisible = 0;
        
        tarjetas.forEach(function(tarjeta) {
            const idHabitacion = tarjeta.getAttribute('data-id');
            
            if (idsDisponibles.has(idHabitacion)) {
                tarjeta.style.display = '';
                countVisible++;
            } else {
                tarjeta.style.display = 'none';
            }
        });
        
        // Actualizar contador
        if (resultsCount) {
            resultsCount.textContent = countVisible;
        }
        
        // Mostrar/ocultar mensaje vacío
        const emptyState = document.getElementById('empty-state');
        const gridVacio = countVisible === 0;
        
        if (emptyState) {
            emptyState.style.display = gridVacio ? 'block' : 'none';
        }
    }
    
    // Iniciar polling cada 60 segundos
    setInterval(actualizarHabitacionesDisponibles, 60000);
    
    // Ejecutar inmediatamente al cargar la página
    actualizarHabitacionesDisponibles();
    
    // También actualizar cuando cambian las fechas
    if (searchCheckin) {
        searchCheckin.addEventListener('change', function() {
            setTimeout(actualizarHabitacionesDisponibles, 500);
        });
    }
    
    if (searchCheckout) {
        searchCheckout.addEventListener('change', function() {
            setTimeout(actualizarHabitacionesDisponibles, 500);
        });
    }
});

function openDetails(id) {
    if (typeof window.openDetails === 'function') {
        const event = new CustomEvent('openDetails', { detail: { id } });
        window.dispatchEvent(event);
    }
}
