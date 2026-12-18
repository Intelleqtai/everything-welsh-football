#!/usr/bin/env python3
"""Second-way check of review.json. 2026-27 games from the site's 2026-27/data.json; earlier games from positional
csv.reader on downloads/matches.csv (build_review.py uses csv.DictReader on the CSV only). Also the 'postable' scan."""
import csv, json, pathlib, re, sys, collections, math
def round(x, nd=None):   # half-up, as the build
    sg = -1 if x < 0 else 1; x = abs(x)
    if nd is None: return sg * int(math.floor(x + 0.5))
    k = 10 ** nd; return sg * math.floor(x * k + 0.5) / k
HERE = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else HERE.parent.parent)
REVIEW = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else HERE / 'review.json')
rev = json.load(open(REVIEW)); site = json.load(open(REPO / '2026-27/data.json'))
START = rev['range']['start']
rd = csv.reader(open(REPO / 'downloads/matches.csv')); hdr = next(rd); ix = {h: i for i, h in enumerate(hdr)}
def cell(r, k): return r[ix[k]]
hist = []; old = []
for r in rd:
    a = cell(r, 'attendance'); att = float(a) if a else None
    row = dict(date=cell(r, 'date'), home=cell(r, 'home'), away=cell(r, 'away'), att=att, season=cell(r, 'season'),
               hs=float(cell(r, 'home_score')) if cell(r, 'home_score') else None, ev=bool(cell(r, 'special_event')))
    if row['season'] != '2026-2027': hist.append(row)
    if row['season'] == '2025-2026' and row['date'] >= START: old.append(row)
new = [dict(date=m['date'], home=m['home'], away=m['away'], att=m['attendance'], season=m['season'], hs=m['homeScore'], ev=bool(m['excludeFromConditions'])) for m in site['matches'] if m['season'] == '2026-2027']
allm = old + new
base = {b['club']: b['average'] for b in site['publishedBaselines'] + site['promotedBaselines']}
NAMES = [c['name'] for c in rev['clubs']]
bad = 0; ok = 0
def chk(label, got, want, tol=0.051):
    global bad, ok
    good = (abs(got - want) <= tol) if isinstance(got, (int, float)) and isinstance(want, (int, float)) else got == want
    if good: ok += 1
    else: bad += 1; print(f"FAIL {label}: review={got} recomputed={want}")
MON = ['January','February','March','April','May','June','July','August','September','October','November','December']
def ordw(n): return f"{n}{'th' if 10 <= n % 100 <= 20 else {1:'st',2:'nd',3:'rd'}.get(n % 10,'th')}"
tot = {}; avg = {}; gro = {}
for n in NAMES:
    h = [m for m in allm if m['home'] == n]; rec = [m for m in h if m['att'] is not None]
    tot[n] = sum(m['att'] for m in rec); avg[n] = tot[n] / len(rec)
    cur = [m for m in new if m['home'] == n and m['att'] is not None and not m['ev']]
    gro[n] = (sum(m['att'] for m in cur) / len(cur) / base[n] - 1) * 100 if len(cur) >= 5 and n in base else None
allrec = sorted([m['att'] for m in allm if m['att'] is not None], reverse=True)
for c in rev['clubs']:
    n = c['name']; K = {k['id']: k for k in c['cards']}
    h = [m for m in allm if m['home'] == n]; rec = [m for m in h if m['att'] is not None]; away = [m for m in allm if m['away'] == n]
    arec = [m for m in away if m['att'] is not None]
    print('---', n)
    assert [k['id'] for k in c['cards']][:8] == rev['card_set'][:8], 'standard card order'
    chk('supporters', K['supporters']['headline_number'], tot[n])
    chk('at least flag', K['supporters']['headline_prefix'], 'at least' if len(rec) < len(h) else None)
    chk('home games', K['supporters']['supporting']['home_games'], len(h))
    b = max(m['att'] for m in rec); chk('biggest', K['biggest_crowd']['headline_number'], b)
    opp = [m['away'] for m in rec if m['att'] == b][0]; chk('biggest opp', K['biggest_crowd']['supporting']['opponent'], opp)
    gr = 1 + sum(1 for x in allrec if x > b); chk('game rank', K['biggest_crowd']['supporting']['league_game_rank'], gr)
    chk('average', K['average']['headline_number'], round(avg[n]))
    chk('growth shown', K['average']['growth_pct'], round(gro[n]) if gro[n] and gro[n] > 0 else None)
    allg = h + away; allr = [m for m in allg if m['att'] is not None]
    chk('watched', K['watched_everywhere']['headline_number'], sum(m['att'] for m in allr))
    chk('watched prefix', K['watched_everywhere']['headline_prefix'], 'at least' if len(allr) < len(allg) else None)
    ba = max(m['att'] for m in arec); chk('biggest away', K['biggest_away']['headline_number'], ba)
    # busiest month: group by month number (different code path), min 2, excl event
    mm = collections.defaultdict(list)
    for m in rec:
        if not m['ev']: mm[int(m['date'][5:7])].append(m['att'])
    best = max(((sum(v) / len(v), k) for k, v in mm.items() if len(v) >= 2))
    chk('best month', K['best_month']['supporting']['month'], MON[best[1] - 1]); chk('best month avg', K['best_month']['headline_number'], round(best[0]))
    # card 7 rule recompute
    ar = 1 + sum(1 for m in NAMES if avg[m] > avg[n] + 1e-9)
    gl = {m: v for m, v in gro.items() if v is not None}; gr_ = 1 + sum(1 for v in gl.values() if v > gl[n] + 1e-9) if n in gl else None
    if ar <= 3: var = 'average_top3'
    elif gr_ and gr_ <= 3 and gro[n] > 0: var = 'growth_top3'
    elif ar <= 8: var = 'average_top_half'
    elif gr_ and gr_ <= 8 and gro[n] > 0: var = 'growth_top_half'
    else: var = 'part_of_the_total'
    chk('league_rank variant', K['league_rank']['variant'], var)
    s = K['summary']['supporting']
    chk('summary total', s['supporters_home'], tot[n]); chk('summary watched', s['watched_everywhere'], K['watched_everywhere']['headline_number'])
    # every evidence row exists once in source with same crowd
    for k in c['cards']:
        for e in k['matches']:
            src = [m for m in allm if m['date'] == e['date'] and ((m['home'] == n and m['away'] == e['opponent']) or (m['away'] == n and m['home'] == e['opponent']))]
            if len(src) != 1 or (e['attendance'] is not None and src[0]['att'] != e['attendance']): bad += 1; print('FAIL evidence', n, k['id'], e)
            elif e['attendance'] is None and src[0]['att'] is not None: bad += 1; print('FAIL blank shown', n, e)
        if k['id'] in ('supporters', 'biggest_crowd', 'average') or k['id'].startswith('unique'):
            ev_att = [e['attendance'] for e in k['matches'] if e['attendance'] is not None]
    # unique cards: recompute independent facts
    for k in c['cards']:
        if not k['id'].startswith('unique'): continue
        fam = k['family']; atts = [e['attendance'] for e in k['matches'] if e['attendance'] is not None]
        if fam == 'record_crowd':
            prev = max(m['att'] for m in hist if m['home'] == n and m['att'] is not None and not m['ev'] and m['date'] < START)
            chk('record crowd beats history', k['headline_number'] > prev, True); chk('record crowd = max of evidence', k['headline_number'], max(atts))
        if fam == 'record_avg':
            per = collections.defaultdict(list)
            for m in hist:
                if m['home'] == n and m['att'] is not None and not m['ev']: per[m['season']].append(m['att'])
            bestprev = max(sum(v) / len(v) for v in per.values() if len(v) >= 8)
            chk('record avg beats history', k['headline_number'] > bestprev, True)
            chk('record avg value', k['headline_number'], round(sum(atts) / len(atts)))
        if fam == 'growth': chk('unique growth', k['headline_number'], round(gro[n]))
        if fam.startswith('run'):
            T = k['supporting']['threshold']; chk('run all >= T', all(a >= T for a in atts), True); chk('run length', k['headline_number'], len(atts))
            # no longer run in raw sequence
            seq = sorted(h, key=lambda m: m['date']); best_run = cur_ = 0
            for m in seq:
                cur_ = cur_ + 1 if (m['att'] is not None and m['att'] >= T) else 0; best_run = max(best_run, cur_)
            chk('run is longest', k['headline_number'], best_run)
        if fam in ('friday', 'holiday', 'wet', 'derby', 'far', 'clash'):
            chk(f'{fam} sample >= 3', len(atts) >= 3, True)
        if fam == 'peak':
            ev_ = k['matches'][0]['attendance']; cond = [m['att'] for m in rec if not m['ev']]
            chk('peak multiple', k['headline_number'], round(ev_ / (sum(cond) / len(cond)), 1), 0.051)
        if fam == 'bankhol': chk('bankhol value', k['headline_number'], k['matches'][0]['attendance'])
    uniq = [k for k in c['cards'] if k['id'].startswith('unique')]
    chk('1-2 unique cards', 1 <= len(uniq) <= 2, True)
chk('league total', rev['league']['total_attendance'], sum(m['att'] for m in allm if m['att'] is not None and m['home'] in NAMES), 0.5)

# ---------------- postable scan: every headline/copy field of every card
# structured-field and length checks
req = {'record_avg': ['records_from_season', 'previous_best_season', 'previous_best_average', 'since_phrase'], 'holiday': ['holiday_games', 'term_time_average', 'term_time_games', 'holiday_average'],
       'friday': ['friday_games', 'other_days_average', 'other_days_games', 'friday_average'], 'record_crowd': ['records_from_season', 'previous_best', 'previous_best_season'], 'growth': ['last_season_average', 'season_so_far_games'],
       'peak': ['own_average', 'multiple'], 'wet': ['wet_day_games', 'overall_average']}
maxw = 0
for c in rev['clubs']:
    for k in c['cards']:
        w = len((k['copy'] or '').split()); maxw = max(maxw, w)
        if w > 22: bad += 1; print('FAIL long copy', c['name'], k['id'], w, k['copy'])
        if k['id'].startswith('unique'):
            for f_ in req.get(k['family'], []):
                if f_ not in k['supporting']: bad += 1; print('FAIL missing field', c['name'], k['family'], f_)
            if 'best average in the records' in (k['copy'] or ''): bad += 1; print('FAIL old wording', c['name'])
assert rev['generated_from']['site_reviewed']
print('longest main sentence (words):', maxw)
print('\n== POSTABLE SCAN ==')
bad_words = ['worst', 'lowest', 'fewest', 'least', 'decline', 'drop', 'fell', 'smallest', 'below', 'because', 'thanks to', 'only ', 'just ', 'unlucky', '\u2014', '\u2013']
rank_re = re.compile(r'\b(\d+)(st|nd|rd|th)\b')
lines = []
for c in rev['clubs']:
    flags = []
    for k in c['cards']:
        t = (k['copy'] or '') + ' ' + (k.get('detail') or ''); tl = t.lower().replace('at least', '')
        for w in bad_words:
            if w in tl: flags.append((k['id'], 'word:' + w))
        for m in rank_re.finditer(t):
            num = int(m.group(1))
            ctx = t[max(0, m.start() - 12): m.end() + 14]
            if num > 3 and not re.search(r'\bof \d+ (games|home)', ctx): flags.append((k['id'], 'rank>3:' + ctx))
        if re.search(r'\bof (the )?(14|13|12|9|8|16) ', t) and ('top half' not in t and 'top-half' not in t and 'best' not in t and 'highest' not in t and 'biggest' not in t): flags.append((k['id'], 'bare pool'))
        if '% of the' in t: flags.append((k['id'], 'pct-of-league'))
    lines.append((c['name'], flags, [(k['id'], k['copy']) for k in c['cards']]))
    print(('PASS ' if not flags else 'FLAG ') + c['name'], flags)
    for k in c['cards']: bad += 0
bad += sum(len(f) for _, f, _ in lines)
print(f"\nCHECKS OK: {ok}   FAILURES+FLAGS: {bad}")
sys.exit(1 if bad else 0)
