-- One line for each table: its name, its rows, and a sum over their contents. Two databases with the same lines hold the same data.
select format('select %L, count(*), coalesce(sum(hashtextextended(t::text, 0)), 0) from public.%I t;', tablename, tablename) from pg_tables where schemaname = 'public' order by tablename \gexec
