-- This is a temporary, less secure policy for troubleshooting.
-- It allows any authenticated user to read all profiles.
-- This helps determine if the 500 errors are caused by RLS.

-- First, drop the existing read policy for admins
DROP POLICY IF EXISTS "profiles_admin_read" ON profiles;

-- Then, create a new, more permissive read policy for all authenticated users
CREATE POLICY "profiles_authenticated_read" ON profiles
FOR SELECT
USING (auth.role() = 'authenticated');

-- The policy allowing users to manage their own profile remains unchanged.
-- create policy "profiles_own" on profiles for all using (auth.uid() = id);
