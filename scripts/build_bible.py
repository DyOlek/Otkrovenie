#!/usr/bin/env python3
"""Builds public/bible/{ru,en}/<BOOK>.json and src/lib/books.generated.ts.

Sources (public domain):
  ru: Russian Synodal Translation, USFM files from https://github.com/khayk/bibles (ru-synod)
  en: King James Version, JSON from https://github.com/thiagobodruk/bible (en_kjv)
  de: Luther Bible 1912, USFM from https://ebible.org/details.php?id=deu1912

Every source is optional: translations that are not passed keep their existing
public/bible/<lang>/ files, and books.generated.ts is rebuilt from what is on disk.

Usage: python3 scripts/build_bible.py [--ru DIR] [--en en_kjv.json] [--de DIR]
"""
import argparse
import json
import re
import sys
from pathlib import Path

BOOKS = [
    ("GEN", "Бытие", "Genesis"), ("EXO", "Исход", "Exodus"), ("LEV", "Левит", "Leviticus"),
    ("NUM", "Числа", "Numbers"), ("DEU", "Второзаконие", "Deuteronomy"), ("JOS", "Иисус Навин", "Joshua"),
    ("JDG", "Судьи", "Judges"), ("RUT", "Руфь", "Ruth"), ("1SA", "1 Царств", "1 Samuel"),
    ("2SA", "2 Царств", "2 Samuel"), ("1KI", "3 Царств", "1 Kings"), ("2KI", "4 Царств", "2 Kings"),
    ("1CH", "1 Паралипоменон", "1 Chronicles"), ("2CH", "2 Паралипоменон", "2 Chronicles"),
    ("EZR", "Ездра", "Ezra"), ("NEH", "Неемия", "Nehemiah"), ("EST", "Есфирь", "Esther"),
    ("JOB", "Иов", "Job"), ("PSA", "Псалтирь", "Psalms"), ("PRO", "Притчи", "Proverbs"),
    ("ECC", "Екклесиаст", "Ecclesiastes"), ("SNG", "Песнь Песней", "Song of Solomon"),
    ("ISA", "Исаия", "Isaiah"), ("JER", "Иеремия", "Jeremiah"), ("LAM", "Плач Иеремии", "Lamentations"),
    ("EZK", "Иезекииль", "Ezekiel"), ("DAN", "Даниил", "Daniel"), ("HOS", "Осия", "Hosea"),
    ("JOL", "Иоиль", "Joel"), ("AMO", "Амос", "Amos"), ("OBA", "Авдий", "Obadiah"),
    ("JON", "Иона", "Jonah"), ("MIC", "Михей", "Micah"), ("NAM", "Наум", "Nahum"),
    ("HAB", "Аввакум", "Habakkuk"), ("ZEP", "Софония", "Zephaniah"), ("HAG", "Аггей", "Haggai"),
    ("ZEC", "Захария", "Zechariah"), ("MAL", "Малахия", "Malachi"),
    ("MAT", "От Матфея", "Matthew"), ("MRK", "От Марка", "Mark"), ("LUK", "От Луки", "Luke"),
    ("JHN", "От Иоанна", "John"), ("ACT", "Деяния", "Acts"), ("ROM", "Римлянам", "Romans"),
    ("1CO", "1 Коринфянам", "1 Corinthians"), ("2CO", "2 Коринфянам", "2 Corinthians"),
    ("GAL", "Галатам", "Galatians"), ("EPH", "Ефесянам", "Ephesians"), ("PHP", "Филиппийцам", "Philippians"),
    ("COL", "Колоссянам", "Colossians"), ("1TH", "1 Фессалоникийцам", "1 Thessalonians"),
    ("2TH", "2 Фессалоникийцам", "2 Thessalonians"), ("1TI", "1 Тимофею", "1 Timothy"),
    ("2TI", "2 Тимофею", "2 Timothy"), ("TIT", "Титу", "Titus"), ("PHM", "Филимону", "Philemon"),
    ("HEB", "Евреям", "Hebrews"), ("JAS", "Иакова", "James"), ("1PE", "1 Петра", "1 Peter"),
    ("2PE", "2 Петра", "2 Peter"), ("1JN", "1 Иоанна", "1 John"), ("2JN", "2 Иоанна", "2 John"),
    ("3JN", "3 Иоанна", "3 John"), ("JUD", "Иуды", "Jude"), ("REV", "Откровение", "Revelation"),
]

DE_NAMES = [
    "1. Mose", "2. Mose", "3. Mose", "4. Mose", "5. Mose", "Josua", "Richter", "Rut", "1. Samuel",
    "2. Samuel", "1. Könige", "2. Könige", "1. Chronik", "2. Chronik", "Esra", "Nehemia", "Ester",
    "Hiob", "Psalmen", "Sprüche", "Prediger", "Hohelied", "Jesaja", "Jeremia", "Klagelieder",
    "Hesekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadja", "Jona", "Micha", "Nahum", "Habakuk",
    "Zefanja", "Haggai", "Sacharja", "Maleachi", "Matthäus", "Markus", "Lukas", "Johannes",
    "Apostelgeschichte", "Römer", "1. Korinther", "2. Korinther", "Galater", "Epheser", "Philipper",
    "Kolosser", "1. Thessalonicher", "2. Thessalonicher", "1. Timotheus", "2. Timotheus", "Titus",
    "Philemon", "Hebräer", "Jakobus", "1. Petrus", "2. Petrus", "1. Johannes", "2. Johannes",
    "3. Johannes", "Judas", "Offenbarung",
]
assert len(DE_NAMES) == len(BOOKS)

# Word-level markup such as \w Wort|strong="G3056"\w* keeps only the word.
WORD = re.compile(r"\\w\s+([^|\\]*)\|[^\\]*\\w\*")
MARKER = re.compile(r"\\[a-z0-9]+\*?")


def parse_usfm(path: Path) -> list[list[str]]:
    chapters: list[list[str]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line.startswith("\\c "):
            chapters.append([])
        elif line.startswith("\\v "):
            m = re.match(r"\\v\s+(\d+)(?:-\d+)?\s*(.*)", line)
            num, text = int(m.group(1)), re.sub(r"\s+", " ", MARKER.sub("", WORD.sub(r"\1", m.group(2)))).strip()
            verses = chapters[-1]
            while len(verses) < num - 1:
                verses.append("")
            verses.append(text)
        elif chapters and chapters[-1] and line and not line.startswith("\\"):
            chapters[-1][-1] += " " + line
    return chapters


def write_book(root: Path, lang: str, code: str, chapters: list[list[str]]) -> None:
    out = root / "public" / "bible" / lang / f"{code}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(chapters, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ru", type=Path, help="directory with Synodal USFM files")
    ap.add_argument("--en", type=Path, help="en_kjv.json")
    ap.add_argument("--de", type=Path, help="directory with Luther 1912 USFM files")
    args = ap.parse_args()
    root = Path(__file__).resolve().parent.parent

    kjv = json.loads(args.en.read_text(encoding="utf-8-sig")) if args.en else None
    for i, (code, _, _) in enumerate(BOOKS):
        if args.ru:
            write_book(root, "ru", code, parse_usfm(next(args.ru.glob(f"*{code}ru-synod.usfm"))))
        if kjv:
            write_book(root, "en", code, kjv[i]["chapters"])
        if args.de:
            chapters = parse_usfm(next(args.de.glob(f"*{code}deu1912.usfm")))
            write_book(root, "de", code, chapters)
            empty = sum(1 for c in chapters for v in c if not v)
            print(f"{code}: de {len(chapters)} ch, empty verses {empty}")

    meta = []
    for i, (code, ru, en) in enumerate(BOOKS):
        counts = {
            lang: len(json.loads((root / "public" / "bible" / lang / f"{code}.json").read_text(encoding="utf-8")))
            for lang in ("ru", "en", "de")
        }
        meta.append({"id": code, "ru": ru, "en": en, "de": DE_NAMES[i], "chapters": counts})

    ts = "// Generated by scripts/build_bible.py — do not edit by hand.\n"
    ts += "export const BOOKS_DATA = " + json.dumps(meta, ensure_ascii=False, indent=2) + " as const;\n"
    (root / "src" / "lib").mkdir(parents=True, exist_ok=True)
    (root / "src" / "lib" / "books.generated.ts").write_text(ts, encoding="utf-8")


if __name__ == "__main__":
    main()
