
// Inicializar Iconos de Lucide
lucide.createIcons();

// Efecto scroll en Navbar
window.addEventListener('scroll', () => {
    const nav = document.getElementById('navbar');
    if (window.scrollY > 50) {
        nav.style.padding = "0.6rem 0";
        nav.style.background = "rgba(255, 255, 255, 0.95)";
        nav.style.boxShadow = "0 10px 30px rgba(0,0,0,0.1)";
    } else {
        nav.style.padding = "1rem 0";
        nav.style.background = "rgba(255, 255, 255, 0.8)";
        nav.style.boxShadow = "none";
    }
});
const loginBtn = document.querySelector('.btn-nav-login');
// Asegúrate de que esto esté al final de tu archivo o antes de cerrar el </body>
document.addEventListener('DOMContentLoaded', () => {
    // Esto "dibuja" los iconos en el HTML
    lucide.createIcons();
});
loginBtn.addEventListener('click', function (e) {
    // Si no quieres que recargue la página de inmediato:
    // e.preventDefault(); 

    // Añadir efecto de carga
    this.classList.add('btn-loading');

    // Simular una respuesta del servidor (2 segundos)
    setTimeout(() => {
        this.classList.remove('btn-loading');
        showInfo('Redireccionando', 'Estamos llevándote al login...');
        // window.location.href = "login.html"; // Aquí pondrías tu ruta
    }, 2000);
});