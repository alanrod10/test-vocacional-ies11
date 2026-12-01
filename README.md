# Test Vocacional IES N.° 11 — Oferta Educativa 2027

> **Plataforma Institucional de Orientación Vocacional y Exploración Curricular («De Jujuy al Mundo»).** Aplicación web pública en producción para el **Instituto de Educación Superior N.° 11** (San Salvador de Jujuy, Argentina · Res. Ministerial N.° 4483-E-17).
>
> **Producción:** [https://test-vocacional-ies11.vercel.app/](https://test-vocacional-ies11.vercel.app/)

La plataforma acompaña a estudiantes secundarios y adultos en la elección informada de su carrera superior mediante un **cuestionario situacional de 26 escenarios reales (3 a 4 minutos)** impulsado por el **Motor Psicométrico v3**, un **Explorador interactivo de las 13 Tecnicaturas Superiores Oficiales 2027** (con planes de estudio de 1.º a 3.er año y **14 folletos PDF descargables**) y un **Panel Institucional (`/admin`)** con analítica agregada en vivo, privacidad **Zero-PII** y exportación dimensional lista para **Power BI**.

---

## Alcance Funcional (Versión 2.0.0 · Oferta 2027)

| Área | Implementación Vigente en Producción |
| :--- | :--- |
| **Oferta Educativa 2027** | Catálogo oficial `2027.01-oferta-13`: **13 Tecnicaturas Superiores activas** (3 años · título oficial · gestión estatal) organizadas en **6 Áreas Oficiales**, más 7 perfiles históricos preservados como `retirada` para trazabilidad analítica. |
| **14 PDFs Oficiales** | Cuadernillo institucional general (`6,0 MB`) y los 13 folletos individuales alojados en `client/public/oferta-2027/` con cabeceras `application/pdf` y descarga directa desde el explorador y resultados. |
| **Motor Psicométrico v3** | Cuestionario `2027.01-escenarios-26` (26 situaciones reales en 2 rondas intercaladas de 13, escala graduada `opt_0..opt_3`) y motor `2027.01-v3-competencias` (grafo competencial 13D doblemente simétrico de norma $L_2$ idéntica). Verificado en Monte Carlo ($N = 10.000$): Top-1 entre **7,36% y 8,12%**, ratios **0,96x–1,06x**, empates **1,39%** y recuperación **13/13**. |
| **Resultados y 4 Descargas** | Bandas cualitativas (*Afinidad Alta*, *Media*, *Baja*), detección explícita de empates, plan de estudios por año y 4 descargas diferenciadas: Informe Personalizado PDF (`jsPDF`), PDF Oficial de la Carrera, Folleto General 2027 y Tarjeta Social PNG con QR. |
| **Privacidad Zero-PII** | `firstName` y `lastName` solo existen en memoria del navegador para el PDF/tarjeta y se persisten siempre como `null` en TiDB/MySQL. Supresión estadística primaria y complementaria ($N < 3$) en backend y umbral demográfico $N \ge 5$ en `/admin`. |
| **Modelo Dimensional Power BI** | Exportación en formato largo de `FactEvaluaciones` (15 col.), `FactAfinidades` (8 col.) y `FactRespuestas` (7 col.), retrocompatible con cohortes v1/v2/v3 y protegida contra inyección CSV (CWE-1236). |
| **Compatibilidad Dual** | **Plan A Principal:** Vercel Hobby (SPA CDN + Serverless `api/trpc/[trpc].ts`) + **TiDB Cloud Starter** (MySQL 8.0 TLS 1.2+). **Plan B Respaldo:** Express monolítico (`pnpm build && pnpm start`) desacoplado de Vite. |

---

## Estructura del Repositorio

```text
test-vocacional-ies11/
├── api/trpc/[trpc].ts         # Adaptador Serverless Node para Vercel (CORS, seguridad, tRPC)
├── client/                    # Interfaz React 19, Tailwind CSS 4, Explorador 2027 y 14 PDFs en public/oferta-2027/
├── server/                    # Express, routers tRPC v11, pool mysql2 TLS, JWT HttpOnly y privacidad N < 3
├── shared/                    # Catálogo oficial 2027, 26 escenarios, Motor v3 y simulación Monte Carlo
├── drizzle/                   # Esquema relacional MySQL/TiDB y migraciones SQL
├── scripts/                   # Simulaciones Monte Carlo, piloto sintético y auditorías
├── docs/                      # PRD 2027, Ficha Técnica v3, Manual Operativo, Resumen Ejecutivo y guías
├── vercel.json                # Rewrites SPA y cabeceras HTTP para /oferta-2027/*.pdf
├── CHANGELOG.md               # Historial de versiones (incluye v2.0.0 — Oferta 2027)
└── README.md                  # Este documento
```

---

## Puesta en Marcha Local y Validación

### Requisitos Previos
- **Node.js** `>= 20.11.0` (recomendado Node 22, ver `.nvmrc`)
- **pnpm** `10.x`
- **TiDB Cloud Starter** o **MySQL 8.0 / XAMPP** local

### Comandos Principales

```bash
# 1. Instalar dependencias
pnpm install

# 2. Configurar variables de entorno (.env a partir de .env.example)
cp .env.example .env

# 3. Sincronizar esquema y ejecutar en desarrollo
pnpm db:push
pnpm dev

# 4. Compuertas de calidad antes de desplegar
pnpm check               # Verificación estricta de TypeScript (0 errores)
pnpm exec vitest run     # Suite completa: 20 archivos / 76 tests en verde
pnpm build               # Compila SPA (dist/public) y servidor Express (dist/index.js sin Vite)
```

---

## Documentación Oficial 2027 (`docs/`)

| Documento | Contenido |
| :--- | :--- |
| [PRD 2027](docs/PRD_2027.md) | Requisitos de producto v2.0, perfiles de usuario, KPIs, RF/RNF y roadmap 2027–2028. |
| [Ficha Técnica y Ponderación v3](docs/FICHA_TECNICA_Y_PONDERACION_V3.md) | Arquitectura Vercel/TiDB, esquema SQL, modelo matemático 13D, Monte Carlo $N=10.000$ y las 26 situaciones. |
| [Manual de Operación y Datos](docs/MANUAL_OPERACION_Y_DATOS_2027.md) | Operación de `/admin`, supresión $N<3$ / $N\ge 5$, diccionario Power BI de 3 CSVs, variables Vercel y mantenimiento. |
| [Resumen Ejecutivo IES N.° 11](docs/RESUMEN_EJECUTIVO_IES11_2027.md) | Síntesis institucional para autoridades sobre alcance, equidad, privacidad y operación a costo $0. |
| [Historial de Cambios](CHANGELOG.md) | Registro completo de versiones (`v1.0.0`, `v1.4.0` y `v2.0.0`). |
| [Seguridad](SECURITY.md) | Políticas de manejo de secretos, CORS, JWT, rate limiting y prevención CWE-1236. |

---

## Autoría Institucional

**Desarrollado por Alan Bustamante · TS en Ciencia de Datos e IA — IES N.° 11**  
Consultas institucionales IES N.° 11: WhatsApp / Tel. `3886014588` · Facebook: *Instituto de Educación Superior N11* · Alvear 1151, San Salvador de Jujuy.
