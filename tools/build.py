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

def photo_for(institute):
    from urllib.parse import quote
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
RATES = {"EUR": 99.225333, "GBP": 118.562551, "USD": 92.889618, "JPY": 0.574618, "HUF": 0.269805,
         "CNY": 13.848540, "TWD": 2.802899, "BND": 71.347773}
SYMBOL = {"€": "EUR", "£": "GBP", "¥": "JPY", "NT$": "TWD", "US$": "USD"}
import re
CUR = re.compile(r"(?P<cur>NT\$|US\$|€|£|¥|(?:HUF|CNY|BND|USD|JPY|EUR|GBP|TWD)\s?)(?P<a>\d[\d,]*(?:\.\d+)?)"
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

def load(stem, short, iso, group):
    d = json.load(open(os.path.join(ROOT, "data", stem + ".json"), encoding="utf-8"))
    for k, v in PATCH.get(stem, {}).items():
        if isinstance(v, dict):
            d[k].update(v)
        else:
            d[k] = v
    d["short"] = short
    d["deadline_iso"] = iso
    d["group"] = group
    pl = dict(PLANS.get(stem) or d.get("plan") or {})
    pl["known"] = {str(k): v for k, v in pl.get("known", {}).items()}
    d["plan"] = pl
    d["colors"] = COLORS[stem]
    for pr in d["programs"]:
        pr["photo"] = photo_for(pr["institute"])
    return d

items = [load(s, n, i, "pick") for s, n, i in PICKS] + [load(s, n, i, "extra") for s, n, i in EXTRAS if s != "extra-mext-stc"]
for s_, n_, i_, kind in EXPERIENCE:
    it = load(s_, n_, i_, "exp")
    it["kind"] = kind
    items.append(it)
items = [deep_inr(it) for it in items]
masters = json.load(open(os.path.join(ROOT, "data", "nodeg-masters-by-experience.json"), encoding="utf-8"))["items"]
with open(os.path.join(ROOT, "data.js"), "w", encoding="utf-8") as f:
    f.write("// Generated by tools/build.py from data/*.json. Researched 23 Dec 2026.\n")
    f.write("window.SCHOLARSHIPS = ")
    json.dump(items, f, ensure_ascii=False, indent=1)
    f.write(";\nwindow.MASTERS_BY_EXPERIENCE = ")
    json.dump(deep_inr(masters), f, ensure_ascii=False, indent=1)
    f.write(";\nwindow.RATES_NOTE = " + json.dumps(RATES_NOTE, ensure_ascii=False) + ";\n")
print(len(items), "scholarships written to data.js")
