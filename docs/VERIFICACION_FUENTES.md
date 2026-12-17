# Verificación previa en fuentes oficiales (corte: 17-dic-2026)

## 1. Existencia, nombre y estado de adopción de la política departamental

| Aspecto | Hallazgo | Fuente | Grado de certeza |
|---|---|---|---|
| ¿Existe una política pública departamental NARP adoptada? | **Sí.** La Gobernación publica como "Acto Administrativo de Adopción" la **Ordenanza No. 065 de 2009**. | santander.gov.co › Transparencia › Políticas y lineamientos sectoriales › *Afrodescendientes* (fecha de expedición 28/12/2009; publicación 23/05/2024) | Verificado (metadatos de la página oficial) |
| Denominación | Según la ficha oficial, política pública para las comunidades negras, afrocolombianas, raizales y palenqueras del departamento. | Ídem; prensa de 2009 sobre el debate en la Asamblea | Parcial: **no se pudo descargar el PDF** porque el portal exige una validación de navegador |
| ¿Hay un documento de política cargado? | La categoría "Política Pública" de esa sección aparece **vacía**; solo figura el acto de adopción. | Ídem | Verificado |
| ¿Está en curso una actualización? | Un comunicado de la Gobernación titulado *"Gobierno Departamental lidera la actualización de la Política Pública CNARP"* (administración 2016-2019) aparece en buscadores. | www.santander.gov.co: la URL indexada devuelve **404** (página retirada); no se pudo leer el contenido | Identificado, sin fecha confirmada |
| ¿Existe una nueva ordenanza 2024-2026? | **No se encontró** ninguna. El buscador de la Asamblea no devuelve resultados para "afro" ni "afrocolombiana". | asambleadesantander.gov.co | Ausencia de evidencia (no prueba la inexistencia) |
| Plan de Desarrollo vigente | PDD 2024-2027 *"Es Tiempo de Santander"*, aprobado por la Asamblea; tiene un indicador de "políticas públicas adoptadas" para NARP y personas en reincorporación. | Noticia de la Asamblea; informe de indicadores de la Gobernación | Identificado; número de ordenanza por confirmar |

**Conclusión operativa.** La política **vigente** es la adoptada por la Ordenanza 065 de 2009. La "Política Pública NARP 2026-2036" que gestiona esta plataforma se trata en todo momento como **propuesta de actualización/formulación**: no es política adoptada hasta que la Asamblea expida y se sancione la ordenanza respectiva. Así se aplica en la aplicación:
- Banner permanente y avisos en los módulos 05, 06 y 15.
- El flujo de estados del Módulo 05 termina en "Radicado ante la Asamblea"; el estado "Adoptado" solo puede registrarse con el número de la ordenanza sancionada.
- AFROIA responde con esta distinción cuando se le pregunta por el estado de la política.

**Pendientes antes de producción:**
1. Obtener el texto íntegro de la Ordenanza 065/2009 (Gaceta Departamental o solicitud a la Secretaría General de la Asamblea) y revisar su articulado, su vigencia temporal, sus instancias y sus modificaciones.
2. Verificar si existen ordenanzas posteriores que la modifiquen. Fuentes secundarias mencionan las Ordenanzas 036/2014 y 023/2019 como relacionadas, pero **no se verificó su objeto**.
3. Confirmar el número de la ordenanza del PDD 2024-2027 y sus metas NARP.

## 2. División territorial

| Aspecto | Hallazgo | Fuente |
|---|---|---|
| Municipios | **87** municipios con su código DIVIPOLA y las coordenadas de la cabecera | datos.gov.co, dataset `gdxc-w37w` (DIVIPOLA). Verificado: 87 registros |
| Provincias | **7 Provincias Administrativas y de Planificación**: Comunera, García Rovira, Guanentá, Metropolitana, Soto Norte, Vélez y Yariguíes (antes Mares) | Comunicado oficial de la Gobernación sobre la **Ordenanza 009 de 2019** (Ley 1454 de 2011) |
| Asignación municipio → provincia | Se tomó por mayoría de cuatro conjuntos de datos de la Gobernación en datos.gov.co (JAC `9wrp-2ev6`, asociaciones campesinas `w7af-a4xc`, PAE `58i5-4qkw`, estudiantes de grupos étnicos `ybdx-bnxd`). | Datos abiertos de la Gobernación |
| Municipios **por validar** | Cimitarra, Floridablanca, Lebrija, Los Santos, Onzaga, Piedecuesta, Santa Bárbara, Simacota, Tona, Zapatoca: las fuentes discrepan entre sí o carecen de dato, y un documento de 2020 señala que Piedecuesta, Onzaga y Cimitarra no aparecen en la ordenanza. | Marcados con ⚠ en la aplicación (`porValidar: true`) |

Resultado provisional: Vélez 18, Guanentá 18, Comunera 16, García Rovira 12, Metropolitana 11, Yariguíes 7, Soto Norte 5. **Debe confrontarse con el anexo de la Ordenanza 009/2019.**

Cartografía: el prototipo usa los puntos de las cabeceras (DIVIPOLA). Para coropletas, la aplicación acepta los polígonos del **Marco Geoestadístico Nacional (MGN) del DANE** en GeoJSON, que se unen por código `MPIO_CDPMP`. Los polígonos no se descargaron porque el geoportal del DANE no está habilitado en este entorno.

## 3. Estadísticas
- **No se incorporó ninguna cifra poblacional real.** El CNPV 2018 publica la población NARP por municipio, pero la Corte Constitucional (T-276/2022) y el propio DANE documentan que el censo **subestima** a este grupo. Toda cifra censal que se cargue deberá llevar esa advertencia, que la aplicación muestra en la tarjeta de población.
- El dataset `ybdx-bnxd` (estudiantes de grupos étnicos de la Secretaría de Educación de Santander) es una fuente administrativa real que podría alimentar la Línea 1, con la salvedad de que **no cubre los municipios certificados en educación**.

## 4. Matriz normativa
Ver `MATRIZ_NORMATIVA.csv`. Después de la verificación del 17-dic-2026: **21 verificadas**, 1 identificada (PDD 2024-2027) y 3 pendientes (ODS, Segundo Decenio Internacional de los Afrodescendientes, planes municipales). Se corrigió el año del CONPES 3660, que es de **2010** y no de 2009.

## 5. Normograma NARP (Módulo 17 y `NORMOGRAMA.csv`)
El normograma tiene **55 registros** con su cadena de modificaciones: 2 internacionales, 1 constitucional, 17 legales, 13 reglamentarios, 3 actos administrativos de 2026, 2 CONPES, 13 de jurisprudencia y 4 departamentales. **51 están verificados** en fuente oficial y 4 identificados.

| Fuente | Qué se verificó | Método |
|---|---|---|
| Función Pública, Gestor Normativo (`norma.php?i=…`) | Título, fecha de expedición, Diario Oficial, notas «Modificado / Reglamentado / Subrogado / Derogado por», bloque de vigencias | Lectura de la ficha de cada norma (32 fichas). El sitio sirve una cadena TLS incompleta; se completó con los intermedios oficiales de Let's Encrypt (YR1 y Root YR firmado por ISRG Root X1), validados con `openssl verify`, **sin desactivar la verificación** |
| DUR 1066 de 2015, Parte 5, Título 1 | Índice de los 6 capítulos NARP y artículos clave (2.5.1.1.5, .7, .11, .18; 2.5.1.6.1) | Texto compilado en Función Pública |
| DUR 1075 de 2015 | Cátedra de Estudios Afrocolombianos (2.3.3.4.2.1-9) y etnoeducación | Ídem |
| Corte Constitucional, relatoría | Parte resolutiva de 13 providencias | Lectura del RESUELVE |
| Ministerio del Interior, DACN | Resoluciones 0001, 0002 y 0003 de 2026 | Lectura de los PDF oficiales |
| DNP | CONPES 3310 (20-sep-2004) y 3660 (10-may-2010) | Portada de los PDF oficiales |
| Gobernación de Santander, sede electrónica | Ordenanza 065/2009 y Decreto 166/2018 (fichas); Ordenanza 009/2019 (comunicado) | Metadatos; los PDF exigen una validación de navegador y **no se pudieron leer** |

**Hallazgos con efecto directo sobre la plataforma**
- La Comisión Consultiva Departamental se rige por el DUR 1066/2015, Cap. 1, sustituido por el Decreto 1640/2020. Las subcomisiones son obligatorias, pero **la norma no fija su número** (art. 2.5.1.1.11); el Módulo 11 se ajustó en consecuencia.
- La elección de la consultiva de Santander para 2026-2030 está **suspendida** por la Resolución 0003 de 2026 del Ministerio del Interior, que cumple un auto del Tribunal Administrativo de Cundinamarca.
- Para la Consultiva de Alto Nivel, la Resolución 0001 de 2026 asigna a Santander **1 representante** y cita 27.725 personas NARP (proyección del DANE con base en el CNPV 2018). La cifra se muestra solo como contenido de la resolución, no como estadística del sistema.
- El Ministerio de Igualdad está en liquidación (Decreto 626 de 2026, tras la C-161 de 2024): hay que revisar las interlocuciones y la cofinanciación que estaban a su cargo.
- La certificación de pertenencia étnica la expiden las formas organizativas (art. 2.5.1.6.1). La plataforma no la infiere ni la sustituye.

**No verificado o pendiente:** Ley 22 de 1981 (CERD), sin ficha oficial accesible; Decreto 627 de 2026, conocido solo por prensa; Decretos 2248 de 1995, 4007 de 2006 y 4401 de 2008, que se citan como modificatorios según las notas de Función Pública, pero cuyo texto no se leyó; SU-097 de 2017 y SU-123 de 2018, cuya página no devolvió contenido; texto completo de las normas departamentales. SUIN-Juriscol y la Secretaría del Senado no se pudieron consultar desde este entorno (cadena TLS incompleta y conexión rechazada, respectivamente).
