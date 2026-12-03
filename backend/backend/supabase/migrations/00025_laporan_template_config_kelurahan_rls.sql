ALTER TABLE laporan_template_config
  ADD COLUMN IF NOT EXISTS kelurahan varchar;

ALTER TABLE laporan_template_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "laporan_template_config_operator_read" ON laporan_template_config;
CREATE POLICY "laporan_template_config_operator_read" ON laporan_template_config
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 2
    )
);

DROP POLICY IF EXISTS "laporan_template_config_kepala_read" ON laporan_template_config;
CREATE POLICY "laporan_template_config_kepala_read" ON laporan_template_config
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
);

DROP POLICY IF EXISTS "laporan_template_config_kepala_insert" ON laporan_template_config;
CREATE POLICY "laporan_template_config_kepala_insert" ON laporan_template_config
FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM master_petugas mp
        WHERE mp.email = (auth.jwt() ->> 'email')
          AND mp.role_id = 3
    )
);

DROP POLICY IF EXISTS "laporan_template_config_kepala_update" ON laporan_template_config;
CREATE POLICY "laporan_template_config_kepala_update" ON laporan_template_config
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
