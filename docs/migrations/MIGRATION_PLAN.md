# MENTIX — Plan de Migración (Expand-Migrate-Contract)

## 1. Estrategia General
No se reconstruye MENTIX desde cero ni se ejecutan cambios destructivos en producción. Toda transición sigue **Expand-Migrate-Contract** en 4 oleadas:

1. **Oleada 1 — Fundaciones y Separación:** Crear proyecto Supabase dedicado para MENTIX, configurar variables de entorno independientes y desplegar esquema base (`institutions`, `profiles`, `institution_members`).
2. **Oleada 2 — Banco de Preguntas y Evaluaciones:** Desplegar `question_banks`, `questions`, `question_options`, `question_answer_keys`, `exams`, `exam_versions`. Migrar `challenges.questions` (JSONB) a tablas normalizadas mediante script idempotente.
3. **Oleada 3 — Ejecución, Calificación Server-Side y RLS:** Activar `exam_attempts`, `student_answers`, `exam_results`, calificación en servidor y políticas RLS estrictas.
4. **Oleada 4 — Retiro Controlado:** Verificar reconciliación de datos, eliminar dependencias de `localStorage` como fuente de verdad y retirar tablas obsoletas (`govdata_*` dentro de MENTIX).

## 2. Estrategia de Rollback
- Cada migración SQL es versionada y reversible (`down` script).
- Durante las oleadas 2 y 3 se mantiene lectura compatible (dual-read) antes de retirar columnas/tablas legadas.
- Respaldo previo obligatorio en Supabase antes de cada ventana de migración.
