// ============================================================================
// NUEVO (SP2 - Perfiles): Lógica de la interfaz reactiva de perfiles.
// Copiado de SP1.4_web2/js/apps.js. Los bloques nuevos o cambiados respecto a
// la práctica pasada están marcados con "NUEVO (SP2)" o "MODIFICADO (SP2)".
// El resto de funciones (renderCard, saveCardToServer, loadGalleryData,
// handleRouting) conservan la misma estructura. La función fetchGitHubData y
// su bloque de búsqueda se ELIMINARON (SP2): no aplican a la tienda.
// ============================================================================

/**
 * ESTADO GLOBAL DE LA APLICACIÓN
 * Guarda los datos actuales de la tarjeta mientras el usuario los edita.
 */
const state = {
  cardData: {
    name: '',
    bio: '',
    avatarUrl: 'img/escuelas/Escuela0.png', // MODIFICADO (SP2): logo de escuela por defecto (antes src/assents/Avatares0.png)
    color: '#004182', // MODIFICADO (SP2): azul rey de Uniformes Mariano's por defecto (antes #3b82f6)
    // ===== NUEVO (SP2): datos propios de Uniformes Mariano's =====
    escuela: 'SEP - Escuelas Públicas',                       // Nombre de la escuela cuyo logo es la foto de perfil
    nivel: '',                                                // Nivel escolar (Kinder, Primaria, Secundaria, Preparatoria)
    usuario: localStorage.getItem('usuarioLogueado') || 'Invitado' // Nickname con el que se inició sesión (igual que en tienda.js)
    // ===== FIN NUEVO (SP2) =====
  }
};

// ============================================================================
// NUEVO (SP2): CATÁLOGO DE LOGOS DE ESCUELAS
// Sustituye a las 12 imágenes Avatares0..11 de la práctica pasada. Cada logo
// corresponde a una escuela/institución para la que se pueden confeccionar
// uniformes. Los archivos viven en img/escuelas/ y la fuente/licencia de cada
// uno está en img/escuelas/creditos.json.
// ============================================================================
const escuelas = [
  { nombre: 'SEP - Escuelas Públicas',             nivel: 'Kinder / Primaria / Secundaria', url: 'img/escuelas/Escuela0.png' },
  { nombre: 'Secretaría de Educación Jalisco',     nivel: 'Kinder / Primaria / Secundaria', url: 'img/escuelas/Escuela1.png' },
  { nombre: 'DIF Jalisco (CAIC / Preescolar)',     nivel: 'Kinder',                         url: 'img/escuelas/Escuela2.png' },
  { nombre: 'DIF Nacional',                        nivel: 'Kinder',                         url: 'img/escuelas/Escuela3.png' },
  { nombre: 'Escuelas de Tlaquepaque',             nivel: 'Primaria / Secundaria',          url: 'img/escuelas/Escuela4.png' },
  { nombre: 'Universidad de Guadalajara (Prepas)', nivel: 'Preparatoria',                   url: 'img/escuelas/Escuela5.png' },
  { nombre: 'CONALEP',                             nivel: 'Preparatoria',                   url: 'img/escuelas/Escuela6.png' },
  { nombre: 'Colegio de Bachilleres',              nivel: 'Preparatoria',                   url: 'img/escuelas/Escuela7.png' },
  { nombre: 'Tecnológico Nacional de México',      nivel: 'Preparatoria',                   url: 'img/escuelas/Escuela8.png' },
  { nombre: 'ITESO',                               nivel: 'Preparatoria',                   url: 'img/escuelas/Escuela9.png' },
  { nombre: 'Tec de Monterrey (Prepa Tec)',        nivel: 'Preparatoria',                   url: 'img/escuelas/Escuela10.png' },
  { nombre: 'Universidad Panamericana',            nivel: 'Preparatoria',                   url: 'img/escuelas/Escuela11.png' }
];
// ===== FIN NUEVO (SP2) =====

/**
 * REFERENCIAS AL DOM
 * Guardamos en un objeto todos los elementos del HTML que vamos a manipular con JS.
 */
const dom = {
  inputName: document.getElementById('input-name'),
  inputBio: document.getElementById('input-bio'),
  inputColor: document.getElementById('input-color'),
  // ELIMINADO (SP2): inputSearch, btnFetch y apiStatus (búsqueda en GitHub)
  form: document.getElementById('profile-form'),
  avatarSelector: document.getElementById('avatar-selector'),
  previewName: document.getElementById('name-preview'),
  previewBio: document.getElementById('bio-preview'),
  previewAvatar: document.getElementById('avatar-preview'),
  previewHeader: document.getElementById('preview-header'),
  viewCreate: document.getElementById('view-create'),
  // Elementos del Módulo de Galería y Navegación SPA
  viewGallery: document.getElementById('view-gallery'),
  navLinks: document.querySelectorAll('#main-nav .nav-link'), // MODIFICADO (SP2): se limita a #main-nav para no tocar los .nav-link del navbar de Bootstrap
  galleryContainer: document.getElementById('gallery-container'),
  btnReloadGallery: document.getElementById('btn-reload-gallery'),
  // ===== NUEVO (SP2): elementos de escuela, nivel y usuario =====
  inputNivel: document.getElementById('input-nivel'),
  escuelaSeleccionada: document.getElementById('escuela-seleccionada'),
  previewEscuela: document.getElementById('escuela-preview'),
  previewNivel: document.getElementById('nivel-preview'),
  headerUserName: document.getElementById('header-user-name')
  // ===== FIN NUEVO (SP2) =====
};

/**
 * GENERADOR DEL SELECTOR DE AVATARES
 * Crea dinámicamente las imágenes del selector de avatares en el formulario.
 * MODIFICADO (SP2): en lugar del ciclo for de 0 a 11 sobre Avatares{i}.png,
 * recorre el catálogo `escuelas` y usa el logo de cada escuela.
 */
const initAvatarSelector = () => {
  escuelas.forEach(escuela => {
    const rutaImagen = escuela.url;
    const img = document.createElement('img');
    img.src = rutaImagen;
    img.alt = escuela.nombre;
    img.title = `${escuela.nombre} (${escuela.nivel})`; // NUEVO (SP2): tooltip con el nombre y nivel de la escuela
    img.className = 'avatar-option';
    img.dataset.url = rutaImagen;

    // Al hacer clic en un logo, actualiza el estado y vuelve a renderizar
    img.addEventListener('click', () => {
      state.cardData.avatarUrl = rutaImagen;
      state.cardData.escuela = escuela.nombre; // NUEVO (SP2): guardamos también el nombre de la escuela
      renderCard();
    });

    dom.avatarSelector.appendChild(img);
  });
};

/**
 * FUNCIÓN DE RENDERIZADO (Reactividad de la tarjeta)
 * Actualiza la vista previa de la tarjeta en tiempo real con los datos de `state.cardData`.
 */
const renderCard = () => {
  dom.previewName.textContent = state.cardData.name || 'Nombre Apellido';
  dom.previewBio.textContent = state.cardData.bio || 'La biografía aparecerá aquí...';
  dom.previewAvatar.src = state.cardData.avatarUrl;
  dom.previewHeader.style.backgroundColor = state.cardData.color;
  dom.inputName.value = state.cardData.name;
  dom.inputBio.value = state.cardData.bio;
  dom.inputColor.value = state.cardData.color;

  // ===== NUEVO (SP2): escuela y nivel escolar en la tarjeta y en el formulario =====
  dom.previewEscuela.textContent = state.cardData.escuela;
  dom.previewNivel.textContent = state.cardData.nivel || 'Nivel escolar';
  dom.escuelaSeleccionada.textContent = `Escuela seleccionada: ${state.cardData.escuela}`;
  dom.inputNivel.value = state.cardData.nivel;
  // ===== FIN NUEVO (SP2) =====

  // Resalta el avatar seleccionado actualmente
  const avatares = dom.avatarSelector.querySelectorAll('.avatar-option');
  avatares.forEach(img => {
    if (img.dataset.url === state.cardData.avatarUrl) {
      img.classList.add('selected');
    } else {
      img.classList.remove('selected');
    }
  });
};

/**
 * CONSUMO DE API INTERNA (Guardar en el servidor)
 * Envía los datos del usuario al archivo PHP para guardarlos en el JSON.
 */
const saveCardToServer = async () => {
  // Validación: Evitamos guardar si no ingresó al menos el nombre
  if (!state.cardData.name.trim()) {
    alert('Por favor, ingresa un nombre para el perfil.');
    return;
  }

  // NUEVO (SP2): también pedimos el nivel escolar, es el dato clave para la tienda de uniformes
  if (!state.cardData.nivel) {
    alert('Por favor, selecciona el nivel escolar.');
    return;
  }

  const btnSubmit = dom.form.querySelector('button[type="submit"]');
  const textoOriginal = btnSubmit.textContent;

  btnSubmit.textContent = 'Guardando en servidor...';
  btnSubmit.disabled = true;

  try {
    const formData = new FormData();
    formData.append('datos_perfil', JSON.stringify(state.cardData)); // MODIFICADO (SP2): campo "datos_perfil" (antes "datos_tarjeta")

    const response = await fetch('api/guardar-perfil.php', { // MODIFICADO (SP2): endpoint guardar-perfil.php (antes guardar-tarjeta.php)
      method: 'POST',
      body: formData
    });

    // Leemos la respuesta como texto crudo para poder depurar en consola en caso de error
    const textoCrudo = await response.text();
    console.log("Respuesta cruda del servidor:", textoCrudo);

    // Como PHP siempre devuelve JSON, lo parseamos directamente
    const result = JSON.parse(textoCrudo);

    if (!response.ok) {
      // Lanzamos el error específico que nos mandó PHP
      throw new Error(result.error || 'El servidor rechazó la petición.');
    }

    alert(result.message || '¡Perfil guardado con éxito!');
  } catch (error) {
    alert('Error: ' + error.message);
    console.error('Error capturado en el catch:', error);
  } finally {
    btnSubmit.textContent = textoOriginal;
    btnSubmit.disabled = false;
  }
};

/**
 * EVENTOS MANUALES
 * Escucha cuando el usuario escribe en los campos del formulario
 */
const setupManualEvents = () => {
  dom.inputName.addEventListener('input', (e) => {
    state.cardData.name = e.target.value;
    renderCard();
  });

  dom.inputBio.addEventListener('input', (e) => {
    state.cardData.bio = e.target.value;
    renderCard();
  });

  dom.inputColor.addEventListener('input', (e) => {
    state.cardData.color = e.target.value;
    renderCard();
  });

  // NUEVO (SP2): el select de nivel escolar también es reactivo
  dom.inputNivel.addEventListener('change', (e) => {
    state.cardData.nivel = e.target.value;
    renderCard();
  });

  dom.form.addEventListener('submit', (e) => {
    e.preventDefault();
    saveCardToServer();
  });
};

// ELIMINADO (SP2): aquí estaba la función fetchGitHubData (consumo de la API
// pública de GitHub para autocompletar nombre y biografía). Se quitó porque no
// hace sentido en una tienda de uniformes; los datos se capturan manualmente.

/**
 * LÓGICA DE LA GALERÍA (Consumo y Renderizado)
 * Lee el archivo JSON con todos los perfiles guardados y los muestra en la vista de Galería.
 */
const loadGalleryData = async () => {
  dom.galleryContainer.innerHTML = '<p class="status-msg status-loading">Cargando perfiles...</p>';

  try {
    // Añadimos ?t=Date.now() para evitar problemas de caché del navegador
    const response = await fetch(`./api/perfiles-usuarios.json?t=${Date.now()}`); // MODIFICADO (SP2): perfiles-usuarios.json (antes tarjetas-usuarios.json)

    if (!response.ok) {
      if (response.status === 404) throw new Error('Aún no hay perfiles guardados.');
      throw new Error('Error al leer el archivo JSON.');
    }

    const perfiles = await response.json();

    if (!perfiles || perfiles.length === 0) {
      throw new Error('La galería está vacía.');
    }

    dom.galleryContainer.innerHTML = "";

    // Muestra los perfiles del más reciente al más antiguo (.reverse())
    perfiles.reverse().forEach(perfil => {
      // MODIFICADO (SP2): la tarjeta de galería muestra además escuela, nivel y el usuario que la creó
      const cardHTML = `
        <article class="card">
            <div class="card-header" style="background-color: ${perfil.color}"></div>
            <img src="${perfil.avatarUrl}" alt="Logo de ${perfil.escuela || 'escuela'}" class="avatar">
            <div class="card-body">
                <h3>${perfil.name}</h3>
                <span class="card-escuela">${perfil.escuela || ''}</span>
                <span class="card-nivel">${perfil.nivel || 'Sin nivel'}</span>
                <p style="font-size: 0.95rem; color: #64748b;">${perfil.bio}</p>
                <p style="font-size: 0.8rem; color: #94a3b8; margin-top: 0.5rem;">Creado por: ${perfil.usuario || 'Invitado'} · ${perfil.createdAt || ''}</p>
            </div>
        </article>
      `;
      dom.galleryContainer.insertAdjacentHTML('beforeend', cardHTML);
    });
  } catch (error) {
    dom.galleryContainer.innerHTML = `<p class="status-msg status-error">${error.message}</p>`;
  }
};

/**
 * ENRUTADOR BASADO EN HASH (El corazón de la SPA)
 * Cambia dinámicamente entre el formulario de crear perfil y la galería sin recargar la página.
 */
const handleRouting = () => {
  const currentHash = window.location.hash || '#/crear';

  // Actualiza la clase active en el menú superior
  dom.navLinks.forEach(link => {
    if (link.getAttribute('href') === currentHash) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Muestra u oculta los módulos según la ruta del Hash
  if (currentHash === '#/galeria') {
    dom.viewCreate.classList.remove('active');
    dom.viewCreate.style.display = 'none';

    dom.viewGallery.style.display = 'block';
    setTimeout(() => dom.viewGallery.classList.add('active'), 10);

    loadGalleryData();
  } else {
    dom.viewGallery.classList.remove('active');
    dom.viewGallery.style.display = 'none';

    dom.viewCreate.style.display = 'block';
    setTimeout(() => dom.viewCreate.classList.add('active'), 10);
  }
};

/**
 * INICIALIZACIÓN DE LA APLICACIÓN
 * Se ejecuta al terminar de cargar el DOM.
 */
document.addEventListener('DOMContentLoaded', () => {
  // ===== NUEVO (SP2): muestra el usuario logueado en el encabezado (igual que tienda.js)
  // y lo usa como nombre inicial del perfil =====
  const usuario = localStorage.getItem('usuarioLogueado');
  if (usuario) {
    dom.headerUserName.innerText = 'Bienvenido, ' + usuario;
    state.cardData.name = usuario;
  }
  // ===== FIN NUEVO (SP2) =====

  initAvatarSelector();
  setupManualEvents();

  // ELIMINADO (SP2): listeners del botón "Buscar" y del Enter en la búsqueda de GitHub

  renderCard();

  // Eventos de enrutamiento SPA y botón de recarga en la Galería
  window.addEventListener('hashchange', handleRouting);
  if (dom.btnReloadGallery) {
    dom.btnReloadGallery.addEventListener('click', loadGalleryData);
  }

  handleRouting();
});
