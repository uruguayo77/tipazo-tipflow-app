-- =====================================================================
-- Fix archive_and_delete_incident RLS issues (v2)
-- Corrected syntax: removed "IF NOT EXISTS" from CREATE POLICY
-- =====================================================================

-- 1. INSERT в historical_incidents для всех аутентифицированных
DROP POLICY IF EXISTS "Insert historical incidents (archive)" ON public.historical_incidents;
CREATE POLICY "Insert historical incidents (archive)"
    ON public.historical_incidents
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- 2. Полный доступ supabase_admin к historical_incidents
DROP POLICY IF EXISTS "Supabase admin manage historical incidents" ON public.historical_incidents;
CREATE POLICY "Supabase admin manage historical incidents"
    ON public.historical_incidents
    FOR ALL
    TO supabase_admin
    USING (true)
    WITH CHECK (true);

-- 3. Обновляем DELETE-политику incidents
DROP POLICY IF EXISTS "Users can delete own incidents" ON public.incidents;
DROP POLICY IF EXISTS "Users and admins can delete incidents" ON public.incidents;

CREATE POLICY "Users and admins can delete incidents"
    ON public.incidents
    FOR DELETE
    TO authenticated
    USING (
        auth.uid() = user_id
        OR public.has_role(auth.uid(), 'admin')
        OR public.has_role(auth.uid(), 'master_admin')
    );

-- 4. Полный доступ supabase_admin к incidents
DROP POLICY IF EXISTS "Supabase admin manage incidents" ON public.incidents;
CREATE POLICY "Supabase admin manage incidents"
    ON public.incidents
    FOR ALL
    TO supabase_admin
    USING (true)
    WITH CHECK (true); 