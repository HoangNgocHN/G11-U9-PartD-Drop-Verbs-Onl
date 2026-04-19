/**
 * DATA-ADAPTER.JS - Abstraction layer
 * ======================================
 * Ngăn cách giữa data structure và game logic.
 * Nếu sau này đổi schema data (vd `sentence` → `prompt`, hoặc thêm `hint`),
 * chỉ cần sửa file này — game.js/teacher.js không đụng.
 *
 * Cũng là layer để game xử lý trường hợp data không có key nào đó
 * (vd data từ Unit khác thiếu `meaning`).
 */

const DataAdapter = (function () {

  const BLANK_MARKER = '_____';   // marker trong sentence

  function getAll()        { return QUESTIONS; }
  function getCount()      { return QUESTIONS.length; }
  function getByIndex(i)   { return QUESTIONS[i]; }

  /**
   * Lấy mảng 4 choices (shuffled) từ 1 question.
   * Đảm bảo có 1 correct + wrongs, nhưng an toàn nếu data thiếu.
   */
  function getChoices(q) {
    const correct = q.correct || '';
    const wrongs  = Array.isArray(q.wrongs) ? q.wrongs : [];
    const pool = [correct, ...wrongs].filter(Boolean);
    return shuffle(pool);
  }

  function getCorrect(q)  { return q.correct || ''; }
  function getSentence(q) { return q.sentence || ''; }
  function getMeaning(q)  { return q.meaning || ''; }
  function getAnimKey(q)  { return q.animKey || null; }

  /**
   * Tách sentence thành { before, after } quanh BLANK_MARKER.
   * → game render: `${before}<span class="blank"></span>${after}`
   */
  function splitSentence(q) {
    const s = q.sentence || '';
    const idx = s.indexOf(BLANK_MARKER);
    if (idx < 0) return { before: s, after: '' };
    return {
      before: s.substring(0, idx),
      after:  s.substring(idx + BLANK_MARKER.length)
    };
  }

  /**
   * Check if a chip text matches the correct answer for given question.
   */
  function isCorrect(q, chipText) {
    return (q.correct || '').trim() === (chipText || '').trim();
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  return {
    BLANK_MARKER,
    getAll, getCount, getByIndex,
    getChoices, getCorrect, getSentence, getMeaning, getAnimKey,
    splitSentence, isCorrect,
    shuffle
  };
})();
