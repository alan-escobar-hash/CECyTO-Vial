const PLATFORM = {
  client: null,
  user: null,
  profile: null,
  page: 'inicio'
};
const FINE_RECORDS = new Map();

const ORIGINAL_SCREENS = {
  reglamento: typeof window.reglamento === 'function' ? window.reglamento : null,
  multas: typeof window.multas === 'function' ? window.multas : null
};

const PLATFORM_NAV = [
  ['inicio','Inicio'],['educacion','Educación'],['senales','Señales'],['semaforos','Semáforos'],
  ['normativa','Normativa'],['reglamento','Reglamento'],['multas','Infracciones'],
  ['consultar-multa','Consultar mi multa'],
  ['prevencion','Prevención'],['impacto','Impacto vial'],['estadisticas','Estadísticas'],
  ['galeria','Galería'],['juego','Juegos'],['quiz','Cuestionario'],['chatbot','Asistente'],
  ['historial','Mi historial'],['cuenta','Mi cuenta'],['contacto','Contacto']
];

function initPlatform() {
  const config = window.CECYTO_SUPABASE || {};
  if (config.url && config.anonKey && window.supabase) {
    PLATFORM.client = window.supabase.createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    PLATFORM.client.auth.onAuthStateChange(async (_event, session) => {
      PLATFORM.user = session?.user || null;
      await loadPlatformProfile();
      renderAccountNavigation();
      if (PLATFORM.user) platformGo('inicio');
      else platformGo('cuenta');
    });
    PLATFORM.client.auth.getSession().then(async ({ data }) => {
      PLATFORM.user = data.session?.user || null;
      await loadPlatformProfile();
      renderAccountNavigation();
      if (PLATFORM.user) platformGo('inicio');
      else platformGo('cuenta');
    });
  } else {
    platformGo('cuenta');
    return;
  }
  window.go = platformGo;
  window.finishQuiz = platformFinishQuiz;
  window.reglamento = enhancedReglamento;
  window.multas = enhancedMultas;
  window.normativa = normativa;
  window.impacto = impacto;
  window.estadisticas = estadisticas;
}

function isAdmin() {
  return PLATFORM.profile?.role === 'admin';
}

async function loadPlatformProfile() {
  if (!PLATFORM.client || !PLATFORM.user) {
    PLATFORM.profile = null;
    return;
  }
  const { data, error } = await PLATFORM.client
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', PLATFORM.user.id)
    .maybeSingle();
  PLATFORM.profile = error ? null : data;
}

function renderAccountNavigation() {
  if (!PLATFORM.user) {
    $('#nav').innerHTML = `
      <button class="${PLATFORM.page === 'estadisticas' ? 'on' : ''}"
        aria-current="${PLATFORM.page === 'estadisticas' ? 'page' : 'false'}"
        onclick="go('estadisticas')">Estadísticas</button>`;
    return;
  }
  const nav = [...PLATFORM_NAV];
  if (isAdmin()) nav.splice(nav.length - 1, 0, ['admin','Administración']);
  $('#nav').innerHTML = nav.map(([id,label]) =>
    `<button class="${id===PLATFORM.page?'on':''}" aria-current="${id===PLATFORM.page?'page':'false'}" onclick="go('${id}')">${label}</button>`
  ).join('');
}

function platformGo(page) {
  if (PLATFORM.user === null && page !== 'cuenta' && page !== 'estadisticas' && PLATFORM.client) {
    PLATFORM.page = 'cuenta';
    renderAccountNavigation();
    cuenta();
    window.scrollTo(0,0);
    return;
  }
  PLATFORM.page = page;
  renderAccountNavigation();
  const screens = {
    inicio, educacion, senales, semaforos, normativa, reglamento, multas,
    'consultar-multa': consultarMulta, prevencion, impacto, estadisticas, galeria, juego, quiz: quizMenu,
    chatbot, historial, cuenta, admin: adminPanel, contacto
  };
  (screens[page] || inicio)();
  if (page === 'inicio' && PLATFORM.user) {
    const displayName = PLATFORM.profile?.full_name || PLATFORM.user.email || 'usuario';
    $('#app').insertAdjacentHTML('afterbegin', `
      <div class="notice welcome-notice" role="status">
        <p><b>¡Bienvenido/a, ${esc(displayName)}!</b> Has iniciado sesión correctamente.</p>
      </div>`);
  }
  window.scrollTo(0,0);
}

function requireAuth() {
  if (!PLATFORM.client) return false;
  if (!PLATFORM.user) {
    platformGo('cuenta');
    return false;
  }
  return true;
}

function fineStatusLabel(status) {
  return ({
    issued: 'Emitida',
    paid: 'Pagada',
    contested: 'En aclaración',
    cancelled: 'Cancelada'
  })[status] || status;
}

function normativa() {
  $('#app').innerHTML = `
    <div class="section-heading"><span class="eyebrow">Marco institucional</span>
      <h2>Normativa e instituciones</h2>
      <p class="mut">Información institucional y enlaces a fuentes oficiales vigentes.</p>
    </div>
    <section class="grid">
      <article class="card"><div class="feature-icon">🛡️</div><h3>Secretaría de Seguridad del Estado de México</h3>
        <p>Consulta avisos, políticas y servicios oficiales de seguridad vial.</p>
        <a class="btn" href="https://seguridad.edomex.gob.mx/" target="_blank" rel="noopener noreferrer">Abrir sitio oficial</a>
      </article>
      <article class="card"><div class="feature-icon">🏛️</div><h3>Ayuntamiento de Villa Victoria</h3>
        <p>Consulta bando, reglamentos, avisos y servicios municipales publicados oficialmente.</p>
        <a class="btn" href="${MUNICIPAL_SITE}" target="_blank" rel="noopener noreferrer">Abrir sitio oficial</a>
      </article>
    </section>
    <article class="card mt-3"><h3>Repositorio digital del reglamento</h3>
      <p>Los datos oficiales deben provenir de documentos vigentes. Cuando no estén cargados en Supabase, se conservan los temas educativos locales.</p>
      <button class="btn alt" onclick="go('reglamento')">Consultar reglamento</button>
    </article>`;
}

async function loadRegulationArticles() {
  if (!PLATFORM.client) return [];
  const { data, error } = await PLATFORM.client
    .from('regulation_articles')
    .select('id, article_number, title, category, content, source_url')
    .eq('is_active', true)
    .order('article_number', { ascending: true });
  return error ? [] : (data || []);
}

async function enhancedReglamento() {
  const articles = await loadRegulationArticles();
  let source = TOPICS.map((topic, index) => ({
    article_number: '',
    title: topic.name,
    category: 'Educación vial',
    content: topic.rules.join(' '),
    source_url: '',
    icon: topic.icon
  }));
  if (articles.length) source = articles;

  $('#app').innerHTML = `
    <div class="section-heading"><span class="eyebrow">Consulta vanguardista</span>
      <h2>Reglamento vial</h2>
      <p class="mut">Busca por número de artículo o palabra clave. Confirma siempre el texto oficial vigente.</p>
    </div>
    <div class="card">
      <label for="regSearch">Buscar artículo</label>
      <input id="regSearch" type="search" placeholder="Ej. 45, alcohol, estacionamiento"
        oninput="filterRegulationItems(this.value)">
      <div id="regulationItems" class="mt-3">
        ${source.map((item,index)=>`
          <article class="card rules-card regulation-item"
            data-search="${esc(`${item.article_number || ''} ${item.title} ${item.category || ''} ${item.content}`.toLowerCase())}">
            <details ${index === 0 ? 'open' : ''}>
              <summary>${item.icon ? `<span aria-hidden="true">${item.icon}</span>` : ''}
                ${item.article_number ? `<span class="mut me-2">Artículo ${esc(item.article_number)}</span>` : ''}
                ${esc(item.title)}
              </summary>
              <p>${esc(item.content)}</p>
              ${item.category ? `<p class="mut"><b>Categoría:</b> ${esc(item.category)}</p>` : ''}
              ${item.source_url ? `<a href="${esc(item.source_url)}" target="_blank" rel="noopener noreferrer">Consultar fuente oficial</a>` : ''}
            </details>
          </article>`).join('')}
      </div>
    </div>${lawLinks}`;
}

function filterRegulationItems(value) {
  const term = value.trim().toLocaleLowerCase('es-MX');
  document.querySelectorAll('.regulation-item').forEach(item => {
    item.hidden = term && !item.dataset.search.includes(term);
  });
}

async function enhancedMultas() {
  let infractions = [];
  if (PLATFORM.client) {
    const { data, error } = await PLATFORM.client
      .from('infractions')
      .select('name, severity, description, prevention, minimum_fine, maximum_fine, source_url')
      .eq('is_active', true)
      .order('severity');
    if (!error) infractions = data || [];
  }

  const groups = [
    ['leve','Leves','#1b7c54'],
    ['grave','Graves','#d18a23'],
    ['supergrave','Supergraves','#b93e3e']
  ];
  $('#app').innerHTML = `
    <div class="section-heading"><span class="eyebrow">Infracciones consultables</span>
      <h2>Guía de infracciones</h2>
      <p class="mut">Los ejemplos educativos completan categorías sin registros. No son una clasificación legal ni una tarifa oficial.</p>
    </div>
    <section class="penalty-grid">
      ${groups.map(([severity,title,color]) => {
        const registeredItems = infractions.filter(x => x.severity === severity);
        const showingExamples = !registeredItems.length;
        const items = showingExamples
          ? EDUCATIONAL_INFRACTIONS.filter(item => item.severity === severity)
          : registeredItems;
        return `<article class="card penalty-card" style="border-top-color:${color}">
          <div class="penalty-header"><span class="penalty-tag">${title}</span>
            ${showingExamples ? '<span class="penalty-badge">Ejemplos educativos</span>' : ''}</div>
          <ul class="penalty-list">${items.length ? items.map(item => `
            <li><strong>${esc(item.name)}</strong>
              ${item.description ? `<p>${esc(item.description)}</p>` : ''}
              ${item.prevention ? `<p><b>Prevención:</b> ${esc(item.prevention)}</p>` : ''}
              ${showingExamples
                ? '<span class="mut">Sin monto ni clasificación legal atribuida.</span>'
                : item.minimum_fine != null || item.maximum_fine != null
                ? `<span>${item.minimum_fine != null ? `$${esc(item.minimum_fine)} ` : ''}${item.maximum_fine != null ? `- $${esc(item.maximum_fine)} MXN` : 'MXN'}</span>`
                : '<span class="mut">Monto pendiente de verificar</span>'}
              ${!showingExamples && item.source_url ? `<br><a href="${esc(item.source_url)}" target="_blank" rel="noopener noreferrer">Fuente oficial</a>` : ''}
            </li>`).join('') : '<li><strong>No hay ejemplos ni registros disponibles.</strong></li>'}</ul>
        </article>`;
      }).join('')}
    </section>${lawLinks}`;
}

function impacto() {
  $('#app').innerHTML = `
    <div class="section-heading"><span class="eyebrow">Bienestar y seguridad ciudadana</span>
      <h2>Impacto de los accidentes</h2>
    </div>
    <section class="grid">
      <article class="card"><div class="feature-icon">🩺</div><h3>Consecuencias físicas</h3>
        <p>Lesiones temporales o permanentes, discapacidad, dolor y atención médica prolongada.</p>
      </article>
      <article class="card"><div class="feature-icon">🧠</div><h3>Bienestar mental</h3>
        <p>Ansiedad, estrés postraumático, duelo y cambios en la confianza para circular.</p>
      </article>
      <article class="card"><div class="feature-icon">👨‍👩‍👧</div><h3>Familias y comunidad</h3>
        <p>Un accidente puede afectar ingresos, cuidado familiar, movilidad local y convivencia.</p>
      </article>
      <article class="card"><div class="feature-icon">⚠️</div><h3>Conductas imprudentes</h3>
        <p>Alcohol, exceso de velocidad, teléfono, fatiga y omitir protecciones elevan el riesgo.</p>
      </article>
    </section>${lawLinks}`;
}

function consultarMulta() {
  if (!requireAuth()) return;
  $('#app').innerHTML = `
    <div class="section-heading"><span class="eyebrow">Consulta personal</span>
      <h2>Consultar mis multas</h2>
      <p class="mut">Escribe la placa registrada por el administrador para consultar las multas asociadas a tu cuenta.</p>
    </div>
    <form class="card" onsubmit="searchMyFines(event)">
      <label for="myFinePlate">Placa del vehículo</label>
      <input id="myFinePlate" type="text" minlength="5" maxlength="12"
        autocomplete="off" required
        placeholder="Ej. ABC1234">
      <button class="btn" type="submit">Consultar</button>
      <p class="mut mt-2">Por seguridad, solo verás registros que el administrador haya asociado a tu cuenta.</p>
      <div id="myFinesResult" aria-live="polite"></div>
    </form>`;
}

async function searchMyFines(event) {
  event.preventDefault();
  if (!requireAuth()) return;
  const plate = $('#myFinePlate').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const result = $('#myFinesResult');
  result.innerHTML = '<p class="mut mt-3">Consultando…</p>';
  const { data, error } = await PLATFORM.client
    .from('traffic_fines')
    .select('fine_number, vehicle_plate, amount, status, issued_at, due_date, description, legal_basis, source_url, infractions(name)')
    .eq('user_id', PLATFORM.user.id)
    .eq('vehicle_plate', plate)
    .order('issued_at', { ascending: false });
  if (error) {
    result.innerHTML = `<p class="notice mt-3">No se pudo consultar la multa. ${esc(error.message)}</p>`;
    return;
  }
  if (!data?.length) {
    result.innerHTML = `<div class="notice mt-3"><p><b>No encontramos multas asociadas a esa placa y a tu cuenta.</b></p>
      <p>Verifica que escribiste la placa registrada. Solo aparecerán multas que un administrador haya asociado a tu perfil.</p>
      <p>Si consideras que debería aparecer un registro, contacta a la administración para que revise los datos.</p>
    </div>`;
    return;
  }
  result.innerHTML = `<section class="grid mt-3">${data.map(fine => `
    <article class="card">
      <h3>Folio ${esc(fine.fine_number)}</h3>
      <p><b>Placa:</b> ${esc(fine.vehicle_plate)}</p>
      <p><b>Infracción:</b> ${esc(fine.infractions?.name || 'No especificada')}</p>
      <p><b>Estado:</b> ${esc(fineStatusLabel(fine.status))}</p>
      <p><b>Importe:</b> ${fine.amount == null ? 'No especificado' : `$${esc(fine.amount)} MXN`}</p>
      <p><b>Fecha:</b> ${esc(fine.issued_at || 'No especificada')}
        ${fine.due_date ? `<br><b>Fecha límite:</b> ${esc(fine.due_date)}` : ''}</p>
      <p>${esc(fine.description || '')}</p>
      <p><b>Fundamento registrado:</b> ${esc(fine.legal_basis || 'Pendiente')}</p>
      ${fine.source_url ? `<a href="${esc(fine.source_url)}" target="_blank" rel="noopener noreferrer">Ver fuente</a>` : ''}
    </article>`).join('')}</section>`;
}

function renderOfficialStatistics() {
  return `
    <section class="mt-3" aria-labelledby="officialTrafficStatsTitle">
      <h3 id="officialTrafficStatsTitle">Accidentes viales en Villa Victoria</h3>
      <p>INEGI · ATUS · periodo 2023</p>
      <div class="grid mt-3">
        <article class="card"><div class="big">62</div><h4>Accidentes registrados</h4></article>
        <article class="card"><div class="big">5</div><h4>Personas fallecidas en el lugar</h4></article>
        <article class="card"><div class="big">43</div><h4>Personas heridas</h4></article>
      </div>
      <div class="notice mt-3">
        <p><b>Alcance:</b> registros municipales de accidentes en zonas urbanas y suburbanas; ATUS excluye carreteras de jurisdicción federal.</p>
        <p><b>Fuente:</b> INEGI, base anual ATUS 1997–2023. Las cifras de personas fallecidas cuentan a quienes murieron en el lugar del accidente.</p>
        <p><a href="https://www.inegi.org.mx/contenidos/programas/accidentes/datosabiertos/atus_anual_csv.zip" target="_blank" rel="noopener noreferrer">Descargar la base oficial de INEGI (CSV)</a>
          · <a href="https://www.inegi.org.mx/rnm/index.php/catalog/1115/study-description" target="_blank" rel="noopener noreferrer">Consultar metodología y cobertura</a></p>
      </div>
    </section>`;
}

function renderStatisticsGuidance(message) {
  $('#statsContent').innerHTML = `
    ${message ? `<div class="notice"><p><b>${esc(message)}</b></p>
      <p>Las cifras oficiales de INEGI se muestran abajo aunque no haya conexión con los registros de CECyTO Vial.</p></div>` : ''}
    ${renderOfficialStatistics()}
    <section class="grid mt-3" aria-label="Temas de prevención vial">
      <article class="card"><h3>Velocidad segura</h3>
        <p>Adapta la velocidad al camino y reduce cerca de escuelas, cruces y zonas con peatones.</p>
      </article>
      <article class="card"><h3>Protección y atención</h3>
        <p>Usa cinturón o casco, evita distracciones y no conduzcas con cansancio o bajo efectos del alcohol.</p>
      </article>
      <article class="card"><h3>Convivencia vial</h3>
        <p>Cede el paso, respeta las señales y mantén libres banquetas y cruces peatonales.</p>
      </article>
    </section>
    <div class="card mt-3"><h3>¿Cómo se completa este apartado?</h3>
      <p>La administración puede registrar datos adicionales con periodo, unidad, municipio y fuente verificable. Las recomendaciones anteriores son contenido educativo y no cifras estadísticas.</p>
    </div>${lawLinks}`;
}

async function estadisticas() {
  $('#app').innerHTML = `<div class="section-heading"><span class="eyebrow">Datos verificables</span><h2>Estadísticas e impacto</h2></div>
    <div id="statsContent" class="card"><p>Cargando información…</p></div>`;
  if (!PLATFORM.user) {
    renderStatisticsGuidance('Consulta pública: se muestran cifras oficiales de INEGI. Inicia sesión para consultar registros adicionales de CECyTO Vial.');
    return;
  }
  if (!PLATFORM.client) {
    renderStatisticsGuidance('No hay conexión con la base de datos para consultar estadísticas.');
    return;
  }
  const { data, error } = await PLATFORM.client
    .from('statistics_records')
    .select('id, category, metric, value, unit, period, municipality, source_name, source_url')
    .order('period', { ascending: false })
    .limit(100);
  if (error) {
    renderStatisticsGuidance(`No fue posible consultar las estadísticas: ${error.message}`);
    return;
  }
  if (!data?.length) {
    renderStatisticsGuidance('Aún no hay estadísticas verificables registradas.');
    return;
  }
  $('#statsContent').innerHTML = `
    ${renderOfficialStatistics()}
    <section class="mt-3" aria-label="Datos agregados registrados en CECyTO Vial">
      <h3>Datos adicionales registrados en CECyTO Vial</h3>
      <div class="chart-box"><canvas id="statisticsChart" height="180"></canvas></div>
      <div class="grid mt-3">${data.map(item => `
        <article class="card"><h3>${esc(item.metric)}</h3>
          <div class="big">${esc(item.value)} <small>${esc(item.unit || '')}</small></div>
          <p class="mut">${esc(item.period)} · ${esc(item.category || '')} · ${esc(item.municipality || 'Villa Victoria')}</p>
          ${item.source_url ? `<a href="${esc(item.source_url)}" target="_blank" rel="noopener noreferrer">${esc(item.source_name || 'Fuente oficial')}</a>` : ''}
        </article>`).join('')}</div>
    </section>`;
  if (window.Chart) {
    new Chart(document.querySelector('#statisticsChart'), {
      type: 'bar',
      data: {
        labels: data.slice(0,12).map(x => `${x.metric} (${x.period})`),
        datasets: [{ label: 'Valor registrado', data: data.slice(0,12).map(x => Number(x.value) || 0),
          backgroundColor: '#286b55' }]
      },
      options: { responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{ display:true }, title:{ display:true, text:'Datos registrados en CECyTO Vial' } } }
    });
  }
}

function cuenta() {
  if (!PLATFORM.client) {
    $('#app').innerHTML = accountSetupMessage();
    return;
  }
  if (PLATFORM.user) {
    $('#app').innerHTML = `
      <div class="section-heading mascot-heading">
        <div class="mascot-heading-copy">
          <span class="eyebrow">${isAdmin()?'Administrador':'Usuario'}</span>
          <h2>Hola, ${esc(PLATFORM.profile?.full_name || PLATFORM.user.email)}</h2>
        </div>
        <img class="section-mascot" src="elementos%20del%20proyecto/cecyto-tablet.png"
          alt="" aria-hidden="true" loading="lazy" decoding="async">
      </div>
      <section class="grid">
        <article class="card"><h3>Mis estudios</h3><p>Consulta reglamentos e información vial.</p><button class="btn" onclick="go('reglamento')">Abrir reglamento</button></article>
        <article class="card"><h3>Mis evaluaciones</h3><p>Revisa y realiza cuestionarios.</p><button class="btn" onclick="go('quiz')">Ir al cuestionario</button></article>
      </section>
      ${isAdmin()?'<button class="btn" onclick="go(\'admin\')">Abrir panel administrativo</button>':''}
      <button class="btn alt" onclick="signOutPlatform()">Cerrar sesión</button>`;
    return;
  }
  $('#app').innerHTML = `
    <div class="row g-3">
      <div class="col-lg-6"><div class="card"><h2>Iniciar sesión</h2>
        <form data-persist-key="account-login" onsubmit="signInPlatform(event)">
          <label for="loginEmail">Correo electrónico</label><input id="loginEmail" type="email" autocomplete="email" required>
          <label for="loginPassword">Contraseña</label><input id="loginPassword" type="password" autocomplete="current-password" minlength="6" required>
          <button class="btn" type="submit">Entrar</button>
        </form>
        <button class="btn alt" type="button" onclick="resetPasswordPlatform()">Recuperar contraseña</button>
        <p id="authMessage" class="mut mt-3" aria-live="polite"></p>
      </div></div>
      <div class="col-lg-6"><div class="card"><h2>Crear cuenta</h2>
        <form data-persist-key="account-registration" onsubmit="signUpPlatform(event)">
          <label for="registerName">Nombre completo</label><input id="registerName" type="text" autocomplete="name" minlength="3" required>
          <label for="registerEmail">Correo electrónico</label><input id="registerEmail" type="email" autocomplete="email" required>
          <label for="registerPassword">Contraseña</label><input id="registerPassword" type="password" autocomplete="new-password" minlength="6" required>
          <button class="btn" type="submit">Registrarme</button>
        </form>
        <p id="registerMessage" class="mut mt-3" aria-live="polite"></p>
      </div></div>
    </div>`;
}

function accountSetupMessage() {
  return `<div class="card"><h2>Cuenta y autenticación</h2>
    <p>Supabase todavía no está configurado.</p>
    <p class="mut">El proyecto conserva todas sus funciones educativas. Para activar cuentas, copia <code>supabase-config.example.js</code> como <code>supabase-config.js</code> y agrega únicamente URL y clave pública.</p>
  </div>`;
}

async function signInPlatform(event) {
  event.preventDefault();
  const message = $('#authMessage');
  message.textContent = 'Iniciando sesión…';
  const email = $('#loginEmail').value.trim();
  const password = $('#loginPassword').value;
  const { error } = await PLATFORM.client.auth.signInWithPassword({ email, password });
  if (error) { message.textContent = error.message; return; }
  await loadPlatformProfile();
  await migrateLocalQuizHistory();
  renderAccountNavigation();
  platformGo('inicio');
}

async function migrateLocalQuizHistory() {
  if (!PLATFORM.client || !PLATFORM.user) return;
  const history = getQuizHistory();
  if (!history.length) return;
  const rows = history.map(item => ({
    user_id: PLATFORM.user.id,
    score: Number(item.score) || 0,
    total: Number(item.total) || 10,
    percentage: Number(item.pct) || 0
  }));
  const { error } = await PLATFORM.client.from('quiz_attempts').insert(rows);
  if (!error) DB.set('historial', []);
}

async function signUpPlatform(event) {
  event.preventDefault();
  const message = $('#registerMessage');
  const fullName = $('#registerName').value.trim();
  const email = $('#registerEmail').value.trim();
  const password = $('#registerPassword').value;
  if (fullName.length < 3) {
    message.textContent = 'Escribe tu nombre completo.';
    return;
  }
  message.textContent = 'Creando cuenta…';
  const { error } = await PLATFORM.client.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } }
  });
  if (error) { message.text = error.message; message.textContent = error.message; return; }
  message.textContent = 'Cuenta creada. Confirma el correo si Supabase lo solicita.';
}

async function resetPasswordPlatform() {
  if (!PLATFORM.client) return;
  const email = $('#loginEmail')?.value.trim();
  if (!email) {
    $('#authMessage').textContent = 'Escribe tu correo antes de solicitar recuperación.';
    return;
  }
  const { error } = await PLATFORM.client.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.href
  });
  $('#authMessage').textContent = error
    ? error.message
    : 'Revisa tu correo para restablecer la contraseña.';
}

async function signOutPlatform() {
  if (PLATFORM.client) await PLATFORM.client.auth.signOut();
  PLATFORM.user = null;
  PLATFORM.profile = null;
  renderAccountNavigation();
  platformGo('inicio');
}

async function platformFinishQuiz() {
  if (typeof quiz !== 'undefined' && quiz) {
    const pct = Math.round(quiz.score / quiz.questions.length * 100);
    let resultSaved = false;
    let saveError = null;
    if (PLATFORM.client && PLATFORM.user) {
      const { error } = await PLATFORM.client.from('quiz_attempts').insert({
        user_id: PLATFORM.user.id,
        score: quiz.score,
        total: quiz.questions.length,
        percentage: pct
      });
      if (error) {
        console.error('No se pudo guardar el resultado en Supabase:', error.message);
        saveError = error.message;
      } else {
        resultSaved = true;
      }
    }

    if (!resultSaved) {
      const history = getQuizHistory();
      history.unshift({
        fecha: new Date().toLocaleString('es-MX'),
        score: quiz.score,
        total: quiz.questions.length,
        pct
      });
      resultSaved = DB.set('historial', history);
    }
    if (resultSaved) {
      DB.remove(QUIZ_PROGRESS_KEY);
    } else {
      saveError = saveError || 'No se pudo guardar el resultado en este dispositivo.';
    }

    $('#app').innerHTML = `
      <div class="card"><div class="big">${pct}%</div>
        <p class="text-center">${quiz.score} de ${quiz.questions.length} correctas.<br>
          <b>${pct >= 70 ? 'Buen trabajo. Sigue practicando decisiones seguras.' : 'Repasa la guía e inténtalo de nuevo.'}</b>
        </p>
        ${saveError ? `<p class="mut" role="alert">No se pudo guardar el resultado: ${esc(saveError)}</p>` : ''}
        <button class="btn" onclick="startQuiz()">Intentar de nuevo</button>
        <button class="btn alt" onclick="go('historial')">Ver historial</button>
      </div>`;
  }
}

function historial() {
  const localHistory = getQuizHistory();
  if (PLATFORM.client && PLATFORM.user) {
    PLATFORM.client
      .from('quiz_attempts')
      .select('id, score, total, percentage, created_at')
      .eq('user_id', PLATFORM.user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        const remoteHistory = (data || []).map(item => ({
          pct: item.percentage,
          score: item.score,
          total: item.total,
          fecha: new Date(item.created_at).toLocaleString('es-MX')
        }));
        renderHistory(error || !remoteHistory.length ? localHistory : remoteHistory);
      });
  } else {
    renderHistory(localHistory);
  }
}

function renderHistory(history) {
  $('#app').innerHTML = `
    <div class="card"><h2>Historial de cuestionarios</h2>
      ${history.length ? history.map(item => `
        <p><b>${item.pct}%</b> — ${item.score}/${item.total} correctas
        <br><span class="mut">${esc(item.fecha)}</span></p>`).join('')
        : `<div class="notice"><p><b>Aún no hay resultados guardados en esta cuenta.</b></p>
            <p>Completa el cuestionario para revisar tu puntaje y seguir practicando educación vial.</p>
            <button class="btn" onclick="go('quiz')">Responder cuestionario</button>
          </div>`}
      ${history.length ? '<button class="btn alt" onclick="clearHistory()">Borrar historial local</button>' : ''}
    </div>`;
}

async function adminPanel() {
  if (!requireAuth()) return;
  if (!isAdmin()) {
    $('#app').innerHTML = `<div class="card"><h2>Acceso restringido</h2>
      <p>Esta sección está disponible solo para administradores.</p></div>`;
    return;
  }
  $('#app').innerHTML = `
    <div class="section-heading mascot-heading">
      <div class="mascot-heading-copy">
        <span class="eyebrow">Acceso administrador</span>
        <h2>Panel administrativo</h2>
      </div>
      <img class="section-mascot" src="elementos%20del%20proyecto/cecyto-navidad.png"
        alt="" aria-hidden="true" loading="lazy" decoding="async">
    </div>
    <div id="adminDashboard"><p>Cargando resumen…</p></div>
    <section class="admin-tabs grid mt-3">
      <article class="card"><h3>Usuarios</h3><button class="btn" onclick="adminManage('profiles')">Gestionar perfiles</button></article>
      <article class="card"><h3>Reglamento</h3><button class="btn" onclick="adminManage('regulation_articles')">Gestionar artículos</button></article>
      <article class="card"><h3>Infracciones</h3><button class="btn" onclick="adminManage('infractions')">Gestionar infracciones</button></article>
      <article class="card"><h3>Multas emitidas</h3><p>Asigna una multa a una cuenta y permite consultar por placa.</p><button class="btn" onclick="adminManage('traffic_fines')">Gestionar multas</button></article>
      <article class="card"><h3>Cuestionarios</h3><button class="btn" onclick="adminManage('assessments')">Gestionar evaluaciones</button></article>
      <article class="card"><h3>Preguntas</h3><button class="btn" onclick="adminManage('questions')">Gestionar preguntas</button></article>
      <article class="card"><h3>Resultados</h3><button class="btn" onclick="adminManage('quiz_attempts')">Consultar resultados</button></article>
      <article class="card"><h3>Estadísticas</h3><button class="btn" onclick="adminManage('statistics_records')">Gestionar datos</button></article>
      <article class="card"><h3>Fuentes estadísticas</h3><button class="btn" onclick="adminManage('statistics_sources')">Gestionar fuentes</button></article>
    </section>`;

  const [profiles, attempts, articles, infractions, fines] = await Promise.all([
    PLATFORM.client.from('profiles').select('id', { count:'exact', head:true }),
    PLATFORM.client.from('quiz_attempts').select('id', { count:'exact', head:true }),
    PLATFORM.client.from('regulation_articles').select('id', { count:'exact', head:true }),
    PLATFORM.client.from('infractions').select('id', { count:'exact', head:true }),
    PLATFORM.client.from('traffic_fines').select('id', { count:'exact', head:true })
  ]);
  const dashboard = $('#adminDashboard');
  if (!dashboard) return;
  dashboard.innerHTML = `
    <section class="grid">
      ${adminMetric('Usuarios', profiles.count)}
      ${adminMetric('Evaluaciones realizadas', attempts.count)}
      ${adminMetric('Artículos', articles.count)}
      ${adminMetric('Infracciones', infractions.count)}
      ${adminMetric('Multas emitidas', fines.count)}
    </section>`;
}

function adminMetric(label, value) {
  return `<article class="card"><h3>${esc(label)}</h3><div class="big">${value ?? 0}</div></article>`;
}

async function adminManage(table) {
  if (!isAdmin()) { platformGo('cuenta'); return; }
  if (table === 'traffic_fines') {
    await adminFineManagement();
    return;
  }
  $('#app').innerHTML = `<div class="section-heading"><span class="eyebrow">Administración</span>
    <h2>${esc(adminTableTitle(table))}</h2></div>
    <button class="btn alt compact mb-3" onclick="go('admin')">Volver al panel principal</button>
    ${adminForm(table)}
    <div id="adminTableData" class="table-responsive card"><p>Cargando…</p></div>`;
  await refreshAdminTable(table);
}

async function adminFineManagement() {
  $('#app').innerHTML = `
    <div class="section-heading"><span class="eyebrow">Administrador</span><h2>Gestión de multas</h2>
      <p class="mut">Emite, actualiza o elimina registros asociados a una cuenta. Registra el fundamento y verifica el importe antes de guardar.</p>
    </div>
    <button class="btn alt compact mb-3" onclick="go('admin')">Volver al panel</button>
    <form id="fineForm" class="card" data-persist-key="traffic-fine" onsubmit="saveTrafficFine(event)">
      <input id="fineId" type="hidden">
      <div class="row g-2">
        <div class="col-md-6"><label for="fineUser">Usuario propietario</label>
          <select id="fineUser" class="form-select" required><option value="">Cargando usuarios…</option></select></div>
        <div class="col-md-6"><label for="fineInfraction">Infracción registrada</label>
          <select id="fineInfraction" class="form-select" required><option value="">Cargando infracciones…</option></select></div>
        <div class="col-md-6"><label for="finePlate">Placa</label>
          <input id="finePlate" class="form-control" minlength="5" maxlength="12" required></div>
        <div class="col-md-6"><label for="fineNumber">Folio</label>
          <input id="fineNumber" class="form-control" maxlength="60" required></div>
        <div class="col-md-6"><label for="fineAmount">Importe (MXN)</label>
          <input id="fineAmount" type="number" min="0" step="0.01" class="form-control" required></div>
        <div class="col-md-6"><label for="fineStatus">Estado</label>
          <select id="fineStatus" class="form-select" required>
            <option value="issued">Emitida</option><option value="paid">Pagada</option>
            <option value="contested">En aclaración</option><option value="cancelled">Cancelada</option>
          </select></div>
        <div class="col-md-6"><label for="fineIssued">Fecha de emisión</label>
          <input id="fineIssued" type="date" class="form-control" required></div>
        <div class="col-md-6"><label for="fineDue">Fecha límite (opcional)</label>
          <input id="fineDue" type="date" class="form-control"></div>
        <div class="col-12"><label for="fineDescription">Descripción</label>
          <textarea id="fineDescription" class="form-control" rows="2"></textarea></div>
        <div class="col-12"><label for="fineLegalBasis">Fundamento legal o referencia de acta</label>
          <input id="fineLegalBasis" class="form-control" required></div>
        <div class="col-12"><label for="fineSource">URL de fuente oficial (opcional)</label>
          <input id="fineSource" type="url" class="form-control"></div>
      </div>
      <div class="d-flex flex-wrap gap-2 mt-3">
        <button id="fineSaveButton" class="btn compact" type="submit">Registrar multa</button>
        <button class="btn alt compact" type="button" onclick="resetFineForm()">Cancelar edición</button>
      </div>
      <p id="fineFormMessage" class="mut mt-2" aria-live="polite"></p>
    </form>
    <h3 class="mt-4">Multas registradas</h3>
    <div id="fineTableData" class="table-responsive card"><p>Cargando…</p></div>`;

  const [profilesResult, infractionsResult] = await Promise.all([
    PLATFORM.client.from('profiles').select('id, full_name').order('full_name'),
    PLATFORM.client.from('infractions').select('id, name, is_active').order('name')
  ]);
  if (profilesResult.error) {
    $('#fineUser').innerHTML = '<option value="">Error al cargar usuarios</option>';
    $('#fineFormMessage').textContent = profilesResult.error.message;
  } else {
    $('#fineUser').innerHTML = '<option value="">Selecciona el usuario</option>' +
      (profilesResult.data || []).map(profile =>
        `<option value="${esc(profile.id)}">${esc(profile.full_name || 'Usuario')} · ${esc(profile.id)}</option>`
      ).join('');
  }
  if (infractionsResult.error) {
    $('#fineInfraction').innerHTML = '<option value="">Error al cargar infracciones</option>';
    $('#fineFormMessage').textContent = infractionsResult.error.message;
  } else {
    const infractions = infractionsResult.data || [];
    $('#fineInfraction').innerHTML = '<option value="">Selecciona la infracción</option>' +
      infractions.map(infraction =>
        `<option value="${esc(infraction.id)}">${esc(infraction.name)}</option>`
      ).join('');
  }
  window.CECYTO_PERSISTENCE?.restoreFormDraft($('#fineForm'));
  await refreshTrafficFines();
}

async function refreshTrafficFines() {
  const { data, error } = await PLATFORM.client
    .from('traffic_fines')
    .select('id, fine_number, user_id, vehicle_plate, infraction_id, amount, status, issued_at, due_date, description, legal_basis, source_url')
    .order('issued_at', { ascending: false });
  if (error) {
    $('#fineTableData').innerHTML = `<p class="p-3">No se pudieron cargar las multas: ${esc(error.message)}</p>`;
    return;
  }
  FINE_RECORDS.clear();
  (data || []).forEach(fine => FINE_RECORDS.set(String(fine.id), fine));
  if (!data?.length) {
    $('#fineTableData').innerHTML = `<div class="notice m-3">
      <p><b>Todavía no hay multas registradas.</b></p>
      <p>Cuando se emita una multa real y se guarde con el usuario, folio, placa y fundamento correspondiente, aparecerá en esta lista. No se muestran registros de ejemplo como si fueran multas reales.</p>
    </div>`;
    return;
  }
  $('#fineTableData').innerHTML = `
    <table class="table table-striped align-middle mb-0">
      <thead><tr><th>Folio</th><th>Placa</th><th>Cuenta usuario</th><th>Importe</th><th>Estado</th><th>Fecha</th><th>Acciones</th></tr></thead>
      <tbody>${data.map(fine => `
        <tr><td>${esc(fine.fine_number)}</td><td>${esc(fine.vehicle_plate)}</td>
          <td><code>${esc(fine.user_id)}</code></td><td>$${esc(fine.amount)} MXN</td>
          <td>${esc(fineStatusLabel(fine.status))}</td><td>${esc(fine.issued_at)}</td>
          <td><div class="d-flex gap-2">
            <button class="btn compact alt" onclick="editTrafficFine('${esc(fine.id)}')">Actualizar</button>
            <button class="btn compact alt" onclick="deleteTrafficFine('${esc(fine.id)}')">Borrar</button>
          </div></td>
        </tr>`).join('')}</tbody>
    </table>`;
}

async function saveTrafficFine(event) {
  event.preventDefault();
  if (!isAdmin()) return;
  const message = $('#fineFormMessage');
  const amount = Number($('#fineAmount').value);
  if (!Number.isFinite(amount) || amount < 0) {
    message.textContent = 'El importe debe ser un número válido igual o mayor que cero.';
    return;
  }
  const vehiclePlate = $('#finePlate').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const userId = $('#fineUser').value;
  const legalBasis = $('#fineLegalBasis').value.trim();
  const infractionId = Number($('#fineInfraction').value);
  if (vehiclePlate.length < 5 || !userId || !infractionId || !legalBasis) {
    message.textContent = 'Completa placa, usuario, infracción y fundamento antes de guardar.';
    return;
  }

  const payload = {
    user_id: userId,
    infraction_id: infractionId,
    vehicle_plate: vehiclePlate,
    fine_number: $('#fineNumber').value.trim(),
    amount,
    status: $('#fineStatus').value,
    issued_at: $('#fineIssued').value,
    due_date: $('#fineDue').value || null,
    description: $('#fineDescription').value.trim(),
    legal_basis: legalBasis,
    source_url: $('#fineSource').value.trim() || null,
    created_by: PLATFORM.user.id
  };
  const id = $('#fineId').value;
  message.textContent = id ? 'Actualizando multa…' : 'Registrando multa…';
  const result = id
    ? await PLATFORM.client.from('traffic_fines').update(payload).eq('id', id)
    : await PLATFORM.client.from('traffic_fines').insert(payload);
  if (result.error) {
    message.textContent = result.error.message;
    return;
  }
  resetFineForm(true);
  $('#fineFormMessage').textContent = 'El registro de multa se guardó correctamente.';
  await refreshTrafficFines();
}

function editTrafficFine(id) {
  if (!isAdmin()) return;
  const fine = FINE_RECORDS.get(String(id));
  if (!fine) return;
  const form = $('#fineForm');
  if (window.CECYTO_PERSISTENCE?.hasFormDraft(form) &&
      !confirm('Hay un borrador de multa sin guardar. ¿Quieres reemplazarlo con esta edición?')) return;
  $('#fineId').value = fine.id;
  $('#fineUser').value = fine.user_id;
  $('#fineInfraction').value = fine.infraction_id;
  $('#finePlate').value = fine.vehicle_plate;
  $('#fineNumber').value = fine.fine_number;
  $('#fineAmount').value = fine.amount;
  $('#fineStatus').value = fine.status;
  $('#fineIssued').value = fine.issued_at;
  $('#fineDue').value = fine.due_date || '';
  $('#fineDescription').value = fine.description || '';
  $('#fineLegalBasis').value = fine.legal_basis;
  $('#fineSource').value = fine.source_url || '';
  $('#fineSaveButton').textContent = 'Guardar actualización';
  $('#fineFormMessage').textContent = `Editando folio ${fine.fine_number}.`;
  window.CECYTO_PERSISTENCE?.saveFormDraft(form, null, true);
  $('#fineForm').scrollIntoView({ behavior:'smooth', block:'start' });
}

function resetFineForm(saved = false) {
  const form = $('#fineForm');
  if (!form) return;
  if (!saved && window.CECYTO_PERSISTENCE?.hasFormDraft(form) &&
      !confirm('¿Descartar el borrador de multa guardado?')) return;
  form.reset();
  $('#fineId').value = '';
  $('#fineSaveButton').textContent = 'Registrar multa';
}

async function deleteTrafficFine(id) {
  if (!isAdmin()) return;
  const fine = FINE_RECORDS.get(String(id));
  if (!fine || !confirm(`¿Borrar la multa ${fine.fine_number}? Esta acción no se puede deshacer.`)) return;
  const { error } = await PLATFORM.client.from('traffic_fines').delete().eq('id', id);
  if (error) {
    alert(error.message);
    return;
  }
  await refreshTrafficFines();
}

function adminTableTitle(table) {
  const titles = {
    profiles:'Perfiles y roles', regulation_articles:'Artículos del reglamento',
    infractions:'Infracciones', assessments:'Evaluaciones', questions:'Preguntas',
    quiz_attempts:'Resultados de evaluaciones', traffic_fines:'Multas emitidas', statistics_records:'Estadísticas',
    statistics_sources:'Fuentes estadísticas'
  };
  return titles[table] || table;
}

const ADMIN_FIELD_LABELS = {
  id:'Identificador',
  full_name:'Nombre completo',
  role:'Rol',
  article_number:'Número de artículo',
  title:'Título',
  category:'Categoría',
  content:'Contenido',
  source_url:'Enlace de la fuente',
  is_active:'Activo',
  name:'Nombre',
  severity:'Gravedad',
  description:'Descripción',
  prevention:'Medida preventiva',
  minimum_fine:'Importe mínimo',
  maximum_fine:'Importe máximo',
  assessment_id:'Identificador del cuestionario',
  prompt:'Pregunta',
  options:'Opciones',
  correct_index:'Índice de la respuesta correcta',
  feedback:'Retroalimentación',
  source_id:'Identificador de la fuente',
  metric:'Indicador',
  value:'Valor',
  unit:'Unidad',
  period:'Periodo',
  municipality:'Municipio',
  source_name:'Nombre de la fuente',
  url:'Enlace',
  user_id:'Identificador de usuario',
  vehicle_plate:'Placa',
  fine_number:'Folio',
  infraction_id:'Identificador de infracción',
  amount:'Importe',
  status:'Estado',
  issued_at:'Fecha de emisión',
  due_date:'Fecha límite',
  legal_basis:'Fundamento legal o acta',
  created_by:'Registrado por',
  created_at:'Fecha de registro',
  updated_at:'Fecha de actualización',
  score:'Aciertos',
  total:'Total de preguntas',
  percentage:'Porcentaje'
};

function adminFieldLabel(field) {
  return ADMIN_FIELD_LABELS[field] || field;
}

function adminDisplayValue(field, value) {
  if (field === 'role') return value === 'admin' ? 'Administrador' : 'Usuario';
  if (field === 'is_active') return value ? 'Sí' : 'No';
  if (field === 'status') return fineStatusLabel(value);
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  return typeof value === 'object' && value !== null ? JSON.stringify(value) : (value ?? '');
}

function adminForm(table) {
  if (table === 'profiles') return '';
  if (table === 'quiz_attempts') return '';
  const fields = {
    regulation_articles: ['article_number','title','category','content','source_url','is_active'],
    infractions: ['name','severity','description','prevention','minimum_fine','maximum_fine','source_url','is_active'],
    assessments: ['title','description','is_active'],
    questions: ['assessment_id','prompt','options','correct_index','feedback','is_active'],
    statistics_records: ['source_id','category','metric','value','unit','period','municipality','source_name','source_url'],
    statistics_sources: ['name','url','description']
  };
  if (!fields[table]) return '';
  return `<form class="card" data-persist-key="admin-${table}" onsubmit="adminCreate(event,'${table}')">
    ${fields[table].map(field => {
      if (field === 'content' || field === 'description' || field === 'prevention' || field === 'feedback') {
        return `<label for="create_${field}">${esc(adminFieldLabel(field))}</label><textarea id="create_${field}" name="${field}" class="form-control mb-2"></textarea>`;
      }
      if (field === 'severity') {
        return `<label for="create_${field}">${esc(adminFieldLabel(field))}</label>
          <select id="create_${field}" name="${field}" class="form-select mb-2" required>
            <option value="">Selecciona la gravedad</option>
            <option value="leve">Leve</option>
            <option value="grave">Grave</option>
            <option value="supergrave">Supergrave</option>
          </select>`;
      }
      if (field === 'options') {
        return `<label for="create_${field}">Opciones (formato JSON)</label><textarea id="create_${field}" name="${field}" class="form-control mb-2" placeholder='["Opción 1","Opción 2"]'></textarea>`;
      }
      if (field === 'is_active') {
        return `<label class="d-block"><input type="checkbox" name="${field}" checked> ${esc(adminFieldLabel(field))}</label>`;
      }
      return `<label for="create_${field}">${esc(adminFieldLabel(field))}</label><input id="create_${field}" name="${field}" class="form-control mb-2">`;
    }).join('')}
    <button class="btn" type="submit">Agregar registro</button>
  </form>`;
}

async function adminCreate(event, table) {
  event.preventDefault();
  if (!isAdmin()) return;
  const form = new FormData(event.currentTarget);
  const payload = {};
  for (const [key,value] of form.entries()) {
    if (key === 'is_active') payload[key] = true;
    else if (['assessment_id','correct_index','minimum_fine','maximum_fine','source_id','value'].includes(key)) {
      payload[key] = value === '' ? null : Number(value);
    } else if (key === 'options') {
      try { payload[key] = JSON.parse(value); } catch { alert('Las opciones deben tener formato JSON válido.'); return; }
    } else payload[key] = value;
  }
  if (table === 'infractions' && !['leve','grave','supergrave'].includes(payload.severity)) {
    alert('Selecciona una gravedad válida: leve, grave o supergrave.');
    return;
  }
  if (table !== 'profiles' && !payload.is_active && event.currentTarget.querySelector('[name="is_active"]')?.checked === false) payload.is_active = false;
  const { error } = await PLATFORM.client.from(table).insert(payload);
  if (error) alert(error.message);
  else {
    event.currentTarget.reset();
    await refreshAdminTable(table);
  }
}

async function refreshAdminTable(table) {
  let query = PLATFORM.client.from(table).select('*').limit(100);
  if (table === 'quiz_attempts') query = query.order('created_at',{ascending:false});
  if (table === 'profiles') query = query.order('full_name');
  const { data, error } = await query;
  if (error) {
    $('#adminTableData').innerHTML = `<p>${esc(error.message)}</p>`;
    return;
  }
  if (!data?.length) {
    const emptyGuidance = {
      profiles: 'Los perfiles aparecerán cuando se creen cuentas en la plataforma.',
      regulation_articles: 'Agrega artículos con su texto y referencia a la publicación oficial vigente.',
      infractions: 'Agrega infracciones educativas con una gravedad permitida. Incluye una fuente verificable antes de publicar importes.',
      assessments: 'Crea una evaluación para organizar preguntas y actividades.',
      questions: 'Agrega preguntas asociadas a una evaluación para construir un cuestionario.',
      statistics_records: 'Registra datos agregados con periodo, unidad y fuente verificable. No agregues cifras estimadas como datos oficiales.',
      statistics_sources: 'Registra primero la institución o documento de origen de los datos estadísticos.'
    };
    const description = emptyGuidance[table] ||
      (table === 'quiz_attempts'
        ? 'Los resultados aparecerán cuando las personas completen el cuestionario.'
        : 'Los registros aparecerán aquí cuando se agreguen desde el formulario.');
    $('#adminTableData').innerHTML = `<div class="notice m-3">
      <p><b>Aún no hay registros de ${esc(adminTableTitle(table).toLocaleLowerCase('es-MX'))}.</b></p>
      <p>${description}</p>
    </div>`;
    return;
  }
  const columns = Object.keys(data[0]).slice(0,8);
  $('#adminTableData').innerHTML = `
    <table class="table table-striped align-middle mb-0">
      <thead><tr>${columns.map(col=>`<th>${esc(adminFieldLabel(col))}</th>`).join('')}<th>Acciones</th></tr></thead>
      <tbody>${data.map(row=>`
        <tr>${columns.map(col=>`<td>${esc(adminDisplayValue(col,row[col]))}</td>`).join('')}
          <td>${table === 'profiles'
            ? `<button class="btn compact alt" onclick="toggleAdminRole('${esc(row.id)}','${esc(row.role)}')">${row.role==='admin'?'Quitar admin':'Hacer admin'}</button>`
            : table === 'quiz_attempts'
              ? ''
              : `<button class="btn compact alt" onclick="adminDelete('${table}','${esc(row.id)}')">Eliminar</button>`}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
}

async function toggleAdminRole(profileId, currentRole) {
  if (!isAdmin()) return;
  if (!confirm(currentRole === 'admin' ? '¿Quitar permisos de administrador?' : '¿Asignar permisos de administrador?')) return;
  const { error } = await PLATFORM.client.from('profiles').update({ role: currentRole === 'admin' ? 'user' : 'admin' }).eq('id', profileId);
  if (error) alert(error.message);
  else await refreshAdminTable('profiles');
}

async function adminDelete(table, id) {
  if (!isAdmin()) return;
  if (!confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) return;
  const { error } = await PLATFORM.client.from(table).delete().eq('id', id);
  if (error) alert(error.message);
  else await refreshAdminTable(table);
}

window.finishQuiz = platformFinishQuiz;
window.go = platformGo;

initPlatform();
