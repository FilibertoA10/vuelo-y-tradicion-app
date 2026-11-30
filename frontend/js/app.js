// js/app.js
document.addEventListener('DOMContentLoaded', () => {
    const API_ORIGIN = window.APP_CONFIG?.API_ORIGIN || 'http://localhost:8000';
    const configWhatsApp = window.APP_CONFIG?.CONTACT_WHATSAPP;
    const numeroGeneralWhatsApp =
        configWhatsApp && /^\d+$/.test(configWhatsApp)
            ? configWhatsApp
            : '5217841234567';

    // Estado
    let carrito = [];
    let todosLosProductos = [];

    // Elementos del DOM
    const gridProductos = document.querySelector('.grid-productos');
    const botonesFiltro = document.querySelectorAll('.filtro-btn');
    const badgeCarrito = document.querySelector('.cart-badge');
    const botonCarrito = document.getElementById('cart-btn');
    const cartModal = document.getElementById('cart-modal');
    const closeCartBtn = document.getElementById('close-cart-btn');
    const cartItemsContainer = document.getElementById('cart-items-container');
    const cartTotalEl = document.getElementById('cart-total');
    const cartActionsEl = document.getElementById('cart-actions');
    const buyerNameInput = document.getElementById('buyer-name');

    // 1. Cargar productos desde FastAPI
    async function cargarProductos() {
        if (!gridProductos) return;

        try {
            const respuesta = await fetch(`${API_ORIGIN}/api/products`);
            if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

            const datos = await respuesta.json();
            todosLosProductos = datos.filter(p => p.is_active !== false);
            renderizarProductos(todosLosProductos);
        } catch (error) {
            console.error('Error al cargar productos:', error);
            gridProductos.innerHTML = `
                <p style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
                    No se pudieron cargar las piezas en este momento. Verifica que el servidor esté encendido.
                </p>`;
        }
    }

   // 2. Dibujar tarjetas
    function renderizarProductos(lista) {
        if (!lista.length) {
            gridProductos.innerHTML = `
                <p style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
                    No hay piezas disponibles en esta categoría por ahora.
                </p>`;
            return;
        }

        gridProductos.innerHTML = lista.map(producto => {
            const imagenSrc = producto.image_url
                ? (producto.image_url.startsWith('http') ? producto.image_url : `${API_ORIGIN}${producto.image_url}`)
                : 'https://via.placeholder.com/600x400?text=Sin+imagen';

            const comunidad = producto.artisan?.community || 'Papantla';
            const autor = producto.artisan?.workshop_name || producto.artisan?.full_name || 'Artesano local';
            const precioFormateado = Number(producto.price || 0).toFixed(2);
            const stock = Number(producto.stock ?? 0);
            const agotado = stock <= 0;
            const enCarrito = carrito.find(item => item.id === producto.id);

            const badgeAgotado = agotado
                ? `<span style="position:absolute;top:12px;right:12px;background:#dc2626;color:#fff;font-size:.75rem;font-weight:800;padding:.3rem .7rem;border-radius:999px;letter-spacing:.5px;box-shadow:0 2px 6px rgba(0,0,0,.3);z-index:2;">AGOTADO</span>`
                : '';

            let textoBoton = 'Agregar al pedido';
            let estiloBoton = '';
            if (agotado) {
                textoBoton = 'Agotado';
                estiloBoton = 'background:#9ca3af;cursor:not-allowed;opacity:.85;';
            } else if (enCarrito) {
                textoBoton = `✓ En tu pedido (${enCarrito.cantidad})`;
                estiloBoton = 'background:#1f7a3e;color:#fff;';
            }

            return `
                <article class="producto-card">
                    <div class="producto-img-container" style="position:relative;">
                        <span class="comunidad-tag">${comunidad}</span>
                        ${badgeAgotado}
                        <img src="${imagenSrc}" alt="${producto.title}" class="producto-img" style="${agotado ? 'filter:grayscale(65%);opacity:.85;' : ''}">
                    </div>
                    <div class="producto-info">
                        <span class="producto-autor">Por ${autor}</span>
                        <h3>${producto.title}</h3>
                        <p class="producto-desc">${producto.description || ''}</p>
                        <p style="font-size:.82rem;font-weight:600;margin:.25rem 0 .6rem;color:${agotado ? '#dc2626' : '#5c4f42'};">
                            ${agotado ? 'Sin piezas disponibles' : `Disponibles: ${stock}`}
                        </p>
                        <div class="producto-footer">
                            <span class="precio">$${precioFormateado} MXN</span>
                            <button class="add-to-cart-btn" data-id="${producto.id}" ${agotado ? 'disabled' : ''} style="${estiloBoton}" aria-label="Agregar ${producto.title} al pedido">
                                ${textoBoton}
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    }

    // 3. Filtros por categoría (insensible a mayúsculas y acentos)
    const normalizar = (txt) =>
        (txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

    botonesFiltro.forEach(btn => {
        btn.addEventListener('click', () => {
            botonesFiltro.forEach(b => b.classList.remove('activo'));
            btn.classList.add('activo');

            const filtro = normalizar(btn.dataset.category ?? btn.innerText);
            if (!filtro || filtro === 'todos' || filtro === 'todas') {
                renderizarProductos(todosLosProductos);
                return;
            }

            const filtrados = todosLosProductos.filter(p => {
                const cat = normalizar(p.category);
                return cat === filtro || cat.includes(filtro) || filtro.includes(cat);
            });
            renderizarProductos(filtrados);
        });
    });
// 3.5 Buscador de piezas en tiempo real
    const inputBusqueda = document.querySelector('#search-input, .search-input, input[type="search"], input[placeholder*="buscas" i]');
    const botonBusqueda = inputBusqueda?.parentElement?.querySelector('button') || document.querySelector('#search-btn, .search-btn');

    function ejecutarBusqueda(hacerScroll = false) {
        if (!inputBusqueda) return;
        const termino = normalizar(inputBusqueda.value);

        if (!termino) {
            renderizarProductos(todosLosProductos);
            return;
        }

        // Quita el filtro de categoría activo para buscar en toda la tienda
        botonesFiltro.forEach(b => b.classList.remove('activo'));

        const resultados = todosLosProductos.filter(p => {
            const titulo = normalizar(p.title);
            const desc = normalizar(p.description);
            const cat = normalizar(p.category);
            const taller = normalizar(p.artisan?.workshop_name || p.artisan?.full_name);
            const comunidad = normalizar(p.artisan?.community);
            return (
                titulo.includes(termino) ||
                desc.includes(termino) ||
                cat.includes(termino) ||
                taller.includes(termino) ||
                comunidad.includes(termino)
            );
        });

        renderizarProductos(resultados);

        if (hacerScroll && gridProductos) {
            gridProductos.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    if (inputBusqueda) {
        inputBusqueda.addEventListener('input', () => ejecutarBusqueda(false));
        inputBusqueda.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                ejecutarBusqueda(true);
            }
        });
    }

    if (botonBusqueda) {
        botonBusqueda.addEventListener('click', (e) => {
            e.preventDefault();
            ejecutarBusqueda(true);
        });
    }
   // 4. Agregar piezas al carrito (respetando el stock)
    if (gridProductos) {
        gridProductos.addEventListener('click', (e) => {
            const boton = e.target.closest('.add-to-cart-btn');
            if (!boton || boton.disabled) return;

            const id = Number(boton.dataset.id);
            const producto = todosLosProductos.find(p => p.id === id);
            if (!producto) return;

            const stockDisponible = Number(producto.stock ?? 0);
            if (stockDisponible <= 0) return;

            const existente = carrito.find(item => item.id === id);
            if (existente) {
                if (existente.cantidad >= stockDisponible) {
                    alert(`Solo hay ${stockDisponible} pieza(s) disponible(s) de "${producto.title}".`);
                    return;
                }
                existente.cantidad += 1;
            } else {
                const imagenSrc = producto.image_url
                    ? (producto.image_url.startsWith('http') ? producto.image_url : `${API_ORIGIN}${producto.image_url}`)
                    : 'https://via.placeholder.com/80?text=Pieza';
                const autor = producto.artisan?.workshop_name || producto.artisan?.full_name || 'Artesano local';
                const whatsapp = (producto.artisan?.phone_whatsapp || numeroGeneralWhatsApp).replace(/\D/g, '');

                carrito.push({
                    id: producto.id,
                    titulo: producto.title,
                    precio: Number(producto.price || 0),
                    stock: stockDisponible,
                    imagen: imagenSrc,
                    autor,
                    whatsapp,
                    cantidad: 1
                });
            }

            actualizarBadge();
            animarBotonCarrito();
        });
    }

    function sincronizarBotonesTarjetas() {
        document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            if (btn.disabled) return;
            const id = Number(btn.dataset.id);
            const enCarrito = carrito.find(item => item.id === id);
            if (enCarrito) {
                btn.innerText = `✓ En tu pedido (${enCarrito.cantidad})`;
                btn.style.background = '#1f7a3e';
                btn.style.color = '#fff';
            } else {
                btn.innerText = 'Agregar al pedido';
                btn.style.background = '';
                btn.style.color = '';
            }
        });
    }

    function actualizarBadge() {
        if (badgeCarrito) {
            const totalPiezas = carrito.reduce((acc, item) => acc + item.cantidad, 0);
            badgeCarrito.innerText = totalPiezas;
        }
        sincronizarBotonesTarjetas();
    }

    function animarBotonCarrito() {
        if (!botonCarrito) return;
        botonCarrito.style.transform = 'scale(1.12)';
        setTimeout(() => { botonCarrito.style.transform = 'scale(1)'; }, 150);
    }
    // 5. Dibujar el modal del carrito y botones de reporte
    function renderizarCarrito() {
        if (!cartItemsContainer) return;

        if (carrito.length === 0) {
            cartItemsContainer.innerHTML = `
                <p style="text-align:center;color:#7a6f64;padding:2rem 0;">
                    Tu pedido está vacío. Agrega piezas de la galería para ver el total.
                </p>`;
            cartTotalEl.innerText = '$0.00 MXN';
            cartActionsEl.innerHTML = '';
            return;
        }

        cartItemsContainer.innerHTML = carrito.map(item => `
            <div style="display:flex;gap:.75rem;align-items:center;padding:.7rem 0;border-bottom:1px solid #eee6dc;">
                <img src="${item.imagen}" alt="${item.titulo}" style="width:56px;height:56px;object-fit:cover;border-radius:8px;flex-shrink:0;">
                <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;color:#2b2118;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.titulo}</div>
                    <div style="font-size:.82rem;color:#7a6f64;">Taller: ${item.autor}</div>
                    <div style="font-size:.9rem;font-weight:600;color:#b85d19;">$${item.precio.toFixed(2)} c/u</div>
                </div>
                <div style="display:flex;align-items:center;gap:.35rem;">
                    <button class="qty-btn" data-id="${item.id}" data-delta="-1" style="width:28px;height:28px;border:1px solid #d4ccc2;background:#fff;border-radius:6px;cursor:pointer;font-weight:700;">-</button>
                    <span style="min-width:22px;text-align:center;font-weight:600;">${item.cantidad}</span>
                    <button class="qty-btn" data-id="${item.id}" data-delta="1" style="width:28px;height:28px;border:1px solid #d4ccc2;background:#fff;border-radius:6px;cursor:pointer;font-weight:700;">+</button>
                    <button class="remove-item-btn" data-id="${item.id}" title="Quitar" style="margin-left:.25rem;background:none;border:none;color:#b91c1c;cursor:pointer;font-size:1.1rem;">🗑️</button>
                </div>
            </div>
        `).join('');

        const totalGeneral = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
        cartTotalEl.innerText = `$${totalGeneral.toFixed(2)} MXN`;

        // Agrupar por artesano (WhatsApp) para enviar reporte directo a cada taller
        const grupos = {};
        carrito.forEach(item => {
            const key = item.whatsapp;
            if (!grupos[key]) {
                grupos[key] = { autor: item.autor, whatsapp: item.whatsapp, items: [] };
            }
            grupos[key].items.push(item);
        });

        const listaGrupos = Object.values(grupos);
        cartActionsEl.innerHTML = listaGrupos.map(grupo => {
            const subtotalGrupo = grupo.items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
            const etiqueta = listaGrupos.length === 1
                ? `Enviar reporte de pedido a ${grupo.autor} (WhatsApp)`
                : `Enviar reporte a ${grupo.autor} ($${subtotalGrupo.toFixed(2)})`;
            return `
                <button class="send-report-btn" data-whatsapp="${grupo.whatsapp}" style="width:100%;padding:.75rem 1rem;background:#1f7a3e;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;font-size:.95rem;">
                    📲 ${etiqueta}
                </button>`;
        }).join('') + `
            <button id="clear-cart-btn" style="width:100%;padding:.5rem;background:none;border:1px solid #d4ccc2;color:#6b5e52;border-radius:8px;cursor:pointer;font-size:.85rem;">
                Vaciar pedido
            </button>`;
    }

    // Eventos dentro del modal (sumar, restar, quitar)
    if (cartItemsContainer) {
        cartItemsContainer.addEventListener('click', (e) => {
            const qtyBtn = e.target.closest('.qty-btn');
            if (qtyBtn) {
                const id = Number(qtyBtn.dataset.id);
                const delta = Number(qtyBtn.dataset.delta);
                const item = carrito.find(i => i.id === id);
               if (item) {
                    if (delta > 0 && item.stock && item.cantidad >= item.stock) {
                        alert(`Solo hay ${item.stock} pieza(s) disponible(s) de "${item.titulo}".`);
                        return;
                    }
                    item.cantidad += delta;
                    if (item.cantidad <= 0) {
                        carrito = carrito.filter(i => i.id !== id);
                    }
                    actualizarBadge();
                    renderizarCarrito();
                }
                return;
            }

            const removeBtn = e.target.closest('.remove-item-btn');
            if (removeBtn) {
                const id = Number(removeBtn.dataset.id);
                carrito = carrito.filter(i => i.id !== id);
                actualizarBadge();
                renderizarCarrito();
            }
        });
    }

   // Función para dibujar y descargar el comprobante como imagen PNG
    function descargarComprobanteImagen({ folio, fecha, nombreComprador, taller, items, total }) {
        const ancho = 640;
        const altoBase = 340;
        const altoPorItem = 48;
        const alto = altoBase + (items.length * altoPorItem);

        const canvas = document.createElement('canvas');
        canvas.width = ancho;
        canvas.height = alto;
        const ctx = canvas.getContext('2d');

        // Fondo crema
        ctx.fillStyle = '#faf7f2';
        ctx.fillRect(0, 0, ancho, alto);

        // Encabezado café oscuro
        ctx.fillStyle = '#2b2118';
        ctx.fillRect(0, 0, ancho, 115);

        // Título de la empresa
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('VUELO Y TRADICIÓN', ancho / 2, 52);

        ctx.fillStyle = '#e6c79c';
        ctx.font = '16px Arial, sans-serif';
        ctx.fillText('Comercio Justo y Directo · Totonacapan', ancho / 2, 82);

        // Datos del pedido
        ctx.textAlign = 'left';
        ctx.fillStyle = '#2b2118';
        ctx.font = 'bold 16px Arial, sans-serif';
        ctx.fillText(`Folio: ${folio}`, 40, 150);

        ctx.textAlign = 'right';
        ctx.font = '15px Arial, sans-serif';
        ctx.fillStyle = '#5c4f42';
        ctx.fillText(`Fecha: ${fecha}`, ancho - 40, 150);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#2b2118';
        ctx.font = '16px Arial, sans-serif';
        ctx.fillText(`Taller: ${taller}`, 40, 180);
        if (nombreComprador) {
            ctx.fillText(`Cliente: ${nombreComprador}`, 40, 206);
        }

        // Línea divisoria
        let y = nombreComprador ? 228 : 205;
        ctx.strokeStyle = '#d4ccc2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(ancho - 40, y);
        ctx.stroke();

        // Encabezados de tabla
        y += 28;
        ctx.fillStyle = '#7a6f64';
        ctx.font = 'bold 14px Arial, sans-serif';
        ctx.fillText('PIEZA', 40, y);
        ctx.textAlign = 'right';
        ctx.fillText('SUBTOTAL', ancho - 40, y);

        // Lista de productos
        y += 30;
        items.forEach((item) => {
            const sub = item.precio * item.cantidad;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#2b2118';
            ctx.font = 'bold 16px Arial, sans-serif';
            const tituloCorto = item.titulo.length > 34 ? item.titulo.slice(0, 34) + '…' : item.titulo;
            ctx.fillText(`${item.cantidad}x  ${tituloCorto}`, 40, y);

            ctx.fillStyle = '#7a6f64';
            ctx.font = '13px Arial, sans-serif';
            ctx.fillText(`$${item.precio.toFixed(2)} MXN c/u`, 72, y + 18);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#2b2118';
            ctx.font = 'bold 16px Arial, sans-serif';
            ctx.fillText(`$${sub.toFixed(2)} MXN`, ancho - 40, y + 6);

            y += altoPorItem;
        });

        // Caja de Total
        ctx.fillStyle = '#b85d19';
        ctx.fillRect(40, y, ancho - 80, 52);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px Arial, sans-serif';
        ctx.fillText('TOTAL A PAGAR', 60, y + 32);

        ctx.textAlign = 'right';
        ctx.font = 'bold 22px Arial, sans-serif';
        ctx.fillText(`$${total.toFixed(2)} MXN`, ancho - 60, y + 33);

        // Pie de nota
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7a6f64';
        ctx.font = '13px Arial, sans-serif';
        ctx.fillText('Envía este comprobante al artesano para confirmar pago y entrega.', ancho / 2, alto - 22);

        // Descargar PNG
        const enlace = document.createElement('a');
        enlace.download = `Pedido_${folio}_VueloYTradicion.png`;
        enlace.href = canvas.toDataURL('image/png');
        enlace.click();
    }

    // Generar reporte (imagen + WhatsApp del artesano)
    if (cartActionsEl) {
        cartActionsEl.addEventListener('click', (e) => {
            if (e.target.id === 'clear-cart-btn') {
                carrito = [];
                actualizarBadge();
                renderizarCarrito();
                return;
            }

            const sendBtn = e.target.closest('.send-report-btn');
            if (!sendBtn) return;

            const whatsappDestino = sendBtn.dataset.whatsapp;
            const itemsDelArtesano = carrito.filter(i => i.whatsapp === whatsappDestino);
            if (!itemsDelArtesano.length) return;

            const nombreComprador = (buyerNameInput?.value || '').trim();
            const folio = `VT-${Date.now().toString().slice(-6)}`;
            const fecha = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const taller = itemsDelArtesano[0].autor;
            const total = itemsDelArtesano.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

            // 1. Descarga la imagen del comprobante
            descargarComprobanteImagen({
                folio,
                fecha,
                nombreComprador,
                taller,
                items: itemsDelArtesano,
                total
            });

            // 2. Abre WhatsApp con el mensaje listo para adjuntar la imagen
            let reporte = `Hola *${taller}*, te envío mi comprobante de pedido de *Vuelo y Tradición* (Folio: *${folio}*).\n`;
            if (nombreComprador) reporte += `Cliente: *${nombreComprador}*\n`;
            reporte += `Total estimado: *$${total.toFixed(2)} MXN*\n\n`;
            reporte += `Te adjunto la imagen con el detalle de las piezas para confirmar disponibilidad, pago y entrega.`;

            setTimeout(() => {
                window.open(`https://wa.me/${whatsappDestino}?text=${encodeURIComponent(reporte)}`, '_blank');
            }, 350);
        });
    }

    // Abrir y cerrar modal
    if (botonCarrito && cartModal) {
        botonCarrito.addEventListener('click', () => {
            renderizarCarrito();
            cartModal.style.display = 'flex';
        });
    }
    if (closeCartBtn && cartModal) {
        closeCartBtn.addEventListener('click', () => {
            cartModal.style.display = 'none';
        });
    }
    if (cartModal) {
        cartModal.addEventListener('click', (e) => {
            if (e.target === cartModal) cartModal.style.display = 'none';
        });
    }

    // Iniciar carga
    cargarProductos();
});