-- The demo login's email and password are printed on the sign-in page so
-- anyone can look around. The app hides "Change password" for it, but anyone
-- holding those details could still change them through Supabase's API and
-- lock everyone else out. This keeps them fixed: any change to the demo
-- account's password, email or phone is quietly put back as it was.

create or replace function public.keep_demo_login() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.encrypted_password := old.encrypted_password;
  new.email := old.email;
  new.email_change := old.email_change;
  new.phone := old.phone;
  return new;
end
$$;

revoke execute on function public.keep_demo_login() from public, anon, authenticated;

drop trigger if exists keep_demo_login on auth.users;
create trigger keep_demo_login
  before update on auth.users
  for each row
  when (old.id = 'cbb8e3e1-f87d-4003-b9e5-c7f6bc536b32'::uuid)
  execute function public.keep_demo_login();
