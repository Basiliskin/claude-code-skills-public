#!/usr/bin/env python3
"""Measure what the roadmap skill cost and what its quality checks caught, for one project.

usage: measure.py <repo dir> [--since YYYY-MM-DD] [--prices opus=5/25,sonnet=3/15,haiku=1/5]

Reads Claude Code session transcripts (~/.claude/projects/<encoded repo dir>/) and the roadmap
ledgers under <repo dir>/docs/roadmaps/*/horizons/. Read-only. Prints markdown.
Prices are $ per million input/output tokens and are ASSUMPTIONS unless passed with --prices.
"""
import json, glob, os, re, sys, collections

SKILL = re.compile(r'<command-name>/?(dima-plan-roadmap-ddd-v5-[\w-]+|roadmap-(?:execute|verify|plan-like))</command-name>')
ARGS = re.compile(r'<command-args>(.*?)</command-args>', re.S)
MODES = ('execute', 'verify', 'replan', 'review', 'map', 'retire', 'revise-vision', 'compress', 'retro', 'setup', 'measure')
PRICES = {'opus': (5, 25), 'sonnet': (3, 15), 'haiku': (1, 5)}

def family(model):
    for f in ('opus', 'sonnet', 'haiku', 'fable'):
        if f in (model or ''): return f
    return 'other'

def label(line):
    """(version, mode, horizon-or-None) for a transcript line that invokes the skill, else None."""
    m = SKILL.search(line)
    if not m: return None
    name = m.group(1)
    a = ARGS.search(line)
    args = (a.group(1) if a else '').replace('\\n', ' ').strip()
    first = args.split()[0] if args.split() else ''
    if name.startswith('roadmap-'):
        mode, version = name[len('roadmap-'):], 'v5-10'
    else:
        version = name.replace('dima-plan-roadmap-ddd-', '')
        if first == 'plan': first = ''
        mode = first if first in MODES else ('plan-like' if '--like' in args else 'plan')
    hz = re.search(r'horizon-(\d+)', args) if mode not in ('plan', 'plan-like') else None
    return version, mode, (int(hz.group(1)) if hz else None)

def usage(path, split=False):
    """Token totals per model, de-duplicated by message id. With split=True, one total per skill
    invocation in the session: each response is charged to the skill command that precedes it."""
    seen, cur, order, days = {}, None, [], {}
    for line in open(path, errors='ignore'):
        if split and '<command-name>' in line:
            l = label(line)
            if l:
                cur = (len(order), l); order.append(cur)
                ts = re.search(r'"timestamp":\s*"(\d{4}-\d\d-\d\d)', line)
                days[cur] = ts.group(1) if ts else ''
        if '"usage"' not in line: continue
        try: o = json.loads(line)
        except ValueError: continue
        m = o.get('message') or {}
        u = m.get('usage')
        if o.get('type') != 'assistant' or not u: continue
        cc = u.get('cache_creation') or {}
        w1h = cc.get('ephemeral_1h_input_tokens', 0)
        w5m = u.get('cache_creation_input_tokens', 0) - w1h
        seen[m.get('id') or o.get('uuid')] = (cur, m.get('model'), u.get('input_tokens', 0), w5m, w1h,
                                              u.get('cache_read_input_tokens', 0), u.get('output_tokens', 0))
    segs = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0, 0, 0, 0, 0]))  # in, w5m, w1h, read, out, turns
    for seg, model, *t in seen.values():
        row = segs[seg][model]
        for i, v in enumerate(t): row[i] += v
        row[5] += 1
    if not split:
        return segs[None]
    return [(seg[1], days[seg], segs[seg]) for seg in order if seg in segs]

def dollars(tot, prices, unknown):
    d = 0.0
    for model, (i, w5, w1, r, o, _) in tot.items():
        f = family(model)
        if f not in prices: unknown.add(f); f = 'opus'
        pin, pout = prices[f]
        d += (i + 1.25 * w5 + 2 * w1 + 0.1 * r) * pin / 1e6 + o * pout / 1e6
    return d

def ledgers(repo):
    out = {}
    for f in glob.glob(os.path.join(repo, 'docs/roadmaps/*/horizons/*-roadmap.status.json')):
        n = re.search(r'horizon-(\d+)-', f)
        try: d = json.load(open(f))
        except ValueError: continue
        ph = d.get('phases'); ph = list(ph.values()) if isinstance(ph, dict) else (ph or [])
        s = dict(phases=len(ph), done=0, first_pass=0, fails=collections.Counter(), overrides=0, amend=0)
        for p in ph:
            if p.get('status') == 'done': s['done'] += 1
            fl = [x for x in p.get('failures', []) if isinstance(x, dict)]
            if p.get('status') == 'done' and not fl and p.get('attempts', 1) <= 1: s['first_pass'] += 1
            for x in fl: s['fails'][x.get('kind', '?')] += 1
            s['overrides'] += 1 if p.get('override') else 0
            s['amend'] += len(p.get('amendments', []) or [])
        if n: out[int(n.group(1))] = s
    return out

def main():
    argv = sys.argv[1:]
    if not argv or argv[0] in ('-h', '--help'): print(__doc__); return
    repo = os.path.abspath(os.path.expanduser(argv[0]))
    since = argv[argv.index('--since') + 1] if '--since' in argv else ''
    prices, assumed = dict(PRICES), True
    if '--prices' in argv:
        assumed = False
        for kv in argv[argv.index('--prices') + 1].split(','):
            k, v = kv.split('='); a, b = v.split('/'); prices[k] = (float(a), float(b))
    tdir = os.path.expanduser('~/.claude/projects/' + re.sub(r'[^A-Za-z0-9]', '-', repo))
    if not os.path.isdir(tdir): sys.exit(f'no transcripts at {tdir}')
    unknown = set()
    by_mode = collections.defaultdict(lambda: dict(runs=0, cost=0.0, turns=0, ctx=0, out=0, sub=0.0, models=collections.Counter()))
    by_hz = collections.defaultdict(lambda: collections.defaultdict(float))
    hz_ver = {}
    for f in glob.glob(tdir + '/*.jsonl'):
        segs = usage(f, split=True)
        if not segs: continue
        sub_t = collections.defaultdict(lambda: [0] * 6)
        for sf in glob.glob(f[:-6] + '/subagents/*.jsonl'):
            for m, row in usage(sf).items():
                for i, v in enumerate(row): sub_t[m][i] += v
        # subagents belong to the invocation that did the most work in the session
        heavy = max(range(len(segs)), key=lambda i: sum(r[5] for r in segs[i][2].values()))
        # a planning run reads the previous horizon and writes the next: the highest number named is its own
        named = [int(x) for x in re.findall(r'horizon-(\d+)-[a-z0-9-]+-roadmap\.json', open(f, errors='ignore').read())]
        for i, ((version, mode, hz), day, main_t) in enumerate(segs):
            if since and day < since: continue
            if hz is None and mode.startswith('plan') and named: hz = max(named)
            cm = dollars(main_t, prices, unknown)
            cs = dollars(sub_t, prices, unknown) if i == heavy else 0.0
            b = by_mode[(version, mode)]
            b['runs'] += 1; b['cost'] += cm + cs; b['sub'] += cs
            for m, row in main_t.items():
                b['turns'] += row[5]; b['ctx'] += row[3] + row[1] + row[2] + row[0]; b['out'] += row[4]; b['models'][family(m)] += row[5]
            if hz is not None:
                grp = 'plan' if mode.startswith('plan') or mode == 'replan' else mode if mode in ('execute', 'verify') else 'other'
                by_hz[hz][grp] += cm + cs
                if mode.startswith('plan'): hz_ver.setdefault(hz, set()).add(version + (' --like' if mode == 'plan-like' else ''))
    led = ledgers(repo)

    print(f'# Roadmap skill efficiency — {os.path.basename(repo)}\n')
    print(f'Prices ($/MTok in/out): ' + ', '.join(f'{k} {a:g}/{b:g}' for k, (a, b) in prices.items())
          + (' — **assumed, not looked up**; pass --prices to set them.' if assumed else '.'))
    if unknown: print(f'Models with no price ({", ".join(sorted(unknown))}) were costed at the opus rate.')
    print('\n## Cost by mode\n\n| Skill | Mode | Runs | Avg turns | Avg context/turn | Avg output | Subagent share | Models | $/run | $ total |\n|---|---|---|---|---|---|---|---|---|---|')
    for (v, m), b in sorted(by_mode.items()):
        t = max(b['turns'], 1)
        print(f"| {v} | {m} | {b['runs']} | {b['turns']/b['runs']:.0f} | {b['ctx']/t/1000:.0f}k | {b['out']/b['runs']/1000:.1f}k | "
              f"{100*b['sub']/max(b['cost'],1e-9):.0f}% | {', '.join(f'{k}' for k,_ in b['models'].most_common())} | {b['cost']/b['runs']:.2f} | {b['cost']:.2f} |")
    print('\n## Cost and quality by horizon\n\n| Horizon | Planned by | Phases done | $ plan | $ execute | $ verify | $ total | $/phase | First-pass phases | Failed grades | Red gates | Overrides |\n|---|---|---|---|---|---|---|---|---|---|---|---|')
    tot = collections.Counter()
    for hz in sorted(set(by_hz) | set(led)):
        c, l = by_hz.get(hz, {}), led.get(hz)
        total = sum(c.values())
        done = l['done'] if l else 0
        fp = f"{l['first_pass']}/{l['phases']}" if l else '–'
        fg, rg, ov = (l['fails']['grade'], l['fails']['gate'], l['overrides']) if l else ('–', '–', '–')
        print(f"| {hz} | {' + '.join(sorted(hz_ver.get(hz, {'?'})))} | {done if l else '–'} | {c.get('plan',0):.2f} | {c.get('execute',0):.2f} | {c.get('verify',0):.2f} | "
              f"{total:.2f} | {total/done:.2f}" if done else f"| {hz} | {' + '.join(sorted(hz_ver.get(hz, {'?'})))} | {done if l else '–'} | {c.get('plan',0):.2f} | {c.get('execute',0):.2f} | {c.get('verify',0):.2f} | {total:.2f} | –", end='')
        print(f" | {fp} | {fg} | {rg} | {ov} |")
        tot['cost'] += total; tot['done'] += done
        if l: tot['phases'] += l['phases']; tot['fp'] += l['first_pass']; tot['grade'] += l['fails']['grade']; tot['gate'] += l['fails']['gate']
    print(f"\n**Totals:** ${tot['cost']:.2f} across {len(by_hz)} horizons with attributed sessions; {tot['done']} phases done"
          + (f", ${tot['cost']/tot['done']:.2f} per finished phase" if tot['done'] else '')
          + (f"; {tot['fp']}/{tot['phases']} phases passed first time; {tot['grade']} failed grades, {tot['gate']} red gates recorded." if tot['phases'] else '.'))
    print('\nSessions whose horizon could not be read from their arguments or written files are in "Cost by mode" only.')

if __name__ == '__main__':
    main()
