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
}

window.Validador = Validador;

