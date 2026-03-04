document.addEventListener('DOMContentLoaded', function () {
    initTabs();
    initGallery();
    initFavorite();
    initReserve();
    initExtraServices(); // Nueva función para manejar checkboxes y suma
    initLucide();
});

function initLucide() {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            const targetTab = this.dataset.tab;

            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));

            this.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });
}

function initGallery() {
    const thumbnails = document.querySelectorAll('.thumbnail');
    const mainImage = document.getElementById('detalle-main-image');

    thumbnails.forEach(thumb => {
        thumb.addEventListener('click', function () {
            const newSrc = this.dataset.src;
            const newAlt = this.querySelector('img').alt;

            mainImage.src = newSrc;
            mainImage.alt = newAlt;

            thumbnails.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

function initFavorite() {
    const favoriteBtn = document.getElementById('btn-favorite');

    if (favoriteBtn) {
        favoriteBtn.addEventListener('click', function () {
            this.classList.toggle('active');
            const icon = this.querySelector('i');

            if (this.classList.contains('active')) {
                icon.setAttribute('data-lucide', 'heart');
                showNotification('Agregado a favoritos', 'success');
            } else {
                icon.setAttribute('data-lucide', 'heart');
                showNotification('Eliminado de favoritos', 'info');
            }

            initLucide();
        });
    }
}

function initReserve() {
    const reserveBtn = document.getElementById('btn-reserve');

    if (reserveBtn) {
        reserveBtn.addEventListener('click', function () {
            const roomId = this.dataset.roomId || '1';
            const roomName = document.querySelector('.detalle-title').textContent;

            showReservationModal(roomId, roomName);
        });
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i data-lucide="${type === 'success' ? 'check-circle' : 'info'}"></i>
        <span>${message}</span>
    `;

    const styles = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        animation: slideIn 0.3s ease;
    `;

    notification.style.cssText = styles;
    document.body.appendChild(notification);

    initLucide();

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function showReservationModal(roomId, roomName) {
    const modalHtml = `
        <div class="modal-overlay" id="reservation-modal">
            <div class="modal-card" style="max-width: 500px;">
                <button class="modal-close" onclick="closeReservationModal()">
                    <i data-lucide="x"></i>
                </button>
                <div class="modal-body" style="padding: 2rem;">
                    <h2 style="margin: 0 0 1rem 0; font-size: 1.5rem;">Reservar Habitación</h2>
                    <p style="color: var(--gray-600); margin-bottom: 1.5rem;">
                        Habitación seleccionada: <strong>${roomName}</strong>
                    </p>
                    
                    <form id="reservation-form">
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Fecha de entrada</label>
                            <input type="date" required style="width: 100%; padding: 0.75rem; border: 1px solid var(--gray-300); border-radius: 0.5rem;">
                        </div>
                        
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Fecha de salida</label>
                            <input type="date" required style="width: 100%; padding: 0.75rem; border: 1px solid var(--gray-300); border-radius: 0.5rem;">
                        </div>
                        
                        <div class="form-group" style="margin-bottom: 1.5rem;">
                            <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Número de huéspedes</label>
                            <select style="width: 100%; padding: 0.75rem; border: 1px solid var(--gray-300); border-radius: 0.5rem;">
                                <option>1 huésped</option>
                                <option>2 huéspedes</option>
                                <option>3 huéspedes</option>
                                <option>4 huéspedes</option>
                            </select>
                        </div>
                        
                        <button type="submit" class="btn-reserve" style="width: 100%;">
                            Confirmar Reserva
                        </button>
                    </form>
                </div>
            </div>
        </div>
    `;

    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = modalHtml;
    document.body.appendChild(modalContainer);

    initLucide();

    const form = document.getElementById('reservation-form');
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        showNotification('Reserva confirmada exitosamente', 'success');
        setTimeout(() => closeReservationModal(), 1500);
    });
}

function closeReservationModal() {
    const modal = document.getElementById('reservation-modal');
    if (modal) {
        modal.remove();
    }
}

function initExtraServices() {
    const checkboxes = document.querySelectorAll('.service-checkbox');
    const reservePriceEl = document.getElementById('reserve-price');
    const itineraryContent = document.getElementById('itinerary-content');
    const itinerarySummary = document.getElementById('itinerary-summary');

    // Precio base inicial (extraído del elemento)
    const basePriceText = reservePriceEl.textContent.replace('$', '').replace(',', '');
    const basePrice = parseFloat(basePriceText);

    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function () {
            updateTotal();
        });
    });

    function updateTotal() {
        let extraTotal = 0;
        let selectedServicesHtml = '';
        let count = 0;

        checkboxes.forEach(cb => {
            if (cb.checked) {
                const price = parseFloat(cb.dataset.price);
                const name = cb.dataset.name;
                extraTotal += price;
                count++;

                selectedServicesHtml += `
                    <div class="itinerary-item" style="animation: slideIn 0.3s ease;">
                        <div class="itinerary-item-info">
                            <p class="itinerary-item-name">${name}</p>
                            <p class="itinerary-item-price">+$${price} USD</p>
                        </div>
                    </div>
                `;
            }
        });

        // Actualizar precio total en sidebar
        const finalTotal = basePrice + extraTotal;
        reservePriceEl.textContent = `$${finalTotal.toLocaleString()}`;

        // Actualizar lista en el "itinerario"
        if (count > 0) {
            itineraryContent.innerHTML = selectedServicesHtml;
            itinerarySummary.textContent = `${count} ${count === 1 ? 'servicio' : 'servicios'} adicionales`;
        } else {
            itineraryContent.innerHTML = `
                <p class="itinerary-empty">
                    <i data-lucide="inbox"></i>
                    No has seleccionado servicios adicionales.
                </p>
            `;
            itinerarySummary.textContent = '0 servicios';
            initLucide();
        }
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
