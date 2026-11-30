// Registro de talleres - Vuelo y Tradición (JavaScript nativo, sin librerías)

// La dirección de la API sale de js/config.js (API_ORIGIN), igual que en la tienda y el panel.
const API_URL = ((window.APP_CONFIG && window.APP_CONFIG.API_ORIGIN) || "http://localhost:8000").replace(/\/$/, "") + "/api/auth/register";

const $ = (id) => document.getElementById(id);
const form = $("form-registro");
const campos = ["nombre", "taller", "comunidad", "email", "whatsapp", "password", "password2", "terminos"];
const soloDigitos = (s) => s.replace(/\D+/g, "");

function muestraError(id, msg) {
  $("err-" + id).textContent = msg || "";
  const campo = $(id).closest(".campo");
  campo.classList.toggle("invalido", !!msg);
  campo.classList.toggle("valido", !msg && $(id).value.trim() !== "" && !["checkbox", "password"].includes($(id).type));
  $(id).setAttribute("aria-invalid", msg ? "true" : "false");
}

function fuerzaPassword(p) {
  let n = 0;
  if (p.length >= 8) n++;
  if (p.length >= 12) n++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) n++;
  if (/\d/.test(p)) n++;
  if (/[^A-Za-z0-9]/.test(p)) n++;
  return Math.min(n, 4);
}

// Mismas reglas que valida el servidor (backend/app/schemas.py -> RegisterRequest)
const reglas = {
  nombre: (v) => (v.trim().length < 2 ? "Escribe tu nombre completo." : ""),
  taller: (v) => (v.trim().length < 2 ? "Escribe el nombre de tu taller o negocio." : ""),
  comunidad: (v) => (v.trim().length < 2 ? "Escribe tu comunidad, por ejemplo Papantla de Olarte." : ""),
  email: (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v.trim()) ? "" : "Escribe un correo válido, por ejemplo nombre@correo.com."),
  whatsapp: (v) => {
    let d = soloDigitos(v);
    if (d.length === 12 && d.startsWith("52")) d = d.slice(2);
    return d.length === 10 ? "" : "Escribe tu número de 10 dígitos, sin la lada.";
  },
  password: (v) => {
    if (v.length < 8) return "Debe tener al menos 8 caracteres.";
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Incluye al menos una letra y un número.";
    return "";
  },
  password2: (v) => (v !== $("password").value ? "Las contraseñas no coinciden." : ""),
  terminos: () => ($("terminos").checked ? "" : "Para continuar, marca esta casilla."),
};

function valida(id) {
  const msg = reglas[id]($(id).type === "checkbox" ? "" : $(id).value);
  muestraError(id, msg);
  return !msg;
}

// Da formato al teléfono mientras se escribe: 784 123 4567
$("whatsapp").addEventListener("input", (e) => {
  const d = soloDigitos(e.target.value).slice(0, 10);
  e.target.value = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(" ");
});

$("password").addEventListener("input", (e) => {
  const f = fuerzaPassword(e.target.value);
  const colores = ["#C23B26", "#C23B26", "#E9A91B", "#8DB63C", "#2E7D32"];
  const textos = ["Usa letras y números.", "Muy débil", "Se puede mejorar", "Buena", "¡Excelente!"];
  const barra = $("barra-fuerza");
  barra.style.width = e.target.value ? 25 * Math.max(f, 1) + "%" : "0";
  barra.style.background = colores[f];
  $("texto-fuerza").textContent = e.target.value ? textos[Math.max(f, 1)] : textos[0];
  if ($("password2").value) valida("password2");
});

$("ver-pass").addEventListener("click", (e) => {
  const visible = $("password").type === "text";
  $("password").type = $("password2").type = visible ? "password" : "text";
  e.target.textContent = visible ? "Mostrar" : "Ocultar";
  e.target.setAttribute("aria-label", visible ? "Mostrar contraseña" : "Ocultar contraseña");
});

// Valida cada campo al salir de él (sin regañar a quien aún no empieza)
campos.forEach((id) => {
  const el = $(id);
  el.addEventListener(el.type === "checkbox" ? "change" : "blur", () => {
    if (el.type !== "checkbox" && el.value === "" && id !== "nombre") return;
    valida(id);
  });
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("err-general").textContent = "";

  let primero = null;
  for (const id of campos) if (!valida(id) && !primero) primero = $(id);
  if (primero) { primero.focus(); return; }

  let wa = soloDigitos($("whatsapp").value);
  if (wa.length === 12 && wa.startsWith("52")) wa = wa.slice(2);

  // Los nombres de los campos son los que espera la API
  const datos = {
    full_name: $("nombre").value.trim(),
    workshop_name: $("taller").value.trim(),
    community: $("comunidad").value.trim(),
    email: $("email").value.trim().toLowerCase(),
    phone_whatsapp: wa,
    password: $("password").value,
  };

  const boton = $("enviar");
  boton.disabled = true;
  boton.textContent = "Enviando tu registro…";

  try {
    const r = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    const cuerpo = await r.json().catch(() => ({}));

    if (r.status === 201) {
      $("mensaje-exito").textContent = cuerpo.message || "Tu registro fue recibido.";
      $("seccion-form").hidden = true;
      const ok = $("seccion-exito");
      ok.hidden = false;
      ok.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (r.status === 409) {
      muestraError("email", "Ese correo ya está registrado.");
      $("email").focus();
    } else if (r.status === 422 && Array.isArray(cuerpo.detail)) {
      $("err-general").textContent = "Revisa tus datos: " +
        cuerpo.detail.map((d) => String(d.msg).replace(/^Value error, /, "")).join(" · ");
    } else {
      $("err-general").textContent = "No pudimos enviar tu registro. Intenta de nuevo en unos minutos.";
    }
  } catch (_) {
    $("err-general").textContent = "No hay conexión con el servidor. Revisa tu internet e inténtalo otra vez.";
  } finally {
    boton.disabled = false;
    boton.textContent = "Registrar mi taller";
  }
});
