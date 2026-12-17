-- AFROSANTANDER 360° — esquema de referencia (PostgreSQL 16 + PostGIS)
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS core; CREATE SCHEMA IF NOT EXISTS fin;
CREATE SCHEMA IF NOT EXISTS sens; CREATE SCHEMA IF NOT EXISTS agg; CREATE SCHEMA IF NOT EXISTS aud;

-- Territorio (DIVIPOLA + Ordenanza 009/2019)
CREATE TABLE core.provincia (id smallserial PRIMARY KEY, nombre text UNIQUE NOT NULL, acto text DEFAULT 'Ordenanza 009 de 2019');
CREATE TABLE core.municipio (
  cod_divipola char(5) PRIMARY KEY CHECK (cod_divipola LIKE '68%'),
  nombre text NOT NULL, provincia_id smallint REFERENCES core.provincia,
  provincia_por_validar boolean NOT NULL DEFAULT false,
  cabecera geometry(Point,4326), limite geometry(MultiPolygon,4326)  -- MGN DANE
);

-- Usuarios, roles y alcance territorial (la identidad vive en Keycloak)
CREATE TABLE core.usuario (id uuid PRIMARY KEY, rol text NOT NULL CHECK (rol IN
  ('superadmin','admindep','gobernador','secretario','enlace','planeador','analista','comunitario','veedor','ciudadano','auditor')),
  municipios char(5)[] DEFAULT '{}', mfa_activo boolean NOT NULL DEFAULT false, activo boolean DEFAULT true);

-- Marco normativo y matriz Norma → Derecho → Obligación → Línea → Programa → Indicador → Responsable
CREATE TABLE core.norma (id text PRIMARY KEY, nombre text NOT NULL, tipo text, ambito text,
  estado_verificacion text NOT NULL CHECK (estado_verificacion IN ('verificada','identificada','pendiente')),
  fuente_oficial text, fecha_verificacion date, vigente boolean, modificaciones text);
CREATE TABLE core.linea (n smallint PRIMARY KEY, nombre text NOT NULL, estado text DEFAULT 'Propuesta');
CREATE TABLE core.programa (id serial PRIMARY KEY, linea_n smallint REFERENCES core.linea, nombre text NOT NULL);
CREATE TABLE core.entidad (id serial PRIMARY KEY, nombre text NOT NULL, nivel text);
CREATE TABLE core.indicador (cod text PRIMARY KEY, nombre text NOT NULL, tipo text, unidad text,
  formula text, numerador text, denominador text, sentido text CHECK (sentido IN ('aumentar','reducir','mantener')),
  linea_base numeric, anio_base smallint, meta_2036 numeric, frecuencia text, fuente text,
  responsable_id int REFERENCES core.entidad, desagregacion text, medio_verificacion text,
  programa_id int REFERENCES core.programa, umbral_verde numeric DEFAULT 0.9, umbral_amarillo numeric DEFAULT 0.7);
CREATE TABLE core.matriz_normativa (norma_id text REFERENCES core.norma, derecho text, obligacion text,
  linea_n smallint REFERENCES core.linea, programa_id int REFERENCES core.programa,
  indicador_cod text REFERENCES core.indicador, entidad_id int REFERENCES core.entidad);
CREATE TABLE core.medicion (indicador_cod text REFERENCES core.indicador, anio smallint CHECK (anio BETWEEN 2005 AND 2036),
  cod_divipola char(5) REFERENCES core.municipio, valor numeric, meta numeric, fuente text NOT NULL, fecha_corte date NOT NULL,
  calidad text CHECK (calidad IN ('Alta','Media','Baja')), PRIMARY KEY (indicador_cod, anio, cod_divipola));

-- Formulación con versionado (M05). 'Adoptado' exige el número de ordenanza.
CREATE TABLE core.componente_version (id bigserial PRIMARY KEY, componente text NOT NULL, version int NOT NULL,
  texto text, estado text NOT NULL CHECK (estado IN ('Borrador','En revisión técnica','En concertación comunitaria','Concertado','Validado institucionalmente','Radicado ante la Asamblea','Adoptado')),
  ordenanza_adopcion text, autor uuid REFERENCES core.usuario, observacion text, creado timestamptz DEFAULT now(),
  CHECK (estado <> 'Adoptado' OR ordenanza_adopcion IS NOT NULL), UNIQUE (componente, version));

-- Plan de acción (M07)
CREATE TABLE core.actividad (id text PRIMARY KEY, linea_n smallint REFERENCES core.linea, nombre text,
  inicio smallint CHECK (inicio BETWEEN 2026 AND 2036), fin smallint CHECK (fin BETWEEN 2026 AND 2036),
  responsable_id int REFERENCES core.entidad, perspectiva text, depende_de text REFERENCES core.actividad, CHECK (fin >= inicio));
CREATE TABLE core.reprogramacion (id bigserial PRIMARY KEY, actividad_id text REFERENCES core.actividad,
  antes text, despues text, justificacion text NOT NULL CHECK (length(justificacion) >= 30), autor uuid, fecha timestamptz DEFAULT now());

-- Banco de proyectos (M08) y finanzas (M09)
CREATE TABLE core.proyecto (id text PRIMARY KEY, nombre text NOT NULL, linea_n smallint REFERENCES core.linea,
  cod_divipola char(5) REFERENCES core.municipio, estado_mga text, bpin text UNIQUE, valor_total numeric CHECK (valor_total >= 0),
  ficha_mga jsonb, inicio smallint, fin smallint);
CREATE TABLE fin.aporte (id text PRIMARY KEY, proyecto_id text REFERENCES core.proyecto, fuente text NOT NULL,
  etapa text CHECK (etapa IN ('Proyectado','Gestionado','Aprobado')), valor numeric NOT NULL,
  apropiacion_inicial numeric, apropiacion_definitiva numeric, compromisos numeric, obligaciones numeric, pagos numeric,
  soporte text, duplicado_de text REFERENCES fin.aporte,
  CHECK (compromisos IS NULL OR compromisos <= apropiacion_definitiva), CHECK (pagos IS NULL OR pagos <= obligaciones));
CREATE VIEW fin.aporte_consolidado AS SELECT * FROM fin.aporte WHERE duplicado_de IS NULL;  -- evita el doble conteo

-- Organizaciones (M03): registro interno ≠ reconocimiento oficial
CREATE TABLE core.organizacion (id text PRIMARY KEY, nombre text, tipo text, cod_divipola char(5) REFERENCES core.municipio,
  registro_interno boolean DEFAULT true, reconocimiento_oficial text DEFAULT 'No verificado'
  CHECK (reconocimiento_oficial IN ('No verificado','Verificado')), acto_reconocimiento text, fecha_consulta date,
  CHECK (reconocimiento_oficial = 'No verificado' OR (acto_reconocimiento IS NOT NULL AND fecha_consulta IS NOT NULL)));

-- Caracterización sensible (M02): aislada y cifrada; sin nombre ni documento en claro
CREATE TABLE sens.caracterizacion (seudonimo bytea PRIMARY KEY,              -- HMAC(documento, llave KMS)
  autorizacion_id uuid NOT NULL, autorizacion_fecha timestamptz NOT NULL, finalidad text NOT NULL,
  cod_divipola char(5) REFERENCES core.municipio, zona text, rango_edad text, genero text,
  autorreconocimiento bytea,               -- pgp_sym_encrypt; valor declarado por la persona, nunca inferido
  dimensiones bytea, retirada boolean DEFAULT false, creado timestamptz DEFAULT now());
REVOKE ALL ON SCHEMA sens FROM PUBLIC;

-- Vista agregada con supresión de celdas pequeñas (k = 10)
CREATE VIEW agg.poblacion_municipio AS
SELECT cod_divipola, count(*) AS n_registros,
       CASE WHEN count(*) < 10 THEN NULL ELSE count(*) END AS n_publicable
FROM sens.caracterizacion WHERE NOT retirada GROUP BY cod_divipola;

-- Seguridad por fila: el enlace municipal solo ve su territorio
ALTER TABLE core.proyecto ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_territorio ON core.proyecto USING (
  current_setting('app.rol', true) <> 'enlace'
  OR cod_divipola = ANY (string_to_array(current_setting('app.municipios', true), ',')::char(5)[]));
ALTER TABLE core.organizacion ENABLE ROW LEVEL SECURITY;
CREATE POLICY o_territorio ON core.organizacion USING (
  current_setting('app.rol', true) <> 'enlace'
  OR cod_divipola = ANY (string_to_array(current_setting('app.municipios', true), ',')::char(5)[]));

-- Auditoría inmutable con hash encadenado
CREATE TABLE aud.evento (id bigserial PRIMARY KEY, ts timestamptz DEFAULT now(), usuario uuid, rol text,
  accion text NOT NULL, objeto text, detalle jsonb, hash_prev bytea, hash bytea);
REVOKE UPDATE, DELETE ON aud.evento FROM PUBLIC;
