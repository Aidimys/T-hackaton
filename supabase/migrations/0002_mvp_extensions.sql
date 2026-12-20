create table if not exists public.spendings (
  id            bigint generated always as identity primary key,
  animal_id     bigint not null references public.animals(id) on delete cascade,
  fundraiser_id bigint references public.fundraisers(id) on delete set null,
  category      text not null check (category in ('feed', 'treatment')),
  amount        numeric(12,2) not null check (amount > 0),
  description   text,
  spent_at      timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create index if not exists spendings_animal_date_idx
  on public.spendings(animal_id, spent_at desc);
create index if not exists fundraisers_animal_idx
  on public.fundraisers(animal_id);
alter table public.spendings enable row level security;
grant all on public.spendings to service_role;
grant usage, select on sequence public.spendings_id_seq to service_role;

create or replace function public.create_site_animal(
  p_name text,
  p_species text,
  p_sex text,
  p_age_months integer,
  p_location text,
  p_description text,
  p_shelter_id bigint,
  p_fundraiser_title text,
  p_goal_amount numeric,
  p_photo_path text
) returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_animal_id bigint;
  v_photo_id bigint;
begin
  if nullif(btrim(p_name), '') is null
    or p_species not in ('собака', 'кошка', 'другое')
    or p_sex not in ('м', 'ж', 'неизвестно')
    or p_age_months < 0
    or coalesce(p_goal_amount, 0) < 0 then
    raise exception 'Invalid animal data' using errcode = '22023';
  end if;

  insert into public.animals (
    name, species, sex, age_months, location, description, shelter_id
  ) values (
    btrim(p_name), p_species, p_sex, p_age_months,
    nullif(btrim(p_location), ''), nullif(btrim(p_description), ''), p_shelter_id
  ) returning id into v_animal_id;

  if coalesce(p_goal_amount, 0) > 0 then
    if nullif(btrim(p_fundraiser_title), '') is null then
      raise exception 'Fundraiser title is required' using errcode = '22023';
    end if;
    insert into public.fundraisers (animal_id, shelter_id, title, goal_amount)
    values (v_animal_id, p_shelter_id, btrim(p_fundraiser_title), p_goal_amount);
  end if;

  if nullif(btrim(p_photo_path), '') is not null then
    insert into public.animal_photos (animal_id, storage_path, is_main)
    values (v_animal_id, btrim(p_photo_path), true)
    returning id into v_photo_id;
    update public.animals set main_photo_id = v_photo_id where id = v_animal_id;
  end if;

  return v_animal_id;
end;
$$;

revoke all on function public.create_site_animal(
  text, text, text, integer, text, text, bigint, text, numeric, text
) from public, anon, authenticated;
grant execute on function public.create_site_animal(
  text, text, text, integer, text, text, bigint, text, numeric, text
) to service_role;

create or replace function public.create_site_donation(
  p_animal_id bigint,
  p_fundraiser_id bigint,
  p_amount numeric,
  p_donor_name text
) returns table (
  donation_id bigint,
  collected numeric,
  goal_amount numeric,
  remaining numeric,
  accepted boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_goal numeric;
  v_active boolean;
  v_starts_at date;
  v_ends_at date;
  v_collected numeric;
  v_donation_id bigint;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Donation amount must be positive' using errcode = '22023';
  end if;

  select f.goal_amount, f.is_active, f.starts_at, f.ends_at
    into v_goal, v_active, v_starts_at, v_ends_at
    from public.fundraisers f
   where f.id = p_fundraiser_id and f.animal_id = p_animal_id
   for update;

  if not found then
    raise exception 'Fundraiser not found' using errcode = 'P0002';
  end if;
  if not v_active or v_starts_at > current_date
    or (v_ends_at is not null and v_ends_at < current_date) then
    raise exception 'Fundraiser is inactive' using errcode = 'P0002';
  end if;

  select coalesce(sum(d.amount), 0)
    into v_collected
    from public.donations d
   where d.fundraiser_id = p_fundraiser_id;

  if p_amount > greatest(v_goal - v_collected, 0) then
    return query
      select null::bigint, v_collected, v_goal,
             greatest(v_goal - v_collected, 0), false;
    return;
  end if;

  insert into public.donations (fundraiser_id, amount, donor_name, source)
  values (p_fundraiser_id, round(p_amount, 2), nullif(btrim(p_donor_name), ''), 'site')
  returning id into v_donation_id;

  v_collected := v_collected + round(p_amount, 2);
  return query
    select v_donation_id, v_collected, v_goal,
           greatest(v_goal - v_collected, 0), true;
end;
$$;

revoke all on function public.create_site_donation(bigint, bigint, numeric, text)
  from public, anon, authenticated;
grant execute on function public.create_site_donation(bigint, bigint, numeric, text)
  to service_role;

notify pgrst, 'reload schema';
