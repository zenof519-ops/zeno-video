alter table public.video_categories
  add column if not exists parent_id uuid
  references public.video_categories(id)
  on delete set null;

create index if not exists video_categories_parent_sort_idx
  on public.video_categories(parent_id, sort_order, name);
