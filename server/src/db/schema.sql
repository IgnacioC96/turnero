DROP TABLE IF EXISTS turnos, bloqueos, horarios_atencion, servicios, admins;

CREATE TABLE admins (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nombre        VARCHAR(80) NOT NULL
);

CREATE TABLE servicios (
  id           SERIAL PRIMARY KEY,
  nombre       VARCHAR(80) NOT NULL,
  duracion_min INT NOT NULL CHECK (duracion_min > 0 AND duracion_min % 30 = 0),
  precio       NUMERIC(10,2) NOT NULL DEFAULT 0,
  activo       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE horarios_atencion (
  id          SERIAL PRIMARY KEY,
  dia_semana  SMALLINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6), -- 0 = domingo
  hora_inicio TIME NOT NULL,
  hora_fin    TIME NOT NULL,
  CHECK (hora_fin > hora_inicio)
);

CREATE TABLE bloqueos (
  id     SERIAL PRIMARY KEY,
  fecha  DATE UNIQUE NOT NULL,
  motivo VARCHAR(120)
);

CREATE TABLE turnos (
  id               SERIAL PRIMARY KEY,
  codigo           VARCHAR(8) UNIQUE NOT NULL,
  servicio_id      INT NOT NULL REFERENCES servicios(id),
  fecha            DATE NOT NULL,
  hora_inicio      TIME NOT NULL,
  hora_fin         TIME NOT NULL,
  cliente_nombre   VARCHAR(80) NOT NULL,
  cliente_telefono VARCHAR(30) NOT NULL,
  cliente_email    VARCHAR(120),
  estado           VARCHAR(12) NOT NULL DEFAULT 'pendiente'
                   CHECK (estado IN ('pendiente', 'confirmado', 'cancelado')),
  creado_en        TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_turnos_fecha ON turnos(fecha);