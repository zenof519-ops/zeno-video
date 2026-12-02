drop index if exists public.video_categories_name_ci_unique;

create unique index if not exists video_categories_parent_name_ci_unique
on public.video_categories (
  (coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid)),
  lower(btrim(name))
);
