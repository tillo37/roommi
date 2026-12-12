-- Directory access is limited to published landlords and actual counterparties.
drop policy "profiles: signed-in users can read" on public.profiles;
create policy relevant_profiles on public.profiles for select to authenticated using (
 id=(select auth.uid())
 or exists(select from public.listings l where l.owner_id=profiles.id and l.status='published')
 or exists(select from public.lease_requests r where profiles.id in (r.tenant_id,r.landlord_id))
 or exists(select from public.leases l where profiles.id in (l.tenant_id,l.landlord_id))
 or exists(select from public.viewing_requests v where profiles.id in (v.tenant_id,v.landlord_id))
 or exists(select from public.conversations c where profiles.id in (c.tenant_id,c.landlord_id))
);
-- Closed requests are immutable. Restrict changes to the decision columns.
drop policy "viewing_requests: landlord responds" on public.viewing_requests;
drop policy "viewing_requests: tenant cancels" on public.viewing_requests;
create policy viewing_response on public.viewing_requests for update to authenticated
 using(landlord_id=auth.uid() and status='pending')
 with check(landlord_id=auth.uid() and status in ('accepted','declined') and (accepted_slot is null or accepted_slot>now()));
create policy viewing_cancel on public.viewing_requests for update to authenticated
 using(tenant_id=auth.uid() and status='pending') with check(tenant_id=auth.uid() and status='cancelled');
