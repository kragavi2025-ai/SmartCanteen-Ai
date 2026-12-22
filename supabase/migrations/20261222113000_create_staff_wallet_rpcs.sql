-- ============================================================================
-- Migration: create_staff_wallet_rpcs
-- Project:   SmartCanteen AI (Supabase Postgres 17, schema: public)
-- Status:    LOCAL FILE ONLY — DO NOT APPLY WITHOUT EXPLICIT APPROVAL
-- ============================================================================
-- Security-hardened server-side RPCs for Staff Wallet Management:
--   1. staff_search_students
--   2. staff_create_pending_change
--   3. staff_approve_pending_change
--   4. staff_reject_pending_change
--   5. staff_list_wallet_transactions
--
-- Hardening applied:
--   - Rejects NaN, Infinity, and -Infinity on all numeric amount inputs.
--   - Idempotency key scoped to (created_by, idempotency_key) with
--     unique_violation replay handling for concurrent requests.
--   - Consistent lock ordering: public.wallets BEFORE public.wallet_transactions.
--   - Separation of duties: staff cannot approve their own pending change.
--   - staff_reject_pending_change allows staff ONLY pending change_credit credits;
--     credited refunds and other entry types are admin-only with balance check.
--   - Staff student search requires >= 2 characters; student emails masked for staff.
--   - Shared pending queue preserved safely; created_by_self avoids exposing staff UUIDs.
--
-- Does NOT recreate existing tables or modify/delete existing student data.
-- Existing RLS policies remain unchanged (zero direct client writes).
-- ============================================================================

-- 1. Nullable idempotency_key scoped per (created_by, idempotency_key)
alter table public.wallet_transactions
  add column if not exists idempotency_key text;

drop index if exists public.idx_wallet_transactions_idempotency_key;

create unique index if not exists idx_wallet_transactions_creator_idempotency
  on public.wallet_transactions (created_by, idempotency_key)
  where idempotency_key is not null and created_by is not null;

-- Covering index for composite FK wallet_transactions_wallet_student_fkey
create index if not exists idx_wallet_transactions_wallet_student
  on public.wallet_transactions (wallet_id, student_id);

-- 2. Private email masking helper for non-admin staff views
create or replace function public.mask_email(p_email text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_at integer;
  v_local text;
  v_domain text;
begin
  if p_email is null or position('@' in p_email) = 0 then
    return '***';
  end if;

  v_at := position('@' in p_email);
  v_local := left(p_email, v_at - 1);
  v_domain := substring(p_email from v_at + 1);

  if char_length(v_local) <= 1 then
    return '*@' || v_domain;
  end if;

  return left(v_local, 1) || '***@' || v_domain;
end;
$$;

-- 3. Keep idempotency_key immutable inside existing integrity trigger
create or replace function public.enforce_wallet_transaction_integrity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'wallet_transactions rows are immutable and cannot be deleted';
  end if;

  if new.id <> old.id
    or new.wallet_id <> old.wallet_id
    or new.student_id <> old.student_id
    or new.direction <> old.direction
    or new.entry_type <> old.entry_type
    or new.amount <> old.amount
    or new.payment_mode is distinct from old.payment_mode
    or new.description <> old.description
    or new.reference_code is distinct from old.reference_code
    or new.related_transaction_id is distinct from old.related_transaction_id
    or new.idempotency_key is distinct from old.idempotency_key
    or new.created_by is distinct from old.created_by
    or new.created_at <> old.created_at
  then
    raise exception 'Only the status field may be updated on wallet_transactions';
  end if;

  -- Existing status lifecycle preserved:
  --   pending  -> credited | refunded
  --   credited -> refunded
  --   refunded -> (terminal)
  if new.status <> old.status then
    if not (
      (old.status = 'pending' and new.status in ('credited', 'refunded'))
      or (old.status = 'credited' and new.status = 'refunded')
    ) then
      raise exception 'Invalid wallet transaction status transition: % -> %',
        old.status, new.status;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- 4. Record custom transaction-local audit reason inside existing sync trigger
--    Balance, pending_change_amount, and total_received formulas remain unchanged:
--      balance               = SUM(credit & credited) - SUM(debit & credited)
--      pending_change_amount = SUM(change_credit & credit & pending)
--      total_received        = SUM(change_credit & credit & credited)
create or replace function public.sync_wallet_totals_and_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance numeric(12, 2);
  v_pending numeric(12, 2);
  v_total_received numeric(12, 2);
  v_custom_reason text;
begin
  perform 1
  from public.wallets
  where id = new.wallet_id
  for update;

  select
    coalesce(sum(
      case
        when direction = 'credit' and status = 'credited' then amount
        when direction = 'debit' and status = 'credited' then -amount
        else 0
      end
    ), 0),
    coalesce(sum(
      case
        when entry_type = 'change_credit' and direction = 'credit' and status = 'pending'
          then amount
        else 0
      end
    ), 0),
    coalesce(sum(
      case
        when entry_type = 'change_credit' and direction = 'credit' and status = 'credited'
          then amount
        else 0
      end
    ), 0)
  into v_balance, v_pending, v_total_received
  from public.wallet_transactions
  where wallet_id = new.wallet_id;

  update public.wallets
  set
    balance = v_balance,
    pending_change_amount = v_pending,
    total_received = v_total_received,
    updated_at = now()
  where id = new.wallet_id;

  v_custom_reason := nullif(trim(coalesce(current_setting('smartcanteen.audit_reason', true), '')), '');

  insert into public.wallet_audit_logs (
    transaction_id,
    old_status,
    new_status,
    amount,
    changed_by,
    reason
  )
  values (
    new.id,
    case when tg_op = 'INSERT' then null else old.status end,
    new.status,
    new.amount,
    coalesce((select auth.uid()), new.created_by),
    coalesce(
      v_custom_reason,
      case
        when tg_op = 'INSERT' then 'Ledger entry created'
        else format('Status changed from %s to %s', old.status, new.status)
      end
    )
  );

  return new;
end;
$$;

-- 5. RPC: Search students by name or email
--    - Staff MUST supply at least 2 characters and receive MASKED emails.
--    - Admin may browse with an empty query and receive FULL emails.
create or replace function public.staff_search_students(
  p_query text default ''
)
returns table (
  student_id uuid,
  full_name text,
  email text,
  wallet_id uuid,
  balance numeric(12, 2),
  pending_change_amount numeric(12, 2),
  total_received numeric(12, 2),
  currency text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_caller_role text;
  v_raw_query text;
  v_pattern text;
begin
  if v_caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select p.role into v_caller_role
  from public.profiles p
  where p.id = v_caller_id;

  if v_caller_role is null or v_caller_role not in ('staff', 'admin') then
    raise exception 'Only canteen staff or administrators can search student wallets'
      using errcode = '42501';
  end if;

  v_raw_query := trim(coalesce(p_query, ''));

  if v_caller_role = 'staff' and char_length(v_raw_query) < 2 then
    raise exception 'Please enter at least 2 characters of the student name or email to search'
      using errcode = '22023';
  end if;

  v_pattern := replace(replace(replace(v_raw_query, '\', '\\'), '%', '\%'), '_', '\_');

  return query
  select
    p.id as student_id,
    p.full_name,
    case
      when v_caller_role = 'admin' then u.email::text
      else public.mask_email(u.email::text)
    end as email,
    w.id as wallet_id,
    coalesce(w.balance, 0::numeric(12, 2)) as balance,
    case
      when v_caller_role = 'admin' then coalesce(w.pending_change_amount, 0::numeric(12, 2))
      else null::numeric(12, 2)
    end as pending_change_amount,
    coalesce(w.total_received, 0::numeric(12, 2)) as total_received,
    coalesce(w.currency, 'INR'::text) as currency
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.wallets w on w.student_id = p.id
  where p.role = 'student'
    and (
      v_pattern = ''
      or p.full_name ilike ('%' || v_pattern || '%') escape '\'
      or u.email ilike ('%' || v_pattern || '%') escape '\'
    )
  order by p.full_name asc
  limit 25;
end;
$$;

-- 6. RPC: Create pending change credit (staff / admin only)
--    - Rejects NaN, Infinity, -Infinity.
--    - Locks target wallet row FOR UPDATE.
--    - Race-safe idempotency scoped to (created_by, idempotency_key) via unique_violation handler.
create or replace function public.staff_create_pending_change(
  p_student_id uuid,
  p_amount numeric,
  p_payment_mode text,
  p_description text,
  p_reference_code text default null,
  p_idempotency_key text default null
)
returns table (
  transaction_id uuid,
  wallet_id uuid,
  student_id uuid,
  amount numeric(12, 2),
  status text,
  payment_mode text,
  description text,
  reference_code text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_caller_role text;
  v_target_role text;
  v_wallet_id uuid;
  v_desc text := trim(coalesce(p_description, ''));
  v_ref text := nullif(trim(coalesce(p_reference_code, '')), '');
  v_idem text := nullif(trim(coalesce(p_idempotency_key, '')), '');
  v_existing public.wallet_transactions%rowtype;
  v_inserted public.wallet_transactions%rowtype;
begin
  if v_caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select p.role into v_caller_role
  from public.profiles p
  where p.id = v_caller_id;

  if v_caller_role is null or v_caller_role not in ('staff', 'admin') then
    raise exception 'Only canteen staff or administrators can create pending change credits'
      using errcode = '42501';
  end if;

  if p_student_id is null then
    raise exception 'A valid student must be selected' using errcode = '22023';
  end if;

  select p.role into v_target_role
  from public.profiles p
  where p.id = p_student_id;

  if v_target_role is null then
    raise exception 'Student profile not found' using errcode = 'P0002';
  end if;

  if v_target_role <> 'student' then
    raise exception 'Pending change credits can only target student accounts'
      using errcode = '22023';
  end if;

  -- Explicitly reject NULL, NaN, Infinity, -Infinity, out-of-range, and >2 decimals
  if p_amount is null
    or p_amount in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
    or p_amount <= 0
    or p_amount > 50000
    or round(p_amount, 2) <> p_amount
  then
    raise exception 'Amount must be a finite value between 0.01 and 50000.00 with at most 2 decimal places'
      using errcode = '22023';
  end if;

  if p_payment_mode is null or p_payment_mode not in ('cash', 'upi') then
    raise exception 'Payment mode must be cash or upi' using errcode = '22023';
  end if;

  if char_length(v_desc) < 3 or char_length(v_desc) > 250 then
    raise exception 'Description must be between 3 and 250 characters'
      using errcode = '22023';
  end if;

  if v_ref is not null and char_length(v_ref) > 80 then
    raise exception 'Reference code must be 80 characters or fewer'
      using errcode = '22023';
  end if;

  if v_idem is not null and char_length(v_idem) > 120 then
    raise exception 'Idempotency key must be 120 characters or fewer'
      using errcode = '22023';
  end if;

  -- Fast-path replay lookup scoped to (created_by, idempotency_key)
  if v_idem is not null then
    select * into v_existing
    from public.wallet_transactions t
    where t.created_by = v_caller_id
      and t.idempotency_key = v_idem;

    if found then
      if v_existing.student_id is distinct from p_student_id
        or v_existing.amount is distinct from round(p_amount, 2)
        or v_existing.payment_mode is distinct from p_payment_mode
        or v_existing.description is distinct from v_desc
        or v_existing.reference_code is distinct from v_ref
      then
        raise exception 'Idempotency key was already used with a different transaction payload'
          using errcode = '23505';
      end if;

      return query select
        v_existing.id,
        v_existing.wallet_id,
        v_existing.student_id,
        v_existing.amount,
        v_existing.status,
        v_existing.payment_mode,
        v_existing.description,
        v_existing.reference_code,
        v_existing.created_at;
      return;
    end if;
  end if;

  -- Consistent lock order: lock target wallet row BEFORE inserting/locking transactions
  select w.id into v_wallet_id
  from public.wallets w
  where w.student_id = p_student_id
  for update;

  if v_wallet_id is null then
    raise exception 'Student wallet not found' using errcode = 'P0002';
  end if;

  perform set_config(
    'smartcanteen.audit_reason',
    format('Pending %s change created by %s', upper(p_payment_mode), v_caller_role),
    true
  );

  begin
    insert into public.wallet_transactions (
      wallet_id,
      student_id,
      direction,
      entry_type,
      status,
      amount,
      payment_mode,
      description,
      reference_code,
      idempotency_key,
      created_by
    )
    values (
      v_wallet_id,
      p_student_id,
      'credit',
      'change_credit',
      'pending',
      round(p_amount, 2),
      p_payment_mode,
      v_desc,
      v_ref,
      v_idem,
      v_caller_id
    )
    returning * into v_inserted;
  exception
    when unique_violation then
      -- Concurrent duplicate submit with the same (created_by, idempotency_key):
      -- fetch and verify matching creator & student before returning safely.
      if v_idem is null then
        raise;
      end if;

      select * into v_existing
      from public.wallet_transactions t
      where t.created_by = v_caller_id
        and t.idempotency_key = v_idem;

      if not found
        or v_existing.student_id is distinct from p_student_id
        or v_existing.amount is distinct from round(p_amount, 2)
        or v_existing.payment_mode is distinct from p_payment_mode
        or v_existing.description is distinct from v_desc
        or v_existing.reference_code is distinct from v_ref
      then
        raise exception 'Idempotency key conflict: already used with a different transaction payload'
          using errcode = '23505';
      end if;

      return query select
        v_existing.id,
        v_existing.wallet_id,
        v_existing.student_id,
        v_existing.amount,
        v_existing.status,
        v_existing.payment_mode,
        v_existing.description,
        v_existing.reference_code,
        v_existing.created_at;
      return;
  end;

  return query select
    v_inserted.id,
    v_inserted.wallet_id,
    v_inserted.student_id,
    v_inserted.amount,
    v_inserted.status,
    v_inserted.payment_mode,
    v_inserted.description,
    v_inserted.reference_code,
    v_inserted.created_at;
end;
$$;

-- 7. RPC: Approve & credit a pending change
--    - Rejects NaN, Infinity, -Infinity.
--    - Consistent lock ordering: public.wallets BEFORE public.wallet_transactions.
--    - Separation of duties: staff CANNOT approve their own pending change.
--      A different staff member or an admin must approve.
create or replace function public.staff_approve_pending_change(
  p_transaction_id uuid,
  p_expected_amount numeric,
  p_note text default null
)
returns table (
  transaction_id uuid,
  student_id uuid,
  status text,
  amount numeric(12, 2),
  new_balance numeric(12, 2),
  new_pending_change numeric(12, 2),
  new_total_received numeric(12, 2)
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_caller_role text;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  v_wallet_id uuid;
  v_wallet public.wallets%rowtype;
  v_tx public.wallet_transactions%rowtype;
begin
  if v_caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select p.role into v_caller_role
  from public.profiles p
  where p.id = v_caller_id;

  if v_caller_role is null or v_caller_role not in ('staff', 'admin') then
    raise exception 'Only canteen staff or administrators can approve pending change credits'
      using errcode = '42501';
  end if;

  if p_transaction_id is null then
    raise exception 'Transaction ID is required' using errcode = '22023';
  end if;

  -- Explicitly reject NULL, NaN, Infinity, -Infinity, non-positive, and >2 decimals
  if p_expected_amount is null
    or p_expected_amount in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
    or p_expected_amount <= 0
    or p_expected_amount > 50000
    or round(p_expected_amount, 2) <> p_expected_amount
  then
    raise exception 'Verified amount must be a finite currency value between 0.01 and 50000.00'
      using errcode = '22023';
  end if;

  if v_note is not null and char_length(v_note) > 500 then
    raise exception 'Approval note must be 500 characters or fewer' using errcode = '22023';
  end if;

  -- Lookup wallet_id (unlocked), then lock wallets FIRST, then wallet_transactions
  select t.wallet_id into v_wallet_id
  from public.wallet_transactions t
  where t.id = p_transaction_id;

  if v_wallet_id is null then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;

  select * into v_wallet
  from public.wallets w
  where w.id = v_wallet_id
  for update;

  select * into v_tx
  from public.wallet_transactions t
  where t.id = p_transaction_id
  for update;

  if not found or v_tx.wallet_id <> v_wallet.id then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;

  if v_tx.entry_type <> 'change_credit' or v_tx.direction <> 'credit' then
    raise exception 'Only change credit requests can be approved here'
      using errcode = '22023';
  end if;

  if v_tx.status = 'credited' then
    raise exception 'This pending change has already been approved and credited'
      using errcode = '23505';
  end if;

  if v_tx.status <> 'pending' then
    raise exception 'Only pending transactions can be approved (current status: %)', v_tx.status
      using errcode = '22023';
  end if;

  -- Separation of duties: the staff member who created a pending change cannot approve it
  if v_caller_role = 'staff' and v_tx.created_by = v_caller_id then
    raise exception 'You cannot approve a pending change you created. Another staff member or an administrator must approve it.'
      using errcode = '42501';
  end if;

  if round(p_expected_amount, 2) <> v_tx.amount then
    raise exception 'Verified amount does not match the pending transaction amount. Please recount and try again.'
      using errcode = '22023';
  end if;

  perform set_config(
    'smartcanteen.audit_reason',
    case
      when v_note is not null then format('Approved & credited by %s: %s', v_caller_role, v_note)
      else format('Approved & credited by %s after amount verification', v_caller_role)
    end,
    true
  );

  update public.wallet_transactions
  set status = 'credited'
  where id = v_tx.id;

  select * into v_wallet
  from public.wallets w
  where w.id = v_tx.wallet_id;

  return query select
    v_tx.id,
    v_tx.student_id,
    'credited'::text,
    v_tx.amount,
    v_wallet.balance,
    v_wallet.pending_change_amount,
    v_wallet.total_received;
end;
$$;

-- 8. RPC: Reject a pending change_credit (staff/admin) or refund credited/other (admin only)
--    - Consistent lock ordering: public.wallets BEFORE public.wallet_transactions.
--    - Explicit remaining-balance check before refunding a credited credit.
create or replace function public.staff_reject_pending_change(
  p_transaction_id uuid,
  p_reason text
)
returns table (
  transaction_id uuid,
  student_id uuid,
  status text,
  amount numeric(12, 2),
  new_balance numeric(12, 2),
  new_pending_change numeric(12, 2),
  new_total_received numeric(12, 2)
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_caller_role text;
  v_reason text := trim(coalesce(p_reason, ''));
  v_wallet_id uuid;
  v_wallet public.wallets%rowtype;
  v_tx public.wallet_transactions%rowtype;
begin
  if v_caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select p.role into v_caller_role
  from public.profiles p
  where p.id = v_caller_id;

  if v_caller_role is null or v_caller_role not in ('staff', 'admin') then
    raise exception 'Only canteen staff or administrators can reject or refund transactions'
      using errcode = '42501';
  end if;

  if p_transaction_id is null then
    raise exception 'Transaction ID is required' using errcode = '22023';
  end if;

  if char_length(v_reason) < 5 or char_length(v_reason) > 500 then
    raise exception 'Please provide a reason between 5 and 500 characters'
      using errcode = '22023';
  end if;

  -- Lookup wallet_id (unlocked), then lock wallets FIRST, then wallet_transactions
  select t.wallet_id into v_wallet_id
  from public.wallet_transactions t
  where t.id = p_transaction_id;

  if v_wallet_id is null then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;

  select * into v_wallet
  from public.wallets w
  where w.id = v_wallet_id
  for update;

  select * into v_tx
  from public.wallet_transactions t
  where t.id = p_transaction_id
  for update;

  if not found or v_tx.wallet_id <> v_wallet.id then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;

  if v_tx.status = 'refunded' then
    raise exception 'This transaction has already been rejected or refunded'
      using errcode = '23505';
  end if;

  if v_tx.status not in ('pending', 'credited') then
    raise exception 'Transaction cannot be rejected or refunded from status %', v_tx.status
      using errcode = '22023';
  end if;

  -- Strict boundary: staff may ONLY reject pending change_credit credit transactions.
  -- Credited refunds and all other entry types are strictly admin-only.
  if v_caller_role = 'staff' then
    if v_tx.status <> 'pending' then
      raise exception 'Only administrators can refund an already credited transaction'
        using errcode = '42501';
    end if;

    if v_tx.entry_type <> 'change_credit' or v_tx.direction <> 'credit' then
      raise exception 'Staff can only reject pending change credit transactions'
        using errcode = '42501';
    end if;
  end if;

  -- Check remaining wallet balance before refunding a credited credit
  if v_tx.status = 'credited' and v_tx.direction = 'credit' and v_wallet.balance < v_tx.amount then
    raise exception 'Cannot refund % because the student only has % remaining in their wallet',
      v_tx.amount, v_wallet.balance
      using errcode = '22023';
  end if;

  perform set_config(
    'smartcanteen.audit_reason',
    format(
      '%s by %s: %s',
      case when v_tx.status = 'pending' then 'Rejected' else 'Refunded' end,
      v_caller_role,
      v_reason
    ),
    true
  );

  update public.wallet_transactions
  set status = 'refunded'
  where id = v_tx.id;

  select * into v_wallet
  from public.wallets w
  where w.id = v_tx.wallet_id;

  return query select
    v_tx.id,
    v_tx.student_id,
    'refunded'::text,
    v_tx.amount,
    v_wallet.balance,
    v_wallet.pending_change_amount,
    v_wallet.total_received;
end;
$$;

-- 9. RPC: Shared pending queue & transaction history for staff / admin
--    - Staff receives MASKED student emails; admin receives FULL emails.
--    - Server-side blind verification: returns amount = NULL and amount_hidden = true
--      when a staff member views another staff member's pending change_credit credit.
--    - Exposes created_by_self boolean (coalesced to false) instead of raw staff UUIDs.
drop function if exists public.staff_list_wallet_transactions(text, integer);

create or replace function public.staff_list_wallet_transactions(
  p_status text default null,
  p_limit integer default 50
)
returns table (
  transaction_id uuid,
  student_id uuid,
  student_name text,
  student_email text,
  staff_name text,
  created_by_self boolean,
  entry_type text,
  direction text,
  status text,
  amount numeric(12, 2),
  amount_hidden boolean,
  payment_mode text,
  description text,
  reference_code text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_caller_role text;
  v_safe_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_filter_status text := nullif(trim(coalesce(p_status, '')), '');
begin
  if v_caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select p.role into v_caller_role
  from public.profiles p
  where p.id = v_caller_id;

  if v_caller_role is null or v_caller_role not in ('staff', 'admin') then
    raise exception 'Only canteen staff or administrators can view counter transactions'
      using errcode = '42501';
  end if;

  if v_filter_status is not null and v_filter_status not in ('pending', 'credited', 'refunded') then
    raise exception 'Invalid status filter' using errcode = '22023';
  end if;

  return query
  select
    t.id as transaction_id,
    t.student_id,
    sp.full_name as student_name,
    case
      when v_caller_role = 'admin' then su.email::text
      else public.mask_email(su.email::text)
    end as student_email,
    coalesce(cp.full_name, 'Canteen Staff') as staff_name,
    coalesce(t.created_by = v_caller_id, false) as created_by_self,
    t.entry_type,
    t.direction,
    t.status,
    case
      when v_caller_role = 'staff'
        and t.status = 'pending'
        and t.entry_type = 'change_credit'
        and t.direction = 'credit'
        and coalesce(t.created_by <> v_caller_id, true)
      then null::numeric(12, 2)
      else t.amount
    end as amount,
    (
      v_caller_role = 'staff'
      and t.status = 'pending'
      and t.entry_type = 'change_credit'
      and t.direction = 'credit'
      and coalesce(t.created_by <> v_caller_id, true)
    ) as amount_hidden,
    t.payment_mode,
    t.description,
    t.reference_code,
    t.created_at,
    t.updated_at
  from public.wallet_transactions t
  join public.profiles sp on sp.id = t.student_id
  join auth.users su on su.id = t.student_id
  left join public.profiles cp on cp.id = t.created_by
  where (
      v_caller_role = 'admin'
      or t.status = 'pending'
      or t.created_by = v_caller_id
    )
    and (v_filter_status is null or t.status = v_filter_status)
  order by
    case when t.status = 'pending' then 0 else 1 end,
    t.created_at desc
  limit v_safe_limit;
end;
$$;

-- 10. Explicit least-privilege EXECUTE grants
revoke execute on function public.mask_email(text) from public, anon, authenticated;
grant execute on function public.mask_email(text) to postgres, service_role;

revoke execute on function public.enforce_wallet_transaction_integrity() from public, anon, authenticated;
grant execute on function public.enforce_wallet_transaction_integrity() to postgres, service_role;

revoke execute on function public.sync_wallet_totals_and_audit() from public, anon, authenticated;
grant execute on function public.sync_wallet_totals_and_audit() to postgres, service_role;

revoke execute on function public.staff_search_students(text) from public, anon;
grant execute on function public.staff_search_students(text) to authenticated;

revoke execute on function public.staff_create_pending_change(uuid, numeric, text, text, text, text) from public, anon;
grant execute on function public.staff_create_pending_change(uuid, numeric, text, text, text, text) to authenticated;

revoke execute on function public.staff_approve_pending_change(uuid, numeric, text) from public, anon;
grant execute on function public.staff_approve_pending_change(uuid, numeric, text) to authenticated;

revoke execute on function public.staff_reject_pending_change(uuid, text) from public, anon;
grant execute on function public.staff_reject_pending_change(uuid, text) to authenticated;

revoke execute on function public.staff_list_wallet_transactions(text, integer) from public, anon;
grant execute on function public.staff_list_wallet_transactions(text, integer) to authenticated;
