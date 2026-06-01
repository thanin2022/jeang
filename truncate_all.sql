DO $$
DECLARE
    r RECORD;
    table_list TEXT := '';
BEGIN
    FOR r IN (
        SELECT tablename FROM pg_tables
        WHERE schemaname = 'public'
        AND tablename NOT LIKE '_prisma%'
        ORDER BY tablename
    ) LOOP
        table_list := table_list || quote_ident(r.tablename) || ', ';
    END LOOP;
    table_list := rtrim(table_list, ', ');
    IF table_list != '' THEN
        EXECUTE 'TRUNCATE TABLE ' || table_list || ' RESTART IDENTITY CASCADE';
        RAISE NOTICE 'Truncated: %', table_list;
    END IF;
END $$;
