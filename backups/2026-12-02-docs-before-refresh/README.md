# CECyTO Vial

Aplicación web educativa de seguridad vial para Villa Victoria, Estado de México.

## Tecnologías

- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- Supabase Authentication y PostgreSQL
- Chart.js

## Ejecutar localmente

Desde PowerShell:

```powershell
cd C:\PROYECTO_CECYTO_VIAL
python -m http.server 5500
```

Abrir `http://127.0.0.1:5500`.

## Configurar Supabase

1. Crear un proyecto en Supabase.
2. Ejecutar `supabase-schema.sql` en SQL Editor.
   Si ya instalaste el esquema anterior, ejecuta en su lugar `supabase-fines-migration.sql` para agregar multas.
3. Activar Email en Authentication > Providers.
4. Copiar `supabase-config.example.js` como `supabase-config.js`.
5. Agregar únicamente Project URL y publishable/anon key.
6. Nunca publicar la service_role key.

Ejemplo:

```javascript
window.CECYTO_SUPABASE = {
  url: 'https://TU-PROYECTO.supabase.co',
  anonKey: 'TU_CLAVE_PUBLICA'
};
```

Sin credenciales, el proyecto conserva los módulos locales y muestra estados vacíos sin inventar estadísticas.

Por diseño, la sesión no se guarda entre recargas o aperturas del sitio: cada vez que se abre la página se solicita iniciar sesión de nuevo.

## Gestión y consulta de multas

- El administrador abre **Administración > Gestionar multas** para crear, actualizar o borrar registros.
- Para emitir una multa debe existir una infracción activa y el perfil del usuario en Supabase.
- Registra folio, placa, importe, fechas, estado, fundamento o acta y, cuando exista, URL oficial.
- El usuario autenticado abre **Consultar mi multa** e ingresa la placa. Por RLS, solo ve multas asociadas a su propio `user_id`; el sitio no permite consultar las de otras cuentas.
- Si Supabase ya tiene el esquema anterior, ejecuta `supabase-fines-migration.sql` antes de usar este módulo.
- El módulo registra información; no procesa pagos ni sustituye los procedimientos oficiales.

## Crear el primer administrador

No existe un registro público de administrador. Después de crear una cuenta desde el sitio:

1. Copiar el UUID de Authentication > Users.
2. Ejecutar:

```sql
update public.profiles
set role = 'admin'
where id = 'UUID_DEL_USUARIO';
```

## Estructura

- `index.html`: documento principal y dependencias.
- `styles.css`: identidad visual y adaptabilidad.
- `app.js`: contenido educativo, juego y cuestionario originales.
- `platform.js`: autenticación, panel administrativo y módulos Supabase.
- `supabase-config.js`: configuración pública local.
- `supabase-config.example.js`: plantilla sin credenciales.
- `supabase-schema.sql`: tablas, relaciones y políticas RLS.
- `supabase-fines-migration.sql`: migración para la gestión de multas.
- `backups/2026-12-02-original`: copia original antes de la actualización.

## Despliegue

Puede desplegarse como sitio estático en GitHub Pages o cualquier servidor HTTP.

Si se usa confirmación de correo, agrega el dominio de producción a:

- Authentication > URL Configuration > Site URL.
- Authentication > URL Configuration > Redirect URLs.

## Datos oficiales

No se incluyen artículos verificados, montos municipales ni estadísticas inventadas. Los registros vacíos deben completarse desde datos oficiales y sus URL de origen.
