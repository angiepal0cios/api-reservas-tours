# Versiones de dependencias

Revisado el 2026-11-26 contra el registro oficial de npm. Instalado con `--save-exact --ignore-scripts`.

| Componente | Versión | Publicada | Licencia | Integridad (package-lock, SHA-512) |
|---|---|---|---|---|
| Node.js | 26.13.1 (LTS) | — | MIT | — |
| express | 5.3.0 | 2026-10-09 | MIT | `sha512-qCqy1xSoaugxOD4IVHb1ZWdkvCF2W3aE2okKouWj8VwJ+ztskSiXoBnCSJqfKT+cVPJhuJqe9YLbY425+Zh00g==` |
| zod | 4.6.7 | 2026-10-12 | MIT | `sha512-g8W2D2kU6a8untc053fX1uVBKzM7yqAxW/3zwk83+6RyF2+SKOuV+c0wBDhUwzV1PaGapmZH+rmcUzPf+3CGwg==` |
| jsonwebtoken | 9.0.3 | 2025-12-04 | MIT | `sha512-MT/xP0CrubFRNLNKvxJ2BYfy53Zkm++5bX9dtuPbqAeQpTVe0MQTFhao8+Cp//EmJp244xt6Drw/GVEGCUj40g==` |

| @aws-sdk/client-dynamodb | 3.1167.0 | 2026-11-11 | Apache-2.0 | ver `package-lock.json` |
| @aws-sdk/lib-dynamodb | 3.1167.0 | 2026-11-11 | Apache-2.0 | ver `package-lock.json` |
| serverless-http | 4.0.0 | 2025-09-01 | MIT | ver `package-lock.json` |

El SDK de AWS publica versiones casi a diario: se fijó la más reciente con al menos 2 semanas (la última disponible era 3.1178.0).

**Herramientas:** AWS CLI 2.42.4, AWS SAM CLI 1.174.1. **Runtime de Lambda:** `nodejs24.x` (arm64).

**`npm audit` (2026-11-26):** 0 vulnerabilidades.

**GitHub Actions (revisado el 2026-12-15):** fijadas por commit, con al menos 2 semanas de publicadas.

| Acción | Versión | Publicada |
|---|---|---|
| actions/checkout | 7.0.1 | 2026-07-17 |
| actions/setup-node | 7.1.0 | 2026-10-07 |
| Node.js (en CI) | 24.23.0 (LTS, la misma línea que Lambda) | 2026-12-01 |

**`npm audit` (2026-12-15):** 0 vulnerabilidades.

## Dependencias que no se agregaron (porque Node ya lo trae)
- Base de datos: `node:sqlite` en lugar de Prisma o better-sqlite3.
- Hash de contraseñas: `crypto.scrypt` en lugar de bcrypt.
- Variables de entorno: `--env-file` en lugar de dotenv.
- Pruebas: `node:test` en lugar de Jest o Vitest.
- Recarga en desarrollo: `node --watch` en lugar de nodemon.

## Revisión periódica
- Ejecuta `.\revisar-dependencias.ps1` una vez al mes.
- En GitHub, Dependabot (`.github/dependabot.yml`) abrirá PRs con las actualizaciones.
