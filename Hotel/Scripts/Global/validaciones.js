class Validador {
    static soloLetrasNumeros(texto) {
        if (!texto) return '';
        return texto.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s]/g, '');
    }

    static sanitizarInput(input, maxLength = null) {
        let valor = this.soloLetrasNumeros(input.value);
        if (maxLength) {
            valor = valor.substring(0, maxLength);
        }
        input.value = valor;
        return valor;
    }

    static soloNumeros(texto) {
        if (!texto) return '';
        return texto.replace(/[^0-9]/g, '');
    }

    static soloLetras(texto) {
        if (!texto) return '';
        return texto.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
    }

    static soloNumerosInput(input) {
        if (!input) return;
        const valorLimpio = this.soloNumeros(input.value);
        if (input.value !== valorLimpio) {
            input.value = valorLimpio;
        }
        return valorLimpio;
    }

    static soloLetrasInput(input) {
        if (!input) return;
        const valorLimpio = this.soloLetras(input.value);
        if (input.value !== valorLimpio) {
            input.value = valorLimpio;
        }
        return valorLimpio;
    }

    static validarCVV(cvv) {
        if (!cvv || cvv.length < 3 || cvv.length > 4) {
            return {
                valido: false,
                mensaje: 'El CVV debe tener 3 o 4 dígitos numéricos.'
            };
        }
        if (!/^\d+$/.test(cvv)) {
            return {
                valido: false,
                mensaje: 'El CVV solo debe contener números.'
            };
        }
        return { valido: true, mensaje: null };
    }

    /**
     * Bloquea la tecla Tab en un elemento específico
     * @param {HTMLElement} elemento - El elemento input o textarea
     */
    static bloquearTabEnElemento(elemento) {
        if (!elemento) return;
        elemento.addEventListener('keydown', function(e) {
            if (e.key === 'Tab' || e.keyCode === 9) {
                e.preventDefault();
                return false;
            }
        });
    }

    /**
     * Inicializa el bloqueo de Tab en todos los inputs y textareas del documento
     * Deben tener el atributo data-bloquear-tab
     * Uso: <input type="text" data-bloquear-tab />
     */
    static initBloquearTab() {
        const elementos = document.querySelectorAll('input[data-bloquear-tab], textarea[data-bloquear-tab]');
        elementos.forEach(el => this.bloquearTabEnElemento(el));
    }

    /**
     * Versión legacy: bloquea Tab en TODOS los inputs y textareas del documento
     * sin necesidad de atributos
     */
    static bloquearTabGlobal() {
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Tab' || e.keyCode === 9) {
                e.preventDefault();
                return false;
            }
        }, true);
    }
}

window.Validador = Validador;

// Inicialización automática global al cargar el script
(function() {
    // Bloqueo absoluto de Tab en toda la ventana
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Tab' || e.keyCode === 9) {
            e.preventDefault();
            return false;
        }
    }, true);
})();

