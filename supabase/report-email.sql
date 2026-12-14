-- Study Greenhouse: send an email for every new "Report a mistake" row.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run. Safe to run again.
--
-- How it works: a trigger on public.rfl_reports calls the Resend email API (free plan) through
-- the pg_net extension. Nothing secret is in this file. Two values are read from Supabase Vault
-- (Project Settings -> Vault, or Integrations -> Vault -> Add new secret):
--   resend_key        the Resend API key (starts with re_)
--   report_email_to   the address to send to. With Resend's test sender (onboarding@resend.dev)
--                     this must be the same email the Resend account was made with.
-- If either secret is missing, or the email fails, the report is still saved: the trigger never
-- blocks an insert. pg_net sends the request after the insert commits, so the site stays fast.
-- rfl_report() already allows at most 40 reports per hour. To stay well inside Resend's free
-- limit (100 emails per day), this trigger stops emailing after 60 reports in one day.

create extension if not exists pg_net with schema extensions;

create or replace function public.rfl_report_email() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_key text;
  v_to text;
  v_kind text;
  v_body text;
begin
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'resend_key' limit 1;
  select decrypted_secret into v_to from vault.decrypted_secrets where name = 'report_email_to' limit 1;
  if v_key is null or v_to is null then return new; end if;
  if (select count(*) from public.rfl_reports where created_at > now() - interval '1 day') > 60 then
    return new;
  end if;

  v_kind := case new.kind
    when 'wrong_answer' then 'The answer looks wrong'
    when 'unclear' then 'The text is unclear'
    when 'broken' then 'Something is broken'
    else 'Other' end;

  v_body := concat_ws(E'\n',
    'A student reported a mistake on Study Greenhouse.',
    '',
    'Problem:  ' || v_kind,
    'Where:    ' || new.place,
    'Seed:     ' || coalesce(new.seed::text, '-'),
    'Page:     ' || coalesce(new.page, '-'),
    'Time:     ' || to_char(new.created_at at time zone 'Europe/Copenhagen', 'YYYY-MM-DD HH24:MI') || ' (Copenhagen)',
    '',
    'Their words:',
    case when new.message = '' then '(no text)' else new.message end,
    '',
    'All reports: Supabase -> Table Editor -> rfl_reports (report #' || new.id || ').');

  begin
    perform net.http_post(
      url := 'https://api.resend.com/emails',
      headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
      body := jsonb_build_object(
        'from', 'Study Greenhouse <onboarding@resend.dev>',
        'to', jsonb_build_array(v_to),
        'subject', 'Mistake report: ' || left(new.place, 80),
        'text', v_body));
  exception when others then
    null; -- never lose a report because the email failed
  end;
  return new;
end $$;

revoke execute on function public.rfl_report_email() from public, anon, authenticated;

drop trigger if exists rfl_reports_email on public.rfl_reports;
create trigger rfl_reports_email after insert on public.rfl_reports
  for each row execute function public.rfl_report_email();
