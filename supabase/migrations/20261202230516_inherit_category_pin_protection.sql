create or replace function public.is_video_category_pin_protected(p_category_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  with recursive category_ancestors as (
    select c.id, c.parent_id, c.is_pin_protected
    from public.video_categories c
    where c.id = p_category_id
    union all
    select parent.id, parent.parent_id, parent.is_pin_protected
    from public.video_categories parent
    join category_ancestors child on child.parent_id = parent.id
  )
  select coalesce(bool_or(is_pin_protected), false)
  from category_ancestors;
$function$;
