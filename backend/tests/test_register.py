"""Pruebas del registro público de talleres y su aprobación por el administrador."""

DATOS = {
    "email": "Maria@Correo.com ",
    "password": "Vainilla2026",
    "full_name": "María Hernández",
    "workshop_name": "Textiles Xanath",
    "community": "Papantla de Olarte",
    "phone_whatsapp": "784 123 4567",
}


def _login(client, email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_register_creates_pending_artisan(client, admin_headers):
    r = client.post("/api/auth/register", json=DATOS)
    assert r.status_code == 201, r.text
    assert r.json()["requires_approval"] is True

    # El correo se guarda en minúsculas y la cuenta ya puede iniciar sesión (rol artesano).
    login = _login(client, "maria@correo.com", "Vainilla2026")
    assert login.status_code == 200
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {login.json()['access_token']}"}).json()
    assert me["role"] == "artesano"

    # Pendiente: no aparece en el directorio público ni se puede abrir su perfil.
    publicos = client.get("/api/artisans").json()
    assert "Textiles Xanath" not in [a["workshop_name"] for a in publicos]
    pendientes = [a for a in client.get("/api/artisans/admin/all", headers=admin_headers).json()
                  if a["workshop_name"] == "Textiles Xanath"]
    assert len(pendientes) == 1 and pendientes[0]["is_approved"] is False
    assert pendientes[0]["phone_whatsapp"] == "527841234567"
    assert client.get(f"/api/artisans/{pendientes[0]['id']}").status_code == 404


def test_pending_list_requires_admin(client):
    assert client.get("/api/artisans/admin/all").status_code == 401


def test_admin_approves_and_it_becomes_public(client, admin_headers):
    client.post("/api/auth/register", json={**DATOS, "email": "ana@correo.com", "workshop_name": "Taller Ana"})
    ana = next(a for a in client.get("/api/artisans/admin/all", headers=admin_headers).json()
               if a["workshop_name"] == "Taller Ana")
    # Un artesano (no administrador) no puede aprobar.
    tok = _login(client, "ana@correo.com", "Vainilla2026").json()["access_token"]
    assert client.put(f"/api/artisans/{ana['id']}", json={"is_approved": True},
                      headers={"Authorization": f"Bearer {tok}"}).status_code == 403
    r = client.put(f"/api/artisans/{ana['id']}", json={"is_approved": True}, headers=admin_headers)
    assert r.status_code == 200 and r.json()["is_approved"] is True
    assert "Taller Ana" in [a["workshop_name"] for a in client.get("/api/artisans").json()]
    assert client.get(f"/api/artisans/{ana['id']}").status_code == 200
    # Editar otros datos no cambia el estado de aprobación.
    r = client.put(f"/api/artisans/{ana['id']}", json={"community": "Coxquihui"}, headers=admin_headers)
    assert r.json()["is_approved"] is True


def test_duplicate_email_is_rejected(client):
    primero = {**DATOS, "email": "dup@correo.com"}
    assert client.post("/api/auth/register", json=primero).status_code == 201
    assert client.post("/api/auth/register", json={**primero, "email": "DUP@correo.com"}).status_code == 409
    # El correo del administrador tampoco se puede registrar.
    assert client.post("/api/auth/register", json={**DATOS, "email": "admin@test.mx"}).status_code == 409


def test_validation_errors(client):
    malos = [
        {"email": "sin-arroba"},
        {"password": "corta1"},
        {"password": "soloLetrasAqui"},
        {"password": "123456789"},
        {"phone_whatsapp": "12345"},
        {"full_name": "x"},
        {"workshop_name": ""},
        {"community": " "},
    ]
    for cambio in malos:
        r = client.post("/api/auth/register", json={**DATOS, "email": "ok@correo.com", **cambio})
        assert r.status_code == 422, (cambio, r.status_code)
    # No se puede pedir el rol de administrador desde el formulario.
    r = client.post("/api/auth/register", json={**DATOS, "email": "rol@correo.com", "role": "admin"})
    assert r.status_code == 201
    tok = _login(client, "rol@correo.com", "Vainilla2026").json()["access_token"]
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok}"}).json()["role"] == "artesano"


def test_rejecting_a_registration_frees_the_email(client, admin_headers):
    client.post("/api/auth/register", json={**DATOS, "email": "rechazo@correo.com", "workshop_name": "Taller Rechazo"})
    t = next(a for a in client.get("/api/artisans/admin/all", headers=admin_headers).json()
             if a["workshop_name"] == "Taller Rechazo")
    assert client.delete(f"/api/artisans/{t['id']}", headers=admin_headers).status_code == 204
    assert _login(client, "rechazo@correo.com", "Vainilla2026").status_code == 401
    assert client.post("/api/auth/register", json={**DATOS, "email": "rechazo@correo.com"}).status_code == 201


def test_admin_created_artisans_are_public_immediately(client, admin_headers):
    r = client.post("/api/artisans", headers=admin_headers, json={
        "full_name": "Rogelio Tejeda", "workshop_name": "Vainilla Kuxi", "community": "Papantla",
        "phone_whatsapp": "784 000 3344"})
    assert r.status_code == 201 and r.json()["is_approved"] is True
    assert "Vainilla Kuxi" in [a["workshop_name"] for a in client.get("/api/artisans").json()]
