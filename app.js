// URL oficiales usados para consultar legislación y avisos municipales.
const OFFICIAL_LAW = 'https://legislacion.edomex.gob.mx/';
const MUNICIPAL_SITE = 'https://villavictoria.edomex.gob.mx/';

const TOPICS = [
  {id:1,name:'Velocidad y conducción preventiva',icon:'🚗',rules:['Respeta los límites indicados y adapta la velocidad al camino, el tránsito y el clima.','Reduce la velocidad cerca de escuelas, comunidades, cruces, curvas y zonas con peatones.','Con lluvia, neblina o poca visibilidad, aumenta la distancia de seguimiento y evita maniobras bruscas.']},
  {id:2,name:'Alcohol, sustancias y cansancio',icon:'🍺',rules:['No conduzcas después de consumir alcohol o sustancias que afecten tus capacidades.','Si vas a beber, elige antes a una persona conductora sobria o un traslado seguro.','Si tienes sueño, detente en un lugar seguro: abrir la ventana o subir el volumen no elimina el cansancio.']},
  {id:3,name:'Señales, semáforos y cruces',icon:'🚦',rules:['Obedece señales y semáforos, y detente antes de la línea de alto.','Ante luz amarilla, detente si puedes hacerlo con seguridad; no aceleres para cruzar.','Antes de entrar a un cruce, verifica que haya espacio para salir y cede el paso cuando corresponda.']},
  {id:4,name:'Distracciones y teléfono',icon:'📵',rules:['No escribas, leas mensajes ni manipules el teléfono al conducir.','Configura la ruta antes de iniciar el viaje; si necesitas atender el teléfono, estaciónate en un sitio permitido y seguro.','Mantén la atención en la vía, especialmente al acercarte a cruces y zonas escolares.']},
  {id:5,name:'Cinturón, casco y pasajeros',icon:'🪖',rules:['Usa el cinturón y verifica que todas las personas ocupantes lo lleven correctamente.','Traslada a niñas y niños en un sistema de retención apropiado para su talla y peso.','En motocicleta usa casco certificado, abrochado y de tu talla; evita llevar más ocupantes de los permitidos.']},
  {id:6,name:'Peatones y movilidad incluyente',icon:'🚶',rules:['Reduce la velocidad y cede el paso a peatones en cruces y zonas de ascenso o descenso.','No obstruyas banquetas, rampas, pasos peatonales ni espacios reservados.','Ten especial cuidado con niñas y niños, personas mayores y personas con discapacidad.']},
  {id:7,name:'Estacionamiento responsable',icon:'🅿️',rules:['Estaciónate solo en lugares permitidos y sin obstruir la circulación.','No bloquees rampas, banquetas, accesos, cruces ni espacios reservados.','Las intermitentes no autorizan estacionarse en un sitio prohibido.']},
  {id:8,name:'Documentos y vehículo',icon:'📄',rules:['Antes de circular, verifica que tu licencia y los documentos del vehículo estén vigentes, según corresponda.','Mantén placas visibles y el vehículo en condiciones seguras.','Confirma los requisitos aplicables a tu vehículo en las fuentes oficiales del Estado de México.']}
];

const QUESTIONS = [
  {q:'¿Qué haces al acercarte a una zona escolar?',o:['Mantener la velocidad','Reducir la velocidad y estar alerta','Usar el claxon para avisar'],a:1,e:'Reduce la velocidad y presta atención a quienes cruzan.'},
  {q:'¿Qué indica la luz roja del semáforo?',o:['Alto antes de la línea','Acelerar para cruzar','Ceder solo a camiones'],a:0,e:'Detente antes de la línea y espera la señal para avanzar.'},
  {q:'Si la luz está amarilla, lo más seguro es:',o:['Acelerar','Detenerte si puedes hacerlo con seguridad','Cambiar de carril'],a:1,e:'La luz amarilla advierte el cambio; no aceleres para ganarle.'},
  {q:'¿Qué debes hacer si vas a consumir alcohol?',o:['Conducir despacio','Designar a una persona sobria o buscar un traslado seguro','Tomar café antes de manejar'],a:1,e:'El café no elimina los efectos del alcohol.'},
  {q:'¿Cuándo puedes manipular el teléfono?',o:['Al detenerte en un semáforo','Cuando estés estacionado en un lugar seguro y permitido','En cualquier momento con una mano'],a:1,e:'Detente y estaciónate antes de usarlo.'},
  {q:'¿Quiénes deben usar cinturón de seguridad?',o:['Solo quien conduce','Todas las personas ocupantes','Solo en carretera'],a:1,e:'Todas las personas ocupantes deben viajar con sujeción adecuada.'},
  {q:'Al aproximarte a un paso peatonal debes:',o:['Acelerar para pasar primero','Reducir la velocidad y ceder el paso','Tocar el claxon'],a:1,e:'Protege a quienes caminan y cede el paso.'},
  {q:'¿Es seguro estacionarse sobre una rampa peatonal?',o:['Sí, por pocos minutos','No, debe mantenerse libre','Sí, con intermitentes'],a:1,e:'Las rampas deben quedar libres para garantizar el paso.'},
  {q:'Con neblina o lluvia intensa debes:',o:['Aumentar velocidad para salir pronto','Adaptar velocidad y aumentar distancia','Seguir de cerca al vehículo de adelante'],a:1,e:'La visibilidad y el frenado cambian con el clima.'},
  {q:'¿Qué describe una señal preventiva?',o:['Advierte un riesgo o condición del camino','Indica un servicio turístico','Autoriza cualquier maniobra'],a:0,e:'Las señales preventivas anticipan condiciones que requieren precaución.'}
];

const $ = selector => document.querySelector(selector);

const UNREADABLE_STORAGE_KEYS = new Set();
const REPORTED_STORAGE_ERRORS = new Set();
const FORM_DRAFTS_STORAGE_KEY = 'cecyto-vial.form-drafts.v1';
let storageWarningShown = false;

function reportStorageError(key, message, error) {
  if (!REPORTED_STORAGE_ERRORS.has(key)) {
    REPORTED_STORAGE_ERRORS.add(key);
    console.error(message, error);
  }
  if (!storageWarningShown) {
    storageWarningShown = true;
    window.alert(message);
  }
}

function readStoredJson(key, defaultValue) {
  let serialized;
  try {
    serialized = localStorage.getItem(key);
  } catch (error) {
    UNREADABLE_STORAGE_KEYS.add(key);
    reportStorageError(key, 'No se pudieron leer los datos guardados en este dispositivo.', error);
    return defaultValue;
  }
  if (serialized === null) return defaultValue;
  try {
    return JSON.parse(serialized) ?? defaultValue;
  } catch (error) {
    UNREADABLE_STORAGE_KEYS.add(key);
    reportStorageError(key, 'Los datos guardados no se pudieron leer y se conservaron sin sobrescribir.', error);
    return defaultValue;
  }
}

function writeStoredJson(key, value) {
  if (UNREADABLE_STORAGE_KEYS.has(key)) {
    reportStorageError(key, 'No se guardaron cambios para proteger los datos existentes que no se pudieron leer.', new Error(key));
    return false;
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    reportStorageError(key, 'No fue posible guardar los datos en este dispositivo. Revisa el espacio disponible del navegador.', error);
    return false;
  }
}

const DB = {
  get(key, defaultValue) {
    return readStoredJson(key, defaultValue);
  },
  set(key, value) {
    return writeStoredJson(key, value);
  },
  remove(key) {
    if (UNREADABLE_STORAGE_KEYS.has(key)) {
      reportStorageError(key, 'No se eliminaron datos que no pudieron leerse.', new Error(key));
      return false;
    }
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      reportStorageError(key, 'No fue posible actualizar los datos guardados en este dispositivo.', error);
      return false;
    }
  }
};

function getQuizHistory() {
  const history = DB.get('historial', []);
  if (Array.isArray(history)) return history;
  UNREADABLE_STORAGE_KEYS.add('historial');
  reportStorageError(
    'historial',
    'El historial no se pudo validar y se conservó sin sobrescribir.',
    new TypeError('Formato de historial no válido')
  );
  return [];
}

function persistentFormKey(form) {
  const formName = form?.dataset.persistKey;
  if (!formName) return null;
  const userId = typeof PLATFORM !== 'undefined' && PLATFORM.user
    ? PLATFORM.user.id
    : 'guest';
  return `${userId}:${formName}`;
}

function readFormDrafts() {
  const drafts = DB.get(FORM_DRAFTS_STORAGE_KEY, {});
  const validDraftStore = drafts &&
    typeof drafts === 'object' &&
    !Array.isArray(drafts) &&
    Object.values(drafts).every(draft =>
      draft &&
      typeof draft === 'object' &&
      !Array.isArray(draft) &&
      draft.fields &&
      typeof draft.fields === 'object' &&
      !Array.isArray(draft.fields)
    );
  if (!validDraftStore) {
    UNREADABLE_STORAGE_KEYS.add(FORM_DRAFTS_STORAGE_KEY);
    reportStorageError(
      FORM_DRAFTS_STORAGE_KEY,
      'Los borradores no se pudieron leer y se conservaron sin sobrescribir.',
      new TypeError('Formato de borradores no válido')
    );
    return null;
  }
  return drafts;
}

function isPersistentFormControl(control) {
  if (!control || control.disabled) return false;
  if (!['INPUT','SELECT','TEXTAREA'].includes(control.tagName)) return false;
  const type = (control.type || '').toLowerCase();
  if (['password','file','submit','button','reset','image'].includes(type)) return false;
  if (type === 'hidden' && control.id !== 'fineId') return false;
  return Boolean(control.name || control.id);
}

function persistentControlKey(control, index) {
  if (control.type === 'radio') return `radio:${control.name}:${control.value}`;
  return control.name || control.id || `field-${index}`;
}

function readPersistentControl(control) {
  if (control.type === 'checkbox' || control.type === 'radio') return control.checked;
  if (control.tagName === 'SELECT' && control.multiple) {
    return Array.from(control.selectedOptions, option => option.value);
  }
  return control.value;
}

function writePersistentControl(control, value) {
  if (control.type === 'checkbox' || control.type === 'radio') {
    control.checked = value === true;
    return;
  }
  if (control.tagName === 'SELECT' && control.multiple && Array.isArray(value)) {
    Array.from(control.options).forEach(option => {
      option.selected = value.includes(option.value);
    });
    return;
  }
  if (control.tagName === 'SELECT' &&
      !Array.from(control.options).some(option => option.value === String(value))) return;
  control.value = value == null ? '' : String(value);
}

function collectPersistentFormValues(form) {
  const values = {};
  Array.from(form.elements).forEach((control, index) => {
    if (isPersistentFormControl(control)) {
      values[persistentControlKey(control, index)] = readPersistentControl(control);
    }
  });
  return values;
}

function savePersistentFormDraft(form, changedControl, replace = false) {
  const key = persistentFormKey(form);
  if (!key) return false;
  const drafts = readFormDrafts();
  if (!drafts) return false;

  const previous = drafts[key]?.fields || {};
  const fields = replace ? {} : { ...previous };
  if (changedControl && isPersistentFormControl(changedControl)) {
    const index = Array.from(form.elements).indexOf(changedControl);
    fields[persistentControlKey(changedControl, index)] = readPersistentControl(changedControl);
  } else {
    Object.assign(fields, collectPersistentFormValues(form));
  }
  drafts[key] = { fields, updatedAt: new Date().toISOString() };
  return DB.set(FORM_DRAFTS_STORAGE_KEY, drafts);
}

function restorePersistentFormDraft(form) {
  const key = persistentFormKey(form);
  if (!key) return false;
  const drafts = readFormDrafts();
  const fields = drafts?.[key]?.fields;
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return false;

  Array.from(form.elements).forEach((control, index) => {
    if (!isPersistentFormControl(control)) return;
    const fieldKey = persistentControlKey(control, index);
    if (Object.prototype.hasOwnProperty.call(fields, fieldKey)) {
      writePersistentControl(control, fields[fieldKey]);
    }
  });
  return true;
}

function hasPersistentFormDraft(form) {
  const key = persistentFormKey(form);
  if (!key) return false;
  const drafts = readFormDrafts();
  return Boolean(drafts?.[key]?.fields && Object.keys(drafts[key].fields).length);
}

function clearPersistentFormDraft(form) {
  const key = persistentFormKey(form);
  if (!key) return false;
  const drafts = readFormDrafts();
  if (!drafts || !Object.prototype.hasOwnProperty.call(drafts, key)) return true;
  delete drafts[key];
  return DB.set(FORM_DRAFTS_STORAGE_KEY, drafts);
}

function trackPersistentForms() {
  $('#app').querySelectorAll('form[data-persist-key]').forEach(form => {
    if (form.dataset.persistenceBound) return;
    restorePersistentFormDraft(form);
    const saveChangedField = event => savePersistentFormDraft(form, event.target);
    form.addEventListener('input', saveChangedField);
    form.addEventListener('change', saveChangedField);
    form.addEventListener('reset', () => {
      window.setTimeout(() => clearPersistentFormDraft(form), 0);
    });
    form.dataset.persistenceBound = 'true';
  });
}

window.CECYTO_PERSISTENCE = {
  restoreFormDraft: restorePersistentFormDraft,
  saveFormDraft: savePersistentFormDraft,
  clearFormDraft: clearPersistentFormDraft,
  hasFormDraft: hasPersistentFormDraft
};

const esc = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

let quiz = null;
let gameScore = 0;
let gameRound = 0;
let gameChoice = null;
let gameProgressLoaded = false;
const QUIZ_PROGRESS_KEY = 'cecyto-vial.quiz-progress.v1';
const GAME_PROGRESS_KEY = 'cecyto-vial.game-progress.v1';

const NAV = [
  ['inicio','Inicio'],['educacion','Educación'],['senales','Señales'],['semaforos','Semáforos'],
  ['reglamento','Reglamento'],['multas','Multas'],['prevencion','Prevención'],['galeria','Galería'],
  ['juego','Juegos'],['quiz','Cuestionario'],['chatbot','Asistente'],['contacto','Contacto']
];

const lawLinks = `<p class="mut">Consulta el texto vigente en el <a href="${OFFICIAL_LAW}" target="_blank" rel="noopener noreferrer">portal oficial de Legislación del Estado de México</a> y los avisos del <a href="${MUNICIPAL_SITE}" target="_blank" rel="noopener noreferrer">Ayuntamiento de Villa Victoria</a>.</p>`;

const MASCOT_IMAGES = [
  'elementos%20del%20proyecto/cecyto-navidad.png',
  'elementos%20del%20proyecto/cecyto-tablet.png',
  'elementos%20del%20proyecto/cecyto-saludo.png'
];
let nextMascot = 0;

function decorateAppWithMascot() {
  const app = $('#app');
  const heading = app.querySelector('.section-heading');
  const target = heading || app.querySelector('h2');
  if (!target) return;

  let mascot = app.querySelector('.section-mascot');
  if (!mascot) {
    mascot = document.createElement('img');
    mascot.className = 'section-mascot';
    mascot.alt = '';
    mascot.setAttribute('aria-hidden', 'true');
    mascot.loading = 'lazy';
    mascot.decoding = 'async';
    target.append(mascot);
    if (heading) heading.classList.add('mascot-decorated');
    else target.classList.add('mascot-title');
  }
  mascot.src = MASCOT_IMAGES[nextMascot];
  nextMascot = (nextMascot + 1) % MASCOT_IMAGES.length;
}

function go(page) {
  $('#nav').innerHTML = NAV.map(([id,label]) =>
    `<button class="${id===page?'on':''}" aria-current="${id===page?'page':'false'}" onclick="go('${id}')">${label}</button>`
  ).join('');
  const screens = {inicio,educacion,senales,semaforos,reglamento,multas,prevencion,galeria,juego,quiz:quizMenu,chatbot,contacto,historial};
  (screens[page] || inicio)();
  window.scrollTo(0,0);
}

function inicio(){
  $('#app').innerHTML=`<section class="hero"><div><span class="eyebrow">Villa Victoria · Estado de México</span><h2>En el camino, cuidarnos es tarea de todas las personas.</h2><p>Aprende a reconocer señales, compartir la vía y tomar decisiones seguras. Información práctica para peatones, ciclistas, motociclistas y conductores.</p><div class="hero-actions"><button class="btn" onclick="go('educacion')">Explorar la guía</button><button class="btn alt" onclick="go('quiz')">Responder cuestionario</button></div></div><img class="hero-photo" src="elementos%20del%20proyecto/villa%20victoria.jpeg" alt="Jardín central de Villa Victoria, con fuente, portales y bandera de México"></section>
  <div class="section-heading mascot-heading"><div class="mascot-heading-copy"><h2>Aprende a tu manera</h2><p class="mut">Recursos sencillos para moverte con seguridad en Villa Victoria.</p></div><img class="section-mascot" src="elementos%20del%20proyecto/cecyto-navidad.png" alt="" aria-hidden="true" loading="lazy" decoding="async"></div>
  <section class="grid">${[['📖','Educación vial','Principios y hábitos para compartir el camino.','educacion'],['🛑','Señalización','Conoce señales preventivas, restrictivas e informativas.','senales'],['🚦','Semáforos','Qué hacer ante las luces roja, amarilla y verde.','semaforos'],['🧭','Reglamento','Reglas esenciales y referencias oficiales aplicables.','reglamento'],['🎮','Juego vial','Pon a prueba tus decisiones en situaciones cotidianas.','juego'],['💬','Asistente vial','Consulta orientación educativa por tema.','chatbot']].map(([icon,title,text,page])=>`<article class="card feature-card"><div class="feature-icon">${icon}</div><h3>${title}</h3><p class="mut">${text}</p><button class="btn alt" onclick="go('${page}')">Ver sección</button></article>`).join('')}</section>
  <div class="notice"><p><b>Alcance:</b> material educativo. Para obligaciones, procedimientos y sanciones, verifica siempre la norma vigente estatal y las disposiciones municipales publicadas oficialmente.</p></div>`;
}

function educacion(){
  $('#app').innerHTML=`<div class="section-heading mascot-heading"><div class="mascot-heading-copy"><span class="eyebrow">Aprender para prevenir</span><h2>Educación vial para todas las personas</h2><p class="mut">La seguridad vial depende de decisiones responsables y del respeto mutuo.</p></div><img class="section-mascot" src="elementos%20del%20proyecto/cecyto-tablet.png" alt="" aria-hidden="true" loading="lazy" decoding="async"></div>
  <section class="grid">${[['🚶','Peatones','Camina por la banqueta cuando exista, cruza en lugares visibles y mira a ambos lados. De noche, procura ser visible.'],['🚲','Ciclistas','Usa equipo visible, señaliza tus movimientos y circula con atención al entorno. Respeta las señales y protege tu espacio.'],['🏍️','Motociclistas','Utiliza casco bien abrochado y equipo protector; mantén distancia y evita puntos ciegos.'],['🚘','Conductores','Anticipa riesgos, respeta velocidades señalizadas y cede el paso a personas vulnerables.'],['🚌','Transporte y pasajeros','Espera en lugares seguros, no distraigas a quien conduce y utiliza cinturón cuando esté disponible.'],['🤝','Convivencia vial','Mantén la calma, evita competir por el paso y recuerda que la vía es un espacio compartido.']].map(([i,t,d])=>`<article class="card"><div class="feature-icon">${i}</div><h3>${t}</h3><p>${d}</p></article>`).join('')}</section>`;
}

function senales(){
  const groups=[
    ['⚠️','Preventivas','Advierten sobre peligros o condiciones del camino para que reduzcas la velocidad y tomes precauciones.','Suelen ser amarillas con símbolos oscuros; por ejemplo, curva, cruce o zona escolar.','https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Indonesia_Traffic-signs_Warning-sign-04.jpg/500px-Indonesia_Traffic-signs_Warning-sign-04.jpg','Señal preventiva de tránsito','https://commons.wikimedia.org/wiki/File:Indonesia_Traffic-signs_Warning-sign-04.jpg'],
    ['⛔','Restrictivas','Indican prohibiciones, límites u obligaciones. Deben obedecerse conforme a la señal y la norma aplicable.','Ejemplos: alto, no estacionarse, límite de velocidad o sentido prohibido.','https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Montserrat_%E2%80%94_traffic_sign_%E2%80%9Eno_entry%E2%80%9D.JPG/500px-Montserrat_%E2%80%94_traffic_sign_%E2%80%9Eno_entry%E2%80%9D.JPG','Señal restrictiva de entrada prohibida','https://commons.wikimedia.org/wiki/File:Montserrat_%E2%80%94_traffic_sign_%E2%80%9Eno_entry%E2%80%9D.JPG'],
    ['ℹ️','Informativas','Orientan sobre destinos, servicios, rutas o lugares de interés.','Ejemplos: ubicación de servicios, destinos y kilometraje.','https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Information_road_sign_direction_motorway.svg/500px-Information_road_sign_direction_motorway.svg.png','Señal informativa de dirección en carretera','https://commons.wikimedia.org/wiki/File:Information_road_sign_direction_motorway.svg']
  ];
  const examples=[
    ['Señal preventiva','Alerta sobre un riesgo: reduce la velocidad y observa el camino.','https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Indonesia_Traffic-signs_Warning-sign-04.jpg/500px-Indonesia_Traffic-signs_Warning-sign-04.jpg','https://commons.wikimedia.org/wiki/File:Indonesia_Traffic-signs_Warning-sign-04.jpg','Señal preventiva de tránsito'],
    ['Alto','Detente antes de la línea y continúa solo cuando sea seguro.','https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Malaysia_road_sign_RP1.svg/500px-Malaysia_road_sign_RP1.svg.png','https://commons.wikimedia.org/wiki/File:Malaysia_road_sign_RP1.svg','Señal de alto octagonal'],
    ['Señal restrictiva','Respeta las prohibiciones u obligaciones indicadas.','https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Montserrat_%E2%80%94_traffic_sign_%E2%80%9Eno_entry%E2%80%9D.JPG/500px-Montserrat_%E2%80%94_traffic_sign_%E2%80%9Eno_entry%E2%80%9D.JPG','https://commons.wikimedia.org/wiki/File:Montserrat_%E2%80%94_traffic_sign_%E2%80%9Eno_entry%E2%80%9D.JPG','Señal de entrada prohibida'],
    ['Señal informativa','Orienta sobre destinos, rutas y servicios.','https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Information_road_sign_direction_motorway.svg/500px-Information_road_sign_direction_motorway.svg.png','https://commons.wikimedia.org/wiki/File:Information_road_sign_direction_motorway.svg','Señal informativa de dirección en carretera'],
    ['Zona escolar','Reduce velocidad y presta atención a niñas y niños.','https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/1950%27s_Ontario_regulatory_traffic_sign%2C_school_crossing_%28White_on_blue%29.svg/500px-1950%27s_Ontario_regulatory_traffic_sign%2C_school_crossing_%28White_on_blue%29.svg.png','https://commons.wikimedia.org/wiki/File:1950%27s_Ontario_regulatory_traffic_sign,_school_crossing_(White_on_blue).svg','Señal de cruce escolar'],
    ['Cruce peatonal','Cede el paso y mantén libre el cruce.','https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Singapore_road_sign_-_Warning_-_Pedestrian_crossing.svg/500px-Singapore_road_sign_-_Warning_-_Pedestrian_crossing.svg.png','https://commons.wikimedia.org/wiki/File:Singapore_road_sign_-_Warning_-_Pedestrian_crossing.svg','Señal de cruce peatonal'],
    ['Camino mojado','Aumenta la distancia y evita frenadas bruscas.','https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Singapore_road_sign_-_Warning_-_Slippery_road.svg/500px-Singapore_road_sign_-_Warning_-_Slippery_road.svg.png','https://commons.wikimedia.org/wiki/File:Singapore_road_sign_-_Warning_-_Slippery_road.svg','Señal de pavimento resbaladizo'],
    ['Semáforo','Obedece las luces y verifica que el cruce esté libre.','https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/Minimal_traffic_light_icon_symbol.svg/500px-Minimal_traffic_light_icon_symbol.svg.png','https://commons.wikimedia.org/wiki/File:Minimal_traffic_light_icon_symbol.svg','Semáforo de tres luces']
  ];
  $('#app').innerHTML=`<div class="section-heading mascot-heading"><div class="mascot-heading-copy"><span class="eyebrow">Lee el camino</span><h2>Señalización vial</h2><p class="mut">La forma, el color y el símbolo ayudan a reconocer el mensaje. Atiende siempre la señalización instalada.</p></div><img class="section-mascot" src="elementos%20del%20proyecto/cecyto-tablet.png" alt="" aria-hidden="true" loading="lazy" decoding="async"></div><section class="grid">${groups.map(([icon,title,description,examplesText,image,alt,source])=>`<article class="card gallery-card"><img class="gallery-photo" src="${image}" alt="${alt}" loading="lazy" decoding="async"><div class="feature-icon" aria-hidden="true">${icon}</div><h3>${title}</h3><p>${description}</p><p class="mut"><b>Ejemplos:</b> ${examplesText}</p><a class="gallery-source" href="${source}" target="_blank" rel="noopener noreferrer">Fuente y licencia: Wikimedia Commons</a></article>`).join('')}</section><div class="section-heading"><h3>Ejemplos de señales y situaciones viales</h3><p class="mut">Imágenes de Wikimedia Commons; algunos diseños son referencias internacionales y pueden diferir de las señales usadas en México.</p></div><section class="grid gallery">${examples.map(([title,description,image,source,alt])=>`<article class="card gallery-card"><img class="gallery-photo" src="${image}" alt="${alt}" loading="lazy" decoding="async"><h3>${title}</h3><p class="mut">${description}</p><a class="gallery-source" href="${source}" target="_blank" rel="noopener noreferrer">Fuente y licencia: Wikimedia Commons</a></article>`).join('')}</section><div class="notice"><p>Las señales reales pueden variar en diseño y ubicación. No sustituyas la señalización vial por esta guía ilustrativa; obedece siempre la señalización instalada localmente.</p></div>`;
}

function semaforos(){
  $('#app').innerHTML=`<div class="section-heading"><span class="eyebrow">Detente · espera · avanza</span><h2>¿Qué significa cada luz?</h2></div><section class="grid">${[['🔴','Rojo','Detente antes de la línea de alto. No avances hasta que la señal lo permita.'],['🟡','Amarillo','Advierte un cambio de luz. Reduce y detente si puedes hacerlo sin riesgo; no aceleres.'],['🟢','Verde','Puedes avanzar si el cruce está libre y es seguro. Revisa peatones y vehículos antes de continuar.']].map(([i,t,d])=>`<article class="card signal-card"><div class="big">${i}</div><h3>${t}</h3><p>${d}</p></article>`).join('')}</section><div class="notice"><p>Una luz verde no garantiza que el cruce esté despejado. Evita bloquear la intersección.</p></div>`;
}

function reglamento(){
  $('#app').innerHTML=`<div class="section-heading"><span class="eyebrow">Marco aplicable · Villa Victoria</span><h2>Reglas y obligaciones viales</h2><p class="mut">En el municipio deben atenderse las disposiciones vigentes del Estado de México y las reglas locales publicadas por el Ayuntamiento. Esta lista es orientación, no una transcripción legal.</p></div>${TOPICS.map(x=>`<article class="card rules-card"><details><summary><span aria-hidden="true">${x.icon}</span>${x.name}</summary><ul>${x.rules.map(r=>`<li>${r}</li>`).join('')}</ul></details></article>`).join('')}<div class="notice"><p><b>Sobre la normativa local:</b> no atribuye artículos ni obligaciones exclusivas a Villa Victoria sin verificar su publicación oficial. Consulta el Bando Municipal vigente y cualquier reglamento aplicable en los portales oficiales. ${lawLinks}</p></div>`;
}

function multas(){
  const penaltyGroups=[
    {level:'Leves',tone:'leve',items:[
      {name:'Usar el celular al conducir',action:'Detenerse en un sitio seguro y atender el teléfono fuera del volante.',price:'Ejemplo: $300 - $800 MXN'},
      {name:'No respetar la velocidad en zona escolar',action:'Reducir la velocidad y mantener atención constante en áreas con peatones.',price:'Ejemplo: $500 - $1,200 MXN'},
      {name:'No usar la luz de giro o señal de maniobra',action:'Hacer la maniobra con precaución y confirmar el espacio antes de cambiar de carril.',price:'Ejemplo: $300 - $800 MXN'}
    ]},
    {level:'Graves',tone:'grave',items:[
      {name:'Circular sin cinturón de seguridad',action:'Asegurar a todos los ocupantes con el cinturón y verificar su uso antes de partir.',price:'Ejemplo: $500 - $1,200 MXN'},
      {name:'Ignorar un semáforo o una señal de alto',action:'Detenerse antes de la línea y continuar solo cuando sea seguro y autorizado.',price:'Ejemplo: $800 - $2,000 MXN'},
      {name:'No respetar cruces o pasos peatonales',action:'Ceder el paso y disminuir la velocidad al aproximarse a peatones y cruces.',price:'Ejemplo: $1,000 - $2,500 MXN'}
    ]},
    {level:'Supergraves',tone:'supergrave',items:[
      {name:'Conducir bajo efectos del alcohol o drogas',action:'No conducir; pedir apoyo para trasladarse. Esta conducta puede implicar consecuencias adicionales, además de una multa.',price:'Ejemplo: $2,500 - $5,000 MXN o más'},
      {name:'Exceso de velocidad muy elevado o maniobras peligrosas',action:'Ajustar la velocidad, evitar carreras y respetar la vía para prevenir accidentes graves.',price:'Ejemplo: $1,500 - $3,500 MXN'},
      {name:'Rebasar con riesgo y poner en peligro a otras personas',action:'Evitar adelantamientos inseguros y ceder el paso cuando exista peligro real.',price:'Ejemplo: $2,000 - $4,000 MXN'}
    ]}
  ];
  $('#app').innerHTML=`<div class="section-heading"><span class="eyebrow">Información educativa</span><h2>Infracciones, sanciones y costos</h2><p class="mut">Montos moderados de ejemplo para fines educativos; no son tarifas oficiales verificadas. El importe real depende de la norma vigente, la fecha y la autoridad.</p></div><section class="penalty-grid">${penaltyGroups.map(group=>`<article class="card penalty-card ${group.tone}"><div class="penalty-header"><span class="penalty-tag">${group.level}</span><span class="penalty-badge">Ejemplos</span></div><ul class="penalty-list">${group.items.map(item=>`<li><strong>${item.name}</strong><p>${item.action}</p><span>${item.price}</span></li>`).join('')}</ul></article>`).join('')}</section><div class="notice"><p><b>Importante:</b> estas cantidades son referencias didácticas, no montos oficiales de Villa Victoria. Algunas conductas pueden tener sanciones adicionales o multas mayores. Confirma siempre la tarifa y el fundamento legal con la autoridad competente.</p><p><a href="${MUNICIPAL_SITE}" target="_blank" rel="noopener noreferrer">Consultar sitio oficial del Ayuntamiento de Villa Victoria</a></p></div>${lawLinks}`;
}

function prevencion(){
  const tips=['Planea tu ruta y sal con tiempo; evita conducir con prisa.','Revisa llantas, frenos, luces y espejos antes de salir.','Usa cinturón o casco correctamente en cada trayecto.','No conduzcas bajo efectos de alcohol, drogas o cansancio.','Mantén distancia suficiente y evita puntos ciegos.','Reduce la velocidad en comunidades, escuelas y caminos con visibilidad limitada.','Hazte visible al caminar o andar en bicicleta, especialmente al anochecer.','En una emergencia, detente en un sitio seguro y contacta a los servicios correspondientes.'];
  $('#app').innerHTML=`<div class="section-heading"><span class="eyebrow">Cada decisión cuenta</span><h2>Prevención para llegar con bien</h2><p class="mut">Hábitos sencillos reducen riesgos para todas las personas en la vía.</p></div><div class="card"><ul>${tips.map(t=>`<li>${t}</li>`).join('')}</ul></div><div class="notice mascot-notice"><p>Ante un peligro inmediato o una emergencia, aléjate de la zona de riesgo y llama al número de emergencias correspondiente.</p><img class="section-mascot" src="elementos%20del%20proyecto/cecyto-navidad.png" alt="" aria-hidden="true" loading="lazy" decoding="async"></div>`;
}

function galeria(){
  const developers=[['Sandra','sandra%203.jpeg'],['Melissa','meli%205.jpeg'],['Jonathan','jonathan%202.jpeg'],['Carla','carla%201.jpeg'],['Alan','alan4.jpeg']];
  $('#app').innerHTML=`<div class="section-heading"><span class="eyebrow">Quienes hicieron posible este proyecto</span><h2>Galería de desarrolladores</h2><p class="mut">Conoce al equipo creador de CECyTO Vial.</p></div><section class="grid developer-gallery">${developers.map(([name,image])=>`<article class="card developer-card"><img class="developer-photo" src="elementos%20del%20proyecto/${image}" alt="Fotografía de ${name}, integrante del equipo desarrollador" loading="lazy"><div class="developer-info"><h3>${name}</h3><p class="mut">Integrante del equipo desarrollador</p></div></article>`).join('')}</section>`;
}

function juego(){
  const situations=[
    {q:'Vas conduciendo y comienza una lluvia intensa. ¿Qué haces?',o:['Aumento velocidad','Reduzco velocidad y aumento distancia','Me pego al vehículo de adelante'],a:1,e:'Menos velocidad y mayor distancia dan más tiempo para reaccionar.'},
    {q:'Te acercas a un cruce peatonal con personas esperando. ¿Qué haces?',o:['Cedo el paso y reduzco','Toco el claxon para que esperen','Acelero para cruzar primero'],a:0,e:'Reduce y cede el paso de forma segura.'},
    {q:'Recibes un mensaje mientras conduces. ¿Cuál es la decisión segura?',o:['Lo leo rápidamente','Lo ignoro hasta estar estacionado en un lugar seguro','Lo respondo al llegar al semáforo'],a:1,e:'Evita usar el teléfono mientras conduces.'}
  ];
  restoreGameProgress();
  if(gameRound>=situations.length){$('#app').innerHTML=`<div class="card"><div class="big">🎮 ${gameScore}/${situations.length}</div><h2 style="text-align:center">¡Reto completado!</h2><p style="text-align:center">${gameScore===situations.length?'¡Excelente conducción preventiva!':'Repasa las recomendaciones y vuelve a intentarlo.'}</p><button class="btn" onclick="restartGame()">Jugar otra vez</button></div>`;return}
  const x=situations[gameRound];
  $('#app').innerHTML=`<div class="card"><div class="bar"><i style="width:${(gameRound/situations.length)*100}%"></i></div><p class="mut">Reto ${gameRound+1} de ${situations.length}</p><h2>${x.q}</h2>${x.o.map((o,i)=>`<button class="opt" onclick="answerGame(${i},this)">${o}</button>`).join('')}<p id="gameFeedback" class="mut" aria-live="polite"></p><button id="gameNext" class="btn hide" onclick="nextGameRound()">Siguiente reto</button></div>`;
  window.currentGameQuestion=x;
  if (gameChoice !== null) {
    const buttons = document.querySelectorAll('.opt');
    buttons[x.a].classList.add('ok');
    if (gameChoice !== x.a) buttons[gameChoice].classList.add('bad');
    $('#gameFeedback').textContent =
      (gameChoice === x.a ? '✅ ¡Buena decisión! ' : '❌ Esa decisión aumenta el riesgo. ') + x.e;
    $('#gameNext').classList.remove('hide');
  }
}

function restoreGameProgress(){
  if (gameProgressLoaded) return;
  const progress = DB.get(GAME_PROGRESS_KEY, null);
  if (progress !== null) {
    const answeredCount = progress.round + (progress.choice === null ? 0 : 1);
    const valid = Number.isInteger(progress.round) &&
      progress.round >= 0 && progress.round <= 3 &&
      Number.isInteger(progress.score) &&
      progress.score >= 0 && progress.score <= Math.min(answeredCount, 3) &&
      (progress.choice === null ||
        (progress.round < 3 &&
         Number.isInteger(progress.choice) && progress.choice >= 0 && progress.choice < 3));
    if (valid) {
      gameRound = progress.round;
      gameScore = progress.score;
      gameChoice = progress.choice;
    } else {
      UNREADABLE_STORAGE_KEYS.add(GAME_PROGRESS_KEY);
      reportStorageError(
        GAME_PROGRESS_KEY,
        'El progreso del juego no se pudo validar y se conservó sin sobrescribir.',
        new TypeError('Formato de progreso no válido')
      );
    }
  }
  gameProgressLoaded = true;
}

function saveGameProgress(){
  return DB.set(GAME_PROGRESS_KEY, {
    round: gameRound,
    score: gameScore,
    choice: gameChoice
  });
}

function nextGameRound(){
  if (gameChoice === null) return;
  gameRound++;
  gameChoice = null;
  saveGameProgress();
  juego();
}

function restartGame(){
  if (!DB.remove(GAME_PROGRESS_KEY)) return;
  gameRound = 0;
  gameScore = 0;
  gameChoice = null;
  gameProgressLoaded = true;
  juego();
}

function answerGame(choice,el){
  if(document.querySelector('.opt.ok,.opt.bad'))return;
  const x=window.currentGameQuestion,buttons=document.querySelectorAll('.opt');
  gameChoice=choice;
  buttons[x.a].classList.add('ok');
  if(choice===x.a)gameScore++;else el.classList.add('bad');
  $('#gameFeedback').textContent=(choice===x.a?'✅ ¡Buena decisión! ':'❌ Esa decisión aumenta el riesgo. ')+x.e;
  $('#gameNext').classList.remove('hide');
  saveGameProgress();
}

function quizMenu(){
  const savedProgress = readQuizProgress();
  $('#app').innerHTML=`<div class="card"><h2>Cuestionario vial</h2><p>Responde diez preguntas y revisa tu resultado.</p>${savedProgress
    ? '<button class="btn" onclick="resumeQuiz()">Continuar cuestionario</button><button class="btn alt" onclick="startNewQuiz()">Comenzar uno nuevo</button>'
    : '<button class="btn" onclick="startQuiz()">Comenzar cuestionario</button>'}<button class="btn alt" onclick="go('historial')">Ver resultados anteriores</button></div>`;
}

function startQuiz(){
  if (readQuizProgress()) {
    startNewQuiz();
    return;
  }
  beginQuiz();
}

function beginQuiz(){
  quiz={questions:[...QUESTIONS].sort(()=>Math.random()-.5),index:0,score:0,selectedChoice:null};
  saveQuizProgress();
  showQuestion();
}

function startNewQuiz(){
  if (readQuizProgress() && !confirm('Hay un cuestionario sin terminar. ¿Quieres reemplazar ese progreso e iniciar uno nuevo?')) return;
  if (!clearQuizProgress()) return;
  beginQuiz();
}

function readQuizProgress(){
  const draft = DB.get(QUIZ_PROGRESS_KEY, null);
  if (draft === null) return null;
  const order = draft?.questionOrder;
  const answeredCount = draft?.index + (draft?.selectedChoice === null ? 0 : 1);
  const valid = draft?.version === 1 &&
    Array.isArray(order) &&
    order.length === QUESTIONS.length &&
    order.every(index => Number.isInteger(index) && index >= 0 && index < QUESTIONS.length) &&
    new Set(order).size === QUESTIONS.length &&
    Number.isInteger(draft.index) && draft.index >= 0 && draft.index < order.length &&
    Number.isInteger(draft.score) && draft.score >= 0 && draft.score <= answeredCount &&
    (draft.selectedChoice === null ||
      (Number.isInteger(draft.selectedChoice) &&
       draft.selectedChoice >= 0 &&
       draft.selectedChoice < QUESTIONS[order[draft.index]].o.length));
  if (valid) return draft;

  UNREADABLE_STORAGE_KEYS.add(QUIZ_PROGRESS_KEY);
  reportStorageError(
    QUIZ_PROGRESS_KEY,
    'El progreso del cuestionario no se pudo validar y se conservó sin sobrescribir.',
    new TypeError('Formato de progreso no válido')
  );
  return null;
}

function saveQuizProgress(){
  if (!quiz) return false;
  return DB.set(QUIZ_PROGRESS_KEY, {
    version: 1,
    questionOrder: quiz.questions.map(question => QUESTIONS.indexOf(question)),
    index: quiz.index,
    score: quiz.score,
    selectedChoice: quiz.selectedChoice ?? null
  });
}

function resumeQuiz(){
  const draft = readQuizProgress();
  if (!draft) {
    quizMenu();
    return;
  }
  quiz = {
    questions: draft.questionOrder.map(index => QUESTIONS[index]),
    index: draft.index,
    score: draft.score,
    selectedChoice: draft.selectedChoice
  };
  showQuestion();
}

function clearQuizProgress(){
  return DB.remove(QUIZ_PROGRESS_KEY);
}

function showQuestion(){
  const q=quiz.questions[quiz.index];
  $('#app').innerHTML=`<div class="card"><div class="bar"><i style="width:${quiz.index/quiz.questions.length*100}%"></i></div><p class="mut">Pregunta ${quiz.index+1} de ${quiz.questions.length}</p><h2>${q.q}</h2>${q.o.map((o,i)=>`<button class="opt" onclick="answerQuiz(${i},this)">${o}</button>`).join('')}<p id="quizFeedback" class="mut" aria-live="polite"></p><button id="quizNext" class="btn hide" onclick="nextQuestion()">${quiz.index+1===quiz.questions.length?'Ver resultado':'Siguiente'}</button></div>`;
  if (quiz.selectedChoice !== null) {
    const buttons = document.querySelectorAll('.opt');
    buttons[q.a].classList.add('ok');
    if (quiz.selectedChoice !== q.a) buttons[quiz.selectedChoice].classList.add('bad');
    $('#quizFeedback').textContent =
      (quiz.selectedChoice === q.a ? '✅ ¡Correcto! ' : '❌ Incorrecto. ') + q.e;
    $('#quizNext').classList.remove('hide');
  }
}

function answerQuiz(choice,el){
  if(document.querySelector('.opt.ok,.opt.bad'))return;
  const q=quiz.questions[quiz.index],buttons=document.querySelectorAll('.opt');
  quiz.selectedChoice=choice;
  buttons[q.a].classList.add('ok');
  if(choice===q.a)quiz.score++;else el.classList.add('bad');
  $('#quizFeedback').textContent=(choice===q.a?'✅ ¡Correcto! ':'❌ Incorrecto. ')+q.e;
  $('#quizNext').classList.remove('hide');
  saveQuizProgress();
}

function nextQuestion(){
  quiz.index++;
  if (quiz.index < quiz.questions.length) {
    quiz.selectedChoice = null;
    saveQuizProgress();
    showQuestion();
  } else {
    finishQuiz();
  }
}

function finishQuiz(){
  const pct=Math.round(quiz.score/quiz.questions.length*100),history=getQuizHistory();
  history.unshift({fecha:new Date().toLocaleString('es-MX'),score:quiz.score,total:quiz.questions.length,pct});
  const historySaved=DB.set('historial',history);
  if(historySaved)clearQuizProgress();
  $('#app').innerHTML=`<div class="card"><div class="big">${pct}%</div><p style="text-align:center">${quiz.score} de ${quiz.questions.length} correctas.<br><b>${pct>=70?'¡Buen trabajo! Sigue practicando decisiones seguras.':'Repasa la guía e inténtalo de nuevo.'}</b></p><button class="btn" onclick="startQuiz()">Intentar de nuevo</button><button class="btn alt" onclick="go('educacion')">Repasar educación vial</button><button class="btn alt" onclick="go('historial')">Ver historial</button></div>`;
}

function historial(){
  const h=getQuizHistory();
  $('#app').innerHTML=`<div class="card"><h2>Historial de cuestionarios</h2>${h.length?h.map(x=>`<p><b>${x.pct}%</b> — ${x.score}/${x.total} correctas<br><span class="mut">${esc(x.fecha)}</span></p>`).join(''):'<div class="notice"><p><b>Aún no hay resultados guardados en este dispositivo.</b></p><p>Responde el cuestionario para poner a prueba tus conocimientos. Al terminar, el resultado aparecerá aquí.</p><button class="btn" onclick="go(\'quiz\')">Responder cuestionario</button></div>'}${h.length?'<button class="btn alt" onclick="clearHistory()">Borrar historial</button>':''}</div>`;
}

function clearHistory(){
  if(confirm('¿Borrar el historial guardado en este dispositivo?')){DB.set('historial',[]);historial();}
}

function chatbot(){
  $('#app').innerHTML=`<div class="section-heading"><span class="eyebrow">Orientación educativa</span><h2>Asistente vial</h2><p class="mut">Respuestas automáticas a temas generales; no sustituye a la autoridad ni ofrece asesoría legal.</p></div><div class="card"><div id="chatMessages" class="chat-messages" aria-live="polite"><p class="chat-bot"><b>Asistente:</b> ¡Hola! Pregúntame sobre señales, semáforos, peatones, casco, cinturón, celular, alcohol, prevención o multas.</p></div><form onsubmit="sendChat(event)"><label for="chatInput">Tu pregunta</label><input id="chatInput" maxlength="240" placeholder="Ej. ¿Qué hago con la luz amarilla?" required><button class="btn" type="submit">Enviar pregunta</button></form></div>${lawLinks}`;
}

function sendChat(event){
  event.preventDefault();
  const input=$('#chatInput'),question=input.value.trim();
  if(!question)return;
  const msg=$('#chatMessages');
  msg.insertAdjacentHTML('beforeend',`<p class="chat-user"><b>Tú:</b> ${esc(question)}</p><p class="chat-bot"><b>Asistente:</b> ${esc(chatAnswer(question))}</p>`);
  input.value='';msg.scrollTop=msg.scrollHeight;input.focus();
}

function chatAnswer(question){
  const q=question.toLocaleLowerCase('es-MX');
  if(/multa|infracci|costo|precio|sanci/.test(q))return 'Los montos pueden cambiar y dependen de la disposición vigente. No tengo una tarifa municipal verificada. Confirma la sanción y su fundamento en los portales oficiales del Estado de México y de Villa Victoria; no pagues sin recibo oficial.';
  if(/amarill|ámbar|ambar/.test(q))return 'La luz amarilla advierte el cambio: reduce y detente si puedes hacerlo con seguridad. No aceleres para ganarle al semáforo.';
  if(/roja|rojo|semáfor|semafor|verde/.test(q))return 'Rojo: alto antes de la línea. Amarillo: detente si es seguro. Verde: avanza solo cuando el cruce esté libre y sea seguro.';
  if(/peat[oó]n|banqueta|cruce|rampa/.test(q))return 'Reduce la velocidad, cede el paso en cruces peatonales y no obstruyas banquetas ni rampas.';
  if(/alcohol|cerveza|borrach|tomar/.test(q))return 'No conduzcas después de consumir alcohol. Designa a una persona sobria o elige un traslado seguro.';
  if(/casco|moto|motocic/.test(q))return 'En motocicleta utiliza casco certificado, de tu talla y correctamente abrochado. Mantén atención y distancia.';
  if(/cintur[oó]n|niñ|niño|beb[eé]/.test(q))return 'Usa cinturón en todos los asientos que cuenten con él. Para niñas y niños, utiliza un sistema de retención adecuado a su talla y peso.';
  if(/celular|tel[eé]fono|mensaje|whats/.test(q))return 'No manipules el teléfono al conducir. Estaciónate en un sitio seguro y permitido antes de atenderlo.';
  if(/señal|senal|prevent|restrict|inform/.test(q))return 'Las preventivas advierten riesgos; las restrictivas expresan prohibiciones u obligaciones; las informativas orientan. Obedece siempre la señal instalada.';
  if(/villa victoria|reglamento|bando|art[ií]culo|ley/.test(q))return 'Para el municipio se deben verificar las normas estatales vigentes y las disposiciones municipales oficialmente publicadas. Consulta el portal oficial de Legislación del Estado de México y el Ayuntamiento; no puedo confirmar artículos locales específicos.';
  if(/emergencia|accidente|choque/.test(q))return 'Prioriza la seguridad: aléjate del tránsito si puedes, no te expongas a riesgos y llama al número de emergencias correspondiente.';
  return 'Puedo orientar sobre semáforos, señales, peatones, casco, cinturón, teléfono, alcohol, prevención y multas. Para confirmar una obligación o tarifa local, consulta las fuentes oficiales.';
}

function contacto(){
  $('#app').innerHTML=`<div class="section-heading"><span class="eyebrow">Proyecto educativo</span><h2>Contacto y fuentes</h2><p class="mut">CECyTO Vial promueve la educación y la prevención en Villa Victoria, Estado de México.</p></div><section class="grid"><article class="card"><div class="feature-icon">🏛️</div><h3>Ayuntamiento de Villa Victoria</h3><p>Consulta avisos, directorio y medios de contacto publicados por el gobierno municipal.</p><a class="btn" href="${MUNICIPAL_SITE}" target="_blank" rel="noopener noreferrer">Visitar sitio oficial</a></article><article class="card"><div class="feature-icon">📚</div><h3>Legislación del Estado de México</h3><p>Consulta leyes, reglamentos y publicaciones oficiales vigentes.</p><a class="btn" href="${OFFICIAL_LAW}" target="_blank" rel="noopener noreferrer">Abrir portal de legislación</a></article></section><div class="notice"><p>Esta plataforma es un recurso educativo, no representa un canal oficial de denuncias, pago de multas o atención de emergencias. No publiques datos personales en el asistente.</p></div>`;
}

go('inicio');
const appObserver = new MutationObserver(() => {
  decorateAppWithMascot();
  trackPersistentForms();
});
appObserver.observe($('#app'), {childList:true});
decorateAppWithMascot();
trackPersistentForms();
