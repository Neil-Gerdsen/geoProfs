with ranked_user_roles as (
  select
    id,
    row_number() over (partition by user_id order by id desc) as row_number
  from public.user_link
)
delete from public.user_link as user_role
using ranked_user_roles
where user_role.id = ranked_user_roles.id
  and ranked_user_roles.row_number > 1;

alter table public.user_link
  add constraint user_link_user_id_unique unique (user_id);