# AFROSANTANDER 360° — Arquitectura de referencia

> Este documento describe la arquitectura objetivo de producción. La carpeta `app/` es un **prototipo funcional de frontend** (HTML/JS sin dependencias) que implementa la lógica de negocio de los 16 módulos con datos sintéticos, para validar flujos con los actores antes de construir el backend.

## 1. Vista general

```
                     ┌──────────── Portal público (M15, datos abiertos) ─────────────┐
 Ciudadanía ───────► │  CDN + WAF  →  Frontend SPA (React/TS, accesible WCAG 2.1 AA) │
 Funcionarios ─────► │                       │  OIDC (Keycloak) + MFA (TOTP/WebAuthn)│
                     └───────────────────────┼───────────────────────────────────────┘
                                             ▼
                            API Gateway (rate limiting, JWT, auditoría)
           ┌─────────────┬──────────────┬───┴──────────┬──────────────┬─────────────┐
           ▼             ▼              ▼              ▼              ▼             ▼
     Planeación    Seguimiento     Financiero     Participación   Observatorio    AFROIA
   (M04-M08,M14)   (M07,M10)        (M09)           (M11)         (M02,M12)      (M13)
           └─────────────┴──────┬───────┴──────────────┴──────────────┘             │
                                ▼                                                    ▼
             PostgreSQL 16 + PostGIS (RLS por rol/territorio)        Índice vectorial (pgvector)
             ├─ esquema `core` (política, planes, proyectos)          + LLM vía API, sin entrenar
             ├─ esquema `fin`  (aportes, ejecución)                     con datos personales
             ├─ esquema `sens` (caracterización cifrada, aislada)
             └─ esquema `agg`  (vistas agregadas con k-anonimato) ──► Datos abiertos / Observatorio
                                ▲
             ETL de importación validada (CSV/XLSX, archivos oficiales) · interoperabilidad
             autorizada (MinInterior, DANE, SISPRO...) solo con convenio/API documentada
             Almacenamiento de objetos (documentos, evidencias) con versionado y antivirus
```

**Stack recomendado:** Python (FastAPI) o NestJS para la API; PostgreSQL + PostGIS; Keycloak; MinIO/S3; Redis; contenedores en Kubernetes o PaaS gubernamental; observabilidad con OpenTelemetry. Hospedaje conforme a los lineamientos de MinTIC (Marco de Referencia de Arquitectura Empresarial y Modelo de Seguridad y Privacidad de la Información, MSPI).

## 2. Principios de diseño
1. **Separación de datos sensibles.** El dato étnico, la discapacidad y la condición de víctima viven en el esquema `sens`, cifrados por columna y con identificador seudónimo (HMAC con llave en KMS). Los demás módulos solo consumen vistas `agg`.
2. **Autorreconocimiento voluntario.** Ningún componente infiere la etnicidad (no hay modelos sobre fotos, apellidos ni geografía). Esto se exige por diseño y se prueba en QA.
3. **k-anonimato y supresión.** Las vistas públicas suprimen las celdas con n < k (k = 10 por defecto, configurable por el comité de datos) y limitan los cruces de más de dos dimensiones en municipios pequeños.
4. **Trazabilidad.** Toda escritura genera un evento de auditoría inmutable (tabla de solo inserción con hash encadenado).
5. **La IA asiste y no decide.** AFROIA no tiene herramientas de escritura sobre beneficios ni actos administrativos.
6. **Interoperabilidad honesta.** Ninguna conexión se declara activa sin convenio y endpoint verificados; en su lugar, se importa de forma validada.

## 3. Control de acceso
- **RBAC** con los 11 perfiles del Módulo 16 (matriz en `app/core.js → ROLES`).
- **ABAC territorial:** los atributos `municipios[]` y `provincias[]` del usuario se aplican con *Row-Level Security* (ver `db/schema.sql`).
- **MFA obligatorio** para los perfiles con escritura o acceso a `sens`; sesiones de 30 minutos de inactividad.
- **Mínimo privilegio** para el Auditor: lectura global, sin acceso a microdatos `sens` salvo una orden documentada.

## 4. Semáforos y cumplimiento (Módulo 10)
```
aumentar : c = (valor − LB) / (meta − LB)
reducir  : c = (LB − valor) / (LB − meta)      ← brechas, déficit, casos
mantener : c = valor / meta (1 si valor ≥ meta)
estado   : sin dato → gris;  c ≥ verde → verde;  c ≥ amarillo → amarillo;  si no → rojo
```
Los umbrales (90 % y 70 % por defecto) se configuran por indicador o de forma global.

## 5. Finanzas sin doble conteo (Módulo 09)
Cada aporte es una fila única `fin.aporte(id, proyecto_id, fuente, etapa, valor, ...)`. La cofinanciación que reportan varias entidades se concilia contra el `id` del aporte (o contra el CDP/RP o el número de convenio); los reportes duplicados se marcan con `duplicado_de` y se excluyen de los totales. Las etapas se distinguen así: **proyectado → gestionado → aprobado → comprometido → obligado → pagado**.

## 6. AFROIA (RAG)
1. **Ingesta:** documentos aprobados del Módulo 14 (normas, actas, informes) y fichas de indicadores; fragmentación por artículo o sección; metadatos de fuente, fecha, vigencia y nivel de acceso.
2. **Recuperación híbrida:** BM25 + embeddings (pgvector), filtrada por el nivel de acceso del usuario.
3. **Herramientas de consulta estructurada:** SQL de solo lectura sobre las vistas `agg` para las preguntas cuantitativas (cumplimiento, inversión, brechas).
4. **Generación:** un LLM con *prompt* que obliga a citar `[id]`, indicar la fecha de corte y responder "no dispongo de información suficiente" cuando la relevancia es baja. Se puede usar la API de Claude u otro proveedor que cumpla los requisitos de tratamiento de datos; nunca se envían microdatos personales.
5. **Guardas:** se filtran las solicitudes de inferir la etnicidad, perfilar personas o asignar beneficios; registro de consultas; evaluación periódica de exactitud y sesgo.

En el prototipo, la recuperación es BM25 local con respuestas armadas con plantillas (`app/modulos.js → afroia()`).

## 7. Seguridad operativa
TLS 1.3; AES-256 en reposo; gestión de secretos en KMS; copias diarias con RPO de 24 h y RTO de 8 h, con pruebas trimestrales de restauración; pruebas de penetración antes de salir a producción; plan de respuesta a incidentes con reporte a la SIC cuando se comprometan datos personales; retención alineada con las Tablas de Retención Documental.

## 8. Hoja de ruta sugerida
| Fase | Alcance |
|---|---|
| 0 (actual) | Prototipo de frontend y validación de flujos con la Comisión Consultiva y Planeación |
| 1 | Backend core, autenticación, M05-M10, importación validada, portal público |
| 2 | M02 con evaluación de impacto en protección de datos, M11, M12 y datos abiertos |
| 3 | AFROIA RAG con LLM, interoperabilidad por convenio y evaluación intermedia (2031) |
