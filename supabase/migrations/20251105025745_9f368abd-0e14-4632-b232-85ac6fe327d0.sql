-- Fix employee salary exposure by restricting access to own record + HR/admin roles
DROP POLICY IF EXISTS "Authenticated users can view employees" ON public.employees;

-- Allow users to view only their own employee record
CREATE POLICY "Employees can view own record"
  ON public.employees FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.email = employees.email
    )
  );

-- HR managers and admins can view all employees
CREATE POLICY "HR can view all employees"
  ON public.employees FOR SELECT
  USING (
    public.has_role(auth.uid(), 'hr_manager'::app_role) OR 
    public.has_role(auth.uid(), 'admin'::app_role)
  );

-- Fix function search path for update_updated_at_column (using CASCADE to handle triggers)
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Recreate triggers that were dropped by CASCADE
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_inventory_items_updated_at
  BEFORE UPDATE ON public.inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();