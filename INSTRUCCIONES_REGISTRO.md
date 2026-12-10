# Registro de talleres: qué se agregó y cómo usarlo

Los artesanos se registran solos en `registro.html`. Su taller **no aparece público hasta que el administrador lo aprueba** en `admin.html` → pestaña Talleres.

## Archivos nuevos
| Archivo | Para qué sirve |
|---|---|
| `frontend/registro.html` | Formulario (amarillo y blanco, voladores y vainilla) |
| `frontend/css/registro.css` | Diseño del formulario |
| `frontend/js/registro.js` | Validación y envío a la API |
| `backend/tests/test_register.py` | 7 pruebas del registro y la aprobación |
| `database/migracion_registro.sql` | Solo para bases de datos que ya existen |

## Archivos modificados
| Archivo | Cambio |
|---|---|
| `backend/app/routers/auth.py` | Nuevo `POST /api/auth/register` |
| `backend/app/schemas.py` | `RegisterRequest`, `RegisterOut`; `is_approved` en artesanos |
| `backend/app/models.py` | Columna `is_approved` en `Artisan` |
| `backend/app/routers/artisans.py` | El directorio público solo muestra talleres aprobados; `GET /api/artisans/admin/all` para el admin; al eliminar un taller también se borra su cuenta |
| `database/init.sql` | Columna `is_approved` en `artisans` |
| `frontend/admin.html`, `frontend/js/admin.js` | Columna Estado y botón **Aprobar** |
| `frontend/styles.css` | Se **agregó** al final una sección con el diseño del panel de administrador (no se cambió nada de lo que ya tenías) |
| `frontend/index.html` | Enlace "Registra tu taller" en el menú |

## Cómo aplicarlo
1. Reemplaza tu proyecto con esta carpeta (o copia solo los archivos de las tablas de arriba). **No incluye tu `.env` ni `backend/venv`**: conserva los tuyos.
2. Base de datos:
   - **Base nueva:** no hagas nada extra; `init.sql` ya trae la columna.
   - **Base que ya tenía datos** (aunque uses Docker, `init.sql` solo corre la primera vez):
     - XAMPP: `mysql -u root -p vuelo_y_tradicion < database/migracion_registro.sql`
     - Docker: `docker compose exec -T db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" vuelo_y_tradicion' < database/migracion_registro.sql`
   - Los talleres que ya tenías quedan aprobados.
3. Reinicia la API: `docker compose up --build` (o `uvicorn app.main:app --reload` desde `backend/`).
4. Abre `http://localhost:3000/registro.html` (con Docker) o abre `frontend/registro.html` con tu servidor local.

## Probarlo
- Desde `backend/`: `pytest` (tus 14 pruebas + las 7 nuevas).
- A mano: regístrate → entra a `admin.html` → Talleres → **Aprobar** → el taller sale en `GET /api/artisans`.

## Cosas a tener en cuenta
- La API de registro no limita cuántas veces se puede llamar, para publicarlo en internet conviene agregar un límite por IP (por ejemplo con `slowapi`) o un captcha.
- El artesano registrado ya tiene correo y contraseña, pero tu proyecto todavía no tiene un panel para que ellos mismos suban piezas: eso lo sigue haciendo el administrador.
- Los compradores no necesitan cuenta (el carrito termina en WhatsApp), por eso el formulario es solo para talleres.
