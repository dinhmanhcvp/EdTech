// Dữ liệu kệ của Thư viện học liệu (trang /library).
import {SUBJECT_HUE, SUBJECT_LABEL, type Book} from '../components/BookShelf';
import type {LibraryBookRef} from './hub';

/** Mỗi cuốn soạn sẵn (môn × lớp) thành một cuốn trên kệ; tìm được theo tên chương và tên bài. */
export function shelfBooks(books: LibraryBookRef[]): Book[] {
  return books.map((b) => {
    const lessons = b.chapters.reduce((n, c) => n + c.lessons.length, 0);
    const qs = b.chapters.reduce((n, c) => n + c.lessons.reduce((m, l) => m + l.questionCount, 0), 0);
    return {
      id: b.id,
      title: b.title,
      tag: `Học liệu · ${SUBJECT_LABEL[b.subject] ?? b.subject}`,
      meta: `${b.chapters.length} chương · ${lessons} bài · ${qs} câu`,
      hue: SUBJECT_HUE[b.subject] ?? SUBJECT_HUE.OTHER,
      group: b.subject,
      search: `${b.title} ${b.chapters.map((c) => `${c.title} ${c.lessons.map((l) => l.title).join(' ')}`).join(' ')}`.toLowerCase(),
    };
  });
}
