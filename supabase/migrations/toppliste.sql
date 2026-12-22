-- Felles toppliste for læringsspillene (først stopplengdespillet: «brems» og «lynrunde").
-- Kjøres i Supabase SQL Editor. Kan kjøres flere ganger.
--
-- Personvern: Det lagres bare spill, kallenavn (valgt av spilleren), resultat, tidspunkt og en
-- SHA-256-hash av en tilfeldig enhets-id fra nettleseren. Ingen e-post, IP-adresse eller navn.
-- Resultater eldre enn 12 måneder slettes når nye resultater sendes inn.
--
-- Tilgang: Tabellen er stengt for anonyme brukere. All lesing og skriving går gjennom de to
-- funksjonene nederst, som kontrollerer verdiene (samme mønster som spørsmålsbanken).

create extension if not exists pgcrypto;

create table if not exists public.spill_resultater (
    id          bigint generated always as identity primary key,
    spill       text        not null check (spill in ('brems', 'lynrunde')),
    kallenavn   text        not null check (char_length(kallenavn) between 2 and 16),
    resultat    numeric     not null,
    enhet_hash  text        not null,
    opprettet   timestamptz not null default now()
);

create index if not exists spill_resultater_spill_tid on public.spill_resultater (spill, opprettet desc);
create index if not exists spill_resultater_enhet_tid on public.spill_resultater (enhet_hash, opprettet desc);

alter table public.spill_resultater enable row level security;
revoke all on public.spill_resultater from anon, authenticated;

-- Kallenavn: 2–16 tegn, bokstaver (også æøå), tall, mellomrom, bindestrek og understrek,
-- og ingen ord fra sperrelisten. Sjekken er bevisst enkel; upassende navn kan slettes i tabellen.
create or replace function public.toppliste_kallenavn_ok(p_navn text)
returns boolean
language sql
immutable
as $$
    select p_navn ~ '^[A-Za-zÆØÅæøåÄÖÜäöüÉé0-9 _-]{2,16}$'
       and lower(p_navn) !~ '(fitte|faen|helvete|hore|kuk|pikk|neger|nigg|homo|jævl|jaevl|satan|fuck|shit|cunt|bitch|dick|cock|porn|nazi|hitler|retard|idiot|mongo)';
$$;

-- Hva som er et mulig resultat. Brems: median reaksjonstid i sekunder (lavere er bedre).
-- Lynrunde: poeng = riktige × 10 + sekunder igjen × andel riktige (høyere er bedre, maks 10 × 10 + 60).
create or replace function public.toppliste_resultat_ok(p_spill text, p_resultat numeric)
returns boolean
language sql
immutable
as $$
    select case p_spill
        when 'brems'    then p_resultat between 0.15 and 1.5
        -- Med r riktige ligger poengsummen mellom 10r og 16r. Andre summer er umulige.
        when 'lynrunde' then p_resultat between 0 and 160 and p_resultat = trunc(p_resultat)
                             and exists (select 1 from generate_series(0, 10) r where p_resultat between 10 * r and 16 * r)
        else false
    end;
$$;

-- Sender inn et resultat. Returnerer 'ok', 'ugyldig_navn', 'ugyldig_resultat' eller 'for_mange'.
create or replace function public.send_spill_resultat(
    p_spill     text,
    p_kallenavn text,
    p_resultat  numeric,
    p_enhet     text
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    v_navn text := btrim(regexp_replace(coalesce(p_kallenavn, ''), '\s+', ' ', 'g'));
    v_hash text;
begin
    if p_enhet is null or char_length(p_enhet) < 16 or char_length(p_enhet) > 64 then
        return 'ugyldig_resultat';
    end if;
    if not public.toppliste_kallenavn_ok(v_navn) then
        return 'ugyldig_navn';
    end if;
    if not public.toppliste_resultat_ok(p_spill, p_resultat) then
        return 'ugyldig_resultat';
    end if;

    v_hash := encode(digest(p_enhet, 'sha256'), 'hex');

    -- Maks 20 innsendinger per enhet i timen.
    if (select count(*) from spill_resultater
        where enhet_hash = v_hash and opprettet > now() - interval '1 hour') >= 20 then
        return 'for_mange';
    end if;

    insert into spill_resultater (spill, kallenavn, resultat, enhet_hash)
    values (p_spill, v_navn, round(p_resultat, 2), v_hash);

    -- Slett resultater eldre enn 12 måneder.
    delete from spill_resultater where opprettet < now() - interval '12 months';

    return 'ok';
end;
$$;

-- Topp 10 for et spill, med beste resultat per enhet. p_periode: 'uke' (fra mandag, norsk tid) eller 'alle'.
-- p_enhet er valgfri og brukes bare til å markere spillerens egen rad.
create or replace function public.hent_toppliste(
    p_spill   text,
    p_periode text default 'uke',
    p_enhet   text default null
)
returns table (plass bigint, kallenavn text, resultat numeric, er_meg boolean)
language sql
stable
security definer
set search_path = public, extensions
as $$
    with utvalg as (
        select r.*
        from spill_resultater r
        where r.spill = p_spill
          and r.opprettet > now() - interval '12 months'
          and (p_periode <> 'uke'
               or r.opprettet >= (date_trunc('week', now() at time zone 'Europe/Oslo') at time zone 'Europe/Oslo'))
    ),
    beste as (
        select distinct on (u.enhet_hash) u.enhet_hash, u.kallenavn, u.resultat, u.opprettet
        from utvalg u
        order by u.enhet_hash,
                 case when p_spill = 'brems' then u.resultat end asc,
                 case when p_spill <> 'brems' then u.resultat end desc,
                 u.opprettet asc
    )
    select row_number() over (
               order by case when p_spill = 'brems' then b.resultat end asc,
                        case when p_spill <> 'brems' then b.resultat end desc,
                        b.opprettet asc) as plass,
           b.kallenavn,
           b.resultat,
           (p_enhet is not null and b.enhet_hash = encode(digest(p_enhet, 'sha256'), 'hex')) as er_meg
    from beste b
    order by plass
    limit 10;
$$;

revoke all on function public.send_spill_resultat(text, text, numeric, text) from public;
revoke all on function public.hent_toppliste(text, text, text) from public;
grant execute on function public.send_spill_resultat(text, text, numeric, text) to anon, authenticated;
grant execute on function public.hent_toppliste(text, text, text) to anon, authenticated;
