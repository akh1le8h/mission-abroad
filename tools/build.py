"""Merge data/*.json into data.js for the static site. Run: python3 tools/build.py"""
import json, glob, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Display order, short names, and machine-readable deadlines (only dates read on official pages).
PICKS = [
    ("erasmus-replay", "Erasmus Mundus REPLAY", "2027-01-08"),
    ("stipendium-hungaricum", "Stipendium Hungaricum", "2027-01-15"),
    ("chevening", "Chevening", None),
    ("italy-dsu", "Italy Regional DSU", None),
    ("daad-design", "DAAD Arts & Design", None),
    ("goi-ies", "Government of Ireland IES", None),
    ("charpak", "Charpak Master's", None),
    ("moe-taiwan", "MOE Taiwan", None),
    ("inlaks", "Inlaks Shivdasani", None),
    ("mext", "MEXT Research Student", None),
    ("galway-phd", "Galway PhD Scholarships", "2027-02-05"),
    ("research-ireland-goipg", "Government of Ireland Postgraduate", None),
    ("uppsala-global", "Uppsala Global Scholarship", "2027-02-01"),
    ("iyt-italy", "Invest Your Talent in Italy", None),
]
EXTRAS = [
    ("extra-reanima", "Erasmus Mundus RE:ANIMA", "2027-01-27"),
    ("extra-digicrea", "Erasmus Mundus DigiCrea", "2027-02-17"),
    ("extra-mext-stc", "MEXT Specialized Training College", None),
    ("extra-csc-china", "Chinese Government Scholarship", None),
    ("extra-brunei-bdgs", "Brunei Darussalam Government", None),
    ("extra-commonwealth-masters", "Commonwealth Master's", None),
]

# Application windows for a chosen start year Y. open/close = (month, year offset from Y).
# "known" holds dates read on official pages; every other year is shown as expected from past rounds.
PLANS = {
    "erasmus-replay": dict(start="Sep", open=("Oct", -1), close=("Jan", 0), known={2027: ("2026-10-07", "2027-01-08")}),
    "stipendium-hungaricum": dict(start="Sep", open=("Dec", -1), close=("Jan", 0), known={2027: ("2026-12-14", "2027-01-15")},
                                  rule="Bachelor's degree in hand by 1 Aug {Y}. UGC asks for 60%."),
    "chevening": dict(start="Sep", open=("Aug", -1), close=("Oct", -1), known={2027: ("2026-08-04", "2026-10-06")},
                      rule="2,800 hours of work after your degree, done by Oct {Y-1}.", flag="Work rule"),
    "italy-dsu": dict(start="Sep", open=("Jul", 0), close=("Sep", 0), rule="Regional calls come out each summer; dates differ by region."),
    "daad-design": dict(start="Oct", open=("Jun", -1), close=("Nov", -1), rule="Work samples due by 10 Jan {Y}. Arts degree no older than 6 years."),
    "goi-ies": dict(start="Sep", open=None, close=("Mar", 0)),
    "charpak": dict(start="Sep", open=None, close=("Feb", 0), rule="Age 30 or under when applying."),
    "moe-taiwan": dict(start="Sep", open=("Feb", 0), close=("Mar", 0)),
    "inlaks": dict(start="Sep", open=None, close=("Mar", 0), rule="University offer needed before applying. 2026 round: born on or after 1 Jan 1996."),
    "mext": dict(start="Apr", open=None, close=("May", -1), rule="Embassy round runs about a year before the April or October start."),
    "extra-reanima": dict(start="Sep", open=None, close=("Jan", 0), known={2027: (None, "2027-01-27")}),
    "extra-digicrea": dict(start="Sep", open=("Nov", -1), close=("Feb", 0), known={2027: ("2026-11-16", "2027-02-17")}),
    "extra-mext-stc": dict(start="Apr", open=("Apr", -1), close=("May", -1), rule="Age limit moves each round (2027 round: born on or after 2 Apr 2002)."),
    "extra-csc-china": dict(start="Sep", open=("Oct", -1), close=("Apr", 0), rule="Each university runs its own round; some close by Dec {Y-1}."),
    "extra-brunei-bdgs": dict(start="Aug", open=("Dec", -1), close=("Feb", 0), rule="Under 25 on 1 Jul {Y} for a bachelor's, under 35 for a Master's."),
    "extra-commonwealth-masters": dict(start="Sep", open=None, close=("Oct", -1), known={2027: (None, "2026-10-20")}),
    "galway-phd": dict(start="Sep", open=("Dec", -1), close=("Feb", 0), known={2027: ("2026-12-02", "2027-02-05")},
                       rule="Email a Galway supervisor by early January {Y}."),
    "research-ireland-goipg": dict(start="Sep", open=("Sep", -1), close=("Oct", -1), rule="Needs a supervisor at an Irish university."),
    "uppsala-global": dict(start="Aug", open=("Oct", -1), close=("Feb", 0), known={2027: ("2026-10-16", "2027-02-01")},
                           rule="Programme application due mid-January {Y}, ranked first."),
    "iyt-italy": dict(start="Oct", open=("Apr", 0), close=("May", 0), rule="2026 call: born on or after 1 Jan 2000; degree finished when applying."),
}


# Flag colours for the strip on each card.
EU = ["#003399", "#FFCC00"]
UK = ["#012169", "#FFFFFF", "#C8102E"]
JP = ["#FFFFFF", "#BC002D"]
COLORS = {
    "erasmus-replay": EU, "extra-reanima": EU, "extra-digicrea": EU,
    "stipendium-hungaricum": ["#CE2939", "#FFFFFF", "#477050"],
    "chevening": UK, "extra-commonwealth-masters": UK,
    "italy-dsu": ["#009246", "#FFFFFF", "#CE2B37"],
    "daad-design": ["#000000", "#DD0000", "#FFCE00"],
    "goi-ies": ["#169B62", "#FFFFFF", "#FF883E"],
    "galway-phd": ["#169B62", "#FFFFFF", "#FF883E"], "research-ireland-goipg": ["#169B62", "#FFFFFF", "#FF883E"],
    "uppsala-global": ["#006AA7", "#FECC00"], "iyt-italy": ["#009246", "#FFFFFF", "#CE2B37"],
    "charpak": ["#0055A4", "#FFFFFF", "#EF4135"],
    "moe-taiwan": ["#FE0000", "#000095"],
    "inlaks": ["#FF9933", "#FFFFFF", "#138808"],
    "mext": JP, "extra-mext-stc": JP,
    "extra-csc-china": ["#EE1C25", "#FFDE00"],
    "extra-brunei-bdgs": ["#F7E017", "#FFFFFF", "#000000"],
}

# Institute name fragment -> key in data/photos.json (Wikimedia Commons file names). First match wins.
PHOTO_KEYS = [
    ("ENJMIN", "cnam-enjmin"), ("Grenoble", "uga"), ("Lyon 2", "lyon2"), ("London College of Communication", "ual-lcc"),
    ("Falmouth", "falmouth"), ("Abertay", "abertay"), ("Goldsmiths", "goldsmiths"), ("Liverpool", "liverpool"),
    ("ifs Internationale", "ifs-koeln"), ("TH Köln", "th-koeln"), ("HTW", "htw-berlin"), ("HAW", "haw-hamburg"),
    ("Lusófona", "lusofona"), ("LUCA", "luca-genk"), ("Aalto", "aalto"), ("Teknologi Brunei", "utb"),
    ("Brunei Darussalam", "ubd"), ("Teesside", "teesside"), ("Communication University of China", "cuc"),
    ("Tongji", "tongji"), ("Jean Monnet", "ujm"), ("Catholic University of Portugal", "catolica-porto"),
    ("Silesia", "silesia"), ("Nippon Engineering", "nippon-eng"), ("Japan Electronics", "jec"), ("IADT", "iadt"),
    ("Trinity", "tcd"), ("Technological University Dublin", "tud"), ("University College Cork", "ucc"),
    ("Limerick", "ul"), ("Griffith", "griffith"), ("Royal College of Art", "rca"), ("NFTS", "nfts"),
    ("NYU", "nyu-tisch"), ("USC", "usc-sca"), ("University of Milan", "unimi"), ("Politecnico di Milano", "polimi"),
    ("Politecnico di Torino", "polito"), ("Tokyo University of the Arts", "geidai"), ("Keio", "keio-kmd"),
    ("Ritsumeikan", "ritsumeikan"), ("Kyushu", "kyushu"), ("STUST", "stust"), ("Taipei Tech", "taipei-tech"),
    ("Yuan Ze", "yzu"), ("NCCU", "nccu"), ("MOME", "mome"), ("ELTE", "elte"),
]
PHOTOS = json.load(open(os.path.join(ROOT, "data", "photos.json"), encoding="utf-8"))

def photo_from_file(f, caption=""):
    from urllib.parse import quote
    name = f.replace(" ", "_")
    return {"src": "https://commons.wikimedia.org/wiki/Special:FilePath/" + quote(name) + "?width=960",
            "page": "https://commons.wikimedia.org/wiki/File:" + quote(name), "caption": caption}

def photo_for(institute, photo_file=None):
    import re
    from urllib.parse import quote
    if photo_file and re.search(r"\.(jpe?g|png|webp)$", photo_file, re.I):
        return photo_from_file(photo_file)
    for frag, key in PHOTO_KEYS:
        if frag.lower() in institute.lower():
            f = (PHOTOS.get(key) or {}).get("file")
            if not f:
                return None
            name = f.replace(" ", "_")
            return {
                "src": "https://commons.wikimedia.org/wiki/Special:FilePath/" + quote(name) + "?width=960",
                "page": "https://commons.wikimedia.org/wiki/File:" + quote(name),
                "caption": PHOTOS[key].get("caption") or "",
            }
    return None

# Experience and specialised training (no bachelor's needed). Fully funded or paid only.
EXPERIENCE = [
    ("extra-mext-stc", "MEXT Specialized Training College", None, "Training"),
    ("nodeg-mext-kosen", "MEXT KOSEN", None, "Training"),
    ("nodeg-germany-ausbildung", "Paid apprenticeship in Germany", None, "Apprenticeship"),
    ("nodeg-solitude-fellowship", "Akademie Schloss Solitude", None, "Residency"),
    ("nodeg-tokas", "Tokyo Arts and Space", None, "Residency"),
    ("nodeg-delfina-india", "Delfina Foundation India", None, "Residency"),
]
DE = ["#000000", "#DD0000", "#FFCE00"]
COLORS.update({"nodeg-mext-kosen": JP, "nodeg-tokas": JP, "nodeg-germany-ausbildung": DE,
               "nodeg-solitude-fellowship": DE, "nodeg-delfina-india": ["#012169", "#FF9933", "#138808"]})
PLANS["nodeg-germany-ausbildung"] = dict(start="Aug", open=None, close=None, rolling=True,
                                         rule="German B1 and a training contract with a company before the visa.")

# Rupee values, mid-market rates from x-rates.com, 23 Dec 2026 05:18 UTC (INR per 1 unit).
RATES_NOTE = "₹ at x-rates.com mid-market rates, 23 Dec 2026"
RATES = {"EUR": 99.172374, "GBP": 118.536644, "USD": 92.892384, "JPY": 0.574651, "HUF": 0.269704,
         "CNY": 13.848135, "TWD": 2.803076, "BND": 71.341988, "KRW": 0.069338, "SEK": 8.811693,
         "CAD": 64.668404, "DKK": 13.266474, "AUD": 60.288547, "SGD": 71.341988, "CHF": 107.218234,
         "THB": 2.720971, "PHP": 1.445682, "PLN": 22.330617, "CZK": 4.054668}
SYMBOL = {"€": "EUR", "£": "GBP", "¥": "JPY", "NT$": "TWD", "US$": "USD", "C$": "CAD", "A$": "AUD", "RMB": "CNY"}
import re
CUR = re.compile(r"(?P<cur>NT\$|US\$|C\$|A\$|€|£|¥|(?:HUF|CNY|RMB|BND|USD|JPY|EUR|GBP|TWD|KRW|SEK|CAD|DKK|AUD|SGD|CHF|THB|PHP|PLN|CZK)\s?)(?P<a>\d[\d,]*(?:\.\d+)?)"
                 r"(?:\s?(?:–|-|to)\s?(?:€|£|¥)?(?P<b>\d[\d,]*(?:\.\d+)?))?(?P<k>\s?(?:k|K|million)\b)?")

def rupees(v):
    if v >= 1e7:
        return "₹%s crore" % ("%.3g" % (v / 1e7))
    if v >= 1e5:
        return "₹%s lakh" % ("%.3g" % (v / 1e5))
    v = int(round(v, -2)) if v >= 1000 else int(round(v))
    s = str(v)
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        head = re.sub(r"(\d)(?=(\d\d)+$)", r"\1,", head)
        s = head + "," + tail
    return "₹" + s

def add_inr(text):
    if not isinstance(text, str) or "http" in text:
        return text
    def sub(m):
        after = text[m.end():m.end() + 25]
        if re.match(r"\s*\((?:about |approx\.? |≈ ?)?(?:Rs|₹|INR)", after):
            return m.group(0)
        code = SYMBOL.get(m.group("cur").strip(), m.group("cur").strip())
        rate = RATES.get(code)
        if not rate:
            return m.group(0)
        mult = {"k": 1e3, "K": 1e3, "million": 1e6}.get((m.group("k") or "").strip(), 1)
        a = float(m.group("a").replace(",", "")) * mult * rate
        out = rupees(a)
        if m.group("b"):
            out += "–" + rupees(float(m.group("b").replace(",", "")) * mult * rate)
        return m.group(0) + " (≈" + out + ")"
    return CUR.sub(sub, text)

def deep_inr(o, key=None):
    if isinstance(o, dict):
        return {k: (v if k in ("url", "link", "src", "page", "label", "id") else deep_inr(v, k)) for k, v in o.items()}
    if isinstance(o, list):
        return [deep_inr(x) for x in o]
    return add_inr(o)

# Corrections made after review.
PATCH = {
    "italy-dsu": {"cycle": {"status": "Unconfirmed"}},
}


FR = ["#0055A4", "#FFFFFF", "#EF4135"]
COUNTRY_COLORS = [
    ("France", FR), ("Denmark", ["#C8102E", "#FFFFFF"]), ("Japan", JP), ("Germany", DE), ("United Kingdom", UK),
    ("UK", UK), ("Netherlands", ["#AE1C28", "#FFFFFF", "#21468B"]), ("Sweden", ["#006AA7", "#FECC00"]),
    ("Finland", ["#FFFFFF", "#002F6C"]), ("Canada", ["#FF0000", "#FFFFFF", "#FF0000"]),
    ("Australia", ["#012169", "#FFFFFF", "#E4002B"]), ("Austria", ["#ED2939", "#FFFFFF", "#ED2939"]),
    ("United States", ["#B22234", "#FFFFFF", "#3C3B6E"]), ("Spain", ["#AA151B", "#F1BF00", "#AA151B"]),
    ("Worldwide", ["#009EDB", "#FFFFFF"]),
]
SHORT = {
    "animexp-annecy-residency": "Annecy Festival Residency", "animexp-folimage-residency": "Folimage Residency",
    "animexp-fontevraud-residency": "Fontevraud Animation Residency", "animexp-taw-pair": "The Animation Workshop PAIR",
    "route-animation-sans-frontieres": "Animation Sans Frontières", "route-ca-global-talent": "Canada Global Talent Stream",
    "route-de-bluecard-it": "Germany Blue Card for IT", "route-fi-specialist": "Finland specialist permit",
    "route-gdoc-gdc-scholarship": "Game Devs of Color GDC Scholarship", "route-jp-engineer-humanities": "Japan work visa",
    "route-nl-highly-skilled-migrant": "Netherlands Highly Skilled Migrant", "route-se-work-permit": "Sweden work permit",
    "route-uk-skilled-worker": "UK Skilled Worker visa", "route-wigi-get-in-the-game": "WIGI Get in the Game",
    "route-xsolla-scholarship": "Xsolla Scholarship", "gen-asefyls": "ASEF Young Leaders Summit",
    "gen-at-whv": "Austria Working Holiday", "gen-au-whv": "Australia Work and Holiday",
    "gen-commonwealth-startup": "Commonwealth Startup Fellowship", "gen-de-it-bluecard": "Germany Blue Card for IT",
    "gen-de-opportunity": "Germany Opportunity Card", "gen-jet": "JET Programme", "gen-jp-ssw": "Japan Specified Skilled Worker",
    "gen-nl-hsm": "Netherlands Highly Skilled Migrant", "gen-oyw": "One Young World", "gen-swy": "Ship for World Youth",
    "gen-uk-yps": "UK Young Professionals Scheme", "gen-unv": "UN Volunteers",
    "mba-new-adb-jsp": "ADB–Japan Scholarship", "mba-new-daad-epos": "DAAD EPOS", "mba-new-erasmus-mundus": "Erasmus Mundus Business",
    "mba-new-mext-ylp": "MEXT Young Leaders' Program", "psy-new-spot": "Erasmus Mundus SPOT", "psy-new-wopp": "Erasmus Mundus WOP-P",
}
SHORT.update({s: n for s, n, _ in PICKS + EXTRAS})
SHORT.update({s: n for s, n, _, _ in EXPERIENCE})
ISO = {s: i for s, _, i in PICKS + EXTRAS if i}

def colors_for(stem, d):
    if stem in COLORS:
        return COLORS[stem]
    c = d.get("country", "") + " " + d.get("region_label", "")
    for k, v in COUNTRY_COLORS:
        if k in c:
            return v
    if any(w in c for w in ("Europe", "Portugal", "Italy", "Belgium", "Multiple")):
        return EU
    return ["#3a35e0", "#111318"]

def read(stem):
    return json.load(open(os.path.join(ROOT, "data", stem + ".json"), encoding="utf-8"))

BASE = {}
def base(stem):
    if stem not in BASE:
        d = read(stem)
        for k, v in PATCH.get(stem, {}).items():
            if isinstance(v, dict):
                d[k].update(v)
            else:
                d[k] = v
        BASE[stem] = d
    return json.loads(json.dumps(BASE[stem]))

def make(stem, group, prefix=None, kind=None):
    d = base(stem)
    if prefix and os.path.exists(os.path.join(ROOT, "data", prefix + stem + ".json")):
        o = read(prefix + stem)
        if not o.get("programs"):
            return None
        old_links = {p.get("link") for p in d.get("programs", [])}
        old_names = [" ".join(p["institute"].split()[:2]) for p in d.get("programs", [])]
        d["card_line"] = o.get("card_line") or d["card_line"]
        d["fit"] = o.get("fit") or d.get("fit")
        d["programs"] = o.get("programs") or []
        d["sources"] = [x for x in d.get("sources", []) if x.get("url") not in old_links] + o.get("sources", [])
        d["unconfirmed"] = [u for u in d.get("unconfirmed", []) if u and not any(n and n in u for n in old_names)] + o.get("unconfirmed", [])
    elif prefix and not stem.startswith(prefix):
        return None
    d["id"] = stem
    d["short"] = SHORT.get(stem) or re.split(r" – | \(", d["name"])[0][:40]
    d["deadline_iso"] = ISO.get(stem)
    d["group"] = group
    pl = dict(PLANS.get(stem) or d.get("plan") or {})
    pl["known"] = {str(k): v for k, v in pl.get("known", {}).items()}
    if pl.get("start") in (None, "Flexible"):
        pl["start"] = ""
    d["plan"] = pl
    d["colors"] = colors_for(stem, d)
    if kind or d.get("kind"):
        d["kind"] = kind or d.get("kind")
    for pr in d.get("programs", []):
        pr["photo"] = photo_for(pr.get("institute", ""), pr.pop("photo_file", None))
    return deep_inr(d)

def ids(prefix):
    return sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(ROOT, "data", prefix + "*.json")))

def routes(track, kinds):
    studios = json.load(open(os.path.join(ROOT, "data", "route-studios.json"), encoding="utf-8"))
    return [s for s in ids("route-") if read(s).get("kind") in kinds and
            (track in (read(s).get("tracks") or []) or (studios.get(s) or {}).get(track))]

def gen(kinds):
    return [s for s in ids("gen-") if read(s).get("kind") in kinds]

GAME_PICKS = [s for s, _, _ in PICKS]
GAME_EXTRAS = [s for s, _, _ in EXTRAS if s != "extra-mext-stc"]
GAME_EXP = [s for s, _, _, _ in EXPERIENCE]
TRACKS = [
    dict(id="games", title="Game Design & Dev", prefix=None, masters=None, groups=[
        ("Focused", GAME_PICKS),
        ("Experience & training", GAME_EXP + routes("games", ["Traineeship"])),
        ("Master's on experience", [s for s in ids("mx-") if read(s).get("track") == "games"]),
        ("Work abroad", routes("games", ["Job + visa"])),
        ("Travel grants", routes("games", ["Travel grant"])),
        ("Also worth a look", GAME_EXTRAS)]),
    dict(id="animation", title="Animation", prefix="anim-", masters=None, groups=[
        ("Focused", ["extra-reanima", "stipendium-hungaricum", "chevening", "daad-design", "goi-ies", "charpak", "mext", "moe-taiwan", "italy-dsu"]),
        ("Experience & training", ["extra-mext-stc", "nodeg-germany-ausbildung"] + ids("animexp-") +
         ["nodeg-solitude-fellowship", "nodeg-tokas"] + routes("animation", ["Traineeship"])),
        ("Master's on experience", [s for s in ids("mx-") if read(s).get("track") == "animation"]),
        ("Work abroad", routes("animation", ["Job + visa"])),
        ("Travel grants", routes("animation", ["Travel grant"])),
        ("Also worth a look", ["extra-csc-china", "extra-commonwealth-masters", "inlaks"])]),
    dict(id="mba", title="MBA", prefix="mba-", masters=None, groups=[
        ("Focused", ["chevening", "mba-new-erasmus-mundus", "stipendium-hungaricum", "goi-ies", "charpak", "moe-taiwan", "mext", "italy-dsu"]),
        ("Also worth a look", ["mba-new-daad-epos", "mba-new-adb-jsp", "mba-new-mext-ylp", "extra-csc-china", "extra-commonwealth-masters"])]),
    dict(id="psychology", title="Psychology", prefix="psy-", masters=None, groups=[
        ("Focused", ["psy-new-spot", "chevening", "stipendium-hungaricum", "goi-ies", "charpak", "italy-dsu", "mext", "moe-taiwan", "inlaks"]),
        ("Also worth a look", ["psy-new-wopp", "extra-csc-china", "extra-commonwealth-masters"])]),
    dict(id="general", title="General", prefix=None, masters=None, groups=[
        ("Work abroad", gen(["Job + visa"])),
        ("Traineeships", gen(["Traineeship"])),
        ("Fellowships", gen(["Fellowship", "Residency"])),
        ("Travel grants", gen(["Travel grant"]))]),
]
KIND_FOR = {"extra-mext-stc": "Training", "nodeg-mext-kosen": "Training", "nodeg-germany-ausbildung": "Apprenticeship",
            "nodeg-solitude-fellowship": "Residency", "nodeg-tokas": "Residency", "nodeg-delfina-india": "Residency"}

STUDIOS = read("route-studios")
HOSTS = read("hosts")
# Programmes dropped from the Animation track because they aren't animation courses.
ANIM_DROP = ["Trinity College Dublin", "Politecnico di Torino", "Southern Taiwan University", "RUFA", "Chienkuo",
             "Hungarian University of Agricu"]
UNVERIFIED = {"gen-at-whv", "route-animation-sans-frontieres", "animexp-taw-pair"}
SELF_FUNDED = {"mx-nfts-games", "mx-nfts-animation", "mx-filmakademie", "mx-gobelins"}
FLAG_FOR = {"inlaks": "gb", "nodeg-delfina-india": "gb", "extra-commonwealth-masters": "gb", "gen-unv": "un",
            "gen-oyw": "jp", "gen-asefyls": "eu", "erasmus-replay": "eu", "extra-reanima": "eu", "extra-digicrea": "eu",
            "mba-new-erasmus-mundus": "eu", "psy-new-spot": "eu", "psy-new-wopp": "eu", "mba-new-adb-jsp": "jp",
            "route-animation-sans-frontieres": "eu", "route-wigi-get-in-the-game": "us", "route-xsolla-scholarship": "us",
            "gen-commonwealth-startup": "gb", "extra-brunei-bdgs": "bn", "extra-csc-china": "cn", "italy-dsu": "it"}
CODES = [("Hungary", "hu"), ("United Kingdom", "gb"), ("UK", "gb"), ("Italy", "it"), ("Germany", "de"), ("Ireland", "ie"),
         ("France", "fr"), ("Taiwan", "tw"), ("Japan", "jp"), ("China", "cn"), ("Brunei", "bn"), ("Netherlands", "nl"),
         ("Sweden", "se"), ("Finland", "fi"), ("Canada", "ca"), ("Australia", "au"), ("Austria", "at"),
         ("United States", "us"), ("Denmark", "dk"), ("Spain", "es"), ("Portugal", "pt"), ("India", "in"), ("Europe", "eu")]

def flag_for(stem, d):
    if stem in FLAG_FOR:
        return FLAG_FOR[stem]
    c = d.get("country", "") + " " + d.get("region_label", "")
    for k, v in CODES:
        if k in c:
            return v
    return "un"

def badge_for(stem, d):
    f = (d.get("funding") or "").lower()
    if stem in SELF_FUNDED:
        return "Self-funded"
    if stem in UNVERIFIED:
        return "Unverified"
    if f.startswith("paid"):
        return "Paid"
    if f.startswith("fully"):
        return "Fully Funded"
    return "Partially Funded"

def fix_programs(progs):
    out = []
    for pr in progs:
        pr = dict(pr)
        pr["photo"] = photo_for(pr.get("institute", ""), pr.pop("photo_file", None))
        out.append(deep_inr(pr))
    return out

def make_for(track, stem, title):
    pre = track["prefix"]
    tid = track["id"]
    # items native to a track (new/route/gen/animexp/mx) never take an overlay
    if any(stem.startswith(x) for x in ("mba-new-", "psy-new-", "route-", "gen-", "animexp-", "mx-")):
        d = make(stem, title, None, KIND_FOR.get(stem))
    else:
        d = make(stem, title, pre, KIND_FOR.get(stem))
    if not d:
        return None
    if stem.startswith("route-") and stem in STUDIOS:
        studios = STUDIOS[stem].get(tid) or []
        if not studios:
            return None
        d["programs"] = fix_programs(studios)
    if stem in HOSTS and HOSTS[stem].get(tid):
        d["programs"] = fix_programs(HOSTS[stem][tid])
    if tid == "animation":
        add = os.path.join(ROOT, "data", "animadd-" + stem + ".json")
        if os.path.exists(add):
            a = read("animadd-" + stem)
            d["programs"] += fix_programs(a.get("programs", []))
            d["sources"] += a.get("sources", [])
            d["unconfirmed"] += [u for u in a.get("unconfirmed", []) if u]
        d["programs"] = [p for p in d["programs"] if not any(x in p.get("institute", "") for x in ANIM_DROP)]
    d["badge"] = badge_for(stem, d)
    d["flag"] = flag_for(stem, d)
    return d

out = []
for t in TRACKS:
    groups = []
    for title, stems in t["groups"]:
        items = [x for x in (make_for(t, s, title) for s in stems) if x]
        if items:
            groups.append({"title": title, "items": items})
    masters = deep_inr(read(t["masters"])["items"]) if t["masters"] else []
    out.append({"id": t["id"], "title": t["title"], "groups": groups, "masters": masters})

with open(os.path.join(ROOT, "data.js"), "w", encoding="utf-8") as f:
    f.write("// Generated by tools/build.py from data/*.json. Researched 23 Dec 2026.\n")
    f.write("window.TRACKS = ")
    json.dump(out, f, ensure_ascii=False, indent=1)
    f.write(";\nwindow.RATES_NOTE = " + json.dumps(RATES_NOTE, ensure_ascii=False) + ";\n")
for t in out:
    print(t["id"], [(g["title"], len(g["items"])) for g in t["groups"]], "masters", len(t["masters"]))
