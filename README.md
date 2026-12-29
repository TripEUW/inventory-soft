# Inventory-soft

Inventario de equipos y software tipo OCS Inventory: API + base de datos MariaDB/MySQL, consola web en Vue 3 (ES/EN) y agente cliente.

## Arquitectura

```
front/      Vue 3 + Vite (se compila a public/)
server/     Express + MariaDB (API REST, auth local/AD, CVEs MSRC/NVD)
agent/      Agente cliente Node (inventario + ejecución de órdenes)
db/         Script SQL de creación de la base de datos
```

## Requisitos previos

| Pieza | Versión | Notas |
|---|---|---|
| Node.js | 20 o superior (probado con 24) | En Windows y Linux |
| MariaDB | 10.6+ (o MySQL 8) | Servidor de base de datos |
| Cliente `mysql` | cualquiera | Para ejecutar el script de creación |

### Entorno Linux (recomendado para el servidor)

```bash
# 1. Dependencias del sistema (Debian/Ubuntu)
sudo apt update && sudo apt install -y curl mariadb-server
#    (RHEL/Rocky: sudo dnf install -y mariadb-server)
sudo systemctl enable --now mariadb

# 2. Node.js 20+ (nvm o NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs

# 3. Base de datos
sudo mysql < db/crear_bd_mariadb.sql

# 4. Aplicación
npm ci
npm run build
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
```

### Entorno Windows (servidor)

1. Instalar **MariaDB** (https://mariadb.org/download/, MSI) y dejar el servicio `MariaDB` iniciado.
2. Instalar **Node.js LTS** (https://nodejs.org, MSI). Comprobar en PowerShell: `node -v`.
3. Crear la base de datos:
   ```powershell
   cd C:\inventory-soft
   & "C:\Program Files\MariaDB 11.4\bin\mysql.exe" -u root -p < db\crear_bd_mariadb.sql
   ```
   (o abrir el *MySQL Client* de MariaDB y ejecutar el script con `source db\crear_bd_mariadb.sql`).
4. Compilar y arrancar:
   ```powershell
   npm ci
   npm run build
   $env:OCSWEB_DB_USER="inventory"; $env:OCSWEB_DB_PASS="JuVCx#K8GkkuZt4-iW#F9q#B4"; $env:OCSWEB_ADMIN_PASS="miclave"
   npm start
   ```
5. Para que arranque con el equipo, crear una tarea programada (Programador de tareas → Al iniciar el sistema → `node C:\inventory-soft\server\index.js`) o usar `pm2` + `pm2-installer`.
6. Abrir el puerto 3300 (o 443 si se activa SSL) en el Firewall de Windows:
   `New-NetFirewallRule -DisplayName "Inventory-soft" -Direction Inbound -LocalPort 3300 -Protocol TCP -Action Allow`
7. Para el acceso por Directorio Activo, el servidor debe poder resolver y alcanzar el controlador de dominio por LDAP (puerto 389/636).

### Configuración de la conexión a la base de datos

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


## Docker (Linux o Windows con Docker Desktop)

```bash
cp .env.example .env        # ajusta DB_PASSWORD / ADMIN_PASS si quieres
docker compose up -d --build
```

- La base de datos se crea sola (volumen `db_data`) con el script de `db/`.
- La app queda en `http://localhost:3300`; el puerto 443 se publica para cuando actives SSL en Configuración.
- Variables: `APP_PORT`, `HTTPS_PORT`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `ADMIN_PASS`.
- Datos persistentes de la app (configuración, `data/db.json`): volumen `app_data`.

Sin Docker, los requisitos previos son los de las secciones anteriores (Node 20+, MariaDB 10.6+ y el script `db/crear_bd_mariadb.sql`).

## Uso

- **Usuarios**: crear, editar (nombre, correo, rol, activo), cambiar contraseña y eliminar. Contraseñas con scrypt.
- **Configuración**: idioma (Español/English), token de cliente, modo de acceso Local o Directorio Activo (URL LDAP, Base DN, dominio, grupo de acceso, usuario/contraseña de enlace) y certificado SSL (rutas de cert/clave, puerto 443).
- **Equipos**: inventario por máquina (SO, hardware, red, usuario, grupo, software instalado, órdenes).
- **Software**: listado agrupado por nombre con todas sus versiones, equipos y CVEs. Si hay varias versiones, clic derecho sobre la versión deseada → **Promocionar Versión**: pasa a ser la oficial y se ordena actualizar al resto de equipos.
- **Reglas**: bloqueo (desinstalar si se detecta) y versión válida.
- **Grupos**: software base (todos los equipos) + software por grupo; un equipo recibe base + su grupo.
- **CVEs**: sincronización con Microsoft MSRC y NVD, software/versión afectada y mitigación masiva (desinstalar o actualizar).
- **Órdenes**: trabajo pendiente que ejecutan los agentes en su próxima conexión.

## Agente cliente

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
| GET/POST | `/api/admin/ordenes` | Bearer | Órdenes |
| GET/POST/PUT/DELETE | `/api/admin/usuarios` | Bearer | Usuarios |
| GET/PUT | `/api/admin/config` | Bearer | Idioma, modo de acceso, AD, SSL, token |
| GET/POST/PATCH/DELETE | `/api/admin/tokens` | Bearer | Tokens de cliente |

## Desarrollo del front

```bash
npm run dev     # Vite en http://localhost:5173 con proxy /api -> 3300
npm run build   # genera public/ que sirve Express
```
