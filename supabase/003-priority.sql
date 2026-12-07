-- ============================================================================
--  Миграция 003: приоритет «Отсутствует» (этап 04)
--  Выполнить в SQL Editor после 002-position.sql. Скрипт идемпотентный.
-- ============================================================================

-- старый CHECK мог называться tasks_priority_check — снимаем оба варианта
alter table public.tasks drop constraint if exists tasks_priority_check;
alter table public.tasks drop constraint if exists tasks_priority_check1;

alter table public.tasks
  add constraint tasks_priority_check
  check (priority in ('high', 'normal', 'low', 'none'));

-- Проверка
-- select priority, count(*) from public.tasks group by priority;
