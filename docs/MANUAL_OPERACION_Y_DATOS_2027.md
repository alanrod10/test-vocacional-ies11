# Manual de Operación Institucional, Analítica Power BI y Mantenimiento
## Plataforma de Orientación Vocacional · Oferta Educativa 2027 — IES N.° 11 (Jujuy)

| Campo | Valor |
| :--- | :--- |
| **Ámbito** | Operación del Panel `/admin`, Gobierno de Datos (Power BI) y Mantenimiento Técnico |
| **Producción** | `https://test-vocacional-ies11.vercel.app/` (Panel: `/admin/login`) |
| **Infraestructura** | Vercel Hobby (Frontend CDN + Serverless API) + TiDB Cloud Starter (MySQL TLS) |
| **Versión** | `2.0.0` — Oferta Educativa 2027 (`2027.01-oferta-13`) |
| **Autoría** | Alan Bustamante · TS en Ciencia de Datos e IA — IES N.° 11 |

---

## 1. Guía de Operación para Coordinación (`/admin`)

### 1.1. Acceso y Control de Roles
El acceso institucional se realiza en `https://test-vocacional-ies11.vercel.app/admin/login`. La sesión se mantiene durante **24 horas** mediante cookie segura `admin_session` (`HttpOnly`, `SameSite=Lax`, `Secure`) y cuenta con protección contra fuerza bruta (**5 intentos fallidos bloquean temporalmente por 15 minutos**).

| Rol | Capacidades Habilitadas | Restricciones |
| :--- | :--- | :--- |
| **`viewer` (Observador)** | Ver KPIs en vivo, ranking de las 13 carreras, distribución por las 6 áreas oficiales y gráficos demográficos protegidos. | No puede exportar CSV, eliminar evaluaciones ni reiniciar métricas. |
| **`admin` (Administrador)** | Acceso completo: visualización, exportación de los 3 CSV para Power BI, borrado puntual por ID y reinicio de cohorte con doble confirmación. | Toda acción queda registrada con actor, fecha e IP en `vocational_admin_actions`. |

### 1.2. Interpretación de Tarjetas, Gráficos y Reglas de Privacidad Estadística
El panel aplica **dos capas simultáneas de protección de privacidad** para garantizar que ningún estudiante pueda ser reidentificado:

1. **Supresión Estadística Primaria y Complementaria (`N < 3`, en backend — `server/privacySuppression.ts`):**
   - El contador global de **Evaluaciones Completadas** siempre muestra el total exacto.
   - En los desgloses demográficos (sexo, localidad, grupo etario, situación educativa e intención de estudio), cualquier categoría con **1 o 2 registros (`N < 3`)** se oculta y agrupa automáticamente bajo **`"Otros / No revelado"`**.
   - **Supresión complementaria:** Si solo existe una categoría menor a 3, el sistema también agrupa la siguiente categoría más pequeña para impedir que alguien deduzca el valor oculto restando del total.
2. **Umbral Demográfico de Interfaz (`N >= 5`, en `Dashboard.tsx`):**
   - Hasta alcanzar al menos **5 evaluaciones completadas**, el panel reserva la visualización de la **edad promedio** y los gráficos de barras demográficas (edad, sexo, localidad y situación educativa) para evitar conclusiones prematuras o reidentificación en muestras muy pequeñas.

### 1.3. Gestión de Registros: Borrado Puntual por ID y Reinicio de Cohorte
- **Borrado individual (Derecho al Olvido — rol `admin`):**
  1. Presionar el botón **Suprimir por ID** en la barra superior de `/admin`.
  2. Ingresar el número de `ID_Evaluacion` (visible en `FactEvaluaciones-*.csv`).
  3. Confirmar la eliminación permanente. La operación se registra automáticamente en `vocational_admin_actions`.
- **Reinicio total de resultados (Cierre de ciclo / limpieza de pruebas — rol `admin`):**
  1. Presionar **Reiniciar métricas** y aceptar la primera confirmación.
  2. El sistema **descarga obligatoriamente una copia de seguridad CSV** y emite un recibo criptográfico firmado (`backupReceipt` con HMAC-SHA256 válido por 10 minutos) junto con un desafío temporal (`createResetChallenge`, válido por 2 minutos).
  3. Aceptar la segunda confirmación definitiva para ejecutar el vaciado. Sin respaldo previo válido, el servidor rechaza la operación (`BAD_REQUEST`).
  4. *Nota:* En modo archivo histórico (`INSTANCE_MODE="historical"`), tanto el borrado individual como el reinicio permanecen bloqueados (`FORBIDDEN`) para preservar la inmutabilidad.

---

## 2. Gobierno de Datos y Exportación para Power BI

Los usuarios con rol **`admin`** pueden descargar desde `/admin` cada tabla individualmente o en lote completo (**3 archivos CSV** en formato largo, codificación **UTF-8 con BOM**, delimitador `;` compatible con Excel en español y Power BI Desktop, y protección automática contra inyección de fórmulas **CWE-1236** anteponiendo `'` a valores iniciados en `=`, `+`, `-` o `@`).

> **Política Zero-PII en Exportación:** Ninguno de los 3 archivos contiene nombres, apellidos, DNI, correos electrónicos ni teléfonos.

### 2.1. Diccionario de Columnas de los 3 Archivos CSV

#### A. Tabla de Evaluaciones (`FactEvaluaciones-YYYY-MM-DD.csv` — Rol Dimensional `DimEvaluaciones` · 15 columnas)
| # | Columna | Tipo | Descripción |
| :-: | :--- | :--- | :--- |
| 1 | `ID_Evaluacion` | Entero (PK) | Identificador único correlativo de la evaluación en TiDB/MySQL. |
| 2 | `Fecha_UTC` | Texto ISO-8601 | Marca temporal exacta en UTC. |
| 3 | `Fecha_Argentina_Jujuy` | Texto ISO-8601 | Fecha y hora local de Jujuy (`America/Argentina/Jujuy`, `-03:00`). |
| 4 | `Version_Cuestionario` | Texto | Versión aplicada (ej. `2027.01-escenarios-26`, `2026.10-riasec-36` o `2026.08-original`). |
| 5 | `Version_Catalogo` | Texto | Versión de oferta académica (ej. `2027.01-oferta-13`). |
| 6 | `Version_Motor` | Texto | Versión del algoritmo (ej. `2027.01-v3-competencias`). |
| 7 | `Edad` | Entero | Edad numérica declarada (`13`–`99`), vacía si solo informó rango. |
| 8 | `Grupo_Edad` | Texto | Rango etario (`13-15`, `16-18`, `19-25`, `26+`). |
| 9 | `Sexo` | Texto | Categoría declarada (`Femenino`, `Masculino`, `Otro / Prefiero no decir`). |
| 10 | `Localidad` | Texto | Localidad de la provincia de Jujuy (sanitizada contra inyección CSV). |
| 11 | `Situacion_Educativa` | Texto | Nivel o estado educativo actual del postulante. |
| 12 | `Intencion_Estudiar_IES11` | Texto | Grado de interés manifestado en inscribirse en el IES N.° 11. |
| 13 | `Consentimiento_Datos` | Texto | `Sí` / `No` (verificación de consentimiento informado). |
| 14 | `Tecnicatura_Recomendada` | Texto | Nombre de la tecnicatura ubicada en el puesto #1. |
| 15 | `Area_Recomendada` | Texto | Área oficial de la tecnicatura recomendada. |

#### B. Tabla de Afinidades (`FactAfinidades-YYYY-MM-DD.csv` · 8 columnas · 13 filas por evaluación 2027)
| # | Columna | Tipo | Descripción |
| :-: | :--- | :--- | :--- |
| 1 | `ID_Evaluacion` | Entero (FK) | Relación 1:N con `FactEvaluaciones[ID_Evaluacion]`. |
| 2 | `Posicion_Top` | Entero | Posición en el ranking (`1` a `13` en Oferta 2027). |
| 3 | `Program_ID` | Texto | Identificador estable de la tecnicatura (ej. `ts_enfermeria`, `ts_desarrollo_software`). |
| 4 | `Carrera` | Texto | Nombre oficial de la Tecnicatura Superior. |
| 5 | `Puntaje_Afinidad` | Decimal | Puntaje interno `0,0` a `100,0` (para análisis estadístico institucional). |
| 6 | `Area` | Texto | Área oficial a la que pertenece la carrera. |
| 7 | `Es_Afinidad_Ganadora` | Texto | `Sí` en `Posicion_Top = 1`, `No` en el resto. |
| 8 | `Es_Empate_Top` | Texto | `Sí` cuando dos o más carreras comparten el puntaje máximo en 1.er lugar. |

#### C. Tabla de Respuestas (`FactRespuestas-YYYY-MM-DD.csv` · 7 columnas · 26 filas por evaluación 2027)
| # | Columna | Tipo | Descripción |
| :-: | :--- | :--- | :--- |
| 1 | `ID_Evaluacion` | Entero (FK) | Relación 1:N con `FactEvaluaciones[ID_Evaluacion]`. |
| 2 | `Numero_Pregunta` | Entero | Orden correlativo (`1..26` en v3; `1..36` en v2; `1..14` en v1). |
| 3 | `Question_ID` | Texto | Identificador estable del ítem (`q_enf_1`..`q_est_2` en v3; `q_r1`..`q_c6` en v2). |
| 4 | `Pregunta_Texto` | Texto | Enunciado completo correspondiente a la versión de cuestionario de esa fila. |
| 5 | `Indice_Opcion` | Entero | Posición elegida en base 1 (`1..4` en Motor v3). |
| 6 | `Option_ID` | Texto | Identificador estable de opción (`opt_0`..`opt_3` en v3; `opt_like`/`opt_neutral`/`opt_dislike` en v2). |
| 7 | `Texto_Opcion` | Texto | Etiqueta legible de la respuesta seleccionada. |

### 2.2. Compatibilidad Histórica (v1 / v2 / v3) y Modelado en Estrella en Power BI
- **Compatibilidad automática en `FactRespuestas`:** El exportador (`formatFactRespuestasRows` en `server/db.ts`) inspecciona la estructura real de cada registro y `Version_Cuestionario`, emitiendo **26 filas** para evaluaciones v3, **36 filas** para evaluaciones históricas v2 (`2026.10-riasec-36`) y **14 filas** para evaluaciones v1 sin alterar nunca las 7 columnas fijas.
- **Modelado recomendado en Power BI:**
  1. Importar los 3 CSV indicando delimitador **Punto y coma (`;`)** y codificación **UTF-8**.
  2. Configurar relaciones **Uno a Varios (`1:*`)** de dirección única desde `FactEvaluaciones[ID_Evaluacion]` hacia `FactAfinidades[ID_Evaluacion]` y `FactRespuestas[ID_Evaluacion]`.
  3. Utilizar `Version_Catalogo` como segmentador principal para separar la cohorte **Oferta 2027 (`2027.01-oferta-13`)** de pruebas o cohortes históricas 2026.

---

## 3. Manual Técnico de Despliegue y Mantenimiento

### 3.1. Variables de Entorno en Vercel (Producción)

| Variable | Obligatoria | Propósito y Valor Recomendado |
| :--- | :---: | :--- |
| `DATABASE_URL` | Sí | Cadena MySQL de TiDB Cloud Starter (`mysql://usuario:clave@gateway01...tidbcloud.com:4000/test_vocacional?ssl={"rejectUnauthorized":true}`). |
| `JWT_SECRET` | Sí | Secreto criptográfico aleatorio (≥ 32 caracteres) para firmar tokens JWT de `/admin`, challenges de reinicio y recibos HMAC `backupReceipt`. |
| `ADMIN_ACTION_PASSWORD` | Sí | Clave secundaria institucional reservada para acciones críticas y respaldo de seguridad. |
| `ADMIN_INITIAL_USER` | Sí | Usuario administrador inicial sembrado automáticamente si `admin_users` está vacía (ej. `admin`). |
| `ADMIN_INITIAL_PASSWORD` | Sí | Contraseña robusta inicial (se almacena hasheada con `bcryptjs` de 10 rondas). |
| `INSTANCE_MODE` | Sí | `permanent` (operación activa 2027) o `historical` (archivo cerrado de solo lectura). |
| `VITE_INSTANCE_MODE` | Sí | Debe coincidir con `INSTANCE_MODE` (`permanent` o `historical`) para sincronizar la interfaz React. |
| `APP_URL` | Sí | URL pública sin barra final: `https://test-vocacional-ies11.vercel.app`. |
| `ALLOWED_ORIGINS` | Opcional | Lista separada por comas de orígenes adicionales permitidos por CORS (el dominio propio de Vercel se autoriza automáticamente vía *same-origin*). |

### 3.2. Checklist de Seguridad Operativa
- [ ] **Rotación de credenciales en TiDB Cloud:** Si una contraseña de base de datos fue compartida durante la puesta en marcha, rotarla en TiDB Cloud Console, actualizar `DATABASE_URL` en Vercel y ejecutar un **Redeploy**.
- [ ] **Limpieza de registros de prueba:** Antes de difundir el QR masivamente a escuelas, ingresar a `/admin` y eliminar pruebas internas por ID o mediante **Reiniciar métricas** (con descarga automática de respaldo).
- [ ] **Verificación periódica de secretos:** Nunca commitear `.env` en Git (protegido por `.gitignore`).

### 3.3. Flujo Estándar de Actualización (Windows PowerShell → Vercel)
1. Editar y guardar los cambios localmente en `C:\Proyecto Test Vocacional IES 11\Test_Vocacional_IES11_Paquete_Completo_v1.0.0`.
2. Ejecutar las 3 compuertas de calidad en **PowerShell**:
   ```powershell
   pnpm check
   pnpm exec vitest run
   pnpm build
   ```
3. Confirmar `0` errores TypeScript y `76/76` tests en verde, luego sincronizar con GitHub:
   ```powershell
   git status
   git add -A
   git commit -m "tipo(alcance): descripcion breve del cambio"
   git push origin main
   ```
4. Vercel detecta el push a `main`, ejecuta `pnpm build` automáticamente y publica la nueva versión en ~1 minuto sin tiempo de inactividad.

### 3.4. Guía para Actualizar la Oferta Educativa o PDFs en Ciclos Futuros (2028+)
- **Reemplazar un folleto PDF sin cambiar carreras:** Sobrescribir el archivo correspondiente dentro de `client/public/oferta-2027/` respetando el nombre slug ASCII (o crear `client/public/oferta-2028/` y actualizar `pdfUrl` y `pdfSizeLabel` en `shared/vocational.ts` + `vercel.json`).
- **Agregar o retirar una Tecnicatura en 2028:**
  1. Incrementar `CATALOG_VERSION` (ej. `"2028.01-oferta-14"`) y `QUESTIONNAIRE_VERSION` en `shared/vocational.ts` — **nunca borrar carreras previas**; marcar las salientes como `status: "retirada"` para mantener íntegra la analítica histórica 2026–2027.
  2. Si cambia el número de tecnicaturas activas, mantener la simetría de norma L2 en el grafo de competencias y ejecutar `pnpm exec vitest run` para verificar paridad Monte Carlo (N = 10.000) y recuperación `100%` de arquetipos antes de publicar.
