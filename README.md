# ✂️ Turnero — Sistema de reservas online

Aplicación web para que un negocio (peluquería, consultorio, profesional independiente) reciba reservas de turnos online y las gestione desde un panel de administración.

Proyecto final de **Desarrollo de Sistemas Web** — <Tu nombre y apellido>

## 🔗 Links

- **Front-End:** <https://turnero-blue.vercel.app/>
- **Back-End (API):** https://turnero-production-29ce2349.up.railway.app/api/health
- **Panel admin:** <https://turnero-blue.vercel.app/admin/login>
  - Usuario demo: `admin@turnero.com` / `admin123`

## ✨ Funcionalidades

**Clientes (sin registro)**
- Ver los servicios con duración y precio
- Reservar en 3 pasos: servicio → día y horario → datos
- Ver solo los horarios realmente disponibles
- Recibir un código para consultar o cancelar el turno

**Administrador (con login)**
- Agenda diaria con filtros por estado; confirmar o cancelar turnos
- ABM de servicios (con baja lógica)
- Configurar el horario de atención semanal
- Bloquear días (feriados, vacaciones)

## 🛠️ Tecnologías

| Capa | Tecnología | Deploy |
|---|---|---|
| Front-End | React + Vite + React Router | Vercel |
| Back-End | Node.js + Express | Railway |
| Base de datos | PostgreSQL (driver `pg`) | Railway |
| Autenticación | JWT + bcrypt | — |

## 🧠 Lógica principal

**Cálculo de disponibilidad** (`server/src/utils/slots.js`): para una fecha y un servicio:
1. Si la fecha es pasada o está bloqueada, no hay horarios.
2. Toma el horario de atención de ese día de la semana.
3. Genera horarios cada 30 minutos donde entre la duración del servicio.
4. Descarta los que se superponen con turnos existentes: `inicioA < finB && finA > inicioB`.
5. Si es hoy, descarta las horas que ya pasaron (con la hora de Argentina, porque el servidor corre en UTC).

**Reserva segura:** al crear un turno, el back recalcula la disponibilidad dentro de una **transacción** con un **advisory lock por fecha**. Así, si dos personas reservan el mismo horario al mismo tiempo, solo una lo consigue y la otra recibe un `409`.

## 🗄️ Modelo de datos

```
admins             (id, email, password_hash, nombre)
servicios          (id, nombre, duracion_min, precio, activo)
horarios_atencion  (id, dia_semana, hora_inicio, hora_fin)
bloqueos           (id, fecha, motivo)
turnos             (id, codigo, servicio_id → servicios, fecha, hora_inicio, hora_fin,
                    cliente_nombre, cliente_telefono, cliente_email, estado, creado_en)
```

## 📡 API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/servicios` | — | Servicios activos |
| GET | `/api/disponibilidad?fecha=&servicioId=` | — | Horarios libres |
| POST | `/api/turnos` | — | Crear reserva |
| GET | `/api/turnos/:codigo` | — | Consultar turno |
| PATCH | `/api/turnos/:codigo/cancelar` | — | Cancelar turno |
| POST | `/api/auth/login` | — | Login, devuelve JWT |
| GET / PATCH | `/api/admin/turnos` | JWT | Agenda / cambiar estado |
| GET / POST / PUT / DELETE | `/api/admin/servicios` | JWT | ABM de servicios |
| GET / PUT | `/api/admin/horarios` | JWT | Horario semanal |
| GET / POST / DELETE | `/api/admin/bloqueos` | JWT | Días bloqueados |

## 💻 Correr en local

Requisitos: Node 20+ y una base PostgreSQL.

```bash
# Back-End
cd server
npm install
cp .env.example .env   # completar DATABASE_URL y JWT_SECRET
npm run db:init        # crea tablas y datos de ejemplo
npm run dev            # http://localhost:3000

# Front-End (otra terminal)
cd client
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:3000
npm run dev            # http://localhost:5173
```

## 📁 Estructura

```
turnero/
├── client/          # React (Vite)
│   └── src/
│       ├── api/         # cliente fetch + helpers
│       ├── components/  # AdminNav, RutaProtegida
│       ├── context/     # AuthContext (JWT)
│       └── pages/       # Home, Reservar, MiTurno, admin/*
└── server/          # Node + Express
    └── src/
        ├── db/          # pool, schema.sql, init.js
        ├── middlewares/ # requireAuth (JWT)
        ├── routes/      # servicios, disponibilidad, turnos, auth, admin
        └── utils/       # slots (disponibilidad), tiempo, http
```