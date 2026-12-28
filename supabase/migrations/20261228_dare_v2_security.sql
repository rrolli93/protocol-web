-- Dare v2: admin, proof access, solo pledges, public replay, column privacy.

ALTER TABLE public.proofs ADD COLUMN IF NOT EXISTS mime_type text NOT NULL DEFAULT 'video/webm';
ALTER TABLE public.proofs ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.prevent_doer_funding()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  rec public.dares;
BEGIN
  SELECT * INTO rec FROM public.dares WHERE id = NEW.dare_id;
  IF rec.mode = 'solo' THEN
    IF rec.doer_id IS NULL OR rec.doer_id <> NEW.funder_id THEN
      RAISE EXCEPTION 'only the solo doer can pledge';
    END IF;
    RETURN NEW;
  END IF;
  IF rec.doer_id IS NOT NULL AND rec.doer_id = NEW.funder_id THEN
    RAISE EXCEPTION 'doer cannot fund their own dare';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_user_privileged_cols()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  NEW.stripe_account_id := OLD.stripe_account_id;
  NEW.payouts_enabled := OLD.payouts_enabled;
  NEW.is_admin := OLD.is_admin;
  NEW.email := OLD.email;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS users_select_self ON public.users;
CREATE POLICY users_select_self ON public.users FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS dares_select ON public.dares;
CREATE POLICY dares_select ON public.dares FOR SELECT
  USING (
    status <> 'draft'
    OR creator_id = auth.uid()
    OR doer_id = auth.uid()
  );

REVOKE SELECT ON public.dares FROM anon, authenticated;
GRANT SELECT (
  id, creator_id, doer_id, mode, title, rules, category, proof_requirements,
  deadline_at, status, charity_id, fail_outcome, currency, created_at,
  dispute_window_ends_at
) ON public.dares TO anon, authenticated;

REVOKE INSERT ON public.dares FROM anon, authenticated;

DROP POLICY IF EXISTS proofs_select ON public.proofs;
CREATE POLICY proofs_select ON public.proofs FOR SELECT TO authenticated
  USING (
    doer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.dares d
      WHERE d.id = proofs.dare_id
        AND (d.creator_id = auth.uid() OR d.doer_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.fundings f
      WHERE f.dare_id = proofs.dare_id
        AND f.funder_id = auth.uid()
        AND f.status IN ('captured', 'transferred', 'donated')
    )
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.is_admin = true
    )
    OR (
      proofs.is_public = true
      AND EXISTS (
        SELECT 1 FROM public.dares d
        WHERE d.id = proofs.dare_id
          AND d.status IN ('completed', 'paid_out')
      )
    )
  );

DROP POLICY IF EXISTS proofs_select_public ON public.proofs;
CREATE POLICY proofs_select_public ON public.proofs FOR SELECT TO anon
  USING (
    is_public = true
    AND EXISTS (
      SELECT 1 FROM public.dares d
      WHERE d.id = proofs.dare_id
        AND d.status IN ('completed', 'paid_out')
    )
  );

GRANT SELECT ON public.proofs TO anon;
