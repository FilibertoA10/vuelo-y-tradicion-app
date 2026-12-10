# Documentación Técnica — Vuelo y Tradición

## 1. Modelo de Base de Datos (`database/init.sql`)
* **`users`:** Almacena credenciales de acceso (`id`, `email`, `password_hash`, `role`, `created_at`).
* **`artisans`:** Registra los talleres artesanales (`id`, `name`, `workshop_name`, `community`, `whatsapp`, `bio`, `status`, `user_id`).
* **`products`:** Almacena las piezas publicadas (`id`, `artisan_id`, `name`, `category`, `price`, `stock`, `description`, `image_url`, `is_active`).

## 2. Control de Inventario (Agotado y Reposición)
* Cuando `stock == 0`, el catálogo público muestra automáticamente la etiqueta **«Agotado»** y deshabilita el botón de añadir al pedido sin eliminar la ficha cultural de la obra.
* Al actualizar `stock > 0` desde el panel del artesano o administrador, la pieza vuelve a habilitarse de inmediato respetando el límite máximo disponible.

## 3. Seguridad y Variables de Entorno
* Las credenciales sensibles (`DATABASE_URL`, `SECRET_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) se configuran en `.env` (excluido del control de versiones mediante `.gitignore`).
* El archivo `.env.example` documenta las variables requeridas para desplegar el proyecto en cualquier entorno local o contenedor Docker.
