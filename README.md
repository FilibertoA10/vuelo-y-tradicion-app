# 🪶 Vuelo y Tradición

Plataforma web de **comercio justo** orientada a la difusión cultural y comercialización directa de artesanías y productos tradicionales de Papantla de Olarte y la región del Totonacapan, Veracruz. Conecta directamente a los talleres locales con compradores sin intermediarios ni comisiones por venta, cerrando cada pedido mediante un comprobante visual y enlace directo a **WhatsApp (`wa.me`)**.

> **Universidad Veracruzana** · Facultad de Ingeniería en Electrónica y Comunicaciones · Región Poza Rica–Tuxpan  
> **Programa Educativo:** Ingeniería en Tecnologías Computacionales · **Experiencia Educativa:** Proyecto Integrador

---

## 🎯 Objetivos principales

* **General:** Desarrollar e implementar una plataforma web de comercio justo para la promoción y comercialización directa de artesanías del Totonacapan mediante un catálogo organizado, perfiles de talleres locales y contacto inmediato por WhatsApp.
* **Específicos:**
  1. Diseñar un catálogo digital responsivo organizado por categorías (*Textiles, Esculturas, Dulces y Pinturas*).
  2. Habilitar el registro de talleres locales, su validación administrativa y la autogestión de piezas con control dinámico de stock (*marcado como agotado* y *reposición de existencias*).
  3. Implementar búsqueda en tiempo real y filtrado dinámico por categoría y taller.
  4. Integrar una cesta de pedidos agrupada por taller con comprobante visual y envío directo a WhatsApp sin comisiones.

---

## ✨ Funcionalidades implementadas

| Módulo / Requisito del MVP | Ubicación / Endpoint |
| :--- | :--- |
| **Catálogo público y directorio de talleres** con comunidad de origen e historia | `frontend/index.html` · `GET /api/artisans` |
| **Búsqueda en tiempo real y filtros** por texto, categoría y taller | `frontend/index.html` · `GET /api/products` |
| **Control de inventario** (marcado como agotado con stock en 0 y reposición inmediata) | `frontend/artesano.html` · `frontend/admin.html` |
| **Registro de talleres** y panel de autogestión para artesanos | `frontend/registro.html` · `frontend/artesano.html` |
| **Panel de administración** con aprobación de talleres y CRUD completo de piezas | `frontend/admin.html` · `/api/products`, `/api/artisans` |
| **Cesta de pedidos y cierre por WhatsApp** con comprobante visual y enlace `wa.me` | `frontend/index.html` · `POST /api/checkout/whatsapp` |
| **Seguridad y autenticación** con contraseñas cifradas (`bcrypt`) y sesiones `JWT` | `POST /api/auth/login` |

---

## 💻 Requisitos de hardware y software

### Hardware mínimo recomendado
* **Procesador:** Dual-Core 2.0 GHz o superior.
* **Memoria RAM:** 4 GB mínimo (8 GB recomendados si se ejecuta con Docker Desktop).
* **Almacenamiento:** 1 GB libre en disco.

### Software y dependencias
* **Opción A (Recomendada):** [Docker Desktop](https://www.docker.com/products/docker-desktop/) y Git.
* **Opción B (Local sin Docker):**
  * **Python 3.10 o superior** (FastAPI, Uvicorn, SQLAlchemy, PyMySQL, Pydantic, PyJWT, bcrypt).
  * **XAMPP** (MySQL / MariaDB y phpMyAdmin).
  * **Navegador web moderno** (Chrome, Edge o Firefox) y Visual Studio Code (opcional con *Live Server*).

---

## ⚙️ Instalación y configuración del entorno

### 1. Clonar el repositorio
```bash
git clone [https://github.com/FilibertoA10/vuelo-y-tradicion-app.git](https://github.com/FilibertoA10/vuelo-y-tradicion-app.git)
cd vuelo-y-tradicion-app
