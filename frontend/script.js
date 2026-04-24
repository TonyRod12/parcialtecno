/* =========================================================
   JobBoost — script.js  (Frontend ↔ Backend Bridge)
   BASE_URL apunta al servidor Express en localhost:3000
   ========================================================= */

const BASE_URL = 'http://localhost:3000';

/* ----------------------------------------------------------
   Helpers de utilidad
   ---------------------------------------------------------- */

/** Muestra un mensaje de feedback en un elemento dado */
function mostrarMensaje(elementId, texto, esError = false) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = texto;
    el.style.color = esError ? '#e74c3c' : '#27ae60';
}

/** Formatea una fecha ISO a texto legible */
function formatearFecha(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('es-SV', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ----------------------------------------------------------
   Inicialización principal
   ---------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initDynamicCompanyData();
    initLoginSystem();
    initRegistroUsuario();
    initRegistroEmpresa();
    initProfileActions();
    cargarVacantes();
    cargarForos();
    cargarUsuariosAdmin();
    initPublicarVacante();
    initBuscarVacantes();
    initIndexSearch();
    initValorarSearch();
    cargarDetalleVacante();
    initCrearForo();
    cargarDetalleForo();
    initUserDropdown();
});

/* ----------------------------------------------------------
   TABS — sin cambios, lógica original preservada
   ---------------------------------------------------------- */

function initTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content, .tab-content-admin');

    if (tabButtons.length === 0) return;

    tabButtons.forEach((btn, index) => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => {
                b.classList.remove('active');
                if (b.style.backgroundColor !== '') b.style.backgroundColor = '#a5b4fc';
            });
            
            tabContents.forEach(c => c.style.display = 'none');

            btn.classList.add('active');
            if (btn.style.backgroundColor !== '') btn.style.backgroundColor = '#1d4ed8';
            
            if (tabContents[index]) {
                tabContents[index].style.display = 'block';
                tabContents[index].style.animation = 'fadeIn 0.3s ease';
            }
        });
    });
}

/* ----------------------------------------------------------
   LOGIN — POST /users/correo/:correo + validación password
   ---------------------------------------------------------- */

function initLoginSystem() {
    const loginBtn = document.getElementById('btn-login');
    if (!loginBtn) return;

    loginBtn.addEventListener('click', async () => {
        const email    = document.getElementById('email')?.value?.trim() || '';
        const password = document.getElementById('password')?.value?.trim() || '';

        if (!email || !password) {
            alert('⚠️ Por favor completa correo y contraseña.');
            return;
        }

        try {
            loginBtn.disabled = true;
            loginBtn.textContent = 'Verificando…';

            const res = await fetch(`${BASE_URL}/users/correo/${encodeURIComponent(email)}`);

            if (res.status === 404) {
                alert('Correo no encontrado. ¿Ya tienes una cuenta?');
                return;
            }

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                alert(`Error del servidor: ${data.message || res.status}`);
                return;
            }

            const userData = await res.json();
            localStorage.setItem('currentUser', JSON.stringify(userData));

            // El backend no expone una ruta /login con comparación de contraseña,
            // así que confirmamos que la cuenta existe y redirigimos.
            // Para producción se debería implementar JWT en el backend.
            alert('✅ ¡Bienvenido de nuevo!');
            window.location.href = 'index.html';

        } catch (err) {
            console.error('Error de conexión en login:', err);
            alert('No se pudo conectar con el servidor. Asegúrate de que el backend esté corriendo.');
        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Entrar';
        }
    });
}

/* ----------------------------------------------------------
   REGISTRO DE USUARIO — POST /users
   Campos: nombre, documento, carnet, email, contrasenia
   ---------------------------------------------------------- */

function initRegistroUsuario() {
    const btn = document.getElementById('btn-registro');
    if (!btn) return;

    btn.addEventListener('click', async () => {
        const nombre     = document.getElementById('reg-nombre')?.value?.trim()    || '';
        const documento  = document.getElementById('reg-documento')?.value?.trim() || '';
        const carnet     = document.getElementById('reg-carnet')?.value?.trim()    || '';
        const email      = document.getElementById('reg-email')?.value?.trim()     || '';
        const contrasenia = document.getElementById('reg-password')?.value?.trim() || '';

        if (!nombre || !documento || !carnet || !email || !contrasenia) {
            mostrarMensaje('reg-mensaje', 'Todos los campos son obligatorios.', true);
            return;
        }

        if (contrasenia.length < 6) {
            mostrarMensaje('reg-mensaje', 'La contraseña debe tener al menos 6 caracteres.', true);
            return;
        }

        try {
            btn.disabled = true;
            btn.textContent = 'Registrando…';

            const res = await fetch(`${BASE_URL}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nombre, documento, carnet, email, contrasenia }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                const errMsg = data.errors
                    ? data.errors.map(e => e.msg).join(', ')
                    : (data.message || `Error ${res.status}`);
                mostrarMensaje('reg-mensaje', `${errMsg}`, true);
                return;
            }

            mostrarMensaje('reg-mensaje', '¡Cuenta creada con éxito! Ahora puedes iniciar sesión.');
            setTimeout(() => { window.location.href = 'login.html'; }, 1500);

        } catch (err) {
            console.error('Error en registro de usuario:', err);
            mostrarMensaje('reg-mensaje', 'No se pudo conectar con el servidor.', true);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Registrarse';
        }
    });
}

/* ----------------------------------------------------------
   REGISTRO DE EMPRESA — POST /empresas
   Campos mapeados: nombre, descripcion (sector), ubicacion, sitio_web
   ---------------------------------------------------------- */

function initRegistroEmpresa() {
    const btn = document.getElementById('btn-registro-empresa');
    if (!btn) return;

    btn.addEventListener('click', async () => {
        const nombre    = document.getElementById('emp-nombre')?.value?.trim()   || '';
        const nit       = document.getElementById('emp-nit')?.value?.trim()      || '';
        const sector    = document.getElementById('emp-sector')?.value?.trim()   || '';
        const ubicacion = document.getElementById('emp-ubicacion')?.value?.trim() || '';
        const email     = document.getElementById('emp-email')?.value?.trim()    || '';

        if (!nombre || !ubicacion) {
            mostrarMensaje('emp-mensaje', 'El nombre y la ubicación son obligatorios.', true);
            return;
        }

        try {
            btn.disabled = true;
            btn.textContent = 'Registrando…';

            const res = await fetch(`${BASE_URL}/empresas`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombre,
                    descripcion: sector ? `Sector: ${sector}. NIT: ${nit}. Email: ${email}` : '',
                    ubicacion,
                    sitio_web: '',
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                mostrarMensaje('emp-mensaje', `${data.message || 'Error al registrar empresa.'}`, true);
                return;
            }

            mostrarMensaje('emp-mensaje', '¡Empresa registrada con éxito! Revisaremos tu información pronto.');
            setTimeout(() => { window.location.href = 'login.html'; }, 2000);

        } catch (err) {
            console.error('Error en registro de empresa:', err);
            mostrarMensaje('emp-mensaje', 'No se pudo conectar con el servidor.', true);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Registrarse';
        }
    });
}

/* ----------------------------------------------------------
   VACANTES — GET /vacantes y búsqueda por título
   ---------------------------------------------------------- */

async function cargarVacantes(titulo = '') {
    const lista  = document.getElementById('vacantes-lista');
    const estado = document.getElementById('vacantes-estado');
    if (!lista) return;

    estado && (estado.textContent = 'Cargando vacantes…');
    lista.innerHTML = '';

    try {
        const url = titulo
            ? `${BASE_URL}/vacantes/buscarPorTitulo/${encodeURIComponent(titulo)}`
            : `${BASE_URL}/vacantes`;

        const res  = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const vacantes = await res.json();

        estado && (estado.textContent = '');

        if (!Array.isArray(vacantes) || vacantes.length === 0) {
            lista.innerHTML = '<p style="color:#888; text-align:center;">No se encontraron vacantes.</p>';
            return;
        }

        vacantes.forEach(v => {
            const card = document.createElement('a');
            card.href  = `detalle-vacante.html?id=${v.id_vacante}`;
            card.className = 'job-card';
            card.innerHTML = `
                <div class="job-header-info">
                    <h4>${v.titulo || '—'}</h4>
                    <p><i class="fa-solid fa-location-dot"></i> ${v.ubicacion || 'Sin especificar'}</p>
                    <p><i class="fa-solid fa-briefcase"></i> ${v.tipo_contrato || '—'} · ${v.modalidad || '—'}</p>
                    ${v.empresa_nombre ? `<p><i class="fa-solid fa-building"></i> ${v.empresa_nombre}</p>` : ''}
                </div>
                <div class="job-details-content">
                    <h5 style="margin-bottom:10px;">Descripción</h5>
                    <p style="color:#666; font-size:0.9rem; margin-bottom:15px;">
                        ${v.descripcion ? v.descripcion.substring(0, 150) + (v.descripcion.length > 150 ? '…' : '') : 'Sin descripción.'}
                    </p>
                    <span class="btn-apply" style="pointer-events:none;">Ver Detalle</span>
                </div>
            `;
            lista.appendChild(card);
        });

    } catch (err) {
        console.error('Error cargando vacantes:', err);
        estado && (estado.textContent = '');
        lista.innerHTML = '<p style="color:#e74c3c; text-align:center;">Error al cargar vacantes. ¿El servidor está corriendo?</p>';
    }
}

function initBuscarVacantes() {
    const btnBuscar = document.getElementById('btn-buscar-vacante');
    if (!btnBuscar) return;

    btnBuscar.addEventListener('click', () => {
        const query = document.getElementById('vacantes-buscar')?.value?.trim() || '';
        cargarVacantes(query);
    });

    document.getElementById('vacantes-buscar')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') btnBuscar.click();
    });
}

/* ----------------------------------------------------------
   FOROS — GET /foros
   ---------------------------------------------------------- */

async function cargarForos() {
    const lista  = document.getElementById('foros-lista');
    const estado = document.getElementById('foros-estado');
    if (!lista) return;

    estado && (estado.textContent = 'Cargando foros…');
    lista.innerHTML = '';

    try {
        const res   = await fetch(`${BASE_URL}/foros`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const foros = await res.json();

        estado && (estado.textContent = '');

        if (!Array.isArray(foros) || foros.length === 0) {
            lista.innerHTML = '<p style="color:#888; text-align:center;">No hay foros disponibles todavía.</p>';
            return;
        }

        foros.forEach(f => {
            const article = document.createElement('a');
            article.href = `detalle-foro.html?id=${f.id_foro}`;
            article.className = 'forum-box';
            article.style.cssText = 'cursor:pointer; transition:transform 0.2s; text-decoration:none; display:block; color:inherit;';
            article.innerHTML = `
                <p style="font-size:1.4rem; color:#333; margin:0 0 8px;">${f.titulo || '—'}</p>
                ${f.usuario_nombre ? `<small style="color:#888;"><i class="fa-solid fa-user"></i> ${f.usuario_nombre}</small>` : ''}
                ${f.fecha_creacion ? `<small style="color:#aaa; margin-left:12px;"><i class="fa-solid fa-calendar"></i> ${formatearFecha(f.fecha_creacion)}</small>` : ''}
                ${f.cerrado ? '<span style="margin-left:10px; font-size:0.75rem; background:#fee2e2; color:#dc2626; padding:2px 8px; border-radius:999px;">Cerrado</span>' : ''}
            `;
            lista.appendChild(article);
        });

    } catch (err) {
        console.error('Error cargando foros:', err);
        estado && (estado.textContent = '');
        lista.innerHTML = '<p style="color:#e74c3c; text-align:center;">❌ Error al cargar foros. ¿El servidor está corriendo?</p>';
    }
}

/* ----------------------------------------------------------
   FOROS — CREAR Y DETALLES
   ---------------------------------------------------------- */
function initCrearForo() {
    const btnAbrir = document.getElementById('btn-abrir-modal-foro');
    const modal = document.getElementById('modal-crear-foro');
    const btnCerrar = document.getElementById('btn-cerrar-modal-foro');
    const form = document.getElementById('form-crear-foro');
    const estado = document.getElementById('foro-crear-estado');

    if (!btnAbrir || !modal || !form) return;

    btnAbrir.addEventListener('click', (e) => {
        e.preventDefault();
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) {
            alert('Debes iniciar sesión para crear un foro.');
            window.location.href = 'login.html';
            return;
        }
        modal.style.display = 'flex';
    });

    btnCerrar.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) modal.style.display = 'none';
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return;

        const titulo = document.getElementById('foro-titulo').value.trim();
        const contenido = document.getElementById('foro-contenido').value.trim();

        try {
            estado.style.color = '#333';
            estado.textContent = 'Publicando...';

            const res = await fetch(`${BASE_URL}/foros`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    titulo,
                    contenido,
                    id_usuario: currentUser.id_usuario
                })
            });

            if (!res.ok) throw new Error('Error al publicar');

            estado.style.color = 'green';
            estado.textContent = '¡Foro publicado con éxito!';
            setTimeout(() => {
                modal.style.display = 'none';
                form.reset();
                estado.textContent = '';
                cargarForos(); // Recargar lista
            }, 1500);

        } catch (err) {
            console.error(err);
            estado.style.color = 'red';
            estado.textContent = 'Error al publicar. Inténtalo de nuevo.';
        }
    });
}

async function cargarDetalleForo() {
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    const foroContainer = document.getElementById('detalle-foro-container');
    const comentariosLista = document.getElementById('comentarios-lista');
    const formComentario = document.getElementById('form-comentario');
    const estadoComentario = document.getElementById('estado-comentario');

    if (!idParam || !foroContainer) return;
    const idForo = parseInt(idParam, 10);

    try {
        // 1. Cargar el foro
        foroContainer.innerHTML = '<p>Cargando información del foro...</p>';
        const resForos = await fetch(`${BASE_URL}/foros`);
        if (!resForos.ok) throw new Error('Error al cargar foros');
        const foros = await resForos.json();
        
        const foro = foros.find(f => f.id_foro === idForo);
        if (!foro) {
            foroContainer.innerHTML = '<p style="color:red;">El foro solicitado no existe.</p>';
            return;
        }

        foroContainer.innerHTML = `
            <h1 style="font-size: 2.5rem; font-weight: bold; margin-bottom: 15px; color: #1e3a8a;">${foro.titulo || 'Sin título'}</h1>
            <div style="color: #666; margin-bottom: 30px; padding-bottom: 15px; border-bottom: 1px solid #eee; display: flex; gap: 20px;">
                <span><i class="fa-solid fa-user"></i> ${foro.usuario_nombre || 'Usuario Desconocido'}</span>
                <span><i class="fa-solid fa-calendar"></i> ${formatearFecha(foro.fecha_creacion)}</span>
                ${foro.cerrado ? '<span style="color:#dc2626; font-weight:bold;"><i class="fa-solid fa-lock"></i> Cerrado</span>' : ''}
            </div>
            <div style="font-size: 1.1rem; line-height: 1.8; color: #333; margin-bottom: 40px; white-space: pre-line;">
                ${foro.contenido || 'Sin contenido'}
            </div>
        `;

        // 2. Cargar comentarios
        const resCom = await fetch(`${BASE_URL}/comentarios`);
        let comentarios = [];
        if (resCom.ok) {
            const todosComentarios = await resCom.json();
            comentarios = todosComentarios.filter(c => c.id_foro === idForo);
        }

        comentariosLista.innerHTML = '';
        if (comentarios.length === 0) {
            comentariosLista.innerHTML = '<p style="color:#888;">No hay comentarios todavía. ¡Sé el primero en participar!</p>';
        } else {
            comentarios.forEach(c => {
                const comDiv = document.createElement('div');
                comDiv.style.cssText = 'background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 15px; border: 1px solid #eaeaea;';
                comDiv.innerHTML = `
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.9rem;">
                        <strong style="color: #1e3a8a;"><i class="fa-solid fa-user-circle"></i> Usuario #${c.id_usuario}</strong>
                        <span style="color: #888;">${formatearFecha(c.fecha_comentario)}</span>
                    </div>
                    <p style="margin:0; color:#333; white-space: pre-line;">${c.mensaje}</p>
                `;
                comentariosLista.appendChild(comDiv);
            });
        }

        // 3. Manejar nuevo comentario
        if (formComentario && !foro.cerrado) {
            formComentario.addEventListener('submit', async (e) => {
                e.preventDefault();
                const currentUser = JSON.parse(localStorage.getItem('currentUser'));
                if (!currentUser) {
                    alert('Debes iniciar sesión para comentar.');
                    window.location.href = 'login.html';
                    return;
                }

                const mensaje = document.getElementById('comentario-mensaje').value.trim();
                if (!mensaje) return;

                try {
                    estadoComentario.style.color = '#333';
                    estadoComentario.textContent = 'Enviando...';
                    
                    const postRes = await fetch(`${BASE_URL}/comentarios`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            id_foro: idForo,
                            id_usuario: currentUser.id_usuario,
                            mensaje
                        })
                    });

                    if (!postRes.ok) throw new Error('Error al comentar');

                    document.getElementById('comentario-mensaje').value = '';
                    estadoComentario.style.color = 'green';
                    estadoComentario.textContent = 'Comentario publicado.';
                    
                    setTimeout(() => window.location.reload(), 1000);

                } catch(err) {
                    estadoComentario.style.color = 'red';
                    estadoComentario.textContent = 'Ocurrió un error. Intenta de nuevo.';
                }
            });
        } else if (formComentario && foro.cerrado) {
            formComentario.innerHTML = '<p style="color:red; font-weight:bold;">Este foro está cerrado a nuevos comentarios.</p>';
        }

    } catch(err) {
        console.error(err);
        foroContainer.innerHTML = '<p style="color:red;">Error al cargar el foro.</p>';
    }
}

/* ----------------------------------------------------------
   ADMIN — GET /users → poblar tabla de usuarios
   ---------------------------------------------------------- */

async function cargarUsuariosAdmin() {
    const tbody = document.getElementById('usuarios-tbody');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#888;">Cargando usuarios…</td></tr>';

    try {
        const res    = await fetch(`${BASE_URL}/users`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const users = await res.json();

        if (!Array.isArray(users) || users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#888;">No hay usuarios registrados.</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        users.forEach(u => {
            const tr = document.createElement('tr');
            tr.style.borderBottom = '1px solid #f8f9fa';
            tr.innerHTML = `
                <td style="padding:25px 20px;">${u.id_usuario || '—'}</td>
                <td style="padding:25px 20px;">${u.nombre || '—'}</td>
                <td style="padding:25px 20px;">${u.correo || '—'}</td>
                <td style="padding:25px 20px;">${u.documento || '—'}</td>
            `;
            tbody.appendChild(tr);
        });

    } catch (err) {
        console.error('Error cargando usuarios admin:', err);
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#e74c3c;">❌ Error al cargar usuarios. ¿El servidor está corriendo?</td></tr>';
    }
}

/* ----------------------------------------------------------
   PUBLICAR VACANTE — POST /vacantes
   ---------------------------------------------------------- */

function initPublicarVacante() {
    const form = document.getElementById('form-publicar');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const titulo      = document.getElementById('pub-titulo')?.value?.trim()       || '';
        const id_empresa  = document.getElementById('pub-id-empresa')?.value?.trim()   || '';
        const ubicacion   = document.getElementById('pub-ubicacion')?.value?.trim()    || '';
        const descripcion = document.getElementById('pub-descripcion')?.value?.trim()  || '';
        const requisitos  = document.getElementById('pub-requisitos')?.value?.trim()   || '';
        const tipo_contrato = document.getElementById('pub-tipo-contrato')?.value     || 'tiempo_completo';
        const modalidad   = document.getElementById('pub-modalidad')?.value           || 'presencial';

        if (!titulo || !id_empresa) {
            mostrarMensaje('pub-mensaje', '⚠️ El título y el ID de empresa son obligatorios.', true);
            return;
        }

        const btn = document.getElementById('btn-publicar');

        try {
            if (btn) { btn.disabled = true; btn.textContent = 'Publicando…'; }

            const res = await fetch(`${BASE_URL}/vacantes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_empresa: parseInt(id_empresa, 10),
                    titulo,
                    descripcion,
                    requisitos,
                    ubicacion,
                    tipo_contrato,
                    modalidad,
                    activa: true,
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                mostrarMensaje('pub-mensaje', `${data.message || 'Error al publicar vacante.'}`, true);
                return;
            }

            mostrarMensaje('pub-mensaje', '¡Vacante publicada con éxito!');
            form.reset();

        } catch (err) {
            console.error('Error publicando vacante:', err);
            mostrarMensaje('pub-mensaje', 'No se pudo conectar con el servidor.', true);
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Publicar'; }
        }
    });
}

/* ----------------------------------------------------------
   DATOS DINÁMICOS DE EMPRESA (página detalle-empresa.html)
   Lógica original preservada — trabaja con ?empresa= en la URL
   ---------------------------------------------------------- */

function initDynamicCompanyData() {
    const urlParams  = new URLSearchParams(window.location.search);
    const empresaKey = urlParams.get('empresa');
    const infoP      = document.getElementById('texto-dinamico-empresa');
    
    if (!empresaKey || !infoP) return;

    const database = {
        'diana': {
            id_db: 2,
            nombre: 'PRODUCTOS ALIMENTICIOS DIANA, S.A. DE C.V.',
            rubro: 'Empresa de consumo masivo con más de 4000 colaboradores',
            color: '#f39c12',
            logo: 'DIANA',
            info: 'En Diana nacimos para estar cerca de ti. Esta frase nos mueve a los más de 4,000 colaboradores en la región para hacer realidad este compromiso que nos engrandece.'
        },
        'siman': {
            id_db: 4,
            nombre: 'ALMACENES SIMAN, S.A. DE C.V.',
            rubro: 'Retail y grandes almacenes',
            color: '#c8102e',
            logo: 'SIMAN',
            info: 'Almacenes SIMAN es una empresa salvadoreña con más de 100 años de historia, líder en moda y hogar con altos estándares de servicio.'
        },
        'dollarcity': {
            id_db: 5,
            nombre: 'DOLLARCITY EL SALVADOR',
            rubro: 'Retail de artículos variados',
            color: '#005a32',
            logo: 'D-CITY',
            info: 'Agregamos valor a nuestros clientes a través de una experiencia de compra divertida y productos innovadores a precios increíbles.'
        },
        'selectos': {
            id_db: 6,
            nombre: 'SÚPER SELECTOS (CALLEJA S.A. DE C.V.)',
            rubro: 'Cadena de supermercados',
            color: '#004a99',
            logo: 'S. SELECTOS',
            info: 'Super Selectos es la cadena líder de supermercados en El Salvador, comprometida con la calidad y el desarrollo de las familias.'
        }
    };

    const data = database[empresaKey];
    if (data) {
        const h2 = document.querySelector('.company-banner h2');
        if (h2) h2.innerText = data.nombre;
        const pDesc = document.querySelector('.banner-details p');
        if (pDesc) pDesc.innerText = data.rubro;
        
        const logoBox = document.querySelector('.bg-diana');
        if (logoBox) {
            logoBox.innerText = data.logo;
            logoBox.style.backgroundColor = data.color;
        }
        infoP.innerText = data.info;

        // Cargar ofertas (vacantes)
        const loadOfertas = async () => {
            const listaOfertas = document.getElementById('lista-ofertas-empresa');
            if (!listaOfertas) return;
            try {
                const res = await fetch(`${BASE_URL}/vacantes`);
                const vacantes = await res.json();
                const filtradas = vacantes.filter(v => v.id_empresa === data.id_db);
                listaOfertas.innerHTML = '';
                if (filtradas.length === 0) {
                    listaOfertas.innerHTML = '<p style="color:#888;">No hay vacantes publicadas en este momento.</p>';
                    return;
                }
                filtradas.forEach(v => {
                    const card = document.createElement('article');
                    card.className = 'job-card';
                    card.innerHTML = `
                        <div class="job-header-info">
                            <h4>${v.titulo}</h4>
                            <p><i class="fa-solid fa-location-dot"></i> ${v.ubicacion || 'Sin especificar'}</p>
                            <p><i class="fa-solid fa-briefcase"></i> ${v.tipo_contrato || '—'} · ${v.modalidad || '—'}</p>
                        </div>
                        <div class="job-details-content">
                            <button class="btn-primary" onclick="location.href='detalle-vacante.html?id=${v.id_vacante}'">Ver Oferta</button>
                        </div>
                    `;
                    listaOfertas.appendChild(card);
                });
            } catch (e) {
                listaOfertas.innerHTML = '<p style="color:red;">Error cargando ofertas.</p>';
            }
        };

        // Cargar evaluaciones
        const loadEvaluaciones = async () => {
            const listaEval = document.getElementById('lista-evaluaciones-empresa');
            if (!listaEval) return;
            try {
                const res = await fetch(`${BASE_URL}/valoraciones/buscarPorIdEmpresa/${data.id_db}`);
                const valoraciones = await res.json();
                listaEval.innerHTML = '';
                if (valoraciones.length === 0) {
                    listaEval.innerHTML = '<p style="color:#888;">Aún no hay evaluaciones para esta empresa.</p>';
                    return;
                }
                valoraciones.forEach(v => {
                    const box = document.createElement('div');
                    box.className = 'review-box';
                    box.style.marginBottom = '20px';
                    let starsHtml = '';
                    for (let i = 1; i <= 5; i++) {
                        starsHtml += (i <= v.calificacion) ? '<i class="fa-solid fa-star"></i>' : '<i class="fa-regular fa-star"></i>';
                    }
                    box.innerHTML = `
                        <div style="display:flex; justify-content:space-between;">
                            <div class="stars-yellow">${starsHtml}</div>
                            <small style="color:#999;">${formatearFecha(v.fecha_valoracion)}</small>
                        </div>
                        <p style="margin-top: 10px; color:#444;">"${v.comentario}"</p>
                    `;
                    listaEval.appendChild(box);
                });
            } catch (e) {
                listaEval.innerHTML = '<p style="color:red;">Error cargando evaluaciones.</p>';
            }
        };

        loadOfertas();
        loadEvaluaciones();

        // Lógica formulario de evaluación
        const checkTrabajado = document.getElementById('check-trabajado');
        const formEval = document.getElementById('form-evaluacion');
        
        if (checkTrabajado && formEval) {
            checkTrabajado.addEventListener('change', (e) => {
                formEval.style.display = e.target.checked ? 'block' : 'none';
            });

            formEval.addEventListener('submit', async (e) => {
                e.preventDefault();
                const currentUser = JSON.parse(localStorage.getItem('currentUser'));
                if (!currentUser) {
                    alert('Debes iniciar sesión para publicar una evaluación.');
                    window.location.href = 'login.html';
                    return;
                }

                const btn = formEval.querySelector('button');
                const msj = document.getElementById('estado-evaluacion');
                const calificacion = document.getElementById('evaluacion-estrellas').value;
                const comentario = document.getElementById('evaluacion-comentario').value;

                try {
                    btn.disabled = true;
                    btn.textContent = 'Publicando...';

                    const res = await fetch(`${BASE_URL}/valoraciones`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            id_usuario: currentUser.id_usuario,
                            id_empresa: data.id_db,
                            calificacion: parseInt(calificacion),
                            comentario: comentario
                        })
                    });

                    if (!res.ok) throw new Error('Error al publicar');
                    
                    msj.textContent = '¡Evaluación publicada!';
                    msj.style.color = 'green';
                    setTimeout(() => {
                        formEval.reset();
                        checkTrabajado.checked = false;
                        formEval.style.display = 'none';
                        msj.textContent = '';
                        loadEvaluaciones();
                    }, 1500);

                } catch (err) {
                    msj.textContent = 'Error al publicar evaluación.';
                    msj.style.color = 'red';
                } finally {
                    btn.disabled = false;
                    btn.textContent = 'Publicar Evaluación';
                }
            });
        }
    }
}

/* ----------------------------------------------------------
   PERFIL — lógica original preservada
   ---------------------------------------------------------- */

function initProfileActions() {
    const updateProfileBtn = document.querySelector('.profile-form button[type="submit"]');
    if (updateProfileBtn && window.location.pathname.includes('perfil.html')) {
        
        // Cargar datos del usuario logueado
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (currentUser) {
            const inputNombre = document.getElementById('nombre');
            const inputCorreo = document.getElementById('correo');
            if(inputNombre) inputNombre.value = currentUser.nombre || '';
            if(inputCorreo) inputCorreo.value = currentUser.correo || '';
        } else {
            alert('Por favor, inicia sesión para ver tu perfil.');
            window.location.href = 'login.html';
        }

        // Cargar trabajos aplicados, foros, comentarios y evaluaciones
        cargarMisPostulaciones();
        cargarMisForos();
        cargarMisComentarios();
        cargarMisEvaluaciones();

        updateProfileBtn.addEventListener('click', (e) => {
            e.preventDefault();
            alert('Información de perfil actualizada con éxito!');
        });
    }

    window.editarTexto = function(id) {
        const elemento = document.getElementById(id);
        if (!elemento) return;
        
        const nuevoTexto = prompt('Edite el contenido de esta sección:', elemento.innerText);
        if (nuevoTexto && nuevoTexto.trim() !== '') {
            elemento.innerText = nuevoTexto;
            alert('Los cambios se han guardado localmente.');
        }
    };
}

/* ----------------------------------------------------------
   BÚSQUEDA EN EL INDEX (Live Search)
   ---------------------------------------------------------- */
function initIndexSearch() {
    const searchInput = document.getElementById('index-search-input');
    const locationSelect = document.getElementById('index-location-select');
    const searchBtn = document.getElementById('index-search-btn');
    const resultsSection = document.getElementById('index-search-results-section');
    const lista = document.getElementById('index-vacantes-lista');
    const statsBar = document.getElementById('index-stats-bar');
    const stepsSection = document.getElementById('index-steps-section');

    if (!searchInput || !searchBtn) return;

    let todasLasVacantes = [];

    const mostrarResultados = (vacantes) => {
        resultsSection.style.display = 'block';
        if (statsBar) statsBar.style.display = 'none';
        if (stepsSection) stepsSection.style.display = 'none';
        
        lista.innerHTML = '';
        if (vacantes.length === 0) {
            lista.innerHTML = '<p style="color:#888;">No se encontraron vacantes que coincidan con la búsqueda.</p>';
            return;
        }

        vacantes.forEach(v => {
            const card = document.createElement('a');
            card.href  = `detalle-vacante.html?id=${v.id_vacante}`;
            card.className = 'job-card';
            card.style.display = 'block';
            card.style.textDecoration = 'none';
            card.innerHTML = `
                <div class="job-header-info">
                    <h4>${v.titulo || '—'}</h4>
                    <p><i class="fa-solid fa-location-dot"></i> ${v.ubicacion || 'Sin especificar'}</p>
                    <p><i class="fa-solid fa-briefcase"></i> ${v.tipo_contrato || '—'} · ${v.modalidad || '—'}</p>
                    ${v.empresa_nombre ? `<p><i class="fa-solid fa-building"></i> ${v.empresa_nombre}</p>` : ''}
                </div>
                <div class="job-details-content">
                    <p style="color:#666; font-size:0.9rem; margin-top:10px;">
                        ${v.descripcion ? v.descripcion.substring(0, 100) + '...' : 'Sin descripción.'}
                    </p>
                </div>
            `;
            lista.appendChild(card);
        });
    };

    const resetearVista = () => {
        resultsSection.style.display = 'none';
        if (statsBar) statsBar.style.display = '';
        if (stepsSection) stepsSection.style.display = '';
    };

    const filtrar = () => {
        const query = searchInput.value.toLowerCase().trim();
        const loc = locationSelect ? locationSelect.value.toLowerCase() : '';
        
        if (!query && !loc) {
            resetearVista();
            return;
        }

        let filtradas = todasLasVacantes.filter(v => {
            const matchQuery = !query || (v.titulo && v.titulo.toLowerCase().includes(query)) || (v.descripcion && v.descripcion.toLowerCase().includes(query));
            const matchLoc = !loc || (v.ubicacion && v.ubicacion.toLowerCase().includes(loc));
            return matchQuery && matchLoc;
        });

        mostrarResultados(filtradas);
    };

    // Cargar vacantes una vez para el live search
    fetch(`${BASE_URL}/vacantes`)
        .then(res => res.json())
        .then(data => {
            if (Array.isArray(data)) todasLasVacantes = data;
        })
        .catch(err => console.error('Error cargando vacantes para index:', err));

    const checkAndFilter = () => {
        const query = searchInput.value.trim();
        const loc = locationSelect ? locationSelect.value : '';
        
        if (query === '' && loc === '') {
            resetearVista();
        } else {
            filtrar();
        }
    };

    searchInput.addEventListener('input', checkAndFilter);
    if (locationSelect) locationSelect.addEventListener('change', checkAndFilter);

    searchBtn.addEventListener('click', () => {
        if (searchInput.value.trim() === '' && (!locationSelect || locationSelect.value === '')) {
            mostrarResultados(todasLasVacantes); // Muestra todas si se da click sin filtro
        } else {
            filtrar();
        }
    });
}

/* ----------------------------------------------------------
   BÚSQUEDA EN VALORAR EMPRESAS (Live Search)
   ---------------------------------------------------------- */
function initValorarSearch() {
    const searchInput = document.getElementById('valorar-search-input');
    const searchBtn = document.getElementById('valorar-search-btn');
    const grid = document.getElementById('valorar-companies-grid');

    if (!searchInput || !grid) return;

    const cards = grid.querySelectorAll('.company-card');

    const filtrar = () => {
        const query = searchInput.value.toLowerCase().trim();

        let encontradas = 0;
        cards.forEach(card => {
            const companyName = card.querySelector('h3')?.textContent.toLowerCase() || '';
            if (companyName.includes(query)) {
                card.style.display = '';
                encontradas++;
            } else {
                card.style.display = 'none';
            }
        });

        let msgNoResults = document.getElementById('msg-no-results-valorar');
        if (encontradas === 0) {
            if (!msgNoResults) {
                msgNoResults = document.createElement('p');
                msgNoResults.id = 'msg-no-results-valorar';
                msgNoResults.style.cssText = 'color:#888; grid-column: 1 / -1; text-align: center; padding: 20px; font-size: 1.1rem;';
                msgNoResults.textContent = 'No se encontraron empresas con ese nombre.';
                grid.appendChild(msgNoResults);
            }
            msgNoResults.style.display = 'block';
        } else if (msgNoResults) {
            msgNoResults.style.display = 'none';
        }
    };

    searchInput.addEventListener('input', filtrar);
    if (searchBtn) {
        searchBtn.addEventListener('click', (e) => {
            e.preventDefault();
            filtrar();
        });
    }
}

/* ----------------------------------------------------------
   DETALLE DE VACANTE Y APLICAR
   ---------------------------------------------------------- */
async function cargarDetalleVacante() {
    const urlParams = new URLSearchParams(window.location.search);
    const idVacante = urlParams.get('id');
    const tituloEl = document.getElementById('detalle-titulo');
    const descEl = document.getElementById('detalle-descripcion');
    const metaEl = document.getElementById('detalle-metadata');
    const btnAplicar = document.getElementById('btn-aplicar-vacante');

    // Si estamos en la página pero no hay ID, o no están los elementos, salir
    if (!tituloEl || !descEl) return;
    
    if (!idVacante) {
        tituloEl.textContent = 'Vacante no encontrada';
        descEl.textContent = 'Falta el ID de la vacante en la URL.';
        if (btnAplicar) btnAplicar.style.display = 'none';
        return;
    }

    try {
        const res = await fetch(`${BASE_URL}/vacantes/buscarPorId/${idVacante}`);
        if (!res.ok) throw new Error('No se pudo obtener la vacante');
        const vacante = await res.json();

        tituloEl.textContent = vacante.titulo || 'Sin título';
        descEl.textContent = vacante.descripcion || 'Sin descripción detallada.';
        if (metaEl) {
            metaEl.innerHTML = `
                <p><i class="fa-solid fa-location-dot"></i> <strong>Ubicación:</strong> ${vacante.ubicacion || 'N/A'}</p>
                <p><i class="fa-solid fa-briefcase"></i> <strong>Contrato:</strong> ${vacante.tipo_contrato || 'N/A'}</p>
                <p><i class="fa-solid fa-building"></i> <strong>Modalidad:</strong> ${vacante.modalidad || 'N/A'}</p>
            `;
        }

        if (btnAplicar) {
            btnAplicar.addEventListener('click', async () => {
                const currentUser = JSON.parse(localStorage.getItem('currentUser'));
                if (!currentUser || !currentUser.id_usuario) {
                    alert('Debes iniciar sesión para aplicar a una vacante.');
                    window.location.href = 'login.html';
                    return;
                }

                btnAplicar.disabled = true;
                btnAplicar.textContent = 'Aplicando...';

                try {
                    const postRes = await fetch(`${BASE_URL}/postulaciones`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            id_vacante: vacante.id_vacante,
                            id_usuario: currentUser.id_usuario
                        })
                    });

                    if (!postRes.ok) throw new Error('Error al aplicar');
                    alert('¡Vacante aplicada exitosamente!');
                    btnAplicar.textContent = 'Aplicado';
                    btnAplicar.style.backgroundColor = '#27ae60';
                } catch (err) {
                    console.error(err);
                    alert('Ocurrió un error al aplicar. Inténtalo de nuevo.');
                    btnAplicar.disabled = false;
                    btnAplicar.textContent = 'Aplicar a esta vacante';
                }
            });
        }

    } catch (err) {
        console.error(err);
        tituloEl.textContent = 'Error';
        descEl.textContent = 'Hubo un error al cargar los detalles de esta vacante.';
        if (btnAplicar) btnAplicar.style.display = 'none';
    }
}

/* ----------------------------------------------------------
   PERFIL: CARGAR TRABAJOS APLICADOS
   ---------------------------------------------------------- */
async function cargarMisPostulaciones() {
    const lista = document.getElementById('perfil-postulaciones-lista');
    if (!lista) return;

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        lista.innerHTML = '<p style="color:#888;">Debes iniciar sesión para ver tus trabajos aplicados.</p>';
        return;
    }

    try {
        const res = await fetch(`${BASE_URL}/postulaciones`);
        if (!res.ok) throw new Error('Error obteniendo postulaciones');
        const todas = await res.json();

        const misPostulaciones = todas.filter(p => p.id_usuario === currentUser.id_usuario);

        if (misPostulaciones.length === 0) {
            lista.innerHTML = '<p style="color:#888;">Aún no has aplicado a ninguna vacante.</p>';
            return;
        }

        // Obtener los detalles de las vacantes de forma asíncrona
        lista.innerHTML = '<p style="color:#888;">Cargando detalles de tus postulaciones...</p>';
        
        const vacantesPromesas = misPostulaciones.map(p => 
            fetch(`${BASE_URL}/vacantes/buscarPorId/${p.id_vacante}`).then(r => r.json()).catch(() => null)
        );

        const vacantes = await Promise.all(vacantesPromesas);
        lista.innerHTML = '';

        vacantes.forEach((v, i) => {
            if (!v) return;
            const p = misPostulaciones[i];
            
            const card = document.createElement('a');
            card.href  = `detalle-vacante.html?id=${v.id_vacante}`;
            card.className = 'job-card';
            card.style.display = 'block';
            card.style.textDecoration = 'none';
            card.innerHTML = `
                <div class="job-header-info">
                    <h4 style="color: #333;">${v.titulo || '—'}</h4>
                    <p style="color: #666;"><i class="fa-solid fa-location-dot"></i> ${v.ubicacion || '—'}</p>
                    <p style="color: #666;"><i class="fa-solid fa-building"></i> ${v.empresa_nombre || '—'}</p>
                </div>
                <div style="margin-top: 15px; border-top: 1px solid #eee; padding-top: 10px;">
                    <span style="font-size: 0.85rem; padding: 4px 8px; border-radius: 4px; background: #e0e7ff; color: #4338ca; text-transform: capitalize;">
                        Estado: ${p.estado || 'postulado'}
                    </span>
                    <small style="float: right; color: #999;">${formatearFecha(p.fecha_postulacion)}</small>
                </div>
            `;
            lista.appendChild(card);
        });

    } catch (err) {
        console.error(err);
        lista.innerHTML = '<p style="color:#e74c3c;">Ocurrió un error al cargar tus trabajos aplicados.</p>';
    }
}

/* ----------------------------------------------------------
   PERFIL: CARGAR MIS FOROS
   ---------------------------------------------------------- */
async function cargarMisForos() {
    const lista = document.getElementById('perfil-foros-lista');
    if (!lista) return;

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return;

    try {
        const res = await fetch(`${BASE_URL}/foros`);
        if (!res.ok) throw new Error('Error al cargar foros');
        const todosForos = await res.json();
        
        const misForos = todosForos.filter(f => f.id_usuario === currentUser.id_usuario);

        lista.innerHTML = '';
        if (misForos.length === 0) {
            lista.innerHTML = '<p style="color:#888;">Aún no has creado ningún foro.</p>';
            return;
        }

        misForos.forEach(f => {
            const card = document.createElement('a');
            card.href = `detalle-foro.html?id=${f.id_foro}`;
            card.className = 'forum-box';
            card.style.cssText = 'cursor:pointer; transition:transform 0.2s; text-decoration:none; display:block; color:inherit; padding: 20px;';
            card.innerHTML = `
                <p style="font-size:1.2rem; color:#333; margin:0 0 8px; font-weight:bold;">${f.titulo || '—'}</p>
                <small style="color:#aaa;"><i class="fa-solid fa-calendar"></i> ${formatearFecha(f.fecha_creacion)}</small>
                ${f.cerrado ? '<span style="margin-left:10px; font-size:0.75rem; background:#fee2e2; color:#dc2626; padding:2px 8px; border-radius:999px;">Cerrado</span>' : ''}
            `;
            lista.appendChild(card);
        });

    } catch (err) {
        console.error(err);
        lista.innerHTML = '<p style="color:red;">Error al cargar tus foros.</p>';
    }
}

/* ----------------------------------------------------------
   PERFIL: CARGAR MIS COMENTARIOS
   ---------------------------------------------------------- */
async function cargarMisComentarios() {
    const lista = document.getElementById('perfil-comentarios-lista');
    if (!lista) return;

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return;

    try {
        const res = await fetch(`${BASE_URL}/comentarios/buscarPorUsuario/${currentUser.id_usuario}`);
        if (!res.ok) throw new Error('Error al cargar comentarios');
        const misComentarios = await res.json();

        lista.innerHTML = '';
        if (misComentarios.length === 0) {
            lista.innerHTML = '<p style="color:#888;">No has realizado comentarios en ningún foro.</p>';
            return;
        }

        misComentarios.forEach(c => {
            const div = document.createElement('div');
            div.style.cssText = 'background: #f8f9fa; padding: 20px; border-radius: 8px; border: 1px solid #eaeaea;';
            div.innerHTML = `
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <strong style="color: var(--azul-jobboost);">
                        <a href="detalle-foro.html?id=${c.id_foro}" style="color: inherit; text-decoration: none;">
                            <i class="fa-solid fa-comments"></i> ${c.foro_titulo || 'Foro Desconocido'}
                        </a>
                    </strong>
                    <span style="color: #888; font-size: 0.9rem;">${formatearFecha(c.fecha_comentario)}</span>
                </div>
                <p style="margin:0; color:#444; white-space: pre-line;">"${c.mensaje}"</p>
            `;
            lista.appendChild(div);
        });

    } catch (err) {
        console.error(err);
        lista.innerHTML = '<p style="color:red;">Error al cargar tus comentarios.</p>';
    }
}

/* ----------------------------------------------------------
   PERFIL: CARGAR MIS EVALUACIONES
   ---------------------------------------------------------- */
async function cargarMisEvaluaciones() {
    const lista = document.getElementById('perfil-evaluaciones-lista');
    if (!lista) return;

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return;

    try {
        const res = await fetch(`${BASE_URL}/valoraciones/buscarPorIdUsuario/${currentUser.id_usuario}`);
        if (!res.ok) throw new Error('Error al cargar evaluaciones');
        const misEvaluaciones = await res.json();

        lista.innerHTML = '';
        if (misEvaluaciones.length === 0) {
            lista.innerHTML = '<p style="color:#888; grid-column: 1 / -1;">No has publicado ninguna evaluación a empresas.</p>';
            return;
        }

        misEvaluaciones.forEach(v => {
            const card = document.createElement('div');
            card.className = 'review-box';
            card.style.cssText = 'background: #fff; padding: 20px; border-radius: 8px; border: 1px solid #ddd; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);';
            
            let starsHtml = '';
            for (let i = 1; i <= 5; i++) {
                starsHtml += (i <= v.calificacion) ? '<i class="fa-solid fa-star" style="color: #f1c40f;"></i>' : '<i class="fa-regular fa-star" style="color: #ccc;"></i>';
            }

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding-bottom: 10px;">
                    <strong style="color: var(--azul-jobboost); font-size: 1.1rem;"><i class="fa-solid fa-building"></i> ${v.empresa_nombre || 'Empresa Desconocida'}</strong>
                    <span style="color: #999; font-size: 0.85rem;">${formatearFecha(v.fecha_valoracion)}</span>
                </div>
                <div>
                    ${starsHtml}
                </div>
                <p style="margin: 0; color: #444; font-size: 0.95rem; line-height: 1.5; font-style: italic;">"${v.comentario}"</p>
            `;
            lista.appendChild(card);
        });

    } catch (err) {
        console.error(err);
        lista.innerHTML = '<p style="color:red; grid-column: 1 / -1;">Error al cargar tus evaluaciones.</p>';
    }
}

/* ----------------------------------------------------------
   DROPDOWN DE USUARIO Y CIERRE DE SESIÓN
   ---------------------------------------------------------- */
function initUserDropdown() {
    const headerRight = document.querySelector('.header-right');
    if (!headerRight) return;

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const userLabel = headerRight.querySelector('.user-label');
    
    if (currentUser) {
        if (userLabel) {
            // Mostrar solo el primer nombre
            userLabel.textContent = currentUser.nombre.split(' ')[0];
        }
        
        headerRight.style.cursor = 'pointer';
        headerRight.style.position = 'relative';

        const dropdown = document.createElement('div');
        dropdown.className = 'user-dropdown';
        dropdown.innerHTML = `
            <a href="perfil.html"><i class="fa-solid fa-user"></i> Mi Perfil</a>
            <a href="#" id="btn-logout" style="color: #e74c3c;"><i class="fa-solid fa-right-from-bracket"></i> Cerrar Sesión</a>
        `;
        
        if (!document.getElementById('dropdown-styles')) {
            const style = document.createElement('style');
            style.id = 'dropdown-styles';
            style.textContent = `
                .user-dropdown {
                    display: none;
                    position: absolute;
                    top: 100%;
                    right: 0;
                    background: white;
                    border: 1px solid #eee;
                    border-radius: 8px;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                    min-width: 180px;
                    z-index: 1000;
                    flex-direction: column;
                    overflow: hidden;
                    margin-top: 15px;
                }
                .user-dropdown.active {
                    display: flex;
                    animation: fadeIn 0.2s ease-out;
                }
                .user-dropdown a {
                    padding: 12px 15px;
                    text-decoration: none;
                    color: #444;
                    font-size: 0.95rem;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    transition: background 0.2s;
                }
                .user-dropdown a:hover {
                    background: #f8f9fa;
                    color: var(--azul-jobboost);
                }
                .user-dropdown a#btn-logout:hover {
                    color: #e74c3c;
                    background: #fdf5f5;
                }
            `;
            document.head.appendChild(style);
        }

        headerRight.appendChild(dropdown);

        headerRight.addEventListener('click', (e) => {
            if (e.target.closest('.user-dropdown')) return;
            dropdown.classList.toggle('active');
        });

        document.addEventListener('click', (e) => {
            if (!headerRight.contains(e.target)) {
                dropdown.classList.remove('active');
            }
        });

        document.getElementById('btn-logout').addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    } else {
        if (!window.location.pathname.includes('login.html') && 
            !window.location.pathname.includes('registro.html') &&
            !window.location.pathname.includes('registro-empresa.html')) {
            if (userLabel) userLabel.textContent = 'Iniciar Sesión';
            headerRight.style.cursor = 'pointer';
            headerRight.addEventListener('click', () => {
                window.location.href = 'login.html';
            });
        }
    }
}