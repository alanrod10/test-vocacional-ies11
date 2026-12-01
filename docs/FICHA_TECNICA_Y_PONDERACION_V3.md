# Ficha Técnica Integral y Sistema de Ponderación Psicométrica (Motor v3)
## Plataforma de Orientación Vocacional · Oferta Educativa 2027 — IES N.° 11 (Jujuy)

---

## Parte I — Ficha Técnica del Sistema

### 1. Identificación General

| Atributo | Especificación Real en Producción |
| :--- | :--- |
| **Nombre del Sistema** | Test Vocacional Institucional IES N.° 11 |
| **Versión de Lanzamiento** | `2.0.0` (Oferta Educativa 2027) |
| **Versión de Catálogo (`CATALOG_VERSION`)** | `2027.01-oferta-13` (13 Tecnicaturas activas · 7 históricas retiradas · 6 Áreas Oficiales) |
| **Versión de Cuestionario (`QUESTIONNAIRE_VERSION`)** | `2027.01-escenarios-26` (26 situaciones reales · escala 0..3) |
| **Versión del Motor (`ENGINE_VERSION`)** | `2027.01-v3-competencias` (Vectores 13D simétricos + proyección RIASEC) |
| **URL de Producción** | `https://test-vocacional-ies11.vercel.app/` |
| **Repositorio GitHub** | `https://github.com/alanrod10/test-vocacional-ies11.git` (rama `main`) |
| **Entorno de Ejecución** | Node.js `>= 20.11.0` (`.nvmrc`: `22`) · TypeScript `5.9.3` · pnpm `10.x` |
| **Licencia / Autoría** | MIT · Desarrollado por Alan Bustamante · TS en Ciencia de Datos e IA — IES N.° 11 |

---

### 2. Arquitectura Tecnológica y Flujo de Petición

| Capa | Tecnologías y Módulos Clave |
| :--- | :--- |
| **Frontend (SPA)** | React `19.2.1`, Vite `7.1.7`, Tailwind CSS `4.1.14`, Radix UI / shadcn, Framer Motion `12.23`, Wouter `3.3.5`, Recharts `2.15`, `jsPDF 4.2` (lazy), `html-to-image` (lazy), `qrcode`. |
| **API y Tipado End-to-End** | tRPC `11.6.0` + SuperJSON + Zod `4.1.12`. Adaptador Serverless `api/trpc/[trpc].ts` (Plan A — Vercel Hobby) y servidor Express `4.21` con `server/_core/static.ts` sin Vite (Plan B — Render/VPS). |
| **ORM y Persistencia** | Drizzle ORM `0.44.5` + `mysql2 3.15` (pool explícito: `connectionLimit: 5`, `maxIdle: 2`, `idleTimeout: 60000 ms`, `enableKeepAlive: true`, TLS $\ge 1.2$ condicional para hosts remotos). |
| **Base de Datos** | **TiDB Cloud Starter** (compatible MySQL 8.0, serverless, cifrado TLS 1.2+ obligatorio) y compatibilidad local con MySQL/XAMPP (`localhost` sin TLS). |
| **Calidad y Verificación** | Vitest `2.1.4` (**20 archivos / 76 pruebas automatizadas**), `tsc --noEmit` en modo `strict: true`. |

#### Diagrama de Arquitectura y Flujo de Petición

```text
+---------------------------------------------------------------------------------+
|                         NAVEGADOR DEL USUARIO (Móvil / PC)                      |
|  - SPA React 19 (Home, Explorador 2027, Test 26 ítems, Resultados, /admin)      |
|  - Nombre/Apellido solo en RAM local (PDF personalizado y Tarjeta PNG QR)       |
|  - Persistencia de progreso en sessionStorage                                   |
+----------------------------------------+----------------------------------------+
                                         | HTTPS (Same-Origin / CORS estricto)
                                         v
+---------------------------------------------------------------------------------+
|                      VERCEL EDGE CDN & SERVERLESS RUNTIME                       |
|  1. Estáticos CDN: dist/public/* + 14 PDFs oficiales en /oferta-2027/*.pdf      |
|     (Headers: Content-Type: application/pdf, Content-Disposition: inline)       |
|  2. Serverless Function: api/trpc/[trpc].ts                                     |
|     - Validación de secretos, cabeceras de seguridad, CORS (corsOrigin.ts)      |
|     - Rate limit submit (60 req/min IP) y login admin (5 fallos / 15 min)       |
|     - Autenticación JWT HS256 en cookie HttpOnly 'admin_session' (24h)          |
|     - Sembrado perezoso memoizado de admin inicial (ensureInitialAdminSeeded)   |
+----------------------------------------+----------------------------------------+
                                         | MySQL Protocol sobre TLSv1.2+ (Pool=5)
                                         v
+---------------------------------------------------------------------------------+
|                         TiDB CLOUD STARTER (MySQL 8.0)                          |
|  - vocational_assessments (Zero-PII: firstName=NULL, lastName=NULL)             |
|  - admin_users (bcryptjs)  |  vocational_admin_actions (bitácora inmutable)     |
|  - Consultas agregadas con subconsultas derivadas (ONLY_FULL_GROUP_BY safe)     |
+---------------------------------------------------------------------------------+
```

---

### 3. Esquema de Base de Datos (`drizzle/schema.ts`) y Política Zero-PII

Todas las columnas de fecha utilizan `DEFAULT CURRENT_TIMESTAMP` (compatibilidad nativa con TiDB Cloud y MySQL local).

| Tabla | Propósito | Columnas Principales |
| :--- | :--- | :--- |
| **`vocational_assessments`** | Almacena evaluaciones vocacionales anónimas y snapshots de afinidad. | `id` (PK), `firstName` (`NULL`), `lastName` (`NULL`), `age`, `ageGroup`, `sex`, `studyIntent`, `locality`, `educationStatus`, `dataConsent`, `resultProgram`, `resultArea`, `selections` (JSON), `scoreSnapshot` (JSON), `questionnaireVersion`, `catalogVersion`, `engineVersion`, `createdAt`. |
| **`admin_users`** | Credenciales de acceso al panel `/admin` por rol. | `id` (PK), `username` (UNIQUE), `passwordHash` (`bcryptjs`), `role` (`viewer` \| `admin`), `createdAt`. |
| **`vocational_admin_actions`** | Bitácora inmutable de auditoría de eventos administrativos. | `id` (PK), `action`, `outcome` (`success` \| `denied`), `actor`, `ipAddress`, `metadata` (JSON), `createdAt`. |
| **`users`** | Tabla base de usuarios reservada para compatibilidad de esquema. | `id` (PK), `openId` (UNIQUE), `name`, `email`, `loginMethod`, `role` (`user` \| `admin`), `createdAt`, `updatedAt`, `lastSignedIn`. |

#### Política Zero-PII y Endurecimiento TiDB Cloud
- **Qué se persiste:** Rango etario/edad, sexo, localidad, situación educativa, intención de estudio, consentimiento (`true`), respuestas codificadas (`q_* -> opt_*`), ranking `scoreSnapshot` y versiones (`catalogVersion`, `questionnaireVersion`, `engineVersion`).
- **Qué NUNCA se persiste:** `firstName` y `lastName` se fuerzan explícitamente a `null` en `server/routers.ts` antes de llamar a `createVocationalAssessment`.
- **Compatibilidad TiDB `ONLY_FULL_GROUP_BY`:** En `server/db.ts` (`getAggregatedAnalytics`), las agregaciones sobre expresiones JSON (`JSON_EXTRACT`) se resuelven mediante **subconsultas derivadas** (`FROM (SELECT ... AS program) AS sub GROUP BY sub.catalog_version, sub.program`), ejecutadas en 2 olas de 5 consultas paralelas ($\le$ `connectionLimit: 5`), con respaldo defensivo en memoria en `server/routers.ts` si el motor SQL retornara error.

---

## Parte II — Sistema de Ponderación y Motor Psicométrico v3

### 4. Diagnóstico del Problema Resuelto (Motor v2 vs. Motor v3)

En la iteración anterior (**Motor v2**, 36 ítems RIASEC sobre 18 carreras), proyectar 18 tecnicaturas sobre solo **6 ejes RIASEC** generaba colisiones geométricas severas en el cono positivo $\mathbb{R}^6_{\ge 0}$: carreras ubicadas en el interior del poliedro (como Enfermería) quedaban estructuralmente eclipsadas por perfiles en vértices extremos.

| Métrica de Paridad ($N = 10.000$) | Motor v2 (6 ejes RIASEC · 18 TS) | Motor v3 (13 núcleos · 13 TS · 2027) | Mejora Lograda |
| :--- | :---: | :---: | :--- |
| **Mínimo Top-1 %** | `0,09%` *(Enfermería bloqueada)* | **`7,36%`** *(Turismo)* | Erradicación total del bloqueo estructural |
| **Máximo Top-1 %** | `20,42%` *(Cocinas sobrerrepresentada)* | **`8,12%`** *(Energías Renovables)* | Dispersión total de apenas `0,76` puntos porcentuales |
| **Rango de Ratio vs. Uniforme** | `0,02x` a `3,68x` | **`0,96x` a `1,06x`** | Prácticamente idéntico al ideal teórico `1,00x` |
| **Empates Exactos en 1.er Lugar** | `10,15%` | **`1,39%`** | Reducción del **86,3%** en empates |
| **Recuperación de Arquetipos Puros** | Parcial (colisiones en Salud) | **`13 / 13` (100%)** | Toda carrera gana nítidamente con su perfil |

---

### 5. Diseño del Instrumento (`2027.01-escenarios-26`)

- **Estructura en 2 rondas intercaladas de 13 ítems:** Cada una de las 13 tecnicaturas posee exactamente **2 situaciones reales**:
  - **Ronda 1 (Ítems 1 a 13 — `task`):** Acción y práctica técnica directa (factor de rol $f_{\text{task}} = 1{,}04$).
  - **Ronda 2 (Ítems 14 a 26 — `context`):** Resolución de un problema en contexto real jujeño (factor de rol $f_{\text{context}} = 0{,}96$).
  - La distancia entre el ítem 1 y el ítem 2 de una misma carrera es siempre $\ge 11$ preguntas, minimizando el efecto de arrastre y alternando Salud con las demás áreas.
- **Escala graduada de 4 niveles (sin punto medio ambiguo):**
  - `opt_0` = **"No es para mí"** (peso $w = 0$, marcada como `neutral: true`, cero señal).
  - `opt_1` = **"Me interesa poco"** (peso $w = 1$).
  - `opt_2` = **"Me interesa bastante"** (peso $w = 2$).
  - `opt_3` = **"¡Me encantaría hacerlo!"** (peso $w = 3$).
  - *Justificación psicométrica:* Al eliminar el punto neutral intermedio ambiguo («Ni sí ni no») y usar una escala ordinal unipolar de intensidad (`0..3`), cada respuesta aporta gradación fina sin sesgar hacia el centro, y la leve asimetría `1,04` / `0,96` (cuya suma máxima por núcleo sigue siendo exactamente $3 \times 1{,}04 + 3 \times 0{,}96 = 6{,}00$) rompe empates triviales entre práctica directa y contexto.

---

### 6. Modelo Matemático Exacto (`shared/vocational.ts`)

#### 6.1. Vector de Competencias del Usuario $u \in [0, 6]^{13}$ y Proyección RIASEC
Para cada núcleo competencial $k \in \{1, \dots, 13\}$ (`COMPETENCY_KEYS`):
$$u_k = w_{k,\text{task}} \cdot 1{,}04 + w_{k,\text{context}} \cdot 0{,}96 \in [0, 6]$$
Adicionalmente, cada situación conserva pesos RIASEC auxiliares que alimentan `getInterestProfile` para trazabilidad orientativa secundaria sin interferir en la paridad del ranking principal.

#### 6.2. Matriz de Perfiles de las 13 Carreras (Grafo Doblemente Simétrico)
Cada tecnicatura $j$ se representa mediante un vector $p^{(j)} \in \mathbb{R}^{13}$ construido por `buildSymmetricCompetencyVector(k)`:
- Peso **`1,00`** en su núcleo competencial propio $k$.
- Peso **`0,30`** en su vecino afín primario (`PRIMARY_AFFINITY_NEIGHBOR[k]`).
- Peso **`0,15`** en su vecino afín secundario (`SECONDARY_AFFINITY_NEIGHBOR[k]`).
- Peso **`0,00`** en los 10 núcleos restantes.

Como cada núcleo aparece exactamente una vez con `1,00`, una vez como vecino `0,30` y una vez como vecino `0,15`, **todas las 13 carreras tienen exactamente la misma norma euclidiana $L_2$**:
$$\|p^{(j)}\|_2 = \sqrt{1{,}00^2 + 0{,}30^2 + 0{,}15^2} = \sqrt{1{,}1125} \approx 1{,}054751$$

| # | Núcleo (`key`) | Tecnicatura Superior Oficial 2027 | Propio (`1,00`) | Afín Primario (`0,30`) | Afín Secundario (`0,15`) | Norma $L_2$ |
| :-: | :--- | :--- | :--- | :--- | :--- | :-: |
| 1 | `enfermeria` | TS en Enfermería | `enfermeria` | `aps` | `gerontologia` | `1,0548` |
| 2 | `aps` | TS en Agente Sanitario y Promotor de la Salud | `aps` | `gerontologia` | `at` | `1,0548` |
| 3 | `gerontologia` | TS en Gerontología | `gerontologia` | `at` | `aps` | `1,0548` |
| 4 | `at` | TS en Acompañamiento Terapéutico | `at` | `adm_salud` | `enfermeria` | `1,0548` |
| 5 | `adm_salud` | TS en Administración de Servicios de Salud | `adm_salud` | `estadistica_salud` | `turismo` | `1,0548` |
| 6 | `estadistica_salud` | TS en Estadística de Salud | `estadistica_salud` | `laboratorio` | `software` | `1,0548` |
| 7 | `laboratorio` | TS en Laboratorio de Análisis Clínicos | `laboratorio` | `enfermeria` | `higiene_seguridad` | `1,0548` |
| 8 | `software` | TS en Desarrollo de Software | `software` | `energias` | `estadistica_salud` | `1,0548` |
| 9 | `energias` | TS en Gestión de Energías Renovables | `energias` | `higiene_seguridad` | `cocinas` | `1,0548` |
| 10 | `higiene_seguridad` | TS en Higiene y Seguridad | `higiene_seguridad` | `cocinas` | `laboratorio` | `1,0548` |
| 11 | `cocinas` | TS en Cocinas Regionales y Cultura Alimentaria | `cocinas` | `turismo` | `indumentaria` | `1,0548` |
| 12 | `turismo` | TS en Turismo | `turismo` | `indumentaria` | `adm_salud` | `1,0548` |
| 13 | `indumentaria` | TS en Diseño de Indumentaria | `indumentaria` | `software` | `energias` | `1,0548` |

#### 6.3. Fórmula Paso a Paso de `scoreSelections`
1. **Detección de Cero Señal:** Si $\|u\|_2 = 0$ o $\max_k(u_k) = 0$ (las 26 respuestas en `opt_0`), `hasScorableSignal` retorna `false` y todos los puntajes son `0`.
2. **Similitud Coseno 13D:**
   $$\cos(\theta_j) = \frac{u \cdot p^{(j)}}{\|u\|_2 \cdot \|p^{(j)}\|_2}$$
3. **Referencia de Arquetipo Unitario:** Un postulante que solo responde su núcleo propio obtiene $\cos_{\text{unit}} = \frac{1{,}00}{\sqrt{1{,}1125}} \approx 0{,}94809$.
4. **Curva Base y Bono de Sinergia:**
   $$r_j = \operatorname{clamp}_{[0,1]}\!\left(\frac{\cos(\theta_j)}{\cos_{\text{unit}}}\right), \qquad \text{base}_j = 96{,}0 \cdot r_j^{0{,}65}$$
   $$\text{sinergia}_j = \begin{cases} 4{,}0 \cdot \dfrac{\cos(\theta_j) - \cos_{\text{unit}}}{1 - \cos_{\text{unit}}} & \text{si } \cos(\theta_j) > \cos_{\text{unit}} \\ 0 & \text{en caso contrario} \end{cases}$$
5. **Factor de Atenuación por Intensidad Máxima:** Evita que respuestas planas de baja intensidad (todo `opt_1`, donde $\max_k u_k = 2$) reciban una falsa «Afinidad Alta»:
   $$I = \min\!\left(1{,}0,\; 0{,}5 + 0{,}5 \cdot \frac{\max_k(u_k)}{6{,}0}\right)$$
6. **Puntaje Final (`0,0` a `100,0`) y Ordenamiento:**
   $$\text{score}_j = \operatorname{round}_1\!\Big(\operatorname{clamp}_{[0, 100]}\big((\text{base}_j + \text{sinergia}_j) \cdot I\big)\Big)$$
   El ranking se ordena por `score` descendente y desempate alfabético determinista; todo empate exacto en `score` se marca explícitamente con la bandera `isTie` (*Empate*) tanto en UI como en PDF y `FactAfinidades`.
7. **Bandas Cualitativas de Afinidad (`affinityBands.ts`):**
   - **Afinidad Alta:** `score >= 70`
   - **Afinidad Media:** `45 <= score < 70`
   - **Afinidad Baja:** `score < 45`

---

### 7. Validación Estadística — Simulación Monte Carlo ($N = 10.000$)

Ejecución determinista verificada en `shared/engineSimulation.test.ts` (`seed = 12345`, respuestas uniformes aleatorias en `opt_0..opt_3`, ideal uniforme $1/13 = 7{,}69\%$):

| # | Tecnicatura Superior (Oferta 2027) | Top-1 (N) | Top-1 (%) | Ratio vs. 7,69% | Top-3 (%) |
| :-: | :--- | :-: | :-: | :-: | :-: |
| 1 | TS en Gestión de Energías Renovables | 812 | 8,12% | 1,06x | 23,76% |
| 2 | TS en Diseño de Indumentaria | 805 | 8,05% | 1,05x | 23,34% |
| 3 | TS en Desarrollo de Software | 797 | 7,97% | 1,04x | 23,58% |
| 4 | TS en Higiene y Seguridad | 780 | 7,80% | 1,01x | 22,93% |
| 5 | TS en Enfermería | 777 | 7,77% | 1,01x | 22,73% |
| 6 | TS en Cocinas Regionales y Cultura Alimentaria | 766 | 7,66% | 1,00x | 23,92% |
| 7 | TS en Agente Sanitario y Promotor de la Salud | 760 | 7,60% | 0,99x | 23,15% |
| 8 | TS en Acompañamiento Terapéutico | 759 | 7,59% | 0,99x | 22,49% |
| 9 | TS en Estadística de Salud | 756 | 7,56% | 0,98x | 23,20% |
| 10 | TS en Laboratorio de Análisis Clínicos | 756 | 7,56% | 0,98x | 22,12% |
| 11 | TS en Administración de Servicios de Salud | 752 | 7,52% | 0,98x | 23,23% |
| 12 | TS en Gerontología | 744 | 7,44% | 0,97x | 22,73% |
| 13 | TS en Turismo | 736 | 7,36% | 0,96x | 22,82% |

- **Empates exactos en 1.er puesto:** `139 / 10.000` (**`1,39%`**, muy por debajo del umbral máximo aceptable del `5,0%`).
- **Recuperación de arquetipos puros:** **`13 / 13` (100%)** tanto en escenario limpio (`opt_3` objetivo + `opt_0` resto, puntaje `96,0`) como en escenario con ruido base (`opt_3` objetivo + `opt_1` resto).
- **Cobertura de pruebas automatizadas:** **20 archivos de prueba / 76 tests Vitest en verde** (motor, seguridad, autenticación JWT, privacidad $N < 3$, exportación dimensional mixta v2+v3, PDF personalizado, comparación Top 3 y verificación física de los 14 PDFs oficiales).

---

### Anexo — Listado Completo de las 26 Situaciones Vocacionales Vigentes (`2027.01-escenarios-26`)

| # | ID | Ronda | Núcleo | Enunciado Oficial en Producción |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `q_enf_1` | Ronda 1 (`task`) | `enfermeria` | Tomar la presión, hacer curaciones y acompañar el cuidado diario de personas internadas siguiendo las indicaciones médicas. |
| 2 | `q_sof_1` | Ronda 1 (`task`) | `software` | Programar desde cero una app para celular o una página web y probarla paso a paso hasta que funcione rápido y sin fallas. |
| 3 | `q_at_1` | Ronda 1 (`task`) | `at` | Acompañar en su día a día a una persona que atraviesa un tratamiento de salud mental o tiene una discapacidad, ayudándola a ganar independencia y sostener sus vínculos. |
| 4 | `q_ene_1` | Ronda 1 (`task`) | `energias` | Calcular cuánta energía necesita un lugar y supervisar la instalación de paneles o termotanques solares para aprovechar la energía limpia en Jujuy. |
| 5 | `q_lab_1` | Ronda 1 (`task`) | `laboratorio` | Analizar muestras de sangre u otros estudios usando microscopio y equipos de precisión para ayudar a descubrir qué le pasa a un paciente. |
| 6 | `q_coc_1` | Ronda 1 (`task`) | `cocinas` | Preparar platos, panes y postres combinando técnicas de cocina profesional con ingredientes típicos de la Quebrada, la Puna, los Valles y las Yungas. |
| 7 | `q_aps_1` | Ronda 1 (`task`) | `aps` | Recorrer barrios y parajes visitando casa por casa a las familias para conocer cómo están de salud y acercarlas al puesto o centro de salud. |
| 8 | `q_ind_1` | Ronda 1 (`task`) | `indumentaria` | Dibujar una prenda original, armar sus moldes, elegir las telas y coser el primer modelo cuidando cómo calza y cada terminación. |
| 9 | `q_adm_1` | Ronda 1 (`task`) | `adm_salud` | Organizar turnos, compras de insumos, gastos y trámites diarios para que una clínica o un hospital funcione ordenado y sin demoras. |
| 10 | `q_hig_1` | Ronda 1 (`task`) | `higiene_seguridad` | Recorrer una obra, fábrica o taller para detectar peligros en cables, máquinas, posturas o falta de protección antes de que ocurra un accidente. |
| 11 | `q_ger_1` | Ronda 1 (`task`) | `gerontologia` | Coordinar talleres de memoria, movimiento, recreación y acompañamiento cotidiano pensados especialmente para personas adultas mayores. |
| 12 | `q_tur_1` | Ronda 1 (`task`) | `turismo` | Armar recorridos turísticos por Jujuy coordinando alojamientos, traslados, paisajes y experiencias culturales junto a emprendedores locales. |
| 13 | `q_est_1` | Ronda 1 (`task`) | `estadistica_salud` | Ordenar planillas y números de consultas en hospitales para armar gráficos e informes claros que muestren cómo está la salud de la población. |
| 14 | `q_sof_2` | Ronda 2 (`context`) | `software` | Un negocio o institución de Jujuy pierde tiempo haciendo todo en papel: te entusiasmaría crearles un sistema digital práctico y seguro. |
| 15 | `q_enf_2` | Ronda 2 (`context`) | `enfermeria` | En una guardia o sala de internación, te sentirías bien brindando atención directa, aliviando el malestar y acompañando de cerca a pacientes en recuperación. |
| 16 | `q_ene_2` | Ronda 2 (`context`) | `energias` | Una escuela rural o un emprendimiento local necesita bajar su gasto de luz: te gustaría diseñarles una solución con energía del sol, el viento o biomasa. |
| 17 | `q_at_2` | Ronda 2 (`context`) | `at` | Trabajar junto a psicólogos, docentes y familias para ayudar a que alguien que pasa por una crisis emocional o un momento difícil pueda seguir estudiando o participando en su comunidad. |
| 18 | `q_coc_2` | Ronda 2 (`context`) | `cocinas` | Llevar adelante un emprendimiento de comidas o un evento cultural que rescate recetas tradicionales jujeñas, cuidando la higiene alimentaria, los costos y la presentación. |
| 19 | `q_lab_2` | Ronda 2 (`context`) | `laboratorio` | Cuando los médicos necesitan confirmar qué causa una enfermedad, te gustaría trabajar detrás de escena haciendo pruebas precisas para entregar resultados confiables. |
| 20 | `q_ind_2` | Ronda 2 (`context`) | `indumentaria` | Crear una línea propia de ropa o vestuario artístico que combine telas andinas, materiales sustentables y un estilo con identidad jujeña. |
| 21 | `q_aps_2` | Ronda 2 (`context`) | `aps` | Organizar en un centro vecinal o escuela una jornada de vacunación, charlas de cuidado personal y prevención de enfermedades como el dengue. |
| 22 | `q_hig_2` | Ronda 2 (`context`) | `higiene_seguridad` | Enseñar a equipos de trabajo cómo prevenir incendios, usar correctamente los elementos de protección y actuar rápido en una evacuación. |
| 23 | `q_adm_2` | Ronda 2 (`context`) | `adm_salud` | Encargarte de controlar cuentas, trámites con obras sociales y la organización interna para que un sanatorio o centro de salud trabaje de forma más ágil. |
| 24 | `q_tur_2` | Ronda 2 (`context`) | `turismo` | Crear una propuesta turística que atraiga visitantes todo el año, cuide el ambiente y genere trabajo genuino en comunidades de nuestra provincia. |
| 25 | `q_ger_2` | Ronda 2 (`context`) | `gerontologia` | Orientar a familias y residencias sobre el buen trato, los derechos, la buena alimentación y cómo adaptar la casa para que los adultos mayores vivan activos y acompañados. |
| 26 | `q_est_2` | Ronda 2 (`context`) | `estadistica_salud` | Registrar diagnósticos y cruzar datos de población y enfermedades para detectar a tiempo brotes o qué servicios médicos hacen falta en cada zona. |
