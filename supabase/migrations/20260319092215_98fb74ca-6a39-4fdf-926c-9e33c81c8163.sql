-- Allow authenticated users to update their own role (for doctor registration)
CREATE POLICY "Users can update own role" ON public.user_roles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow profiles to be visible to other authenticated users (for messaging contacts)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Authenticated users can view all profiles" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);
