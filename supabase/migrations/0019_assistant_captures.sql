-- Captures from an assistant. On Meta's glasses there is no screen to pick a
-- contact or check a date on, so an assistant can drop what was said straight
-- into the capture inbox — the same one the phone's Capture page fills — to be
-- confirmed in the app later. Marked as its own source so the inbox can say
-- where it came from.
alter table public.capture_drafts drop constraint capture_drafts_source_check;
alter table public.capture_drafts
  add constraint capture_drafts_source_check check (source in ('typed', 'speech', 'shared', 'assistant'));
