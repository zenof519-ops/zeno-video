grant all on table public.category_pin_credentials to service_role;
grant all on table public.category_pin_attempts to service_role;
grant usage, select on sequence public.category_pin_attempts_id_seq to service_role;