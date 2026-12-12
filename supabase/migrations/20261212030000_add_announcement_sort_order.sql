alter table public.video_announcements
  add column if not exists sort_order integer not null default 1000000;

with ranked as (
  select id, row_number() over (order by created_at desc, id asc)::integer as position
  from public.video_announcements
)
update public.video_announcements as announcements
set sort_order = ranked.position * 1000
from ranked
where announcements.id = ranked.id;

comment on column public.video_announcements.sort_order is
  'Ordre manuel des annonces ; les valeurs les plus petites apparaissent en premier.';

create index if not exists video_announcements_sort_order_idx
  on public.video_announcements (is_visible, sort_order asc, created_at desc);
