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

    static soloNumerosInput(input) {
        if (!input) return;
        const valorLimpio = this.soloNumeros(input.value);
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
}

window.Validador = Validador;

