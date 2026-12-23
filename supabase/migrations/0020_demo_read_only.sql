-- The public demo login is read-only: it can see its own rows, and write none.
-- These rules were first made on the live database by hand; this migration
-- records them, so a database rebuilt from the repo has them too. Each table
-- gets one policy per command, replacing the single "own rows" policy the
-- earlier migrations made. Policies that already exist are left as they are,
-- so on the live database this changes nothing.

do $$
declare
  demo constant text := '''cbb8e3e1-f87d-4003-b9e5-c7f6bc536b32''::uuid';
  -- What else a row has to point at for it to be the owner's own.
  owns constant jsonb := jsonb_build_object(
    'contacts', '',
    'tags', '',
    'groups', '',
    'group_companies', '',
    'interactions', '',
    'facts', 'exists (select 1 from public.contacts c where c.id = facts.contact_id and c.user_id = auth.uid())',
    'family_members', 'exists (select 1 from public.contacts c where c.id = family_members.contact_id and c.user_id = auth.uid())',
    'work_history', 'exists (select 1 from public.contacts c where c.id = work_history.contact_id and c.user_id = auth.uid())',
    'contact_tags', 'exists (select 1 from public.contacts c where c.id = contact_tags.contact_id and c.user_id = auth.uid())'
                    ' and exists (select 1 from public.tags t where t.id = contact_tags.tag_id and t.user_id = auth.uid())',
    'group_members', 'exists (select 1 from public.groups g where g.id = group_members.group_id and g.user_id = auth.uid())'
                     ' and exists (select 1 from public.contacts c where c.id = group_members.contact_id and c.user_id = auth.uid())',
    'interaction_participants', 'exists (select 1 from public.contacts c where c.id = interaction_participants.contact_id and c.user_id = auth.uid())'
                                ' and exists (select 1 from public.interactions i where i.id = interaction_participants.interaction_id and i.user_id = auth.uid())',
    'relationships', 'exists (select 1 from public.contacts c where c.id = relationships.from_contact and c.user_id = auth.uid())'
                     ' and exists (select 1 from public.contacts c where c.id = relationships.to_contact and c.user_id = auth.uid())',
    'reminders', '(contact_id is null or exists (select 1 from public.contacts c where c.id = reminders.contact_id and c.user_id = auth.uid()))'
  );
  t text;
  own_write text;
  checked text;
begin
  for t in select jsonb_object_keys(owns) loop
    own_write := format('user_id = auth.uid() and auth.uid() <> %s', demo);
    checked := own_write || coalesce(nullif(' and ' || (owns ->> t), ' and '), '');
    execute format('drop policy if exists "own rows" on public.%I', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'select own rows') then
      execute format('create policy "select own rows" on public.%I for select using (user_id = auth.uid())', t);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'insert own rows') then
      execute format('create policy "insert own rows" on public.%I for insert with check (%s)', t, checked);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'update own rows') then
      execute format('create policy "update own rows" on public.%I for update using (%s) with check (%s)', t, own_write, checked);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'delete own rows') then
      execute format('create policy "delete own rows" on public.%I for delete using (%s)', t, own_write);
    end if;
  end loop;
end $$;
