# CECyTO Vial

Aplicación educativa de cultura y prevención vial para Villa Victoria, Estado de México. Conserva los módulos originales y añade cuentas Supabase, roles, gestión administrativa, multas consultables por placa y estadísticas respaldadas por fuente.

## Funciones

- Inicio, educación vial, señales, semáforos, reglamento, infracciones, prevención, impacto vial, galería, juego de tres retos, cuestionario de diez preguntas, asistente y contacto.
- Registro, inicio de sesión, cierre de sesión y recuperación de contraseña con Supabase Auth.
- Sesión persistente con Supabase Auth; el usuario puede cerrar y volver a abrir el navegador sin perder el acceso.
- Rol `user` por defecto y rol `admin` asignado desde SQL, nunca desde el formulario público.
- Panel de administración: perfiles/roles, reglamento, infracciones, preguntas, cuestionarios, resultados, multas, fuentes y estadísticas.
- Administración de multas: crear, actualizar y borrar folios asociados a una cuenta.
- Consulta de multas por placa: solo muestra las multas que pertenecen a la cuenta autenticada.
- Estadísticas con Chart.js. Si no existen registros con fuente verificable, muestra un estado vacío; no inventa cifras.
- Los borradores de formularios y el progreso del cuestionario y el juego se guardan automáticamente en el navegador; las contraseñas no se almacenan como borradores.
- Los registros enviados se guardan en Supabase y los intentos del cuestionario se vinculan a la cuenta al iniciar sesión.
- Los borradores locales permanecen en el mismo navegador y dispositivo; los registros enviados a Supabase están disponibles al volver a iniciar sesión.

## Estructura

```text
index.html
styles.css
app.js
platform.js
supabase-config.js
supabase-config.example.js
supabase-schema.sql
supabase-fines-migration.sql
README.md
DOCUMENTACION_TECNICA.md
elementos del proyecto/
backups/
```

- `index.html`: entrada, Bootstrap, Supabase JS y Chart.js.
- `styles.css`: identidad visual y diseño adaptable.
- `app.js`: contenido y actividades originales.
- `platform.js`: autenticación, permisos, paneles y acceso a Supabase.
- `supabase-config.js`: URL y clave pública local; excluido de Git.
- `supabase-schema.sql`: estructura completa y políticas RLS.
- `supabase-fines-migration.sql`: agrega multas a una instalación que ya tiene `profiles` e `infractions`.
- `elementos del proyecto/Manual_de_usuario_CECyTO_Vial RENOVADO.docx`: manual de uso original con un anexo actualizado de cuentas, roles, multas y estadísticas.
- `elementos del proyecto/manual_tecnicoCECYTO_ VIAL nueva.docx`: documento técnico original con un anexo de arquitectura, RLS, esquema y despliegue actualizados.
- `backups/2026-12-02-docs-before-refresh/`: copias de los documentos antes de añadir los anexos.

## Ejecución local

Usa `ABRIR_CECYTO.bat` o ejecuta desde PowerShell:

```powershell
cd C:\PROYECTO_CECYTO_VIAL
python -m http.server 5500 --bind 127.0.0.1
```

Abre `http://127.0.0.1:5500/index.html`. No abras `index.html` con doble clic: la autenticación y sus redirecciones requieren un origen HTTP.

## Supabase

1. Crea un proyecto Supabase y activa **Authentication → Providers → Email**.
2. Si es una instalación nueva, ejecuta `supabase-schema.sql` en SQL Editor.
3. Si las tablas base ya existen, ejecuta `supabase-fines-migration.sql` para añadir `traffic_fines`.
4. Copia `supabase-config.example.js` a `supabase-config.js`.
5. Configura únicamente Project URL y publishable/anon key:

   ```javascript
   window.CECYTO_SUPABASE = {
     url: 'https://TU-PROYECTO.supabase.co',
     anonKey: 'TU_CLAVE_PUBLICA'
   };
   ```

6. Configura Site URL y Redirect URLs en **Authentication → URL Configuration** para el origen local y el de producción.

Nunca pongas `service_role` ni una clave secreta en el cliente. `.gitignore` excluye `supabase-config.js`.

### Primer administrador

Primero registra una cuenta normal desde **Mi cuenta**. En SQL Editor, localiza su UUID y promueve ese perfil:

```sql
select id, email from auth.users;

update public.profiles
set role = 'admin'
where id = 'UUID_COMPLETO_DE_LA_CUENTA';
```

Vuelve a iniciar sesión. Las cuentas nuevas tienen rol `user`; la persona usuaria no puede cambiar su propio rol desde la aplicación.

## Flujo de multas

1. El administrador registra una infracción activa en **Administración → Infracciones**.
2. En **Administración → Gestionar multas**, selecciona el perfil y la infracción e ingresa folio, placa, importe, fechas y fundamento o referencia de acta.
3. Puede actualizar o borrar el registro. Las operaciones requieren rol administrativo y RLS.
4. La persona dueña de la cuenta abre **Consultar mi multa** e introduce la placa asociada.
5. La política RLS limita la consulta a `user_id = auth.uid()`. No se muestran multas de otras cuentas ni datos personales de terceros.

El sistema registra información; no cobra multas ni reemplaza trámites oficiales. Registra importes y fundamentos únicamente con autorización y documentación válida.

## Estadísticas y contenido normativo

Las tablas `statistics_sources` y `statistics_records` guardan fuente, enlace, periodo, municipio, métrica, valor y unidad. Para mostrar gráficas, carga datos agregados y verificables desde una fuente oficial. No registres datos personales ni presentes multas escolares del sistema como estadísticas municipales.

Los artículos de reglamento e infracciones se administran desde el panel. No se incluyen artículos, sanciones o cantidades no verificados; agrega fuente y fundamento antes de publicarlos como información oficial.

## Despliegue en GitHub Pages

1. Crea un repositorio y sube los archivos sin incluir secretos.
2. Activa Pages para la rama y carpeta raíz elegidas.
3. Agrega el dominio de Pages en Site URL y Redirect URLs de Supabase.
4. Revisa que la configuración pública se aplique en el entorno de despliegue. La publishable/anon key puede ser visible, pero RLS debe permanecer habilitado.

No se declara desplegado un repositorio remoto en este proyecto local.

## Verificación realizada y requisitos externos

- `node --check app.js` y `node --check platform.js`.
- Pruebas de interfaz en navegador para navegación, formulario de cuenta, módulos de multas, operaciones CRUD simuladas y consulta por placa.
- La validación real de operaciones autenticadas necesita cuentas de prueba y datos cargados en el proyecto Supabase.
- Mantén copias de seguridad de documentos y código antes de cambios importantes.
