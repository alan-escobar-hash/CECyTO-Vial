# Documentación técnica de CECyTO Vial

## 1. Arquitectura

Aplicación web estática servida por HTTP. `app.js` conserva el contenido y las actividades originales; `platform.js` coordina autenticación, autorización, vistas y consultas a Supabase.

```text
index.html
  ├── Bootstrap 5 (CDN)
  ├── Supabase JS v2 (CDN)
  ├── Chart.js (CDN)
  ├── supabase-config.js
  ├── app.js
  ├── platform.js
  └── styles.css
```

El proyecto debe ejecutarse desde un servidor HTTP. `ABRIR_CECYTO.bat` arranca el servidor local y abre el sitio. Abrir el HTML con `file://` no es el método recomendado para Supabase Auth.

## 2. Módulos funcionales

### Contenido educativo

Inicio, educación por tipo de usuario vial, señales, semáforos, orientación normativa, infracciones, prevención, impacto de los accidentes, galería, asistente y contacto.

### Acceso y cuentas

- Registro con nombre, correo y contraseña.
- Inicio/cierre de sesión.
- Recuperación de contraseña por correo.
- Perfil en `profiles`, vinculado al identificador de `auth.users`.
- La sesión usa `persistSession: true` y Supabase Auth la conserva en el navegador; permite volver a entrar después de cerrar o recargar el sitio.
- Nuevas cuentas reciben `user`. El primer administrador se asigna desde SQL Editor.

### Panel administrativo

Acceso exclusivo a `profiles.role = 'admin'`. El panel incluye indicadores y administración de perfiles/roles, artículos del reglamento, infracciones, evaluaciones, preguntas, resultados, multas, fuentes estadísticas y registros estadísticos.

### Multas

- El administrador registra el folio, el usuario dueño, placa normalizada, infracción, importe, estado, fechas y referencia legal/acta.
- Puede actualizar y borrar registros.
- La persona usuaria consulta por placa en `Consultar mi multa`.
- La consulta filtra simultáneamente por placa y `user_id` de la sesión.
- El sistema no procesa pagos y no permite que una cuenta consulte multas asociadas a otro perfil.

### Cuestionarios e historial

El cuestionario existente conserva diez preguntas y retroalimentación. Su progreso incompleto y el progreso del juego se guardan automáticamente en `localStorage` del navegador. Los borradores de formularios también se guardan allí y se separan por cuenta cuando hay una sesión; las contraseñas se excluyen. Los resultados sin sesión se guardan en el historial local y se migran a `quiz_attempts` al iniciar sesión. Los resultados autenticados se guardan en Supabase. Los registros enviados desde los formularios administrativos y las multas permanecen en sus tablas de Supabase; navegar entre módulos no los elimina. Los borradores locales permanecen en el mismo navegador y dispositivo.

### Estadísticas

El módulo consulta `statistics_records`, presenta tarjetas y gráfica con Chart.js y enlaza cada dato a su fuente. Sin registros, muestra un estado vacío. No hay estadísticas municipales precargadas ni inventadas.

## 3. Modelo de datos Supabase

El esquema está en `supabase-schema.sql`. La migración incremental `supabase-fines-migration.sql` agrega la tabla de multas cuando `profiles`, `infractions` y `is_admin()` ya existen.

| Tabla | Propósito y relaciones |
|---|---|
| `profiles` | PK `id` referencia `auth.users.id`; nombre y rol `user/admin`. |
| `regulation_articles` | Artículos, categoría, texto y fuente; autor referencia `profiles`. |
| `infractions` | Catálogo de infracciones, gravedad, prevención, importe documentado y fuente. |
| `traffic_fines` | Folio único; FKs a perfil, infracción y administrador que registra; placa, importe, estado, fechas y fundamento. |
| `assessments` | Evaluaciones/cuestionarios. |
| `questions` | Preguntas relacionadas con una evaluación; opciones JSON y respuesta correcta. |
| `quiz_attempts` | Resultado, porcentaje, fecha y FK al perfil. |
| `statistics_sources` | Fuentes de datos verificables. |
| `statistics_records` | Métricas agregadas y FK opcional a una fuente, periodo, municipio y URL. |

Relaciones:

```text
auth.users 1—1 profiles
profiles 1—N regulation_articles
profiles 1—N infractions
profiles 1—N traffic_fines (persona sancionada)
profiles 1—N traffic_fines (administrador emisor)
infractions 1—N traffic_fines
profiles 1—N quiz_attempts
assessments 1—N questions
statistics_sources 1—N statistics_records
```

La placa se guarda normalizada en mayúsculas y sin separadores. `fine_number` es único. Estado permitido: `issued`, `paid`, `contested`, `cancelled`; la interfaz lo traduce al español.

## 4. Seguridad y RLS

- RLS está habilitado en las tablas del esquema.
- `is_admin()` determina el rol desde `profiles`; no confía en un rol recibido desde el cliente.
- `handle_new_user()` crea un perfil `user` al registrarse.
- El usuario solo consulta su perfil, resultados y multas propias. No puede promover su rol.
- Administradores gestionan perfiles, contenido, estadísticas y multas.
- La lectura pública de contenido está restringida a registros activos; las estadísticas públicas son agregadas.
- Se utiliza exclusivamente publishable/anon key en el navegador. Nunca usar `service_role`.
- La consulta por placa aplica RLS y además filtra por `auth.uid()`.

Asignación inicial del administrador en SQL Editor:

```sql
select id, email from auth.users;

update public.profiles
set role = 'admin'
where id = 'UUID_COMPLETO';
```

## 5. Configuración de Supabase

1. Crear el proyecto Supabase y activar el proveedor Email.
2. Instalar el esquema completo con `supabase-schema.sql`.
3. Si ya existe el esquema base, ejecutar `supabase-fines-migration.sql`.
4. Copiar `supabase-config.example.js` como `supabase-config.js`.
5. Configurar `url` y `anonKey` con Project URL y publishable/anon key.
6. En Authentication → URL Configuration, configurar Site URL y Redirect URLs local y de producción.
7. El archivo real de configuración se excluye con `.gitignore`.

## 6. Gestión de multas paso a paso

1. Crear cuentas de usuario y registrar una infracción activa desde Administración → Infracciones.
2. En Administración → Gestionar multas, seleccionar perfil e infracción.
3. Registrar folio, placa, importe, fecha, referencia legal/acta y URL de respaldo si existe.
4. Guardar; usar Actualizar para modificar o Borrar tras confirmación.
5. El usuario inicia sesión y abre Consultar mi multa.
6. Introduce su placa. Solo aparecerán registros con la misma placa y el `user_id` autenticado.

El importe y el fundamento deben proceder de documentación autorizada. El sistema es un registro de proyecto, no una plataforma oficial de cobro.

## 7. Registrar estadísticas verificables

1. En Administración → Fuentes estadísticas, registrar nombre, URL y descripción de la fuente.
2. En Administración → Estadísticas, registrar categoría, métrica, valor, unidad, periodo, municipio, nombre y URL de fuente.
3. No cargar información personal ni valores estimados como oficiales.
4. El módulo presenta estado vacío mientras no existan datos.

## 8. Ejecución y despliegue

Local:

```powershell
python -m http.server 5500 --bind 127.0.0.1
```

Abrir `http://127.0.0.1:5500/index.html` o ejecutar `ABRIR_CECYTO.bat`.

En un hosting estático o GitHub Pages:

1. Publicar los archivos del proyecto, conservando nombres y `elementos del proyecto`.
2. Excluir secretos y `supabase-config.js` si la política del repositorio lo requiere; introducir la configuración pública para el sitio.
3. Añadir la URL de producción a la configuración de redirección de Supabase.
4. Verificar RLS, roles y las rutas de Auth en el dominio publicado.

## 9. Documentos y respaldo

- `README.md`: instalación y uso rápido.
- `DOCUMENTACION_TECNICA.md`: arquitectura, esquema, seguridad y despliegue.
- `elementos del proyecto/Manual_de_usuario_CECyTO_Vial RENOVADO.docx`: instrucciones de uso.
- `elementos del proyecto/manual_tecnicoCECYTO_ VIAL nueva.docx`: código original y apéndice técnico actualizado.
- `backups/2026-12-02-original`: archivos fuente originales.
- `backups/2026-12-02-docs-before-refresh`: copia de los documentos antes de este apéndice.

## 10. Validación

Comprobaciones realizadas: `node --check app.js`, `node --check platform.js`, navegación del sitio, formularios, panel de multas y simulaciones locales de alta/actualización/borrado y búsqueda por placa.

Las pruebas con base real de usuarios requieren cuentas Supabase de prueba. La inserción y consulta real también dependen de que el esquema y RLS se hayan instalado en el proyecto.
