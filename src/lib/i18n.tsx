"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGS, type Lang } from "./books";

const dict = {
  ru: {
    appName: "Эхо Слова",
    tagline: "Цифровой дневник духовного пути",
    navSanctuary: "Святилище",
    navPath: "Путь души",
    navLibrary: "Библиотека",
    theme: "Тема",
    language: "Язык",
    book: "Книга",
    chapter: "Глава",
    translation: "Перевод",
    trRu: "Синодальный",
    trEn: "KJV",
    trDe: "Лютер 1912",
    parallel: "Под стихом",
    parallelNone: "Без параллели",
    approxHint: "Нумерация стихов в переводах может не совпадать",
    previous: "Назад",
    next: "Далее",
    oldTestament: "Ветхий Завет",
    newTestament: "Новый Завет",
    selectVerse: "Выберите стих, чтобы записать своё откровение",
    revelation: "Откровение",
    newNote: "Новая запись",
    placeholder: "Что открылось вам в этих словах?",
    save: "Запечатлеть",
    saved: "Ваше откровение запечатлено",
    cancel: "Отмена",
    edit: "Изменить",
    delete: "Удалить",
    deleteConfirm: "Удалить эту запись?",
    close: "Закрыть",
    kind_thought: "Мысль",
    kind_prayer: "Молитва",
    kind_question: "Вопрос к Богу",
    kind_gratitude: "Благодарность",
    notesOnVerse: "Записи к этому стиху",
    loading: "Загрузка…",
    loadError: "Не удалось загрузить текст",
    pathTitle: "Путь души",
    pathSubtitle: "Ваши записи, превращённые в образ",
    vizConstellation: "Созвездие мыслей",
    vizRiver: "Река жизни",
    vizTree: "Дерево роста",
    demo: "Показать пример",
    demoOn: "Это пример. Ваши записи не затронуты.",
    emptyPath: "Здесь появится ваш путь, как только вы оставите первую запись.",
    goRead: "Перейти к чтению",
    notesCount: "записей",
    days: "дней",
    rangeAll: "Всё время",
    rangeYear: "Год",
    rangeMonth: "Месяц",
    rangeWeek: "Неделя",
    zoomHint: "Колесо мыши — масштаб, перетаскивание — сдвиг",
    streamHint: "Высота волны — глубина размышлений за день",
    treeHint: "Каждая запись — лист на вашем дереве",
    libraryTitle: "Библиотека",
    search: "Поиск по записям…",
    allKinds: "Все типы",
    allBooks: "Все книги",
    sortNewest: "Сначала новые",
    sortOldest: "Сначала старые",
    sortBible: "По порядку Библии",
    noResults: "Ничего не найдено",
    openInReader: "Открыть в тексте",
    export: "Экспорт",
    import: "Импорт",
    importDone: "Добавлено записей",
    importError: "Не удалось прочитать файл",
    storageNote: "Записи хранятся только в вашем браузере. Делайте резервные копии.",
    footer: "Синодальный · KJV · Лютер 1912 · данные остаются у вас",
  },
  en: {
    appName: "Logos Reflect",
    tagline: "A digital journal of the spiritual path",
    navSanctuary: "Sanctuary",
    navPath: "Soul's Path",
    navLibrary: "Library",
    theme: "Theme",
    language: "Language",
    book: "Book",
    chapter: "Chapter",
    translation: "Translation",
    trRu: "Synodal",
    trEn: "KJV",
    trDe: "Luther 1912",
    parallel: "Under the verse",
    parallelNone: "No parallel",
    approxHint: "Verse numbering may differ between translations",
    previous: "Previous",
    next: "Next",
    oldTestament: "Old Testament",
    newTestament: "New Testament",
    selectVerse: "Select a verse to record your revelation",
    revelation: "Revelation",
    newNote: "New entry",
    placeholder: "What was revealed to you in these words?",
    save: "Seal it",
    saved: "Your revelation has been sealed",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    deleteConfirm: "Delete this entry?",
    close: "Close",
    kind_thought: "Thought",
    kind_prayer: "Prayer",
    kind_question: "Question to God",
    kind_gratitude: "Gratitude",
    notesOnVerse: "Entries on this verse",
    loading: "Loading…",
    loadError: "Could not load the text",
    pathTitle: "Soul's Path",
    pathSubtitle: "Your entries, turned into an image",
    vizConstellation: "Constellation",
    vizRiver: "River of life",
    vizTree: "Tree of growth",
    demo: "Show example",
    demoOn: "This is an example. Your entries are untouched.",
    emptyPath: "Your path will appear here once you write your first entry.",
    goRead: "Go to reading",
    notesCount: "entries",
    days: "days",
    rangeAll: "All time",
    rangeYear: "Year",
    rangeMonth: "Month",
    rangeWeek: "Week",
    zoomHint: "Mouse wheel to zoom, drag to pan",
    streamHint: "Wave height shows how deeply you reflected that day",
    treeHint: "Every entry is a leaf on your tree",
    libraryTitle: "Library",
    search: "Search entries…",
    allKinds: "All kinds",
    allBooks: "All books",
    sortNewest: "Newest first",
    sortOldest: "Oldest first",
    sortBible: "Bible order",
    noResults: "Nothing found",
    openInReader: "Open in text",
    export: "Export",
    import: "Import",
    importDone: "Entries added",
    importError: "Could not read the file",
    storageNote: "Entries are stored only in your browser. Make backups.",
    footer: "Synodal · KJV · Luther 1912 · your data stays with you",
  },
  de: {
    appName: "Echo des Wortes",
    tagline: "Ein digitales Tagebuch des geistlichen Weges",
    navSanctuary: "Heiligtum",
    navPath: "Weg der Seele",
    navLibrary: "Bibliothek",
    theme: "Design",
    language: "Sprache",
    book: "Buch",
    chapter: "Kapitel",
    translation: "Übersetzung",
    trRu: "Synodal",
    trEn: "KJV",
    trDe: "Luther 1912",
    parallel: "Unter dem Vers",
    parallelNone: "Keine Parallele",
    approxHint: "Die Verszählung kann zwischen den Übersetzungen abweichen",
    previous: "Zurück",
    next: "Weiter",
    oldTestament: "Altes Testament",
    newTestament: "Neues Testament",
    selectVerse: "Wähle einen Vers, um deine Offenbarung festzuhalten",
    revelation: "Offenbarung",
    newNote: "Neuer Eintrag",
    placeholder: "Was hat sich dir in diesen Worten gezeigt?",
    save: "Festhalten",
    saved: "Deine Offenbarung wurde festgehalten",
    cancel: "Abbrechen",
    edit: "Bearbeiten",
    delete: "Löschen",
    deleteConfirm: "Diesen Eintrag löschen?",
    close: "Schließen",
    kind_thought: "Gedanke",
    kind_prayer: "Gebet",
    kind_question: "Frage an Gott",
    kind_gratitude: "Dankbarkeit",
    notesOnVerse: "Einträge zu diesem Vers",
    loading: "Lädt…",
    loadError: "Der Text konnte nicht geladen werden",
    pathTitle: "Weg der Seele",
    pathSubtitle: "Deine Einträge, verwandelt in ein Bild",
    vizConstellation: "Sternbild",
    vizRiver: "Strom des Lebens",
    vizTree: "Baum des Wachstums",
    demo: "Beispiel zeigen",
    demoOn: "Das ist ein Beispiel. Deine Einträge bleiben unberührt.",
    emptyPath: "Dein Weg erscheint hier, sobald du den ersten Eintrag schreibst.",
    goRead: "Zum Lesen",
    notesCount: "Einträge",
    days: "Tage",
    rangeAll: "Gesamt",
    rangeYear: "Jahr",
    rangeMonth: "Monat",
    rangeWeek: "Woche",
    zoomHint: "Mausrad zum Zoomen, Ziehen zum Verschieben",
    streamHint: "Die Wellenhöhe zeigt, wie tief du an diesem Tag nachgedacht hast",
    treeHint: "Jeder Eintrag ist ein Blatt an deinem Baum",
    libraryTitle: "Bibliothek",
    search: "Einträge durchsuchen…",
    allKinds: "Alle Arten",
    allBooks: "Alle Bücher",
    sortNewest: "Neueste zuerst",
    sortOldest: "Älteste zuerst",
    sortBible: "Reihenfolge der Bibel",
    noResults: "Nichts gefunden",
    openInReader: "Im Text öffnen",
    export: "Export",
    import: "Import",
    importDone: "Einträge hinzugefügt",
    importError: "Die Datei konnte nicht gelesen werden",
    storageNote: "Einträge werden nur in deinem Browser gespeichert. Mach Sicherungen.",
    footer: "Synodal · KJV · Luther 1912 · deine Daten bleiben bei dir",
  },
} as const;

export type TKey = keyof (typeof dict)["ru"];

interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey) => string;
}

const Ctx = createContext<I18n | null>(null);
const STORAGE_KEY = "lr-lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ru");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGS.includes(saved as Lang)) setLangState(saved as Lang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `${dict[lang].appName} — ${dict[lang].tagline}`;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<I18n>(() => ({ lang, setLang, t: (key) => dict[lang][key] }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n outside provider");
  return ctx;
}

const LOCALES: Record<Lang, string> = { ru: "ru-RU", en: "en-US", de: "de-DE" };

export function useLocale() {
  return LOCALES[useI18n().lang];
}
