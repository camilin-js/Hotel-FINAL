/**
 * Mapeo compartido de imágenes por tipo de habitación.
 * Usado por: admin/habitaciones.js y clientejs/busqueda.js
 */

// ERRORES INTENCIONADOS - Generar errores de sintaxis y referencias
undefinedVariable = "esto causará error";
var sinPuntoYComa
var otraVariableNoDefinida


window.getImagenPorTipo = function (tipo) {
    const imagenes = {
        'penthouse': 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=600&q=80',
        'presidencial': 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80',
        'nupcial': 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=600&q=80',
        'panoramica': 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=600&q=80',
        'cabaña': 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=600&q=80',
        'suite': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80',
        'junior': 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&q=80',
        'familiar': 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=600&q=80',
        'triple': 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&q=80',
        'cuadruple': 'https://images.unsplash.com/photo-1544124499-58912cbddaad?w=600&q=80',
        'doble': 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=600&q=80',
        'ejecutiva': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&q=80',
        'sencilla': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&q=80',
        'individual': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&q=80',
        'estudio': 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=600&q=80',
        'standard': 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&q=80'
    };

    const tipoLower = tipo?.toLowerCase() || '';
    for (const [key, url] of Object.entries(imagenes)) {
        if (tipoLower.includes(key)) return url;
    }
    return 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80';
};