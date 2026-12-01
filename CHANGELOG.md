# Historial de Cambios (Changelog)

Todos los cambios notables de la plataforma del **Test Vocacional IES N.° 11** están documentados en este archivo.
El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y se adhiere al versionado semántico [SemVer](https://semver.org/lang/es/).

---

## [2.0.0] - 2026-12-01 — Oferta Educativa 2027 (Motor v3 + 14 PDFs + Producción Vercel/TiDB)

### Añadido
- **Catálogo Oficial Oferta Educativa 2027 (`2027.01-oferta-13`):**
  - Integración completa de las **13 Tecnicaturas Superiores activas** (3 años con título oficial, gestión estatal) agrupadas en las **6 Áreas Oficiales** del IES N.° 11 (*Salud y Atención a las Personas*, *Informática y Tecnología*, *Energía, Ambiente y Seguridad*, *Gastronomía y Cultura Alimentaria*, *Diseño e Indumentaria*, *Turismo y Servicios*).
  - Ingesta y publicación estática de los **14 PDFs oficiales** en `client/public/oferta-2027/` (cuadernillo institucional de `6,0 MB` + 13 folletos individuales), con planes de estudio completos de 1.º, 2.º y 3.er año, cargas horarias oficiales, resoluciones vigentes y contenido real sin plantillas genéricas.
  - Preservación de 7 carreras históricas en estado `retirada` y mapeo de alias (`LEGACY_NAME_ALIASES`) para retrocompatibilidad de analíticas y enlaces.
- **Motor Psicométrico v3 (`2027.01-v3-competencias`) e Instrumento `2027.01-escenarios-26`:**
  - Reemplazo del cuestionario RIASEC de 36 ítems por **26 situaciones laborales reales** redactadas en lenguaje claro y cercano (2 rondas intercaladas de 13: práctica directa `1,04` y contexto real `0,96`), con escala graduada de 4 niveles (`opt_0`..`opt_3`).
  - Grafo competencial 13D doblemente simétrico (`1,00` / `0,30` / `0,15`) de norma $L_2$ idéntica con atenuación suave por intensidad máxima.
  - Verificación estadística Monte Carlo ($N = 10.000$): Top-1 entre **7,36% y 8,12%** (ratios `0,96x`–`1,06x`), empates exactos **1,39%** y recuperación **13/13** de arquetipos puros.
- **Rediseño Web, Explorador 2027 y Mejoras UX/PDF:**
  - Nuevo componente `OfertaEducativa2027Section` con filtro por 6 áreas, visor curricular 1.º–3.er año (`CurriculumTabs`), modal de detalle, pestaña institucional (Res. Ministerial N.° 4483-E-17, Misión, Visión, 4 Valores, Equipo de Gestión) y acceso directo a WhatsApp `3886014588` y Facebook oficial.
  - Persistencia de avance en `sessionStorage`, atajos de teclado `1..4` en PC, estimador de tiempo restante, recuperación ante cero señal, tabla comparativa `table-fixed` sin desbordes y 4 descargas diferenciadas (PDF personalizado, PDF de carrera, Folleto 2027 y Tarjeta Social QR).
- **Compatibilidad Dual de Producción (Vercel Hobby + TiDB Cloud Starter + Express):**
  - Adaptador Serverless `api/trpc/[trpc].ts`, endurecimiento de CORS *same-origin* (`corsOrigin.ts`), desacoplamiento total de Vite en producción (`server/_core/static.ts`), pool `mysql2` con TLSv1.2+ condicional, sembrado perezoso memoizado de admin y migración `DEFAULT CURRENT_TIMESTAMP` para TiDB Cloud.
  - Reescritura de `getAggregatedAnalytics` con subconsultas derivadas compatibles con `ONLY_FULL_GROUP_BY` en TiDB Cloud y exportación multigeneracional (v1/v2/v3) en `FactRespuestas`.
- **Documentación Oficial 2027:**
  - Incorporación en `docs/` de `PRD_2027.md`, `FICHA_TECNICA_Y_PONDERACION_V3.md`, `MANUAL_OPERACION_Y_DATOS_2027.md` y `RESUMEN_EJECUTIVO_IES11_2027.md`.

### Corregido
- Error de React `#310` (*Rendered more hooks than during the previous render*) en `client/src/pages/admin/Dashboard.tsx`.
- Conteo en `0` en `/admin` sobre TiDB Cloud causado por incompatibilidad de `ONLY_FULL_GROUP_BY` con expresiones JSON.
- Detección multigeneracional en `formatFactRespuestasRows` para cohortes mixtas v2 (36 ítems) y v3 (26 ítems).
- Suite completa de pruebas automatizadas actualizada y verificada: **20 archivos / 76 tests en verde**.

---

## [1.4.0] - 2026-10-12

### Añadido
- **Modelo Dimensional para Power BI (S7 / AG-13):**
  - Procedimiento `exportCsv` en formato largo con tres tablas de hechos relacionales normalizadas: `FactEvaluaciones` (15 columnas), `FactAfinidades` (8 columnas) y `FactRespuestas` (7 columnas).
  - Protección en origen contra inyección de fórmulas CSV (CWE-1236) anteponiendo apóstrofe (`'`) a caracteres `=`, `+`, `-`, `@`.
  - Procesamiento por lotes en servidor (chunks de 500 registros) para streaming eficiente con bajo uso de memoria RAM.
  - Menú de descarga en interfaz de usuario (`Dashboard.tsx`) con descargas individuales y lote completo para Power BI.
- **Analítica Agregada con Supresión de Privacidad (S6 / AG-12):**
  - Agregaciones directas en base de datos con Drizzle SQL (`db.select({ count: sql... }).groupBy(...)`).
  - Filtro por versión de catálogo (`2026.08-legado-19`, `2026.08-oficial-18`, `2026.10-oficial-17` y consolidado).
  - Supresión estadística primaria ($N < 3$) y supresión complementaria obligatoria en demografía, agrupando datos en *"Otros / No revelado"*.
- **Presentación en Bandas y Detección de Empates (AG-11):**
  - Mapeo de puntajes crudos a bandas cualitativas de afinidad (*Afinidad Alta*, *Media*, *Exploratoria*).
  - Detección explícita y visualización con etiqueta de *"Empate"* en el Top 3 ante igualdad matemática previa al desempate alfabético.
  - Barras proporcionales reales en UI, PDF y tarjeta social sin pisos artificiales forzados.
- **Rendimiento, Lazy Loading y Accesibilidad Móvil (AG-10):**
  - Carga bajo demanda (*dynamic import*) de `jspdf`, `html2canvas` y `html-to-image`, reduciendo el bundle inicial en más de 600 kB.
  - Habilitación de gestos táctiles pellizcar para hacer zoom (*pinch-to-zoom*) en dispositivos móviles al remover `maximum-scale=1`.
  - Soporte para la preferencia del sistema operativo `prefers-reduced-motion` en animaciones de revelación.
  - Touch targets optimizados a un tamaño mínimo de 44×44 píxeles.
- **Seguridad y Control de Acceso por Roles (S2 / AG-09):**
  - Separación de procedimientos tRPC en `viewerProcedure` (solo lectura de analíticas) y `adminProcedure` (exportación, borrado y reinicio).
  - Tokens JWT firmados con HMAC-SHA256 almacenados en cookies seguras `ies11_admin_token` (`HttpOnly`, `SameSite=Lax`, `Secure`).
  - Rate limiting adaptativo contra ataques de fuerza bruta en endpoints administrativos.
  - Procedimiento de derecho al olvido `deleteAssessment` (borrado individual por ID) con bitácora inmutable en `vocational_admin_actions`.
- **Evolución del Catálogo y Trazabilidad (AG-04 a AG-08):**
  - Identificadores canónicos y estables normalizados (`ts_*`) para todas las tecnicaturas, preguntas (`q_*`) y opciones (`opt_*`).
  - Incorporación de *TS en Acompañamiento Terapéutico* con estado `pendiente_de_modelado`.
  - Retiro formal de *TS en Guía de Turismo* y *TS en Museología y Gestión Patrimonial* con estado `retirada`.
  - Catálogo oficial vigente de 17 tecnicaturas (`2026.10-oficial-17`).
- **Autonomía y Desacoplamiento Local:**
  - Migración completa fuera de dependencias de entornos externos como Manus hacia una infraestructura independiente.
  - Integración de assets locales (logo IES 11 en `/ies11-logo.png`, iconos SVG, fuentes).
  - Plantilla de variables de entorno [.env.example](file:///.env.example) para despliegue estándar con MySQL.
- **Borrador Metodológico v2:**
  - Diseño psicométrico de 36 micro-actividades balanceadas (6 por factor RIASEC) con escala Likert de 5 puntos y normalización Z-score.
  - Suite de simulación Monte Carlo con 10.000 evaluaciones sintéticas para verificación de estabilidad distributiva.

### Cambiado
- Política de privacidad en base de datos: adopción del modelo **Zero-PII** en modo permanente, donde `firstName` y `lastName` nunca se escriben en base de datos.
- Reestructuración de la documentación técnica en `docs/` (`ARQUITECTURA.md`, `GOBIERNO_DE_DATOS.md`, `OPERACION_Y_MANTENIMIENTO.md`, `ANALISIS_REPRODUCIBLE.md`, `METODOLOGIA.md`).

---

## [1.0.0] - 2026-08-20

### Versión Inicial (Expo Educativa 2026)
- Cuestionario situacional de 14 preguntas utilizado durante la Expo Educativa 2026 en San Salvador de Jujuy.
- Catálogo histórico de 19 tecnicaturas del IES N.° 11.
- Cálculo de vector RIASEC y ranking Top 3 de afinidad vocacional.
- Exportación en CSV ancho de 100 columnas.
- Generación de informe en PDF y tarjeta social PNG.
- Modo de archivo histórico (`INSTANCE_MODE="historical"`).
