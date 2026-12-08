CREATE OR REPLACE FUNCTION public.update_status_tugas_on_log()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_petugas_id UUID;
    v_total_petugas INT;
    v_selesai_count INT;
    v_proses_count INT;
BEGIN
    v_petugas_id := NEW.id_petugas;
    IF v_petugas_id IS NULL THEN
        SELECT id_petugas INTO v_petugas_id FROM tugas_header WHERE id = NEW.id_tugas;
    END IF;

    IF v_petugas_id IS NOT NULL THEN
        INSERT INTO tugas_petugas (id_tugas, id_petugas, status_tugas)
        VALUES (
            NEW.id_tugas,
            v_petugas_id,
            CASE WHEN NEW.tahapan = 'Setelah pengerjaan' THEN 'Selesai'::status_tugas ELSE 'Proses'::status_tugas END
        )
        ON CONFLICT (id_tugas, id_petugas) DO UPDATE
        SET status_tugas = CASE
            WHEN NEW.tahapan = 'Setelah pengerjaan' THEN 'Selesai'::status_tugas
            ELSE 'Proses'::status_tugas
        END;
    END IF;

    SELECT COUNT(*),
           COUNT(*) FILTER (WHERE status_tugas = 'Selesai'),
           COUNT(*) FILTER (WHERE status_tugas = 'Proses')
    INTO v_total_petugas, v_selesai_count, v_proses_count
    FROM tugas_petugas
    WHERE id_tugas = NEW.id_tugas;

    IF v_total_petugas > 0 AND v_selesai_count = v_total_petugas THEN
        UPDATE tugas_header
        SET status_tugas = 'Selesai', updated_at = NOW()
        WHERE id = NEW.id_tugas;
    ELSIF v_proses_count > 0 OR v_selesai_count > 0 THEN
        UPDATE tugas_header
        SET status_tugas = 'Proses', updated_at = NOW()
        WHERE id = NEW.id_tugas;
    ELSE
        UPDATE tugas_header
        SET status_tugas = 'Menunggu', updated_at = NOW()
        WHERE id = NEW.id_tugas;
    END IF;

    RETURN NEW;
END;
$function$;
