"""Export information.db into chunked static JSON files for the Vite web app.

Outputs:
  web/public/data/surahs.json         -- list of all 114 surahs with ayah counts
  web/public/data/surahs/<n>.json     -- per-surah ayahs, word translations,
                                         morphology hints, and root metadata
"""

import json
import os
import re
import sqlite3
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "information.db"
OUT_DIR = ROOT_DIR / "web" / "public" / "data"
SURAHS_DIR = OUT_DIR / "surahs"

# Standard Buckwalter transliteration -> Arabic letters for Quranic Corpus roots
BUCKWALTER_TO_ARABIC = {
    "A": "أ",
    "b": "ب",
    "t": "ت",
    "v": "ث",
    "j": "ج",
    "H": "ح",
    "x": "خ",
    "d": "د",
    "*": "ذ",
    "r": "ر",
    "z": "ز",
    "s": "س",
    "$": "ش",
    "S": "ص",
    "D": "ض",
    "T": "ط",
    "Z": "ظ",
    "E": "ع",
    "g": "غ",
    "f": "ف",
    "q": "ق",
    "k": "ك",
    "l": "ل",
    "m": "م",
    "n": "ن",
    "h": "ه",
    "w": "و",
    "y": "ي",
}

TAG_LABELS = {
    "N": "Noun",
    "PN": "Proper Noun",
    "ADJ": "Adjective",
    "V": "Verb",
    "P": "Preposition",
    "PRON": "Pronoun",
    "DEM": "Demonstrative",
    "REL": "Relative Pronoun",
    "CONJ": "Conjunction",
    "NEG": "Negation",
    "INTG": "Interrogative",
    "COND": "Conditional",
    "VOC": "Vocative",
    "EMPH": "Emphatic",
    "IMPV": "Imperative",
    "DET": "Determiner",
    "ACC": "Accusative Particle",
    "CERT": "Particle of Certainty",
    "EXH": "Exhortation",
    "FUT": "Future Particle",
    "INC": "Inceptive",
    "INT": "Interpretation",
    "PRO": "Prohibition",
    "REM": "Resumption",
    "RES": "Restriction",
    "RET": "Retraction",
    "RSLT": "Result Particle",
    "SUB": "Subordinating",
    "SUP": "Supplemental",
    "SUR": "Surprise",
    "T": "Time Adverb",
    "LOC": "Location Adverb",
    "AMD": "Amendment",
    "ANS": "Answer Particle",
    "AVR": "Aversion",
    "CAUS": "Causative",
    "CIRC": "Circumstantial",
    "COM": "Comitative",
    "EQ": "Equalization",
    "EXL": "Exceptive",
    "EXP": "Explanation",
    "INL": "Initials",
    "PREV": "Preventive",
}

TRANSLATION_EDITIONS = [
    ("sahih", "Sahih International", "en.sahih"),
    ("qarai", "Ali Quli Qarai (Literal)", "en.qarai"),
    ("itani", "Talal Itani (Clear Qur'an)", "en.itani"),
]


def buckwalter_to_arabic(bw_root: str) -> str:
    return "".join(BUCKWALTER_TO_ARABIC.get(ch, ch) for ch in bw_root)


PREFIX_LABELS = {
    "Al+": "al- (the)",
    "w:CONJ+": "wa- (and)",
    "w:REM+": "wa- (and)",
    "w:CIRC+": "wa- (while)",
    "bi+": "bi- (by/with/in)",
    "l:P+": "li- (to/for)",
    "l:PRP+": "li- (so that)",
    "l:EMPH+": "la- (certainly)",
    "l:IMPV+": "li- (let)",
    "f:REM+": "fa- (so/then)",
    "f:CONJ+": "fa- (and/then)",
    "f:RSLT+": "fa- (then)",
    "f:CAUS+": "fa- (for)",
    "A:INTG+": "a- (?)",
    "ka+": "ka- (like/as)",
    "sa+": "sa- (will)",
    "ya+": "yā (O)",
}

SUFFIX_LABELS = {
    "PRON:3MS": "-hu (him/it)",
    "PRON:3FS": "-hā (her/it)",
    "PRON:3MD": "-humā (them two)",
    "PRON:3FD": "-humā (them two)",
    "PRON:3D": "-humā (them two)",
    "PRON:3MP": "-hum (them)",
    "PRON:3FP": "-hunna (them f.)",
    "PRON:2MS": "-ka (you m.s.)",
    "PRON:2FS": "-ki (you f.s.)",
    "PRON:2MD": "-kumā (you two)",
    "PRON:2D": "-kumā (you two)",
    "PRON:2MP": "-kum (you pl.)",
    "PRON:2FP": "-kunna (you f.pl.)",
    "PRON:1S": "-ī (me/my)",
    "PRON:1P": "-nā (us/our)",
    "+n:EMPH": "-n (emphatic)",
}

PGN_LABELS = {
    "1S": "1st sing.",
    "1P": "1st pl.",
    "2MS": "2nd masc. sing.",
    "2FS": "2nd fem. sing.",
    "2MD": "2nd dual",
    "2FD": "2nd dual",
    "2D": "2nd dual",
    "2MP": "2nd masc. pl.",
    "2FP": "2nd fem. pl.",
    "3MS": "3rd masc. sing.",
    "3FS": "3rd fem. sing.",
    "3MD": "3rd masc. dual",
    "3FD": "3rd fem. dual",
    "3D": "3rd dual",
    "3MP": "3rd masc. pl.",
    "3FP": "3rd fem. pl.",
    "MS": "masc. sing.",
    "FS": "fem. sing.",
    "MD": "masc. dual",
    "FD": "fem. dual",
    "MP": "masc. pl.",
    "FP": "fem. pl.",
    "M": "masc.",
    "F": "fem.",
    "S": "sing.",
    "D": "dual",
    "P": "pl.",
}


def is_verb_subject_suffix(feat: str, form: str, stem_tag: str | None, pgn: str | None) -> bool:
    """Return True when a SUFFIX|PRON:* token is a verb subject marker rather than an object/possessive pronoun."""
    if feat in ("PRON:3MS", "PRON:3FS"):
        return False
    if feat.startswith("PRON:3"):
        # Object/possessive 3rd-person pronouns always start with 'h' (-hu/-hā/-humā/-hum/-hunna)
        return not form.startswith("h")
    if feat.startswith("PRON:2"):
        # Object/possessive 2nd-person pronouns always start with 'k' (-ka/-ki/-kumā/-kum/-kunna)
        return not form.startswith("k")
    if feat == "PRON:1S":
        # -tu / -t~u is the 1st-person singular past subject suffix
        return form in ("tu", "t~u")
    if feat == "PRON:1P":
        # On a 1st-person plural verb, -nā is the subject marker (unless a second suffix follows, handled by caller)
        return stem_tag == "V" and pgn == "1st pl."
    return False


def parse_word_hint(tokens: list[tuple[str, str, str]]) -> dict:
    """Extract Buckwalter root, Arabic root, POS, verb form, tense, and full grammar hint."""
    bw_root = None
    pos = None
    stem_lem = None
    stem_tag = None
    verb_form = None
    aspect = None
    voice = None
    pcpl = None
    pgn = None
    indef = False
    prefixes: list[str] = []
    suffixes: list[str] = []

    for form, tag, features in tokens:
        parts = features.split("|")
        if bw_root is None:
            m_root = re.search(r"ROOT:([^|]+)", features)
            if m_root:
                bw_root = m_root.group(1)

        if parts[0] == "PREFIX":
            for p in parts[1:]:
                label = PREFIX_LABELS.get(p)
                if label and label not in prefixes:
                    prefixes.append(label)
        elif parts[0] == "SUFFIX":
            for p in parts[1:]:
                if is_verb_subject_suffix(p, form, stem_tag, pgn):
                    continue
                label = SUFFIX_LABELS.get(p)
                if label and label not in suffixes:
                    suffixes.append(label)
        elif "STEM" in features:
            if pos is None:
                pos = TAG_LABELS.get(tag, tag)
            if stem_tag is None:
                stem_tag = tag
            if stem_lem is None:
                m_lem = re.search(r"LEM:([^|]+)", features)
                stem_lem = m_lem.group(1) if m_lem else form
            m_form = re.search(r"\((\w+)\)", features)
            if m_form and m_form.group(1) in {
                "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"
            }:
                verb_form = f"Form {m_form.group(1)}"
            if "PERF" in parts:
                aspect = "past"
            elif "IMPF" in parts:
                aspect = "present/future"
            elif "IMPV" in parts:
                aspect = "imperative"
            if "PASS" in parts:
                voice = "passive"
            if "PCPL" in parts:
                pcpl = "participle"
            if "INDEF" in parts:
                indef = True
            if pgn is None:
                for p in parts[1:]:
                    if p in PGN_LABELS:
                        pgn = PGN_LABELS[p]
                        break

    if pos is None and tokens:
        pos = TAG_LABELS.get(tokens[0][1], tokens[0][1])
    if stem_tag is None and tokens:
        stem_tag = tokens[0][1]
    if stem_lem is None and tokens:
        stem_lem = tokens[0][0]

    # Build readable compact grammar hint for Hint 1
    grammar_bits: list[str] = []
    if pos:
        grammar_bits.append(pos)
    if verb_form:
        grammar_bits.append(verb_form)
    if pcpl:
        grammar_bits.append(f"{voice} {pcpl}" if voice else f"active {pcpl}")
    elif voice:
        grammar_bits.append(voice)
    if aspect and aspect != "imperative":
        grammar_bits.append(aspect)
    if pgn:
        grammar_bits.append(pgn)
    if indef:
        grammar_bits.append("indefinite")
    if prefixes:
        grammar_bits.append(f"prefix: {', '.join(prefixes)}")
    if suffixes:
        grammar_bits.append(f"suffix: {', '.join(suffixes)}")

    hint = {}
    if bw_root:
        hint["bw"] = bw_root
        hint["arRoot"] = buckwalter_to_arabic(bw_root)
    else:
        if stem_lem:
            hint["lem"] = stem_lem
        if stem_tag:
            hint["tag"] = stem_tag
    if pos:
        hint["pos"] = pos
    if verb_form:
        hint["form"] = verb_form
    if aspect:
        hint["tense"] = aspect
    if grammar_bits:
        hint["grammar"] = " · ".join(grammar_bits)
    return hint


def fetch_translations() -> dict[str, dict[tuple[int, int], str]]:
    """Optionally fetch full ayah-by-ayah English translations from AlQuran Cloud."""
    result: dict[str, dict[tuple[int, int], str]] = {}
    for key, label, edition in TRANSLATION_EDITIONS:
        url = f"https://api.alquran.cloud/v1/quran/{edition}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "quran-translation-practice/1.0"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            mapping: dict[tuple[int, int], str] = {}
            for surah in payload["data"]["surahs"]:
                s_num = surah["number"]
                for ayah in surah["ayahs"]:
                    mapping[(s_num, ayah["numberInSurah"])] = ayah["text"].strip()
            result[key] = mapping
            print(f"Fetched translation '{label}' ({len(mapping)} ayahs)")
        except Exception as exc:
            print(f"Skipping translation '{label}': {exc}")
    return result


def load_kfgqpc_hafs_ayahs() -> dict[tuple[int, int], str]:
    """Load official KFGQPC Hafs v18 ayah text paired with hafs.18.woff2 (UthmanicHafs1Ver18.woff2)."""
    hafs_path = ROOT_DIR / "raw_data" / "hafsData_v18.json"
    if not hafs_path.exists():
        print(f"Warning: {hafs_path} not found; falling back to information.db ayah text")
        return {}
    entries = json.loads(hafs_path.read_text(encoding="utf-8"))
    mapping = {
        (int(item["sora"]), int(item["aya_no"])): item["aya_text"].strip()
        for item in entries
    }
    print(f"Loaded KFGQPC Hafs v18 ayah text ({len(mapping)} ayahs)")
    return mapping


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SURAHS_DIR.mkdir(parents=True, exist_ok=True)

    con = sqlite3.connect(DB_PATH)
    cur = con.cursor()

    surahs = cur.execute(
        "SELECT surah_number, surah_name, ayat_count FROM surahs ORDER BY surah_number"
    ).fetchall()

    # Load all ayah texts
    ayah_texts: dict[tuple[int, int], str] = {}
    for s_num, a_num, text in cur.execute(
        "SELECT surah_number, ayat_number, ayat_text FROM quran_text"
    ).fetchall():
        ayah_texts[(s_num, a_num)] = text

    # Load all morphology tokens grouped by (surah, ayah, word)
    morphology_map: dict[tuple[int, int, int], list[tuple[str, str, str]]] = {}
    for s_num, a_num, w_num, _t_num, form, tag, features in cur.execute(
        "SELECT surah_number, ayat_number, word_number, token_number, form, tag, features "
        "FROM morphology ORDER BY surah_number, ayat_number, word_number, token_number"
    ).fetchall():
        morphology_map.setdefault((s_num, a_num, w_num), []).append((form, tag, features))

    # Load word translations grouped by (surah, ayah)
    words_map: dict[tuple[int, int], list[tuple[int, str, str]]] = {}
    for s_num, a_num, w_num, arabic, translation in cur.execute(
        "SELECT surah_number, ayat_number, word_number, arabic, translation "
        "FROM word_translations ORDER BY surah_number, ayat_number, word_number"
    ).fetchall():
        words_map.setdefault((s_num, a_num), []).append((w_num, arabic, translation))

    con.close()

    # Load official KFGQPC Hafs v18 text (exact match for hafs.18.woff2 / Quran.com)
    hafs_texts = load_kfgqpc_hafs_ayahs()
    if hafs_texts:
        ayah_texts.update(hafs_texts)

    fetched_translations = fetch_translations()
    available_editions = [
        {"id": key, "label": label}
        for key, label, _edition in TRANSLATION_EDITIONS
        if key in fetched_translations
    ]

    # Write surahs.json
    surahs_meta = [
        {"number": s_num, "name": s_name, "ayahCount": a_count}
        for s_num, s_name, a_count in surahs
    ]
    (OUT_DIR / "surahs.json").write_text(
        json.dumps(
            {
                "surahs": surahs_meta,
                "translations": available_editions,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )

    # Write per-surah files
    for s_num, s_name, a_count in surahs:
        ayahs_out = []
        for a_num in range(1, a_count + 1):
            word_entries = []
            for w_num, arabic, translation in words_map.get((s_num, a_num), []):
                tokens = morphology_map.get((s_num, a_num, w_num), [])
                hint = parse_word_hint(tokens)
                entry = {
                    "n": w_num,
                    "ar": arabic,
                    "tr": translation,
                }
                if hint:
                    entry.update(hint)
                word_entries.append(entry)

            ayah_obj = {
                "n": a_num,
                "ar": ayah_texts.get((s_num, a_num), ""),
                "w": word_entries,
            }
            if available_editions:
                ayah_obj["t"] = {
                    ed["id"]: fetched_translations[ed["id"]].get((s_num, a_num), "")
                    for ed in available_editions
                }
            ayahs_out.append(ayah_obj)

        surah_payload = {
            "number": s_num,
            "name": s_name,
            "ayahCount": a_count,
            "ayahs": ayahs_out,
        }
        (SURAHS_DIR / f"{s_num}.json").write_text(
            json.dumps(surah_payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

    print(f"Exported {len(surahs)} surahs to {OUT_DIR}")


if __name__ == "__main__":
    main()
