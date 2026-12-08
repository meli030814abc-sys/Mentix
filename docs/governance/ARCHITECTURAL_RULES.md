# Reglas Permanentes de Arquitectura — MENTIX

Antes de implementar cualquier funcionalidad nueva, todo desarrollador o agente deberá verificar obligatoriamente:

1. **Dominio funcional afectado:** Ubicar el cambio dentro de los 12 dominios definidos en [ARCHITECTURE.md](../architecture/ARCHITECTURE.md).
2. **Reutilización del modelo:** No crear tablas, columnas o servicios improvisados para resolver necesidades temporales de una pantalla.
3. **Fuente oficial de verdad:** Supabase PostgreSQL es la única fuente de verdad operacional. Prohibido almacenar datos de negocio únicamente en `localStorage`, `sessionStorage` o arreglos estáticos.
4. **Política JSONB:** Prohibido almacenar entidades independientes (usuarios, cursos, preguntas, respuestas masivas) como arreglos JSONB.
5. **Seguridad académica:** Nunca enviar respuestas correctas, solucionarios ni ponderaciones reservadas al navegador del estudiante; la calificación se ejecuta en servidor.
6. **Aislamiento multi-tenant y RLS:** Prohibido usar `USING (true)` en tablas operacionales; toda política debe validar membresía institucional y rol.
7. **Independencia MENTIX / PROJECTX:** Prohibido mezclar tablas, credenciales o dependencias directas entre MENTIX y PROJECTX.
8. **Migraciones:** Todo cambio de esquema debe ser versionado, idempotente, reversible y seguir **Expand-Migrate-Contract**.
