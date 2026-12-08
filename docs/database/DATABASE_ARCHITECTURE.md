# MENTIX — Arquitectura de Datos PostgreSQL y Supabase

## 1. Inventario AS-IS de Tablas y Objetos

### Tablas definidas en `supabase_schema.sql`
- `public.profiles`
- `public.challenges` (almacena `questions` como `JSONB` monolítico)
- `public.rooms`
- `public.room_players`
- `public.room_responses`

### Tablas consultadas en el código (`js/` y `api/`)
- `challenges`, `users`, `exam_attempts`, `room_reports`, `institutions`, `subjects`
- **Acopladas a PROJECTX:** `govdata_projects`, `govdata_project_resources`, `govdata_wizard_drafts` (usada indebidamente para `mentix_global_project_codes_v1` y `mentix_global_exam_categories_v1`).

> **Limitación de auditoría:** El endpoint OpenAPI `/rest/v1/` requiere `service_role` (restringido en Fase 1). Para obtener el inventario vivo exacto en producción, ejecutar en **Supabase SQL Editor**:
> ```sql
> SELECT table_schema, table_name, table_type
> FROM information_schema.tables
> WHERE table_schema = 'public' ORDER BY table_name;
> ```

---

## 2. Modelo Relacional Objetivo (TO-BE)

```mermaid
erDiagram
    institutions ||--o{ institution_members : "tiene"
    institutions ||--o{ courses : "ofrece"
    profiles ||--o{ institution_members : "pertenece"
    courses ||--o{ course_teachers : "asigna"
    courses ||--o{ course_students : "matricula"
    question_banks ||--o{ questions : "contiene"
    questions ||--o{ question_versions : "versiona"
    question_versions ||--o{ question_options : "tiene"
    question_versions ||--|| question_answer_keys : "clave privada"
    exams ||--o{ exam_versions : "publica"
    exam_versions ||--o{ exam_questions : "incluye"
    exam_versions ||--o{ exam_assignments : "asigna"
    exam_assignments ||--o{ exam_attempts : "genera"
    exam_attempts ||--o{ student_answers : "registra"
    exam_attempts ||--|| exam_results : "consolida"
```

---

## 3. Política Obligatoria para JSONB

- **Permitido:** configuraciones visuales (`theme_config`), metadatos extensibles, personalización de avatares, plantillas de certificados, eventos de integración.
- **Prohibido:** almacenar como arreglos JSONB entidades independientes (instituciones, cursos, usuarios, bancos de preguntas completos, respuestas masivas o relaciones).

---

## 4. Convenciones de Desarrollo PostgreSQL
- `snake_case` para tablas, columnas, índices (`idx_<tabla>_<cols>`), restricciones (`fk_`, `uq_`, `chk_`).
- `timestamptz` obligatorio para fechas/horas.
- Reglas explícitas `ON DELETE RESTRICT` para proteger historial académico (evitar `CASCADE` destructivo sobre intentos y resultados).
