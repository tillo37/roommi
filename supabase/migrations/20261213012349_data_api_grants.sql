-- Normalize privileges on projects with and without automatic Data API grants.
-- Existing row policies still restrict reads and writes to the relevant parties.
revoke all on table
  public.profiles, public.listings, public.listing_photos, public.viewing_checklists,
  public.favorites, public.viewing_requests, public.conversations, public.messages,
  public.message_translations, public.leases, public.payments, public.deposits,
  public.deposit_events, public.move_out_reports, public.moving_requests,
  public.universities, public.student_profiles, public.lease_requests, public.ai_usage
from anon, authenticated;

grant select on public.universities to anon, authenticated;
grant select on public.profiles, public.lease_requests, public.leases, public.payments,
  public.deposits, public.deposit_events, public.move_out_reports, public.message_translations
to authenticated;
grant update(display_name, preferred_language, speaks, avatar_color) on public.profiles to authenticated;
grant select, insert, update on public.student_profiles to authenticated;

grant select, insert, update, delete on public.listings to authenticated;
grant select, insert on public.listing_photos, public.viewing_checklists to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert on public.viewing_requests, public.moving_requests to authenticated;
grant update(status, accepted_slot) on public.viewing_requests to authenticated;
grant update(status) on public.moving_requests to authenticated;

grant select, insert on public.conversations, public.messages to authenticated;
grant select, insert, update on public.message_translations to service_role;

-- These run through their triggers only.
revoke execute on function public.handle_new_user(), public.touch_conversation(),
  public.set_updated_at() from public, anon, authenticated;
