# API de Reservas de Tours

API REST para un sistema de reservas de tours turísticos en Perú. La hice para practicar **Node.js, Express, Docker y AWS serverless**.

**Stack:** Node.js 26 · Express 5 · Zod · JWT · SQLite (`node:sqlite`)

## Funcionalidades
- Registro e inicio de sesión con **JWT**; contraseñas con hash **scrypt**
- Roles: `customer` y `admin` (solo el admin crea, edita y elimina tours)
- Catálogo de tours con **filtro por ubicación y paginación**
- Reservas con **control de cupos por fecha**, cálculo del precio total y cancelación
- Validación de todas las entradas con **Zod** y errores en JSON con códigos HTTP correctos

## Arquitectura

Arquitectura por capas, organizada por módulo (`auth`, `tours`, `bookings`, `users`):

```
Petición → routes → middlewares (auth, validate) → controller → service → repository → SQLite
```

| Capa | Responsabilidad |
|---|---|
| **routes** | Define las URLs y qué middlewares se aplican |
| **middlewares** | Autenticación JWT, roles, validación con Zod, manejo de errores |
| **controller** | Lee la petición y devuelve la respuesta. Sin lógica de negocio |
| **service** | Reglas de negocio (cupos, fechas, permisos). No conoce HTTP ni SQL |
| **repository** | Único lugar con SQL. Cambiar de base de datos solo toca esta capa |

Es el mismo patrón Controller → Service → Repository que se usa en Laravel.

```
src/
├── app.js              # Arma la app Express
├── server.js           # Arranca el servidor
├── config.js           # Variables de entorno
├── db/                 # Conexión, esquema y datos iniciales
├── middlewares/        # auth, validate, errorHandler
├── utils/              # password (scrypt), HttpError
└── modules/
    ├── auth/           # routes, controller, service, schemas
    ├── users/          # repository
    ├── tours/          # routes, controller, service, repository, schemas
    └── bookings/       # routes, controller, service, repository, schemas
```

## Cómo ejecutarlo

Requisitos: Node.js 24 o superior.

```bash
npm install
cp .env.example .env    # en PowerShell: Copy-Item .env.example .env
npm run dev
```

La API queda en `http://localhost:3000`. Al iniciar crea el usuario admin definido en `.env` y 4 tours de ejemplo.

Para probarla, abre [`peticiones.http`](peticiones.http) en VS Code con la extensión **REST Client**.

## Endpoints

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/health` | Público | Estado de la API |
| POST | `/api/auth/register` | Público | Crear cuenta |
| POST | `/api/auth/login` | Público | Iniciar sesión (devuelve el token) |
| GET | `/api/auth/me` | Usuario | Mi perfil |
| GET | `/api/tours?location=&page=&limit=` | Público | Listar tours |
| GET | `/api/tours/:id` | Público | Ver un tour |
| POST | `/api/tours` | Admin | Crear tour |
| PUT | `/api/tours/:id` | Admin | Actualizar tour |
| DELETE | `/api/tours/:id` | Admin | Eliminar tour (si no tiene reservas) |
| POST | `/api/bookings` | Usuario | Reservar |
| GET | `/api/bookings/me` | Usuario | Mis reservas |
| PATCH | `/api/bookings/:id/cancel` | Usuario | Cancelar una reserva propia |

## Próximos pasos
- [ ] Frontend en React o Vue
- [ ] Docker + PostgreSQL con `docker compose`
- [ ] Despliegue serverless en AWS (Lambda + API Gateway + DynamoDB)
- [ ] Pruebas automatizadas
