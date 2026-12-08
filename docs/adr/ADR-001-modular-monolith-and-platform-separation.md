# ADR-001: Monolito Modular y Separación Física de MENTIX y PROJECTX

- **Estado:** Aceptado (Fase 1)
- **Fecha:** 2026-12-07

## Contexto
MENTIX y PROJECTX comparten actualmente la misma SPA, el mismo cliente Supabase y tablas de configuración (`govdata_wizard_drafts`), mientras que la lógica de negocio reside mezclada en vistas del frontend y `localStorage`.

## Decisión
1. Adoptar una arquitectura de **Monolito Modular** para MENTIX organizada en 12 dominios funcionales, evitando microservicios prematuros.
2. Separar físicamente las bases de datos de **MENTIX** y **PROJECTX** en dos proyectos Supabase independientes.
3. Migrar progresivamente mediante **Expand-Migrate-Contract** sin reconstruir la UI ni interrumpir la operación.

## Consecuencias
- Aislamiento total de seguridad, respaldos, cuotas y migraciones entre ambas plataformas.
- Eliminación progresiva de `localStorage` como fuente de verdad operacional.
- Calificación y claves de respuesta protegidas exclusivamente en servidor.
