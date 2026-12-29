-- ---------------------------------------------------------------------------
-- OCS Web · Inventario — creación de la base de datos en MariaDB / MySQL
--
-- Uso (como root o un usuario con permisos):
--   mysql -u root -p < db/crear_bd_mariadb.sql
--
-- Crea la base de datos `inventoryDB`, el usuario `inventory` y todas las tablas.
-- La contraseña es la que corresponda al entorno; este script usa una de ejemplo.
-- ---------------------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS `inventoryDB` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `inventoryDB`;

CREATE USER IF NOT EXISTS 'inventory'@'%' IDENTIFIED BY 'JuVCx#K8GkkuZt4-iW#F9q#B4';
ALTER USER 'inventory'@'%' IDENTIFIED BY 'JuVCx#K8GkkuZt4-iW#F9q#B4';
GRANT SELECT, INSERT, UPDATE, DELETE ON `inventoryDB`.* TO 'inventory'@'%';
FLUSH PRIVILEGES;

-- Usuarios de acceso a la consola
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(64) NOT NULL UNIQUE,
  nombre VARCHAR(128),
  email VARCHAR(190),
  password_hash VARCHAR(255) NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'admin',
  activo TINYINT NOT NULL DEFAULT 1,
  origen VARCHAR(20) NOT NULL DEFAULT 'local',
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_acceso DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sesiones de la consola (token Bearer)
CREATE TABLE IF NOT EXISTS sesiones (
  token CHAR(64) PRIMARY KEY,
  usuario_id INT NULL,
  usuario VARCHAR(64) NOT NULL,
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira DATETIME NOT NULL,
  INDEX idx_expira (expira)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tokens de los agentes cliente
CREATE TABLE IF NOT EXISTS tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token VARCHAR(80) NOT NULL UNIQUE,
  etiqueta VARCHAR(128) NOT NULL,
  activo TINYINT NOT NULL DEFAULT 1,
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_uso DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Equipos inventariados
CREATE TABLE IF NOT EXISTS maquinas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token_id INT NULL,
  uuid VARCHAR(128) NULL,
  nombre VARCHAR(190) NOT NULL UNIQUE,
  so VARCHAR(80),
  so_version VARCHAR(80),
  arquitectura VARCHAR(40),
  fabricante VARCHAR(128),
  modelo VARCHAR(190),
  num_serie VARCHAR(128),
  cpu VARCHAR(190),
  nucleos INT,
  ram_gb DOUBLE,
  disco_gb DOUBLE,
  ip VARCHAR(64),
  mac VARCHAR(64),
  usuario VARCHAR(128),
  grupo VARCHAR(190),
  ultima_conexion DATETIME NULL,
  primera_conexion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Catálogo de software (nombre + versión)
CREATE TABLE IF NOT EXISTS software (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(190) NOT NULL,
  version VARCHAR(64) NOT NULL,
  fabricante VARCHAR(190) NULL,
  UNIQUE KEY uq_software (nombre, version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Software instalado en cada equipo
CREATE TABLE IF NOT EXISTS maquina_software (
  maquina_id INT NOT NULL,
  software_id INT NOT NULL,
  instalado_el VARCHAR(32) NULL,
  PRIMARY KEY (maquina_id, software_id),
  CONSTRAINT fk_ms_m FOREIGN KEY (maquina_id) REFERENCES maquinas(id) ON DELETE CASCADE,
  CONSTRAINT fk_ms_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Reglas: bloqueo de software y versión oficial
CREATE TABLE IF NOT EXISTS reglas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipo VARCHAR(20) NOT NULL,
  software VARCHAR(190) NOT NULL,
  version VARCHAR(64) NULL,
  accion VARCHAR(20) NOT NULL DEFAULT 'desinstalar',
  activa TINYINT NOT NULL DEFAULT 1,
  nota VARCHAR(255) NULL,
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_regla (tipo, software)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Órdenes que ejecutan los agentes
CREATE TABLE IF NOT EXISTS ordenes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  maquina_id INT NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  software VARCHAR(190) NOT NULL,
  version VARCHAR(64) NULL,
  motivo VARCHAR(255) NULL,
  origen VARCHAR(20) NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ejecutada DATETIME NULL,
  resultado TEXT NULL,
  INDEX idx_estado (estado),
  CONSTRAINT fk_ord_m FOREIGN KEY (maquina_id) REFERENCES maquinas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Grupos de software
CREATE TABLE IF NOT EXISTS grupos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(190) NOT NULL UNIQUE,
  descripcion VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS grupo_software (
  grupo_id INT NOT NULL,
  software_id INT NOT NULL,
  PRIMARY KEY (grupo_id, software_id),
  CONSTRAINT fk_gs_g FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  CONSTRAINT fk_gs_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS base_software (
  software_id INT PRIMARY KEY,
  CONSTRAINT fk_bs_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Vulnerabilidades (MSRC / NVD)
CREATE TABLE IF NOT EXISTS cve (
  id VARCHAR(32) PRIMARY KEY,
  descripcion TEXT,
  severidad VARCHAR(40),
  cvss DOUBLE,
  publicado VARCHAR(40),
  modificado VARCHAR(40),
  software VARCHAR(190),
  version VARCHAR(190),
  url VARCHAR(512),
  actualizado DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cve_software (
  cve_id VARCHAR(32) NOT NULL,
  software_id INT NOT NULL,
  PRIMARY KEY (cve_id, software_id),
  CONSTRAINT fk_cs_c FOREIGN KEY (cve_id) REFERENCES cve(id) ON DELETE CASCADE,
  CONSTRAINT fk_cs_s FOREIGN KEY (software_id) REFERENCES software(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Registro de actividad
CREATE TABLE IF NOT EXISTS eventos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tipo VARCHAR(40),
  texto VARCHAR(512),
  maquina_id INT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Configuración (idioma, modo de acceso, AD, SSL, token de cliente)
CREATE TABLE IF NOT EXISTS ajustes (
  clave VARCHAR(64) PRIMARY KEY,
  valor TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- El usuario administrador inicial (admin / admin) lo crea el servidor
-- en el primer arranque si la tabla está vacía; cámbialo desde Usuarios.
