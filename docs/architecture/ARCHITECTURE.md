# MENTIX — Arquitectura Empresarial (AS-IS & TO-BE)

> **Estado:** Fase 1 (Auditoría de solo lectura y diseño objetivo).  
> **Última actualización:** 2026-12-07

## 1. Resumen Ejecutivo

MENTIX opera actualmente como una Single Page Application (SPA) en Vanilla JS (`index.html`, `js/app.js`, `js/views/*.js`) desplegada en Vercel, con funciones serverless (`api/challenges.js`, `api/categories.js`), persistencia híbrida (`localStorage` + archivos JSON en `data/` + Supabase PostgreSQL) y mensajería en tiempo real (`js/realtime.js`).

La auditoría evidencia **acoplamiento directo con PROJECTX**, **502 usos de `localStorage`** como fuente de verdad paralela, **políticas RLS permisivas (`USING (true)`)**, **exposición de respuestas correctas en `challenges.questions` (JSONB)** hacia el navegador y **ausencia de aislamiento multiinstitucional** en base de datos.

El objetivo TO-BE es consolidar MENTIX como un **Monolito Modular SaaS Multi-Tenant** sobre **su propio proyecto Supabase dedicado**, manteniendo intacta la experiencia visual y migrando progresivamente mediante **Expand-Migrate-Contract**.

---

## 2. Diagnóstico Integral AS-IS (Basado en Evidencia)

| Dimensión | Hallazgo Principal | Evidencia en Código | Criticidad |
| :--- | :--- | :--- | :--- |
| **Fuente de Verdad** | Persistencia fragmentada entre navegador, archivos locales y BD | `502` llamadas a `localStorage.getItem/setItem` en `js/` | **Crítica** |
| **Seguridad RLS** | Políticas universales permisivas sin control por rol ni institución | `supabase_schema.sql` (`FOR ALL USING (true)`) | **Crítica** |
| **Seguridad Académica** | Preguntas y respuestas correctas viajan en el mismo JSONB al cliente | `public.challenges.questions` (JSONB) | **Crítica** |
| **Acoplamiento de Plataformas** | MENTIX y PROJECTX comparten SPA, cliente Supabase y tablas | `18` archivos JS referencian `govdata_`/`projectx`; uso de `govdata_wizard_drafts` para config de MENTIX | **Alta** |
| **Normalización** | Entidades completas embebidas en JSONB; sin FK institucionales reales | `challenges.questions`, `room_reports.players` | **Alta** |
| **Rendimiento** | Cargas completas sin paginación ni índices compuestos por tenant | `SELECT *` en `js/supabase.js` y `api/challenges.js` | **Media** |

---

## 3. Arquitectura Objetivo TO-BE (C4)

```mermaid
flowchart TB
    User["Estudiante / Docente / Admin Institucional"] --> Vercel["Vercel Edge & Static SPA (MENTIX Frontend Modular)"]
    Vercel -->|"HTTPS / JWT"| API["Vercel Serverless API / Edge Functions (Calificación, Auth, Integraciones)"]
    Vercel -->|"HTTPS / RLS Estricto"| SupaMentix["Supabase MENTIX (PostgreSQL + Auth + Storage + Realtime)"]
    API -->|"Service Role (Solo Servidor)"| SupaMentix
    SupaMentix -.->|"API / Eventos (Futuro, sin FK directas)"| SupaPX["Supabase PROJECTX (Independiente)"]
```

### 12 Dominios Funcionales Delimitados
1. **Identidad y Seguridad:** `profiles`, `roles`, `permissions`, `role_permissions`, `institution_members`, `access_policies`.
2. **Gestión Institucional:** `institutions`, `campuses`, `faculties`, `academic_programs`, `academic_periods`.
3. **Gestión Académica:** `subjects`, `courses`, `course_teachers`, `course_students`.
4. **Banco de Preguntas:** `question_banks`, `question_categories`, `question_types`, `questions`, `question_versions`, `question_options`, `question_answer_keys`, `competencies`.
5. **Evaluaciones:** `exams`, `exam_versions`, `exam_sections`, `exam_questions`, `exam_settings`, `grading_scales`.
6. **Asignación y Distribución:** `exam_assignments`, `exam_access_rules`.
7. **Ejecución de Evaluaciones:** `exam_attempts`, `attempt_questions`, `student_answers`, `exam_events`.
8. **Calificación y Resultados:** `exam_results`, `grading_history`.
9. **Certificación y Gamificación:** `certificates`, `certificate_templates`, `badges`, `user_badges`, `achievements`, `user_avatars`.
10. **Interacción en Tiempo Real:** `live_sessions`, `live_questions`, `live_participants`, `live_responses`.
11. **Analítica Educativa:** Vistas materializadas y agregaciones por competencia, pregunta, curso e institución.
12. **Gobierno, Auditoría y Administración:** `audit_logs`, `system_settings`, `institution_settings`, `notification_events`.

---

## 4. Evaluación de Madurez Arquitectónica (Escala 1–5)

| Eje | AS-IS | Meta TO-BE | Evidencia AS-IS |
| :--- | :---: | :---: | :--- |
| Arquitectura de Software | 2 | 4 | Monolito SPA funcional pero lógica de negocio mezclada en vistas (`js/views/*.js`) |
| Arquitectura de Datos | 1 | 4 | Tablas aisladas con JSONB masivo, sin FKs multi-tenant |
| Normalización | 1 | 4 | Preguntas, opciones y respuestas en un único JSONB |
| Seguridad & RLS | 1 | 5 | `USING (true)` en `supabase_schema.sql`; respuestas expuestas al cliente |
| Gobierno de Datos | 1 | 4 | Sin diccionario de datos ni linaje previo |
| Independencia de Plataformas | 1 | 5 | MENTIX y PROJECTX acoplados en repo y BD |
| Observabilidad y Pruebas | 1 | 4 | Sin suite automatizada ni logs estructurados |
