-- Grant execute on parsume schema RPC functions to service_role.
-- The move_to_parsume_schema migration revoked from public/anon/authenticated
-- but forgot to grant to service_role, which the API uses.

grant execute on function parsume.check_and_log_usage(uuid, text) to service_role;
grant execute on function parsume.rollback_usage(uuid, uuid) to service_role;
