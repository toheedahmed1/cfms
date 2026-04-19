-- This script updates the Row Level Security (RLS) policies for the 'profiles' table.
-- It ensures that newly registered users can insert their own profile data,
-- which is a common cause for registration issues.

-- 1. Drop the existing, overly broad policy.
DROP POLICY IF EXISTS "profiles_own" ON profiles;

-- 2. Create a policy to allow users to INSERT their own profile.
-- The `auth.uid() = id` check ensures that users can only create a profile for themselves.
CREATE POLICY "profiles_insert_own" ON profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

-- 3. Create a policy to allow users to SELECT, UPDATE, and DELETE their own profile.
CREATE POLICY "profiles_manage_own" ON profiles
FOR ALL
USING (auth.uid() = id);

-- 4. Re-apply the policy allowing admins to read all profiles, which we may have removed during troubleshooting.
DROP POLICY IF EXISTS "profiles_admin_read" ON profiles;
DROP POLICY IF EXISTS "profiles_authenticated_read" ON profiles; -- Clean up troubleshooting policy

CREATE POLICY "profiles_admin_read" ON profiles
FOR SELECT
USING (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);
