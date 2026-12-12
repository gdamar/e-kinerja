-- Kepala Sesi: read and update laporan headers and items
ALTER TABLE laporan_header ENABLE ROW LEVEL SECURITY;
ALTER TABLE laporan_item ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "laporan_header_kepala_read" ON laporan_header;
CREATE POLICY "laporan_header_kepala_read" ON laporan_header
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
);

DROP POLICY IF EXISTS "laporan_header_kepala_update" ON laporan_header;
CREATE POLICY "laporan_header_kepala_update" ON laporan_header
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
);

DROP POLICY IF EXISTS "laporan_item_kepala_read" ON laporan_item;
CREATE POLICY "laporan_item_kepala_read" ON laporan_item
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
);

DROP POLICY IF EXISTS "laporan_item_kepala_update" ON laporan_item;
CREATE POLICY "laporan_item_kepala_update" ON laporan_item
FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
);
