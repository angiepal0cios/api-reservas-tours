# API de Reservas de Tours

[![CI](https://github.com/angiepal0cios/api-reservas-tours/actions/workflows/ci.yml/badge.svg)](https://github.com/angiepal0cios/api-reservas-tours/actions/workflows/ci.yml)

API REST para un sistema de reservas de tours turísticos en Perú. La hice para practicar **Node.js, Express, Docker y AWS serverless**.

**Stack:** Node.js · Express 5 · Zod · JWT · SQLite (`node:sqlite`) · **AWS Lambda · API Gateway · DynamoDB · SAM**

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

## Despliegue en AWS (serverless)

La misma app de Express corre en **AWS Lambda**, detrás de **API Gateway (HTTP API)**, con los datos en **DynamoDB**. Toda la infraestructura está escrita como código en [`template.yaml`](template.yaml) (**AWS SAM**).

```
Navegador → API Gateway (HTTP API) → Lambda (Express + serverless-http) → DynamoDB
```

**Dos bases de datos, el mismo código.** La variable `DB_DRIVER` elige los repositorios:

| `DB_DRIVER` | Dónde | Repositorios |
|---|---|---|
| `sqlite` (por defecto) | Tu computadora | `src/repositories/sqlite/` |
| `dynamodb` | AWS Lambda | `src/repositories/dynamodb/` |

Los servicios, controladores y rutas no cambian: solo cambia la capa de repositorios.

**Tablas de DynamoDB**

| Tabla | Clave | Índices | Para qué |
|---|---|---|---|
| `users` | `id` | `email-index` | Usuarios; el índice permite buscar por correo en el login |
| `tours` | `id` | — | Catálogo |
| `bookings` | `id` | `user-index`, `tour-index` | Reservas; "mis reservas" y "¿el tour tiene reservas?" |
| `counters` | `name` | — | Ids numéricos (DynamoDB no tiene AUTOINCREMENT) |
| `slots` | `tourId#fecha` | — | Cupos ocupados por tour y fecha |

**Decisiones técnicas**
- **Cupos sin carreras:** sumar los cupos y guardar la reserva van en una sola **transacción con condición** (`TransactWriteItems`). Si dos personas toman el último cupo al mismo tiempo, DynamoDB rechaza a una.
- **Desnormalización:** como en NoSQL no hay JOIN, la reserva guarda una copia del título del tour.
- **Permisos mínimos (IAM):** la Lambda solo puede leer y escribir en sus 5 tablas.
- **Secretos:** la clave JWT se pasa como parámetro `NoEcho`. En un entorno real iría en AWS Secrets Manager.
- **Catálogo:** se lee completo y se pagina en memoria porque es pequeño. Con miles de tours convendría un índice por ubicación o OpenSearch.

**Cómo desplegar**

Requisitos: AWS CLI (con `aws login`), AWS SAM CLI y un archivo `.env.aws` (no se sube a Git) con `JWT_SECRET`, `TABLE_PREFIX`, `AWS_REGION` y los datos del admin.

```bash
.\deploy.ps1              # construye y despliega con SAM
npm run seed:aws          # carga el admin y los tours de ejemplo en DynamoDB
```

## Pruebas

```bash
npm test
```

Son pruebas de integración: levantan la API completa con una base SQLite en memoria y le hacen peticiones HTTP reales. Usan `node:test`, que ya viene con Node, así que no agregan dependencias.

| Archivo | Qué comprueba |
|---|---|
| `test/auth.test.js` | Registro, login, tokens alterados y que nadie pueda registrarse como admin |
| `test/tours.test.js` | Permisos, validación, filtros y que la búsqueda no permita inyección SQL |
| `test/bookings.test.js` | Precio calculado en el servidor, cupos, cancelación y privacidad entre usuarios |

**Integración continua:** [GitHub Actions](.github/workflows/ci.yml) corre las pruebas y `npm audit` en cada pull request y en cada cambio a `main`.

**Lo que aún no cubren:** los repositorios de DynamoDB. Las pruebas usan SQLite, donde las reservas de un mismo proceso se atienden una por una; la transacción condicional de DynamoDB necesita su propia prueba.

## Próximos pasos
- [x] Frontend en React ([web-reservas-tours](https://github.com/angiepal0cios/web-reservas-tours))
- [x] Despliegue serverless en AWS (Lambda + API Gateway + DynamoDB)
- [ ] Reseñas con análisis de sentimiento (Amazon Transcribe + Comprehend)
- [ ] Docker + `docker compose`
- [x] Pruebas automatizadas e integración continua (GitHub Actions)
- [ ] Probar los repositorios de DynamoDB con DynamoDB Local
