(function () {
  const { esc, money, assetUrl, api, PLACEHOLDER } = window.VYT;
  const TOKEN_KEY = "vyt_artisan_token";
  const $ = (id) => document.getElementById(id);

  const state = { token: readToken(), workshop: null, products: [] };

  function readToken() { try { return sessionStorage.getItem(TOKEN_KEY); } catch (_) { return null; } }
  function writeToken(t) {
    state.token = t;
    try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch (_) {}
  }

  async function call(path, opts = {}) {
    try {
      return await api(path, { ...opts, token: state.token });
    } catch (err) {
      if (err.status === 401) logout("Tu sesión expiró. Entra de nuevo.");
      throw err;
    }
  }

  function showLogin(msg) {
    $("loginView").hidden = false;
    $("pendingView").hidden = true;
    $("dashView").hidden = true;
    $("logoutBtn").hidden = true;
    $("loginError").hidden = !msg;
    $("loginError").textContent = msg || "";
  }

  function logout(msg) { writeToken(null); showLogin(msg); }

  $("logoutBtn").addEventListener("click", () => logout());

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("loginError").hidden = true;
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { email: $("loginEmail").value.trim(), password: $("loginPassword").value },
      });
      writeToken(data.access_token);
      $("loginPassword").value = "";
      await enter();
    } catch (err) {
      $("loginError").textContent = err.message || "No se pudo iniciar sesión.";
      $("loginError").hidden = false;
    }
  });

  async function enter() {
    try {
      state.workshop = await call("/my/workshop");
      $("loginView").hidden = true;
      $("logoutBtn").hidden = false;

      if (!state.workshop.is_approved) {
        $("pendingView").hidden = false;
        $("dashView").hidden = true;
        return;
      }

      $("pendingView").hidden = true;
      $("dashView").hidden = false;
      $("workshopTitle").textContent = state.workshop.workshop_name;
      await loadProducts();
    } catch (err) {
      if (err.status !== 401) logout(err.message);
    }
  }

  // Subida de foto
  $("pFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    $("productError").hidden = true;
    const form = new FormData();
    form.append("file", file);
    try {
      const data = await call("/admin/uploads", { method: "POST", form });
      $("pImage").value = data.url;
      $("pPreview").src = assetUrl(data.url);
      $("pPreview").hidden = false;
    } catch (err) {
      $("productError").textContent = err.message;
      $("productError").hidden = false;
      e.target.value = "";
    }
  });

 async function loadProducts() {
    state.products = await call("/my/products");
    $("productRows").innerHTML = state.products.map((p) => {
      const agotado = Number(p.stock || 0) <= 0;
      const estadoStock = agotado
        ? `<span style="color:#dc2626;font-weight:700;">AGOTADO (0)</span>`
        : `${p.stock}`;
      const btnStock = agotado
        ? `<button class="btn-link" type="button" data-restock="${p.id}" style="color:#1f7a3e;font-weight:600;">Reponer</button>`
        : `<button class="btn-link" type="button" data-out="${p.id}" style="color:#b85d19;font-weight:600;">Marcar agotado</button>`;

      return `
        <tr>
          <td><img class="thumb" src="${esc(assetUrl(p.image_url))}" alt="" onerror="this.src='${PLACEHOLDER}'"></td>
          <td><strong>${esc(p.title)}</strong><br><small>${esc(p.category)}</small></td>
          <td>${money(p.price)}</td>
          <td>${estadoStock}</td>
          <td style="display:flex;gap:.6rem;align-items:center;">
            ${btnStock}
            <button class="btn-link danger" type="button" data-del="${p.id}">Eliminar</button>
          </td>
        </tr>
      `;
    }).join("") || `<tr><td colspan="5">Aún no has subido productos.</td></tr>`;
  }

  $("productForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("productError").hidden = true;
    if (!$("pImage").value) {
      $("productError").textContent = "Sube una fotografía de la pieza antes de publicar.";
      $("productError").hidden = false;
      return;
    }
    const body = {
      artisan_id: state.workshop.artisan_id,
      title: $("pTitle").value.trim(),
      category: $("pCategory").value.trim(),
      price: Number($("pPrice").value),
      stock: Number($("pStock").value),
      is_active: true,
      description: $("pDesc").value.trim(),
      image_url: $("pImage").value,
    };
    try {
      await call("/my/products", { method: "POST", body });
      $("productForm").reset();
      $("pImage").value = "";
      $("pPreview").hidden = true;
      $("flash").textContent = "¡Producto publicado! Ya aparece en la tienda.";
      $("flash").hidden = false;
      await loadProducts();
    } catch (err) {
      $("productError").textContent = err.message;
      $("productError").hidden = false;
    }
  });

$("productRows").addEventListener("click", async (e) => {
    const outBtn = e.target.closest("[data-out]");
    if (outBtn) {
      if (!confirm("¿Marcar esta pieza como AGOTADA en la tienda?")) return;
      try {
        await call(`/my/products/${outBtn.dataset.out}/stock`, { method: "PATCH", body: { stock: 0 } });
        await loadProducts();
      } catch (err) {
        alert(err.message);
      }
      return;
    }

    const restockBtn = e.target.closest("[data-restock]");
    if (restockBtn) {
      const val = prompt("¿Cuántas piezas disponibles tienes ahora?", "1");
      if (val === null) return;
      const nuevoStock = parseInt(val, 10);
      if (isNaN(nuevoStock) || nuevoStock < 1) {
        alert("Ingresa un número válido mayor a 0.");
        return;
      }
      try {
        await call(`/my/products/${restockBtn.dataset.restock}/stock`, { method: "PATCH", body: { stock: nuevoStock } });
        await loadProducts();
      } catch (err) {
        alert(err.message);
      }
      return;
    }

    const btn = e.target.closest("[data-del]");
    if (!btn) return;
    if (!confirm("¿Eliminar este producto de la tienda?")) return;
    try {
      await call(`/my/products/${btn.dataset.del}`, { method: "DELETE" });
      await loadProducts();
    } catch (err) {
      alert(err.message);
    }
  });
  if (state.token) enter(); else showLogin();
})();