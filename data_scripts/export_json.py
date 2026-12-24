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
    ("pickthall", "Pickthall", "en.pickthall"),
    ("yusufali", "Yusuf Ali", "en.yusufali"),
]


def buckwalter_to_arabic(bw_root: str) -> str:
    return "".join(BUCKWALTER_TO_ARABIC.get(ch, ch) for ch in bw_root)


def parse_word_hint(tokens: list[tuple[str, str, str]]) -> dict:
    """Extract Buckwalter root, Arabic root, part of speech, and verb form hints."""
    bw_root = None
    pos = None
    verb_form = None
    aspect = None

    for _form, tag, features in tokens:
        if bw_root is None:
            m_root = re.search(r"ROOT:([^|]+)", features)
            if m_root:
                bw_root = m_root.group(1)

        if "STEM" in features:
            if pos is None:
                pos = TAG_LABELS.get(tag, tag)
            m_form = re.search(r"\((\w+)\)", features)
            if m_form and m_form.group(1) in {
                "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"
            }:
                verb_form = f"Form {m_form.group(1)}"
            if "PERF" in features:
                aspect = "past"
            elif "IMPF" in features:
                aspect = "present/future"
            elif "IMPV" in features:
                aspect = "imperative"

    if pos is None and tokens:
        pos = TAG_LABELS.get(tokens[0][1], tokens[0][1])

    hint = {}
    if bw_root:
        hint["bw"] = bw_root
        hint["arRoot"] = buckwalter_to_arabic(bw_root)
    if pos:
        hint["pos"] = pos
    if verb_form:
        hint["form"] = verb_form
    if aspect:
        hint["tense"] = aspect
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


def fetch_uthmani_ayahs() -> dict[tuple[int, int], str]:
    """Fetch Uthmani script ayah text from AlQuran Cloud for accurate UthmanicHafs rendering."""
    url = "https://api.alquran.cloud/v1/quran/quran-uthmani"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "quran-translation-practice/1.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        mapping: dict[tuple[int, int], str] = {}
        for surah in payload["data"]["surahs"]:
            s_num = surah["number"]
            for ayah in surah["ayahs"]:
                mapping[(s_num, ayah["numberInSurah"])] = ayah["text"].strip()
        print(f"Fetched Uthmani ayah text ({len(mapping)} ayahs)")
        return mapping
    except Exception as exc:
        print(f"Falling back to information.db ayah text: {exc}")
        return {}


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

    # Fetch Uthmani script text (matches UthmanicHafs font / Quran.com) and English translations
    uthmani_texts = fetch_uthmani_ayahs()
    if uthmani_texts:
        ayah_texts.update(uthmani_texts)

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
