-- Operator: full CRUD access to laporan_header
ALTER TABLE laporan_header ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "laporan_header_operator_all" ON laporan_header;
CREATE POLICY "laporan_header_operator_all" ON laporan_header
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
