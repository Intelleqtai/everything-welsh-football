#!/usr/bin/env python3
"""Standardised per-club 2026 crowd review: 8 fixed supporter cards + 1-2 unique crowd cards per club.
Usage: python3 build_review.py [--repo PATH] [--out PATH] [--from 2026-01-01] [--end 2026-12-31]
Standard library only; re-runnable; thresholds are the only constants.
Owner rule: nothing unflattering. Ranks are shown only if top 3 ("2nd best of the 16") or top half
("top half of the 16"); otherwise the rank wording is dropped and only the raw positive number remains."""
import argparse, csv, json, pathlib, datetime, collections

HERE = pathlib.Path(__file__).resolve().parent
import math
def round(x, nd=None):   # round-half-up (matches Football Web Pages), shadows the builtin on purpose
    sign = -1 if x < 0 else 1; x = abs(x)
    if nd is None: return sign * int(math.floor(x + 0.5))
    k = 10 ** nd; return sign * math.floor(x * k + 0.5) / k
GROUND_OVERRIDE = {'Penybont FC': 'DragonBet Stadium'}   # owner rule: never Bryntirion
TOP_HALF = 8; MIN_SPLIT = 3; MIN_POOL = 8

def build(repo_root, start='2026-01-01', end='2026-12-31'):
    """Return the review document (dict) from a clone of everything-welsh-football. No files are written."""
    REPO = pathlib.Path(repo_root)
    site = json.load(open(REPO / '2026-27/data.json'))
    CUR = site['meta']['season']; CURS = CUR.replace('-20', '/')
    clubs = site['clubs']; NAMES = [c['name'] for c in clubs]
    base_pub = {b['club']: b for b in site['publishedBaselines']}
    base_pro = {b['club']: b for b in site['promotedBaselines']}

    def f(v):
        try: return float(v) if v not in ('', None) else None
        except ValueError: return None
    def truthy(v): return str(v).strip().lower() in ('1', '1.0', 'true')
    allrows = []
    for r in csv.DictReader(open(REPO / 'downloads/matches.csv')):
        r['att'] = f(r['attendance']); r['hs'] = f(r['home_score']); r['as'] = f(r['away_score'])
        r['event'] = r['special_event'] or ''
        r['cond_ok'] = r['att'] is not None and not truthy(r['exclude_from_conditions']) and not r['event']
        allrows.append(r)
    rows = sorted([r for r in allrows if start <= r['date'] <= end and not r.get('excluded')], key=lambda r: (r['date'], r['kick_off'], r['home']))
    THROUGH = max(r['date'] for r in rows)

    def fmt(n): return f"{int(round(n)):,}"
    def ordw(n):
        s = 'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th'); return f"{n}{s}"
    def poss(n): return n + ("'" if n.endswith('s') else "'s")
    def mean(x): return sum(x) / len(x) if x else None
    def nice(d):
        x = datetime.date.fromisoformat(d); return f"{x.day} {x.strftime('%B')}"
    def ev(r, club):
        home = r['home'] == club
        return dict(date=r['date'], opponent=r['away'] if home else r['home'], venue_side='home' if home else 'away',
                    attendance=None if r['att'] is None else int(r['att']), score=None if r['hs'] is None else f"{int(r['hs'])}-{int(r['as'])}",
                    season=r['season'], special_event=r['event'] or None)
    def evs(rs, club): return [ev(r, club) for r in rs]
    def baseline(club):
        if club in base_pub: return base_pub[club]['average'], 'Transfermarkt full 2025-26 Cymru Premier home average', base_pub[club].get('source')
        if club in base_pro: return base_pro[club]['average'], f"Transfermarkt full 2025-26 {base_pro[club]['division']} home average (rounded)", base_pro[club].get('source')

    allrec = [r for r in rows if r['att'] is not None]
    def game_rank(att): return 1 + sum(1 for r in allrec if r['att'] > att)
    NOUN = {'growth': 'rise', 'friday': 'Friday lift', 'holiday': 'school-holiday lift'}
    def tail(rank, pool, tied=False, fam=None):
        """Flattering-only rank wording; '' means drop the rank entirely."""
        if rank is None: return ''
        sc = f"of {pool} clubs"; j = 'joint ' if tied else ''; noun = NOUN.get(fam)
        if rank <= 3:
            sup = 'biggest' if noun else 'best'
            core = (f"{j}{sup} {noun}" if rank == 1 else f"{j}{ordw(rank)} {sup} {noun}") if noun else (f"{j}best" if rank == 1 else f"{j}{ordw(rank)} best")
            return f", {core} {sc}"
        if rank <= TOP_HALF and pool >= MIN_POOL and rank <= pool / 2: return f", top half {sc}" if not noun else f", a top-half {noun} {sc}"
        return ''

    D = {}
    for c in clubs:
        n = c['name']
        home = [r for r in rows if r['home'] == n]; away = [r for r in rows if r['away'] == n]
        d = dict(meta=c, home=home, away=away, rec=[r for r in home if r['att'] is not None], arec=[r for r in away if r['att'] is not None])
        d['cond'] = [r for r in d['rec'] if r['cond_ok']]
        d['cur_c'] = [r for r in d['cond'] if r['season'] == CUR]
        d['avg'] = mean([r['att'] for r in d['rec']]); d['total'] = sum(r['att'] for r in d['rec'])
        bl = baseline(n)
        d['growth'] = (mean([r['att'] for r in d['cur_c']]) / bl[0] - 1) * 100 if bl and len(d['cur_c']) >= 5 else None
        D[n] = d
    league_total = sum(D[n]['total'] for n in NAMES)
    def rank_of(vals, n, hib=True):
        v = vals[n]; return 1 + sum(1 for m, w in vals.items() if (w > v + 1e-9 if hib else w < v - 1e-9))
    avg_rank = {n: rank_of({m: D[m]['avg'] for m in NAMES}, n) for n in NAMES}
    gv = {m: D[m]['growth'] for m in NAMES if D[m]['growth'] is not None}
    growth_rank = {n: rank_of(gv, n) for n in gv}
    MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
    def al_(m): return 'at least ' if m else ''

    # ------------------------------------------------------------ unique-card candidate menu
    def ranked(valmap):   # valmap: club -> (value, rows) ; returns club -> (rank,pool)
        vals = {k: v['value'] for k, v in valmap.items()}
        return {k: (rank_of(vals, k), len(vals), sum(1 for w in vals.values() if abs(w - vals[k]) < 1e-9) > 1) for k in vals}
    def run_len(rows_, T):
        best, cur, bestrows, currows = 0, 0, [], []
        for r in sorted(rows_, key=lambda r: (r['date'], r['kick_off'])):
            if r['att'] is not None and r['att'] >= T: currows.append(r)
            else: currows = []
            if len(currows) > len(bestrows): bestrows = list(currows)
        return len(bestrows), bestrows
    M = {}   # family -> club -> dict(value, rows, extra)
    def put(fam, n, value, rs, **extra):
        if value is not None: M.setdefault(fam, {})[n] = dict(value=value, rows=rs, **extra)
    for n in NAMES:
        d = D[n]; cond = d['cond']
        if d['growth'] is not None: put('growth', n, d['growth'], d['cur_c'])
        if len(cond) >= 5:
            a = mean([r['att'] for r in cond]); b = max(cond, key=lambda r: r['att']); put('peak', n, b['att'] / a, [b], avg=a)
        der = [r for r in cond if r['derby'] in ('1', '1.0')]
        if len(der) >= MIN_SPLIT: put('derby', n, mean([r['att'] for r in der]), der)
        fri = [r for r in cond if r['day_of_week'] == 'Friday']; oth = [r for r in cond if r['day_of_week'] != 'Friday']
        if len(fri) >= MIN_SPLIT and len(oth) >= MIN_SPLIT:
            u = (mean([r['att'] for r in fri]) / mean([r['att'] for r in oth]) - 1) * 100
            put('friday', n, u, fri + oth, fri_avg=mean([r['att'] for r in fri]), other_avg=mean([r['att'] for r in oth]), nfri=len(fri), noth=len(oth), fri_rows=fri)
        h = [r for r in cond if r['in_school_holiday'] in ('1', '1.0')]; t = [r for r in cond if r['in_school_holiday'] in ('0', '0.0')]
        if len(h) >= MIN_SPLIT and len(t) >= MIN_SPLIT:
            u = (mean([r['att'] for r in h]) / mean([r['att'] for r in t]) - 1) * 100
            put('holiday', n, u, h + t, h_avg=mean([r['att'] for r in h]), t_avg=mean([r['att'] for r in t]), nh=len(h), nt=len(t), h_rows=h)
        bh = [r for r in cond if r['bank_holiday']]
        if bh:
            b = max(bh, key=lambda r: r['att']); put('bankhol', n, b['att'], [b], label=b['bank_holiday'])
        w = [r for r in cond if truthy(r['wx_wet'])]
        if len(w) >= MIN_SPLIT: put('wet', n, mean([r['att'] for r in w]), w)
        cl = [r for r in cond if r['clash'] in ('1', '1.0')]
        if len(cl) >= MIN_SPLIT: put('clash', n, mean([r['att'] for r in cl]), cl, clubs=sorted({x.strip() for r in cl for x in r['clash_club'].split(',') if x.strip()}))
        far = [r for r in cond if r['travel_band'] == '>3h']
        if len(far) >= MIN_SPLIT: put('far', n, mean([r['att'] for r in far]), far)
        for T in (1000, 500, 300, 200, 100):
            k, rs = run_len(d['home'], T)
            put(f'run{T}', n, k, rs, T=T)
        # own-history records (cond rows only, so the free-entry event never sets a record)
        hist = [r for r in allrows if r['home'] == n and r['att'] is not None and not r['event'] and r['date'] < start]
        seasons = sorted({r['season'] for r in hist})
        all_prior = sorted({r['season'] for r in allrows if r['home'] == n and r['att'] is not None and not r['event'] and r['season'] != CUR})
        if hist and cond:
            b = max(cond, key=lambda r: r['att']); hm = max(r['att'] for r in hist)
            if b['att'] > hm: put('record_crowd', n, b['att'], [b], prev=hm, prev_seasons=len(seasons), seasons=seasons, prev_season=max((r for r in hist if r['att'] == hm), key=lambda r: r['date'])['season'])
        # season average record: 2026-27 so far vs each earlier season (>=8 games)
        if len(d['cur_c']) >= 5:
            sa = {}
            for r in allrows:
                if r['home'] == n and r['att'] is not None and not r['event'] and r['season'] != CUR: sa.setdefault(r['season'], []).append(r['att'])
            sa = {k: mean(v) for k, v in sa.items() if len(v) >= 8}
            cur_avg = mean([r['att'] for r in d['cur_c']])
            if len(sa) >= 2 and cur_avg > max(sa.values()): put('record_avg', n, cur_avg, d['cur_c'], prev=max(sa.values()), prev_seasons=len(sa), seasons=all_prior, prev_season=max(sa, key=sa.get))
    RK = {fam: ranked(v) for fam, v in M.items()}
    # run threshold families compete as one: per club pick the largest T with run >= 4 (rank within same T)
    SCOPE = {'friday': 'clubs with 3+ Friday and 3+ other-day home games', 'holiday': 'clubs with 3+ school-holiday and 3+ term-time home games',
             'growth': 'clubs with a 2025/26 baseline and 5+ home games this season', 'bankhol': 'clubs with a bank-holiday home game',
             'derby': 'clubs with 3+ derby home games', 'wet': 'clubs with 3+ wet-day home games', 'clash': 'clubs with 3+ big-club days', 'far': 'clubs with 3+ games v distant visitors'}
    def since_phrase(seasons):
        ys = sorted(int(x[:4]) for x in seasons)
        ys2 = [y for y in ys if y != 2020]   # 2020/21 was played without crowds: not a gap in the records
        if not ys2 or any(b_ - a_ != 1 and not (a_ == 2019 and b_ == 2021) for a_, b_ in zip(ys2, ys2[1:])): return 'on our records'
        ys = ys2
        f0 = f"{ys[0]}-{ys[0] + 1}"
        return 'since 2019' if ys[0] == 2019 else f"since {ys[0]}/{str(ys[0] + 1)[2:]}"
    def cand_for(n):
        out = []
        def add(fam, record, copy, detail, why, head, unit, rows_, sup, rk=None):
            rank, pool, tied = RK[fam][n] if (fam in RK and n in RK[fam] and not record) else (None, None, False)
            if rank is not None and pool < MIN_POOL: rank = None
            t = tail(rank, pool, tied, fam) if rank is not None else ''
            score = 0 if record else (rank if rank is not None and t else 99)
            out.append(dict(family=fam, score=score, record=record, rank=rank if t else None, pool=pool if t else None,
                            copy=copy.replace('{TAIL}', t), detail=detail + (f" Ranked among {pool} {SCOPE.get(fam, 'clubs with 3+ qualifying games')}." if t and pool < 16 else ''), tied=tied, why=why.replace('{TAIL}', t), head=head, unit=unit, rows=rows_, sup=sup))
        g = M.get('growth', {}).get(n)
        if g and g['value'] > 0:
            bl = baseline(n)
            add('growth', False, f"{poss(n)} home crowds are up {g['value']:.0f}% on last season{{TAIL}}.",
                f"{CURS} average so far {fmt(mean([r['att'] for r in g['rows']]))} ({len(g['rows'])} games) v {fmt(bl[0])} full-season average in 2025/26.",
                'Like-for-like growth vs 2025/26 full-season average; ranked across all clubs with a baseline.', round(g['value']), '% up on last season', g['rows'],
                dict(percent=round(g['value'], 1), season_so_far=CUR, season_so_far_average=round(mean([r['att'] for r in g['rows']]), 1), season_so_far_games=len(g['rows']), last_season_average=bl[0], last_season_source=bl[1]))
        p = M.get('peak', {}).get(n)
        if p:
            b = p['rows'][0]
            add('peak', False, f"{fmt(b['att'])} v {b['away']}: {p['value']:.1f} times their usual home crowd{{TAIL}}.",
                f"{nice(b['date'])}. Usual home crowd {fmt(p['avg'])} (free-entry event excluded).", 'Biggest single crowd as a multiple of own home average (free-entry event excluded).', round(p['value'], 1), 'their usual home crowd', p['rows'],
                dict(own_average=round(p['avg'], 1), biggest_crowd=int(b['att']), opponent=b['away'], date=b['date'], multiple=round(p['value'], 1)))
        x = M.get('derby', {}).get(n)
        if x: add('derby', False, f"Derby days at {poss(n)} home averaged {fmt(x['value'])}{{TAIL}}.", f"{len(x['rows'])} derby home games.", 'Average crowd at home games the site flags as derbies (under 45 minutes apart), min 3 games.', round(x['value']), 'per derby', x['rows'],
                  dict(derby_average=round(x['value'], 1), derby_games=len(x['rows'])))
        x = M.get('friday', {}).get(n)
        if x and x['value'] > 0: add('friday', False, f"{n}: {fmt(x['fri_avg'])} a game on Friday nights, {x['value']:.0f}% more than other days{{TAIL}}.",
                  f"{x['nfri']} Friday games v {fmt(x['other_avg'])} across {x['noth']} other-day games.",
                  'Friday vs other-day averages, min 3 games each side, only shown when Friday is higher.', round(x['fri_avg']), 'per Friday home game', x['rows'],
                  dict(friday_average=round(x['fri_avg'], 1), friday_games=x['nfri'], other_days_average=round(x['other_avg'], 1), other_days_games=x['noth'], uplift_pct=round(x['value'], 1)))
        x = M.get('holiday', {}).get(n)
        if x and x['value'] > 0: add('holiday', False, f"{n} averaged {fmt(x['h_avg'])} in school holidays, {x['value']:.0f}% more than term time{{TAIL}}.",
                  f"{x['nh']} school-holiday games v {fmt(x['t_avg'])} in term time ({x['nt']} games).",
                  'School-holiday vs term-time averages, min 3 each side, only shown when holiday is higher.', round(x['h_avg']), 'per school-holiday game', x['rows'],
                  dict(holiday_average=round(x['h_avg'], 1), holiday_games=x['nh'], term_time_average=round(x['t_avg'], 1), term_time_games=x['nt'], uplift_pct=round(x['value'], 1)))
        x = M.get('bankhol', {}).get(n)
        if x:
            b = x['rows'][0]; nm = {'August BH': 'August Bank Holiday Monday', 'Christmas/New Year': "New Year's Day"}.get(x['label'], x['label'])
            add('bankhol', False, f"{fmt(b['att'])} watched {n} v {b['away']} on {nm}{{TAIL}}.", f"{nice(b['date'])}.", 'Crowd at a bank-holiday home game; ranked against other clubs\' bank-holiday games (8 clubs had one).', int(b['att']), f'on {nm}', x['rows'],
                dict(holiday=x['label'], holiday_name=nm, crowd=int(b['att']), opponent=b['away'], date=b['date']))
        x = M.get('wet', {}).get(n)
        if x and x['value'] >= mean([r['att'] for r in D[n]['cond']]):
            oa = mean([r['att'] for r in D[n]['cond']])
            add('wet', False, f"{n} still averaged {fmt(x['value'])} on wet days{{TAIL}}.", f"{len(x['rows'])} wet-day home games; overall average {fmt(oa)}.",
                'Average on wet-day home games (site wx_wet flag), min 3 games, only when at or above their overall average.', round(x['value']), 'per wet-day game', x['rows'],
                dict(wet_day_average=round(x['value'], 1), wet_day_games=len(x['rows']), overall_average=round(oa, 1)))
        x = M.get('clash', {}).get(n)
        if x: add('clash', False, f"{n} averaged {fmt(x['value'])} when {' / '.join(x['clubs'])} {'was' if len(x['clubs'])==1 else 'were'} also at home{{TAIL}}.", f"{len(x['rows'])} match days.",
                  'Average on days the site flags a bigger club at home, min 3 games.', round(x['value']), 'per game on big-club days', x['rows'], dict(clubs=x['clubs'], average=round(x['value'], 1), games=len(x['rows'])))
        x = M.get('far', {}).get(n)
        if x: add('far', False, f"{n} averaged {fmt(x['value'])} against visitors from over 3 hours away{{TAIL}}.", f"{len(x['rows'])} games.",
                  'Average vs opponents more than 3 hours\' drive away, min 3 games.', round(x['value']), 'vs distant visitors', x['rows'], dict(average=round(x['value'], 1), games=len(x['rows'])))
        x = M.get('record_crowd', {}).get(n)
        if x:
            b = x['rows'][0]; sp = since_phrase(x['seasons'])
            add('record_crowd', True, f"{fmt(b['att'])} v {b['away']} on {nice(b['date'])}: {poss(n)} biggest home crowd {sp}.",
                f"Previous best {fmt(x['prev'])} across {x['prev_seasons']} earlier season(s) in the data.", f"Beats their previous best of {fmt(x['prev'])} across {x['prev_seasons']} earlier season(s) in the dataset (free-entry event excluded).",
                int(b['att']), 'biggest home crowd', x['rows'], dict(crowd=int(b['att']), opponent=b['away'], date=b['date'], previous_best=int(x['prev']), previous_best_season=x['prev_season'],
                                                                      records_from_season=min(x['seasons']), earlier_seasons=x['prev_seasons'], since_phrase=sp))
        x = M.get('record_avg', {}).get(n)
        if x:
            sp = since_phrase(x['seasons']); ev_ = [r for r in D[n]['rec'] if r['event']]; v = fmt(x['value'])
            if ev_:
                nm = ev_[0]['event'].split(' \u00b7 ')[0]
                main = f"Even without the {nm}, {v} a game. Our best season {sp}."
            else: main = f"{v} a game: {poss(n)} best Cymru Premier average {sp}."
            add('record_avg', True, main, f"Season so far ({CURS.replace('-20','/')}), {len(x['rows'])} home games, up from {fmt(x['prev'])} in {x['prev_season'].replace('-20', '/')}.",
                f"Beats best earlier season average of {fmt(x['prev'])} ({x['prev_seasons']} earlier seasons with 8+ games).", round(x['value']), 'a game this season', x['rows'],
                dict(season_so_far=CUR, season_so_far_average=round(x['value'], 1), season_so_far_games=len(x['rows']), previous_best_average=round(x['prev']), previous_best_season=x['prev_season'],
                     records_from_season=min(x['seasons']), earlier_seasons_compared=x['prev_seasons'], since_phrase=sp, excludes_free_entry_event=bool(ev_)))
        for T in (1000, 500, 300, 200, 100):
            r_ = M.get(f'run{T}', {}).get(n)
            if r_ and r_['value'] >= 4:
                tot_ = len(D[n]['home']); every = r_['value'] == tot_
                cp = (f"Every one of {poss(n)} {tot_} home games in 2026 drew {T:,}+" if every else f"{n} had {r_['value']} home games in a row at {T:,}+") + '{TAIL}.'
                add(f'run{T}', False, cp, f"{r_['value']} consecutive home games, {nice(r_['rows'][0]['date'])} to {nice(r_['rows'][-1]['date'])}.",
                    f"Longest consecutive run of home games at {T:,}+ (games without a published crowd break the run); ranked on run length at the same threshold.", int(r_['value']), f'home games in a row at {T:,}+', r_['rows'],
                    dict(threshold=T, run_length=int(r_['value']), every_home_game=every, home_games=tot_, run_from=r_['rows'][0]['date'], run_to=r_['rows'][-1]['date']))
                break
        return out
    def pick_unique(n, skip=()):
        c = sorted([x for x in cand_for(n) if x['score'] < 99 and x['family'] not in skip], key=lambda x: (x['score'], x['family']))
        chosen = []
        for x in c:
            if len(chosen) == 0 or (len(chosen) == 1 and x['score'] <= 3 and x['family'][:3] != chosen[0]['family'][:3]): chosen.append(x)
            if len(chosen) == 2: break
        if not chosen:    # unranked positive raw-number fallback, in order of how proud the number is
            order_ = ['run', 'wet', 'holiday', 'friday', 'derby', 'bankhol', 'far', 'clash', 'peak', 'growth']
            raw = [x for x in cand_for(n) if x['family'] not in skip and not (x['family'] == 'peak' and x['head'] < 1.8)]
            raw.sort(key=lambda x: order_.index(x['family'].rstrip('0123456789')))
            if raw: chosen = [dict(raw[0], copy=raw[0]['copy'].replace('{TAIL}', ''), why=raw[0]['why'] + ' No flattering league rank, so shown as a raw number only.')]
        return chosen

    def cards(n):
        d = D[n]; rec, home, away, arec = d['rec'], d['home'], d['away'], d['arec']
        miss_h = [r for r in home if r['att'] is None]
        out = []; ground = GROUND_OVERRIDE.get(n, d['meta']['ground']); ev_rows = [r for r in rec if r['event']]
        al = al_(miss_h)
        t = f"{al.capitalize()}{fmt(d['total'])} supporters came to watch {n} at home in 2026."
        dt = f"{len(home)} home games."
        if miss_h: dt += f" {len(miss_h)} had no published crowd, so the true total is higher."
        out.append(dict(id='supporters', headline_number=int(d['total']), headline_prefix=al.strip() or None, headline_unit='supporters at home in 2026', copy=t, detail=dt,
                        supporting=dict(home_games=len(home), home_games_with_crowd=len(rec), home_games_without_published_crowd=len(miss_h), includes_free_entry_event=bool(ev_rows)),
                        sample_size=len(rec), matches=evs(home, n)))
        b = max(rec, key=lambda r: (r['att'], -int(r['date'].replace('-', '')))); gr = game_rank(b['att'])
        frame = 'The biggest crowd in the Cymru Premier in 2026.' if gr == 1 else f"The {ordw(gr)} biggest crowd in the Cymru Premier in 2026." if gr <= 3 else ''
        out.append(dict(id='biggest_crowd', headline_number=int(b['att']), headline_unit='biggest home crowd of 2026',
                        copy=f"{poss(n)} biggest crowd of 2026: {fmt(b['att'])} v {b['away']}, {nice(b['date'])}.", detail=frame or None, league_frame=frame or None, note='Big Bont Bash, free entry' if b['event'] else None,
                        supporting=dict(crowd=int(b['att']), opponent=b['away'], date=b['date'], league_game_rank=gr, rank_shown=gr <= 3, free_entry_event=bool(b['event'])), sample_size=len(rec), matches=[ev(b, n)]))
        av = d['avg']; g = d['growth']; bl = baseline(n)
        t = f"{n} averaged {fmt(av)} per home game in 2026."
        dt = f"{len(rec)} home games with a published crowd."
        sup = dict(average=round(av, 1), games=len(rec), includes_free_entry_event=bool(ev_rows), growth_shown=bool(g and g > 0))
        if bl and g is not None:
            sup.update(season_so_far=CUR, like_for_like_average=round(mean([r['att'] for r in d['cur_c']]), 1), like_for_like_games=len(d['cur_c']), last_season_average=bl[0], last_season_source=bl[1], last_season_source_url=bl[2], change_pct=round(g, 1),
                       comparison='2026/27 average so far (excluding free-entry event) vs 2025/26 full-season home average, site baselines')
        if g and g > 0: dt += f" The {CURS} average so far is up {g:.0f}% on last season's full-season average of {fmt(bl[0])}" + (' (excluding the free-entry event).' if ev_rows else '.')
        out.append(dict(id='average', headline_number=round(av), headline_unit='per home game', growth_pct=round(g) if g and g > 0 else None, copy=t, detail=dt, supporting=sup, sample_size=len(rec), matches=evs(rec, n)))
        allg = home + away; allr = [r for r in allg if r['att'] is not None]; miss = [r for r in allg if r['att'] is None]; tot = sum(r['att'] for r in allr); al2 = al_(miss)
        t = f"{al2.capitalize()}{fmt(tot)} people watched {n} play in 2026."
        dt = f"{len(allg)} games home and away."
        if miss: dt += f" {len(miss)} had no published crowd."
        out.append(dict(id='watched_everywhere', headline_number=int(tot), headline_prefix=al2.strip() or None, headline_unit='people watched them play, home and away', copy=t, detail=dt,
                        supporting=dict(games=len(allg), games_with_crowd=len(allr), home_total=int(d['total']), away_total=int(sum(r['att'] for r in arec)), games_without_published_crowd=len(miss), includes_free_entry_event=bool(ev_rows)),
                        sample_size=len(allr), matches=evs(allg, n)))
        ba = max(arec, key=lambda r: (r['att'], -int(r['date'].replace('-', ''))))
        out.append(dict(id='biggest_away', headline_number=int(ba['att']), headline_unit='biggest crowd played in front of away',
                        copy=f"{n} played in front of {fmt(ba['att'])} away at {ba['home']}, {nice(ba['date'])}.", detail='Their biggest away crowd of 2026.' + (' Big Bont Bash, free entry.' if ba['event'] else ''),
                        supporting=dict(crowd=int(ba['att']), opponent=ba['home'], date=ba['date'], away_games=len(away), away_games_with_crowd=len(arec)), sample_size=len(arec), matches=[ev(ba, n)]))
        by = {}
        for r in d['cond']: by.setdefault(r['date'][:7], []).append(r)
        q = {k: v for k, v in by.items() if len(v) >= 2}
        k = max(q, key=lambda k: (mean([r['att'] for r in q[k]]), k)); v = q[k]; m = mean([r['att'] for r in v]); mn = MONTHS[int(k[5:]) - 1]
        out.append(dict(id='best_month', headline_number=round(m), headline_unit=f"per game in {mn}", copy=f"{poss(n)} busiest home month was {mn}: {fmt(m)} per game.", detail=f"{len(v)} home games in {mn}.",
                        supporting=dict(month=mn, year_month=k, games=len(v), minimum_games=2, months_compared=len(q), excludes_free_entry_event=bool(ev_rows),
                                        all_months={MONTHS[int(x[5:]) - 1]: dict(average=round(mean([r['att'] for r in w]), 1), games=len(w)) for x, w in sorted(q.items())}), sample_size=len(v), matches=evs(v, n)))
        # card 7: fixed rule. 1) top-3 by average, 2) top-3 by growth, 3) top half by average, 4) top half by growth, 5) share-of-crowds fallback
        ar = avg_rank[n]; gr_ = growth_rank.get(n)
        if ar <= 3: var, hn, txt = 'average_top3', ar, f"{n} had the {'highest' if ar == 1 else ordw(ar) + ' highest'} average home crowd of 16 clubs in 2026 ({fmt(av)} per game)."
        elif gr_ is not None and gr_ <= 3 and g > 0: var, hn, txt = 'growth_top3', gr_, f"{n} had the {'biggest' if gr_ == 1 else ordw(gr_) + ' biggest'} rise in home crowds of 16 clubs on last season (up {g:.0f}%)."
        elif ar <= TOP_HALF: var, hn, txt = 'average_top_half', ar, f"{n} are top half of 16 clubs for average home crowd ({fmt(av)} per game)."
        elif gr_ is not None and gr_ <= TOP_HALF and g > 0: var, hn, txt = 'growth_top_half', gr_, f"{n} are top half of 16 clubs for crowd growth on last season (up {g:.0f}%)."
        else: var, hn, txt = 'part_of_the_total', None, None
        if var != 'part_of_the_total':
            out.append(dict(id='league_rank', variant=var, headline_number=None if 'half' in var else hn, headline_unit='league standing', copy=txt.split(' (')[0].rstrip('.') + '.', detail=f"{fmt(av)} per home game in 2026." + (f" Up {g:.0f}% on last season." if g and g > 0 and 'growth' in var else ''),
                            supporting=dict(rule='1) top 3 by 2026 average, 2) top 3 by like-for-like growth, 3) top half by average, 4) top half by growth, else the fixed part-of-the-total card. Exact rank is shown only if top 3.',
                                            average=round(av, 1), average_rank=ar, growth_rank=gr_, clubs_ranked=len(NAMES)), sample_size=len(rec), matches=evs(rec, n)))
        else:
            out.append(dict(id='league_rank', variant='part_of_the_total', headline_number=int(d['total']), headline_prefix=al.strip() or None, headline_unit=f"of {fmt(league_total)}+ supporters at the 16 clubs' home games",
                            copy=f"{al.capitalize()}{fmt(d['total'])} supporters watched {n} at {ground} in 2026.", detail=f"Part of {fmt(league_total)}+ at the 16 clubs' home games.",
                            supporting=dict(rule='fixed fallback card for clubs without a top-3 or top-half standing', club_total=int(d['total']), league_total=int(league_total), share_pct=round(d['total'] / league_total * 100, 2),
                                            league_scope='home games of the 16 current clubs with a published crowd (excludes Bala Town and Llanelli Town home games)'), sample_size=len(rec), matches=evs(rec, n)))
        lr = out[-1]
        out.append(dict(id='summary', headline_number=int(d['total']), headline_prefix=al.strip() or None, headline_unit='supporters at home in 2026',
                        copy=f"{n} in 2026: {al}{fmt(d['total'])} supporters at home, {fmt(av)} per game.", detail=f"Biggest crowd {fmt(b['att'])}; {al2}{fmt(tot)} watched them play home and away.",
                        supporting=dict(supporters_home=int(d['total']), home_games=len(home), biggest_crowd=int(b['att']), biggest_crowd_opponent=b['away'], average=round(av), growth_pct=round(g) if g and g > 0 else None,
                                        watched_everywhere=int(tot), biggest_away=int(ba['att']), best_month=mn, league_rank_line=lr['copy'], at_least=bool(miss_h or miss)), sample_size=len(home), matches=evs(home, n)))
        for i, x in enumerate(pick_unique(n, skip=('growth',) if var.startswith('growth') else ()), 1):
            out.append(dict(id=f'unique_{i}', family=x['family'], headline_number=x['head'], headline_unit=x['unit'], copy=x['copy'], detail=x['detail'], why_picked=x['why'] + (' Own-record fact.' if x['record'] else (f" League standing: {'joint ' if x.get('tied') else ''}{ordw(x['rank'])} of {x['pool']}." if x['rank'] and x['rank'] <= 3 else '')),
                            rank_shown=x['rank'] if x['rank'] and x['rank'] <= 3 else None, supporting=dict(x['sup'], _rk=(x['rank'], x['pool'], x.get('tied', False), x['family'])), sample_size=len(x['rows']), matches=evs(x['rows'], n)))
        # ---------- explicit rank / comparison / display fields so renderers print strings verbatim
        BASIS = {'growth': 'growth', 'friday': 'lift', 'holiday': 'lift', 'peak': 'multiple_of_usual_crowd', 'bankhol': 'crowd', 'derby': 'average', 'wet': 'average', 'clash': 'average', 'far': 'average', 'record_avg': 'record', 'record_crowd': 'record'}
        def setrank(sup, rank, of, joint, label, basis):
            sup.update(rank=rank, rank_of=of, rank_joint=bool(joint) if rank else False, rank_label=label, rank_basis=basis, rank_number_displayable=bool(rank and rank <= 3 and label))
        def hl(c):
            num = c.get('headline_number'); pre = c.get('headline_prefix')
            if c['id'] == 'league_rank' and c.get('variant', '').endswith('top_half'): return 'Top half'
            if num is None: return None
            fam = c.get('family', '')
            if c['id'] == 'unique_1' or c['id'] == 'unique_2':
                if fam == 'growth': return f"+{int(num)}%"
                if fam == 'peak': return f"{num:.1f}x"
            if c['id'] == 'league_rank' and c.get('variant', '').endswith('top3'): return ordw(int(num))
            if c['id'] == 'league_rank' and c.get('variant', '').endswith('top_half'): return 'Top half'
            if c['id'] == 'league_rank' and c.get('variant', '').endswith('top_half'): return 'Top half'
            t_ = fmt(num)
            return (pre.capitalize() + ' ' + t_) if pre else t_
        for c in out:
            sup = c.setdefault('supporting', {}); i = c['id']
            setrank(sup, None, None, False, None, None); sup['comparison_label'] = None
            if i == 'biggest_crowd':
                gr_n = sup['league_game_rank']; tied = sum(1 for r in allrec if r['att'] == b['att']) > 1
                lab = ('biggest crowd in the Cymru Premier in 2026' if gr_n == 1 else f"{ordw(gr_n)} biggest crowd in the Cymru Premier in 2026") if gr_n <= 3 else None
                if lab and tied: lab = 'joint ' + lab
                setrank(sup, gr_n if lab else None, len(allrec), tied and bool(lab), lab, 'single_crowd')
            elif i == 'average':
                if g and g > 0: sup['comparison_label'] = f"up {g:.0f}% on last season" + (' (excluding the free-entry event)' if ev_rows else '')
            elif i == 'league_rank':
                if var == 'part_of_the_total':
                    sup.update(claim_label=None, fallback=True)
                else:
                    top3 = var.endswith('top3'); basis = 'average' if var.startswith('average') else 'growth'; rk_ = ar if basis == 'average' else gr_
                    lab = (('highest average home crowd' if rk_ == 1 else f"{ordw(rk_)} highest average home crowd") if basis == 'average' else ('biggest rise in home crowds' if rk_ == 1 else f"{ordw(rk_)} biggest rise in home crowds")) + ' of 16 clubs' if top3 else ('top half of 16 clubs for average home crowd' if basis == 'average' else 'top half of 16 clubs for crowd growth')
                    setrank(sup, rk_, 16, False, lab, basis); sup['claim_label'] = c['copy']; sup['fallback'] = False
            elif i.startswith('unique'):
                rk, pool, tied, fam = sup.pop('_rk')
                lab = tail(rk, pool, tied, fam)[2:] if rk else None
                if fam.startswith('run'): basis = 'run_length'
                else: basis = BASIS.get(fam, 'average')
                if c.get('why_picked', '').endswith('Own-record fact.'): lab = None; rk = None; pool = None; basis = 'record'
                setrank(sup, rk if lab else None, pool if lab else None, tied if lab else False, lab, basis)
                if fam == 'friday': sup['comparison_label'] = f"{sup['uplift_pct']:.0f}% more than other days"
                if fam == 'holiday': sup['comparison_label'] = f"{sup['uplift_pct']:.0f}% more than term time"
                if fam == 'growth': sup['comparison_label'] = f"up {sup['percent']:.0f}% on last season"
                if fam == 'peak': sup['comparison_label'] = f"{sup['multiple']:.1f} times their usual home crowd"
                if fam.startswith('record'): sup['since_phrase_label'] = sup.get('since_phrase'); sup['comparison_label'] = (f"best Cymru Premier average {sup.get('since_phrase')}" if fam == 'record_avg' else f"biggest home crowd {sup.get('since_phrase')}")
            label = sup['rank_label']
            sh = D[n]['meta']['short'].replace('\u2019', "'")
            def shortn(t):
                if t is None: return None
                return t.replace(poss(n), poss(sh)).replace(n, sh)
            unit = c.get('headline_unit')
            UN = {'biggest_away': 'biggest away crowd of 2026', 'watched_everywhere': 'people watched them, home and away', 'unique_growth': 'up on last season'}
            if i in UN: unit = UN[i]
            if i.startswith('unique') and c.get('family') == 'growth': unit = UN['unique_growth']
            if i == 'league_rank' and not sup.get('fallback'):
                unit = ('for average home crowd, of 16 clubs' if var.startswith('average') else 'for crowd growth, of 16 clubs') if var.endswith('top3') else ('of 16 clubs for average home crowd' if var.startswith('average') else 'of 16 clubs for crowd growth')
                c['headline_unit'] = unit
            pre = c.get('headline_prefix'); num = c.get('headline_number')
            hv = hl(c)
            dsp = dict(headline=hv, prefix=pre.capitalize() if pre else None, value=(hv[len(pre) + 1:] if pre and hv else hv), unit=unit, sentence=shortn(c['copy']), detail=shortn(c.get('detail')), label=label, comparison=shortn(sup['comparison_label']), note=c.get('note'))
            if i == 'watched_everywhere':
                hp = 'At least' if miss_h else None; ap_ = 'At least' if [r for r in away if r['att'] is None] else None
                dsp.update(home_value=fmt(sup['home_total']), home_prefix=hp, away_value=fmt(sup['away_total']), away_prefix=ap_)
            c['display'] = dsp
        return out

    out_clubs = []
    for c in clubs:
        n = c['name']; d = D[n]; home = d['home']
        out_clubs.append(dict(name=n, short=c['short'], region=c['region'], venue=GROUND_OVERRIDE.get(n, c['ground']),
            coverage=dict(home_games=len(home), home_games_with_crowd=len(d['rec']), away_games=len(d['away']), away_games_with_crowd=len(d['arec']),
                          games_without_published_crowd=evs([r for r in home + d['away'] if r['att'] is None], n),
                          first_home_game=min(r['date'] for r in home), last_home_game=max(r['date'] for r in home), through=THROUGH,
                          home_games_jan_may_2026=len([r for r in home if r['season'] != CUR]), home_games_from_aug_2026=len([r for r in home if r['season'] == CUR]),
                          note=None if any(r['season'] != CUR for r in home) else 'Promoted: no Cymru Premier home games before August 2026.'), cards=cards(n)))
    top = sorted(allrec, key=lambda r: -r['att'])[:5]
    hcl = [r for r in rows if r['home'] in NAMES]; hrec = [r for r in hcl if r['att'] is not None]
    doc = dict(generated=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), data_through=THROUGH, site_reviewed=site['meta'].get('reviewed'), generated_from=dict(site_data='2026-27/data.json', site_reviewed=site['meta'].get('reviewed'), site_through=site['meta'].get('through'), season=CUR, matches_csv='downloads/matches.csv', data_through=THROUGH), range=dict(start=start, end=end),
               card_set=['supporters', 'biggest_crowd', 'average', 'watched_everywhere', 'biggest_away', 'best_month', 'league_rank', 'summary', 'unique_1', 'unique_2 (if a second strong fact exists)'],
               rules=dict(blank_attendance='unpublished, never zero; totals say "at least" when any crowd is missing',
                          special_event='Big Bont Bash in actual totals, biggest crowd, averages and watched totals; excluded from busiest-month, like-for-like growth and every unique-card split/record',
                          postable='ranks only shown if top 3 or top half; no card compares a club unfavourably', card_6='busiest month at home by average crowd, min 2 games with crowd'),
               league=dict(through=THROUGH, home_games_16_clubs=len(hcl), with_crowd=len(hrec), without_published_crowd=len(hcl) - len(hrec), total_attendance=int(sum(r['att'] for r in hrec)), average=round(mean([r['att'] for r in hrec]), 1),
                           all_games_incl_bala_llanelli=dict(games=len(rows), with_crowd=len(allrec), total=int(sum(r['att'] for r in allrec))), top_5_crowds=[ev(r, r['home']) | dict(home=r['home']) for r in top]),
               clubs=out_clubs)
    return doc

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', default=str(HERE.parent / 'ewf'))
    ap.add_argument('--out', default=str(HERE / 'review.json'))
    ap.add_argument('--from', dest='start', default='2026-01-01')
    ap.add_argument('--end', default='2026-12-31')
    A = ap.parse_args()
    doc = build(A.repo, A.start, A.end)
    pathlib.Path(A.out).write_text(json.dumps(doc, indent=1, ensure_ascii=False))
    print('wrote', A.out, 'through', doc['data_through'])
