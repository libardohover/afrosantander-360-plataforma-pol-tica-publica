# AFROSANTANDER 360° — Prototipo

Sistema de información, planeación, participación, seguimiento y evaluación para la política pública de la población Negra, Afrocolombiana, Raizal y Palenquera (NARP) de Santander, con horizonte 2026-2036.

> **Estado de la política.** La política departamental **vigente** que publica la Gobernación de Santander es la adoptada por la **Ordenanza 065 de 2009** (verificado en santander.gov.co). La política 2026-2036 que gestiona esta plataforma es una **propuesta de actualización/formulación**: no está adoptada oficialmente. Ver `docs/VERIFICACION_FUENTES.md`.
>
> **Prototipo no oficial.** No es un sitio de la Gobernación. Los datos poblacionales, financieros y de indicadores del modo "Demostración" son **sintéticos**.

## Cómo abrirlo
Abra `app/index.html` en un navegador; no requiere servidor ni dependencias. Use el selector **Perfil** para simular los 11 roles y **Datos** para alternar entre la demostración y los datos oficiales cargados.

## Contenido
| Ruta | Qué es |
|---|---|
| `app/` | Prototipo funcional con 17 módulos (16 funcionales + Normograma) (HTML/JS/SVG, accesible, sin librerías) |
| `app/data_municipios.js`, `data/municipios_santander.json` | 87 municipios: DIVIPOLA oficial, provincia y marca `porValidar` |
| `app/data_normas.js`, `docs/MATRIZ_NORMATIVA.csv` | Matriz Norma → Derecho → Obligación → Línea → Programa → Indicador → Responsable, con estado de verificación |
| `docs/VERIFICACION_FUENTES.md` | Resultado de la verificación en fuentes oficiales y pendientes |
| `docs/ARQUITECTURA.md` | Arquitectura de producción, seguridad, RAG y hoja de ruta |
| `db/schema.sql` | Esquema PostgreSQL/PostGIS con RLS territorial, separación de datos sensibles, k-anonimato y auditoría |

## Qué funciona en el prototipo
- **M01** Panel con 13 KPI (cada uno con fuente, fecha, fórmula, responsable y calidad), mapa con 16 capas y filtro provincial, semáforos, proyección a 2036, alertas y resumen automático.
- **M02** Formulario con autorización obligatoria, autorreconocimiento voluntario ("Prefiero no responder" por defecto) y agregados con supresión de celdas menores a 10.
- **M03** Directorio que separa el registro interno del reconocimiento oficial, que nunca se presume.
- **M04** Priorización multicriterio con pesos institucionales y comunitarios combinables, árbol de problemas y de objetivos, DOFA, matriz de riesgos y escenarios a 2036.
- **M05** 28 componentes con versionado, historial, responsables y estados; "Adoptado" exige el número de ordenanza.
- **M07** Gantt 2026-2036 con dependencias, retrasos, reprogramación justificada, plan de mejoramiento y perspectivas.
- **M08** Ficha MGA en 15 secciones y revisor automático de consistencia (no sustituye la MGA Web ni el BPIN).
- **M09** Cadena proyectado → gestionado → aprobado → comprometido → obligado → pagado, con **exclusión de la cofinanciación duplicada**.
- **M10** Fichas técnicas completas y semáforo configurable que distingue los indicadores de "aumentar" de los de "reducir".
- **M12** Importación CSV validada (código DIVIPOLA, indicador, año, valor, fuente y fecha de corte) y descarga agregada anonimizada.
- **M13** AFROIA: recuperación BM25 sobre la base autorizada, citas con fecha, respuesta explícita de "no dispongo de información suficiente" y rechazo a inferir la etnicidad o asignar beneficios.
- **M15** Portal público e informe en lenguaje claro.
- **M16** Matriz de permisos de 11 perfiles × 17 módulos, alcance territorial del enlace municipal y registro de auditoría.

- **M17 Normograma NARP**: 55 normas, CONPES y sentencias con su cadena de modificaciones, búsqueda sin tildes, filtros por nivel, tema, línea, vigencia y verificación, enlace a la fuente oficial y exportación CSV. Disponible para todos los perfiles. Datos en `app/data_normograma.js` y `docs/NORMOGRAMA.csv`.

## Pruebas
Pruebas de extremo a extremo con Playwright (requieren `playwright` y Chromium instalados):

```bash
node tests/e2e_modulos.js
```

```bash
node tests/e2e_normograma.js
```

Imprimen el resultado de cada módulo y terminan con `ERRORS []` si no hubo errores de página.

## Limitaciones conocidas
- La autenticación, el MFA, el cifrado y las copias de seguridad están **especificados**, no implementados: los roles se simulan en el navegador y los datos se guardan en `localStorage`.
- El mapa usa los puntos de las cabeceras (DIVIPOLA). Para coropletas, cargue el GeoJSON del MGN del DANE desde el control del mapa (M01); la unión por `MPIO_CDPMP` ya está implementada.
- 10 municipios tienen la provincia por validar contra el anexo de la Ordenanza 009/2019.
- 20 de 25 normas de la matriz están **pendientes de verificación documental**.
- Las 12 líneas, las 7 subcomisiones y los indicadores son propuestas que requieren concertación.
