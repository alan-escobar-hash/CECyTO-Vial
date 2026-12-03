# Documentación técnica CECyTO Vial

## Arquitectura

El navegador carga una aplicación estática:

```text
index.html
  ├── Bootstrap 5
  ├── Supabase JS
  ├── Chart.js
  ├── supabase-config.js
  ├── app.js
  └── platform.js
```

`app.js` conserva los módulos originales. `platform.js` añade navegación extendida, autenticación, panel administrativo y consultas Supabase. Si no existe configuración, la interfaz educativa continúa disponible.

## Esquema de datos

El esquema incluye:

- `profiles`: usuario y rol.
- `regulation_articles`: artículos y reglamentos.
- `infractions`: infracciones y sanciones documentadas.
- `traffic_fines`: folios emitidos asociados a una cuenta y a una placa.
- `assessments`: cuestionarios.
- `questions`: banco de preguntas.
- `quiz_attempts`: resultados por usuario.
- `statistics_sources`: fuentes oficiales.
- `statistics_records`: indicadores históricos.

Relaciones principales:

- `auth.users.id -> profiles.id`
- `profiles.id -> regulation_articles.created_by`
- `profiles.id -> infractions.created_by`
- `profiles.id -> traffic_fines.user_id`
- `profiles.id -> traffic_fines.created_by`
- `infractions.id -> traffic_fines.infraction_id`
- `assessments.id -> questions.assessment_id`
- `profiles.id -> quiz_attempts.user_id`
- `statistics_sources.id -> statistics_records.source_id`

## Seguridad

- Supabase Authentication administra sesiones y contraseñas.
- El rol se conserva en `profiles`.
- Las políticas RLS impiden cambios no administrativos.
- Un usuario no puede crear su propio rol administrador mediante formularios.
- Solo administradores gestionan contenido y estadísticas.
- Los usuarios solo leen y eliminan sus propios resultados.
- Los usuarios solo consultan multas con su propio `user_id`, además de coincidir la placa buscada.
- Solo administradores pueden crear, actualizar o borrar multas.
- Las tablas públicas permiten únicamente lectura a visitantes.
- El cliente web usa publishable/anon key, nunca service_role.

## Contraseña olvidada

`resetPasswordForEmail` solicita recuperación. El usuario debe abrir el enlace recibido y configurar una URL permitida en Authentication > URL Configuration.

## CRUD administrativo

El panel administra:

- Perfiles y roles.
- Artículos del reglamento.
- Infracciones.
- Evaluaciones.
- Preguntas.
- Resultados.
- Estadísticas.
- Fuentes estadísticas.

## Pruebas recomendadas

1. Sitio sin configuración: navegación y juego.
2. Registro y confirmación de correo.
3. Inicio y cierre de sesión.
4. Recuperación de contraseña.
5. Acceso denegado a `admin` como usuario normal.
6. Promoción segura del primer administrador.
7. CRUD por administrador.
8. Resultado guardado por usuario.
9. Estado vacío de estadísticas.
10. Responsive en móvil y escritorio.
