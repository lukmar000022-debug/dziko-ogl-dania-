-- DZIKOŚĆ OGLĄDANIA: bezpieczny licznik odsłon per obraz
-- Uruchom w Supabase Dashboard -> SQL Editor.
alter table public.artworks
  add column if not exists views bigint not null default 0;

create or replace function public.increment_artwork_view(artwork_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_views bigint;
begin
  update public.artworks
     set views = views + 1
   where id = artwork_id
     and scheduled_at <= now()
  returning views into new_views;

  return coalesce(new_views, 0);
end;
$$;

revoke all on function public.increment_artwork_view(uuid) from public;
grant execute on function public.increment_artwork_view(uuid) to anon, authenticated;
