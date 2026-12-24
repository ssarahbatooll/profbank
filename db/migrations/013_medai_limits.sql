-- MedAI allowances: 300/month, 50/day (paid), pilot budget unchanged; demo lifetime via app.

begin;

update public.pb_platform_settings
set value = coalesce(value, '{}'::jsonb)
  || jsonb_build_object(
    'per_user_monthly_requests', 300,
    'per_user_daily_requests', 50,
    'max_output_tokens', 1200,
    'demo_lifetime_requests', 3
  )
where key = 'medai';

update public.pb_platform_settings
set value = coalesce(value, '{}'::jsonb) || jsonb_build_object('medaiLifetimeLimit', 3)
where key = 'demo';

create or replace function public.pb_reserve(uid uuid) returns uuid
language plpgsql
as $$
declare
  ticket uuid;
  budget_micro bigint;
  monthly_cap int;
  daily_cap int;
  month_count bigint;
  day_count bigint;
begin
  perform pg_advisory_xact_lock(51012);

  select coalesce((value->>'global_budget_usd_micro')::bigint, 5000000)
    into budget_micro
    from public.pb_platform_settings where key = 'medai' limit 1;

  select coalesce((value->>'per_user_monthly_requests')::int, 300),
         coalesce((value->>'per_user_daily_requests')::int, 50)
    into monthly_cap, daily_cap
    from public.pb_platform_settings where key = 'medai' limit 1;

  select count(*) into month_count
    from public.pb_usage
    where student = uid and created > now() - interval '30 days';

  select count(*) into day_count
    from public.pb_usage
    where student = uid and created > now() - interval '1 day';

  if (
    (select coalesce(sum(micro_usd), 0) from public.pb_usage) > greatest(budget_micro - 1500, 0)
    or month_count >= monthly_cap
    or day_count >= daily_cap
    or exists (
      select from public.pb_usage
      where student = uid and created > now() - interval '4 seconds'
    )
  ) then
    return null;
  end if;

  insert into public.pb_usage (student) values (uid) returning id into ticket;
  return ticket;
end;
$$;

commit;