# Inventory-soft

Inventario de equipos y software tipo OCS Inventory: API + base de datos MariaDB/MySQL, consola web en Vue 3 (ES/EN) y agente cliente.

- **Guía de instalación**: [1. Requisitos](#1-requisitos-previos) → [2. Instalación](#2-instalación) (Linux, Windows, Docker) → [3. Primer arranque](#3-primer-arranque-y-configuración)
- **Guía de uso**: [4. Guía de uso](#4-guía-de-uso-de-la-consola) (consola, reglas, grupos, CVEs, órdenes) y [5. Agente cliente](#5-agente-cliente)

## Arquitectura

```
front/      Vue 3 + Vite (se compila a public/)
server/     Express + MariaDB (API REST, auth local/AD, CVEs MSRC/NVD)
agent/      Agente cliente Node (inventario + ejecución de órdenes)
db/         Script SQL de creación de la base de datos
demo.html   Consola de demostración autocontenida, con datos precargados
```

---

# 1. Requisitos previos

| Pieza | Versión | Notas |
|---|---|---|
| Node.js | 20 o superior (probado con 24) | En Windows y Linux |
| MariaDB | 10.6+ (o MySQL 8) | Servidor de base de datos |
| Cliente `mysql` | cualquiera | Para ejecutar el script de creación |
| Docker (opcional) | Docker Engine o Docker Desktop | Para el despliegue con `docker compose` |

Puertos que se usan: **3300** (HTTP de la consola y de la API de clientes) y **443** (si se activa HTTPS). La base de datos escucha en **3306** (solo local).

# 2. Instalación

## 2.1 Linux (recomendado para el servidor)

```bash
# 1. Dependencias del sistema (Debian/Ubuntu)
sudo apt update && sudo apt install -y curl mariadb-server
#    (RHEL/Rocky: sudo dnf install -y mariadb-server)
sudo systemctl enable --now mariadb

# 2. Node.js 20+ (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs

# 3. Código de la aplicación
sudo mkdir -p /opt/inventory-soft && sudo chown $USER /opt/inventory-soft
cd /opt/inventory-soft && git clone https://github.com/TripEUW/inventory-soft.git .

# 4. Base de datos (crea inventoryDB, usuario inventory y las tablas)
sudo mysql < db/crear_bd_mariadb.sql

# 5. Dependencias y compilación del front
npm ci
npm run build

# 6. Arranque
OCSWEB_DB_HOST=127.0.0.1 OCSWEB_DB_USER=inventory OCSWEB_DB_PASS='JuVCx#K8GkkuZt4-iW#F9q#B4' OCSWEB_ADMIN_PASS=miclave npm start
```

Servicio systemd (`/etc/systemd/system/inventory-soft.service`):

```ini
[Unit]
Description=Inventory-soft
After=network.target mariadb.service

[Service]
WorkingDirectory=/opt/inventory-soft
Environment=NODE_ENV=production
Environment=PORT=3300
Environment=OCSWEB_DB_HOST=127.0.0.1
Environment=OCSWEB_DB_USER=inventory
Environment=OCSWEB_DB_PASS=JuVCx#K8GkkuZt4-iW#F9q#B4
Environment=OCSWEB_ADMIN_PASS=miclave
ExecStart=/usr/bin/node server/index.js
Restart=always
User=inventory

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now inventory-soft
sudo systemctl status inventory-soft
```

Si el servidor tiene firewall local: `sudo ufw allow 3300/tcp` (y `443/tcp` si se activa SSL).

## 2.2 Windows (servidor)

1. Instalar **MariaDB** (https://mariadb.org/download/, MSI) y dejar el servicio `MariaDB` iniciado.
2. Instalar **Node.js LTS** (https://nodejs.org, MSI). Comprobar en PowerShell: `node -v`.
3. Copiar el código a `C:\inventory-soft` (o `git clone https://github.com/TripEUW/inventory-soft.git`).
4. Crear la base de datos:
   ```powershell
   cd C:\inventory-soft
   & "C:\Program Files\MariaDB 11.4\bin\mysql.exe" -u root -p < db\crear_bd_mariadb.sql
   ```
   (o abrir el *MySQL Client* de MariaDB y ejecutar el script con `source db\crear_bd_mariadb.sql`).
5. Compilar y arrancar:
   ```powershell
   npm ci
   npm run build
   $env:OCSWEB_DB_USER="inventory"; $env:OCSWEB_DB_PASS="JuVCx#K8GkkuZt4-iW#F9q#B4"; $env:OCSWEB_ADMIN_PASS="miclave"
   npm start
   ```
6. Para que arranque con el equipo, crear una tarea programada (Programador de tareas → Al iniciar el sistema → `node C:\inventory-soft\server\index.js`) o usar `pm2` + `pm2-installer`.
7. Abrir el puerto 3300 (o 443 si se activa SSL) en el Firewall de Windows:
   `New-NetFirewallRule -DisplayName "Inventory-soft" -Direction Inbound -LocalPort 3300 -Protocol TCP -Action Allow`
8. Para el acceso por Directorio Activo, el servidor debe poder resolver y alcanzar el controlador de dominio por LDAP (puertos 389/636).

## 2.3 Docker (Linux o Windows con Docker Desktop)

```bash
cp .env.example .env        # ajusta DB_PASSWORD / ADMIN_PASS si quieres
docker compose up -d --build
docker compose logs -f app
```

- La base de datos se crea sola (volumen `db_data`) con el script de `db/`.
- La app queda en `http://localhost:3300`; el puerto 443 se publica para cuando actives SSL en Configuración.
- Variables: `APP_PORT`, `HTTPS_PORT`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `ADMIN_PASS`.
- Datos persistentes de la app (configuración, `data/db.json`): volumen `app_data`.
- Para actualizar: `docker compose pull; docker compose up -d --build`.

## 2.4 Configuración de la conexión a la base de datos

`data/db.json` (se crea la carpeta `data/`) o variables de entorno:

```json
{ "host": "127.0.0.1", "port": 3306, "user": "inventory", "password": "JuVCx#K8GkkuZt4-iW#F9q#B4", "database": "inventoryDB" }
```

| Variable | Uso |
|---|---|
| `OCSWEB_DB_HOST`, `OCSWEB_DB_PORT`, `OCSWEB_DB_USER`, `OCSWEB_DB_PASS`, `OCSWEB_DB_NAME` | Conexión a MariaDB |
| `OCSWEB_ADMIN_PASS` | Contraseña del usuario `admin` creado en el primer arranque (por defecto `admin`) |
| `PORT` | Puerto HTTP (por defecto 3300) |

El servidor crea las tablas que falten al arrancar, así que el script SQL y el arranque son idempotentes.

## 2.5 Verificación de la instalación

```bash
curl -s http://localhost:3300/api/me          # responde 401 (sesión no válida): el servidor está vivo
curl -s -X POST http://localhost:3300/api/login -H 'Content-Type: application/json' \
  -d '{"usuario":"admin","password":"miclave"}'
```

Abre la consola en `http://localhost:3300` e inicia sesión. También puedes abrir `demo.html` (doble clic, sin servidor) para ver la interfaz con datos de ejemplo precargados.

# 3. Primer arranque y configuración

1. Entra en la consola con `admin` / la contraseña de `OCSWEB_ADMIN_PASS`.
2. **Usuarios**: cambia la contraseña de `admin` y crea los usuarios de acceso que necesites.
3. **Configuración → Idioma**: Español o English.
4. **Configuración → Token de cliente**: copia el token; lo usarán los agentes cliente.
5. **Configuración → Modo de acceso**: `Local` (usuarios de la aplicación) o `Directorio Activo` (URL LDAP, Base DN, dominio, grupo que da acceso y, opcionalmente, usuario/contraseña de enlace).
6. **Configuración → Certificado SSL**: si vas a usar HTTPS, indica la ruta del certificado y de la clave, el puerto (443) y marca «Activar HTTPS». Se aplica al reiniciar el servidor.
7. **Grupos**: define el software base y los grupos (por ejemplo «Administración» con Office, Autofirmas y Vortal).
8. **Reglas**: añade bloqueos y versiones oficiales si las necesitas.

---

# 4. Guía de uso de la consola

El menú lateral tiene: **Resumen, Equipos, Software, Grupos, Reglas, CVEs, Colas, Usuarios, Configuración**.

> **Colas** es la cola de acciones: las órdenes pendientes que ejecutarán los agentes en su próxima conexión (antes llamada «Órdenes»).

## 4.1 Resumen

Tarjetas con el número de equipos, software distinto, grupos, reglas activas, órdenes pendientes, CVEs conocidos y usuarios, más la actividad reciente (altas de equipos, reglas, versiones promocionadas, mitigaciones y sincronizaciones de CVEs).

## 4.2 Equipos

- Listado de máquinas con sistema, grupo, IP, usuario, número de programas y última conexión. El buscador filtra por nombre, IP, SO, grupo o usuario.
- **Ver** abre la ficha: SO y arquitectura, fabricante/modelo, nº de serie, CPU y núcleos, RAM/disco, IP/MAC, usuario, fechas de conexión, **software instalado** y **órdenes** del equipo.
- En la ficha se cambia el **grupo** del equipo: al guardar se generan las órdenes para instalar el software base y el del grupo que le falte.

## 4.3 Software

- Listado agrupado por nombre; cada fila muestra todas las **versiones** instaladas con el número de equipos que tiene cada una, el fabricante, el total de equipos y los CVEs.
- Si un software está en varias versiones aparece el aviso «⚠ varias versiones».
- **Promocionar Versión**: clic derecho sobre la versión deseada → «★ Promocionar Versión». Esa versión pasa a ser la **oficial** (se marca con ★ y se crea una regla de versión válida) y se generan órdenes de actualización para todas las máquinas que tengan otra versión. El botón se confirma en un diálogo y avisa de cuántos equipos se actualizarán.

## 4.4 Grupos

- **Software base**: se instala en todos los equipos, sea cual sea su grupo.
- **Nuevo grupo**: se crea con un nombre (p. ej. «Administración») y se le añaden programas (Office, Autofirmas, Vortal…). Un programa puede estar en varios grupos.
- Un equipo recibe siempre **base + el software de su grupo**; al detectarse en su inventario lo que le falta se generan órdenes de instalación.
- Los grupos se eliminan con el botón del panel; los equipos quedan sin grupo.

## 4.5 Reglas

- **Bloqueo**: si el software aparece en el inventario de un equipo, se genera una orden de **desinstalación** en ese equipo.
- **Versión válida**: se indica software y versión; los equipos con otra versión reciben una orden de **actualización** a la versión indicada.
- La casilla «Activa» permite desactivar una regla sin borrarla; «Eliminar» la quita.

## 4.6 CVEs

- **Sincronizar con Microsoft**: consulta Microsoft MSRC y NVD para todo el software del inventario y guarda los CVE con severidad, CVSS, descripción y enlace.
- La tabla muestra el **software y versión afectados**, los **equipos afectados** y las acciones de **mitigación masiva**:
  - **Desinstalar**: orden de desinstalación en todos los equipos afectados.
  - **Actualizar**: pide la versión objetivo (vacío = última) y ordena actualizar en todos los equipos afectados.
- Las órdenes generadas quedan en **Órdenes** y las ejecutan los agentes en su siguiente conexión.

## 4.7 Colas

Cola de acciones: listado de todas las órdenes (pendiente / ejecutada / fallida) con equipo, acción, software, motivo y fecha. Las ejecuta el agente cliente y el resultado se registra aquí.

## 4.8 Usuarios

- **Nuevo usuario**: usuario, nombre, correo, rol (`admin` o `lectura`) y contraseña.
- **Editar**: nombre, correo, rol y si está activo.
- **Cambiar contraseña**: nueva contraseña para ese usuario.
- **Eliminar**: borra el usuario y sus sesiones (no se puede eliminar el propio usuario).
- Los usuarios con origen `ad` provienen del Directorio Activo.

## 4.9 Configuración

- **Idioma**: Español / English (se guarda en el servidor y afecta a toda la consola).
- **Token de cliente**: token que usan los agentes (botón ⧉ para copiarlo).
- **Modo de acceso**: Local o Directorio Activo. En modo AD se validan usuario y contraseña contra el LDAP y se comprueba que el usuario pertenece al **grupo que da acceso**; el directorio es quien valida.
- **Certificado SSL**: activar HTTPS, rutas de certificado y clave, puerto 443.

# 5. Agente cliente

1. En **Configuración** copia el **Token de cliente**.
2. Copia `agent/agent.js` al equipo y crea `config.json` (ver `agent/config.example.json`):

```json
{ "servidor": "http://servidor:3300", "token": "ocs_...", "grupo": "Administración", "intervalo_min": 60 }
```

3. Prueba manual: `node agent.js --config config.json`
4. Arranque automático en Windows (como administrador):
   `.\instalar-agente.ps1 -Servidor http://servidor:3300 -Token ocs_... -Grupo "Administración"`
   Registra la tarea programada `OCSWebAgent` que se ejecuta al iniciar el equipo (`--daemon`).

El agente envía SO, hardware, red, usuario, grupo y software instalado (registro de Windows; dpkg/rpm en Linux) a `POST /api/inventory` con `X-OCS-Token`, y ejecuta las órdenes pendientes (desinstalar con el desinstalador registrado, instalar/actualizar con `winget`; en Linux solo inventario).

---

## API

| Método | Ruta | Auth | Uso |
|---|---|---|---|
| POST | `/api/login` | usuario+contraseña | Token de sesión (local o AD) |
| POST | `/api/logout`, GET `/api/me` | Bearer | Cerrar sesión / datos de la sesión |
| POST | `/api/inventory` | `X-OCS-Token` | Alta/actualización de equipo + software; devuelve órdenes |
| POST | `/api/orders/:id/result` | `X-OCS-Token` | Resultado de una orden |
| GET/PUT | `/api/admin/maquinas[/:id]` | Bearer | Equipos; asignar grupo |
| GET/POST | `/api/admin/software` | Bearer | Software (nombre + versión) |
| POST | `/api/admin/software/:id/promocionar` | Bearer | Promocionar versión oficial |
| GET/POST/PATCH/DELETE | `/api/admin/reglas` | Bearer | Reglas |
| GET/POST/DELETE | `/api/admin/grupos`, `/api/admin/base` | Bearer | Grupos y software base |
| GET/POST | `/api/admin/cves`, `/api/admin/cves/sincronizar`, `/api/admin/cves/:id/mitigar` | Bearer | CVEs y mitigación |
| GET/POST | `/api/admin/ordenes` | Bearer | Cola de acciones (órdenes) |
| GET/POST/PUT/DELETE | `/api/admin/usuarios` | Bearer | Usuarios |
| GET/PUT | `/api/admin/config` | Bearer | Idioma, modo de acceso, AD, SSL, token |
| GET/POST/PATCH/DELETE | `/api/admin/tokens` | Bearer | Tokens de cliente |

## Desarrollo del front

```bash
npm run dev     # Vite en http://localhost:5173 con proxy /api -> 3300
npm run build   # genera public/ que sirve Express
node tools/build-demo.mjs   # regenera demo.html con el front compilado
```
