create or replace function public.get_public_video_categories()
returns table (
  id uuid,
  name text,
  parent_id uuid,
  sort_order integer,
  cover_url text,
  is_published boolean,
  is_hidden boolean,
  is_pin_protected boolean
)
language sql
stable
security definer
set search_path = public
as $function$
  with recursive directly_visible as (
    select c.id
    from public.video_categories c
    where c.is_published = true
    union
    select distinct c.id
    from public.video_categories c
    join public.videos v on v.category_id = c.id
    where v.is_published = true
      and v.announcement_id is null
  ),
  visible_tree as (
    select c.id, c.parent_id
    from public.video_categories c
    join directly_visible d on d.id = c.id
    union
    select parent.id, parent.parent_id
    from public.video_categories parent
    join visible_tree child on child.parent_id = parent.id
  )
  select c.id, c.name, c.parent_id, c.sort_order, c.cover_url,
         c.is_published, c.is_hidden, c.is_pin_protected
  from public.video_categories c
  where c.id in (select id from visible_tree)
  order by c.sort_order asc, c.name asc;
$function$;

revoke all on function public.get_public_video_categories() from public;
grant execute on function public.get_public_video_categories() to anon, authenticated;
