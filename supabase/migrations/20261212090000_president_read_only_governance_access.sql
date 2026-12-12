-- Grant the President read-only access to governance directories.
-- This deliberately does not grant executives.manage or committees.manage.
BEGIN;

INSERT INTO public.permissions (permission_key, module_key, description, action_key)
VALUES
  ('executives.read', 'executives', 'Read leadership positions and active officer appointments', 'read'),
  ('committees.read', 'committees', 'Read the association committee directory and active committee counts', 'read')
ON CONFLICT (permission_key) DO UPDATE
SET module_key = EXCLUDED.module_key,
    description = EXCLUDED.description,
    action_key = EXCLUDED.action_key;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.role_key = 'president'
  AND p.permission_key IN ('executives.read', 'committees.read')
ON CONFLICT (role_id, permission_id) DO NOTHING;

DROP POLICY IF EXISTS aasa_leadership_appointments_read_permission
  ON public.aasa_leadership_appointments;
CREATE POLICY aasa_leadership_appointments_read_permission
ON public.aasa_leadership_appointments
FOR SELECT TO authenticated
USING (
  public.aasa_has_permission('executives.read')
  OR public.aasa_has_permission('executives.manage')
);

DROP POLICY IF EXISTS aasa_positions_read_permission
  ON public.aasa_positions;
CREATE POLICY aasa_positions_read_permission
ON public.aasa_positions
FOR SELECT TO authenticated
USING (
  public.aasa_has_permission('executives.read')
  OR public.aasa_has_permission('executives.manage')
);

DROP POLICY IF EXISTS aasa_committees_read_permission
  ON public.aasa_committees;
CREATE POLICY aasa_committees_read_permission
ON public.aasa_committees
FOR SELECT TO authenticated
USING (
  public.aasa_has_permission('committees.read')
  OR public.aasa_has_permission('committees.manage')
);

COMMIT;
