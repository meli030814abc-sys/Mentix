# Separación de Plataformas: MENTIX vs PROJECTX

## 1. Principio Rector
MENTIX (evaluaciones, bancos de preguntas, resultados, gamificación) y PROJECTX (gestión y evaluación de proyectos) deben operar como **plataformas independientes** con bases de datos Supabase separadas.

## 2. Elementos Compartidos Detectados (AS-IS)
- Mismo repositorio y SPA (`index.html`, `js/app.js`).
- Mismo cliente Supabase (`js/supabase.js`).
- `18` archivos JS con referencias cruzadas (`govdata_projects`, `govdata_project_resources`, `govdata_wizard_drafts`).
- Uso de `govdata_wizard_drafts` para guardar configuración global de MENTIX (`mentix_global_project_codes_v1`, `mentix_global_exam_categories_v1`).

## 3. Estrategia TO-BE
- **Base de datos dedicada:** `SUPABASE_MENTIX_URL` / `SUPABASE_MENTIX_ANON_KEY` vs `SUPABASE_PROJECTX_URL` / `SUPABASE_PROJECTX_ANON_KEY`.
- **Cero dependencias directas:** Prohibido crear Foreign Keys o consultas SQL cruzadas entre tablas de MENTIX y PROJECTX.
- **Interoperabilidad futura:** Únicamente mediante APIs REST/contratos de integración autorizados.
- **Protección de PROJECTX:** En Fase 1, PROJECTX permanece intacto y funcional sin modificaciones.
