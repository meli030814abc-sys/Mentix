# MENTIX — Modelo de Seguridad Empresarial y Protección Académica

## 1. Diagnóstico AS-IS
- `supabase_schema.sql` define `FOR ALL USING (true)` en `profiles`, `challenges`, `rooms`, `room_players` y `room_responses`.
- Cualquier cliente con la `publishable_key` puede leer o modificar registros de otras instituciones.
- `challenges.questions` envía las respuestas correctas al navegador del estudiante.

---

## 2. Modelo TO-BE: Mínimo Privilegio y Denegación por Defecto

1. **Aislamiento Multi-Tenant:** Toda tabla operacional deriva su pertenencia a `institution_id` mediante `institution_members` vinculado a `auth.uid()`.
2. **Protección de Evaluaciones (Regla Crítica):**
   - `question_options` (texto público de opciones) se separa de `question_answer_keys` (respuestas correctas, solucionario, ponderación).
   - `question_answer_keys` **no tiene política `SELECT` para estudiantes**.
   - La calificación se ejecuta exclusivamente del lado del servidor (Edge Function / RPC `SECURITY DEFINER` validada).
3. **Inmutabilidad del Intento:** El estudiante solo puede insertar/actualizar `student_answers` mientras `exam_attempts.status = 'in_progress'` y `now() <= exam_attempts.expires_at`.

---

## 3. Matriz de Permisos por Rol

| Entidad / Recurso | Estudiante | Docente | Admin Institucional | SuperAdmin |
| :--- | :---: | :---: | :---: | :---: |
| `institutions` | Leer propia | Leer propias | Leer/Editar propia | CRUD |
| `question_banks` / `questions` | Sin acceso | CRUD en su institución | CRUD en su institución | CRUD |
| `question_answer_keys` | **DENEGADO** | Leer/Editar propias | Leer en su institución | CRUD |
| `exams` / `exam_assignments` | Leer asignados | CRUD en sus cursos | CRUD en su institución | CRUD |
| `exam_attempts` / `student_answers` | Propios (en curso) | Leer de sus cursos | Leer de su institución | Leer |
| `exam_results` | Propios (publicados) | Leer/Recalificar sus cursos | Leer de su institución | Leer |
