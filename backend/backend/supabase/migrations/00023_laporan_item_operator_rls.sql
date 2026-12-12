-- Operator: full CRUD access to laporan_item
ALTER TABLE laporan_item ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "laporan_item_operator_all" ON laporan_item;
CREATE POLICY "laporan_item_operator_all" ON laporan_item
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 2
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 2
    )
);
