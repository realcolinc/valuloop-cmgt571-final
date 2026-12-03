-- A provider is not a mailbox: one ValuLoop user may connect several Gmail
-- accounts. Keep credentials, sync cursors and processed-message history scoped
-- to the concrete connection so accounts never overwrite one another.
ALTER TABLE public.app_user_connections
  DROP CONSTRAINT app_user_connections_user_id_connector_id_key;

ALTER TABLE public.app_user_connections
  ADD CONSTRAINT app_user_connections_user_connector_email_key
  UNIQUE (user_id, connector_id, email);

ALTER TABLE public.mail_sync_state ADD COLUMN connection_id uuid;
UPDATE public.mail_sync_state AS state
SET connection_id = connection.id
FROM public.app_user_connections AS connection
WHERE connection.user_id = state.user_id
  AND connection.connector_id = state.connector_id;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.mail_sync_state WHERE connection_id IS NULL) THEN
    RAISE EXCEPTION 'mail_sync_state contains an orphaned provider state';
  END IF;
END;
$$;
ALTER TABLE public.mail_sync_state
  ALTER COLUMN connection_id SET NOT NULL,
  DROP CONSTRAINT mail_sync_state_pkey,
  ADD CONSTRAINT mail_sync_state_connection_id_fkey
    FOREIGN KEY (connection_id) REFERENCES public.app_user_connections(id) ON DELETE CASCADE,
  ADD CONSTRAINT mail_sync_state_pkey PRIMARY KEY (user_id, connection_id);

ALTER TABLE public.mail_processed_messages ADD COLUMN connection_id uuid;
UPDATE public.mail_processed_messages AS message
SET connection_id = connection.id
FROM public.app_user_connections AS connection
WHERE connection.user_id = message.user_id
  AND connection.connector_id = message.connector_id;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.mail_processed_messages WHERE connection_id IS NULL) THEN
    RAISE EXCEPTION 'mail_processed_messages contains orphaned provider history';
  END IF;
END;
$$;
ALTER TABLE public.mail_processed_messages
  ALTER COLUMN connection_id SET NOT NULL,
  DROP CONSTRAINT mail_processed_messages_pkey,
  ADD CONSTRAINT mail_processed_messages_connection_id_fkey
    FOREIGN KEY (connection_id) REFERENCES public.app_user_connections(id) ON DELETE CASCADE,
  ADD CONSTRAINT mail_processed_messages_pkey
    PRIMARY KEY (user_id, connection_id, message_id);

DROP FUNCTION public.claim_mail_sync(uuid, text);
CREATE FUNCTION public.claim_mail_sync(
  p_user_id uuid,
  p_connector_id text,
  p_connection_id uuid
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.app_user_connections
    WHERE id = p_connection_id
      AND user_id = p_user_id
      AND connector_id = p_connector_id
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.mail_sync_state(user_id, connector_id, connection_id)
  VALUES (p_user_id, p_connector_id, p_connection_id)
  ON CONFLICT DO NOTHING;

  UPDATE public.mail_sync_state
  SET locked_until = now() + interval '5 minutes'
  WHERE user_id = p_user_id
    AND connection_id = p_connection_id
    AND (locked_until IS NULL OR locked_until < now());
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_mail_sync(uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_mail_sync(uuid, text, uuid)
  TO service_role;

CREATE INDEX mail_sync_state_provider_index
  ON public.mail_sync_state(user_id, connector_id);
