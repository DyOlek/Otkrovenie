"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lang } from "./books";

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
    trEn: "KJV (English)",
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
    footer: "Синодальный перевод · KJV · данные остаются у вас",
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
    trRu: "Synodal (Russian)",
    trEn: "KJV",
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
    footer: "Synodal · KJV · your data stays with you",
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
    if (saved === "ru" || saved === "en") setLangState(saved);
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

export function useLocale() {
  return useI18n().lang === "ru" ? "ru-RU" : "en-US";
}
