/**
 * GAME.JS - Verb Drop Zone
 * ===========================
 * Drag-drop gameplay: HS kéo verb chip vào blank trong câu.
 *
 * Flow (Teacher-Gated, giống Sentence Spotlight):
 *   1. Teacher bấm Start → HS thấy câu + 4 chips
 *   2. HS kéo chip vào blank → chip highlight gold, teacher panel update
 *   3. HS có thể kéo chip khác đổi ý → chip cũ bay về row
 *   4. HS KHÔNG thấy đúng/sai → nghe GV giải thích qua Zoom
 *   5. GV bấm Next → commit lựa chọn cuối; +1 correct/wrong theo lần cuối
 *   6. Câu sai quay queue (optional, hiện tại SKIP — sequential thôi cho đơn giản)
 *
 * Phụ thuộc: data.js, data-adapter.js, config.js, sync.js
 * Dùng Pointer Events → chạy trên cả mouse + touch.
 */

// ═══════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════
let order = [];                // thứ tự câu hỏi (index vào QUESTIONS)
let questionPos = 0;
let currentQIdx = -1;
let currentChoices = [];       // [{text, isCorrect}] đã shuffle
let pendingChoice = null;      // { text, isCorrect } — HS đã drag, chưa commit
let answered = false;
let totalAnswered = 0;
let completedCount = 0;
let mistakes = 0;
let mistakeMap = {};
let gameStarted = false;
let questionsShownCount = 0;

// Drag state
let draggedChip = null;        // DOM element đang được drag
let dragOffset = { x: 0, y: 0 };
let dragOrigin = null;          // original parent + transform
let isDragging = false;
let activePointerId = null;

// ═══════════════════════════════════════════════
//  LIFECYCLE
// ═══════════════════════════════════════════════
function resetGameState() {
  order = [];
  for (let i = 0; i < DataAdapter.getCount(); i++) order.push(i);
  if (CONFIG.game.shuffleQuestions) order = DataAdapter.shuffle(order);

  questionPos = 0;
  currentQIdx = -1;
  currentChoices = [];
  pendingChoice = null;
  answered = false;
  totalAnswered = 0;
  completedCount = 0;
  mistakes = 0;
  mistakeMap = {};
  gameStarted = false;
  questionsShownCount = 0;
}

function startGame() {
  resetGameState();
  gameStarted = true;

  document.getElementById('waiting-screen').style.display = 'none';
  document.getElementById('win-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';

  showQuestion();
}

function showWaitingScreen() {
  document.getElementById('waiting-screen').style.display = 'flex';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('win-screen').style.display = 'none';
}

// ═══════════════════════════════════════════════
//  RENDER QUESTION
// ═══════════════════════════════════════════════
function showQuestion() {
  answered = false;
  pendingChoice = null;
  questionsShownCount++;

  const qIdx = order[questionPos];
  currentQIdx = qIdx;
  const q = DataAdapter.getByIndex(qIdx);

  updateProgress();
  hideFeedbackBanner();

  // Render sentence with blank
  const { before, after } = DataAdapter.splitSentence(q);
  const sentenceEl = document.getElementById('sentence');
  sentenceEl.innerHTML = `
    <span class="sent-text">${escapeHTML(before)}</span>
    <span id="blank" class="blank empty" data-drop-zone="true"></span>
    <span class="sent-text">${escapeHTML(after)}</span>
  `;

  // Render chips
  currentChoices = DataAdapter.getChoices(q).map(text => ({
    text,
    isCorrect: DataAdapter.isCorrect(q, text)
  }));

  const chipsEl = document.getElementById('chips-row');
  chipsEl.innerHTML = '';
  currentChoices.forEach((choice, idx) => {
    const chip = document.createElement('div');
    chip.className = 'verb-chip';
    chip.dataset.text = choice.text;
    chip.dataset.correct = choice.isCorrect ? '1' : '0';
    chip.dataset.slotIdx = idx;
    chip.textContent = choice.text;
    attachDragHandlers(chip);
    chipsEl.appendChild(chip);
  });

  // Tell teacher
  SYNC.send(SYNC.MSG.STUDENT_READY, {
    verb: q.correct,
    sentence: q.sentence,
    meaning: q.meaning,
    choices: currentChoices.map(c => c.text),
    questionIndex: questionPos + 1,
    totalQuestions: DataAdapter.getCount(),
    completed: completedCount
  });
}

function updateProgress() {
  const label = document.getElementById('progress-label');
  if (label) label.textContent = `Question ${questionsShownCount}`;
  const fill = document.getElementById('progress-fill');
  if (fill) fill.style.width = `${(completedCount / DataAdapter.getCount()) * 100}%`;
}

function escapeHTML(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ═══════════════════════════════════════════════
//  DRAG-DROP (Pointer Events — mouse + touch unified)
// ═══════════════════════════════════════════════
function attachDragHandlers(chip) {
  chip.addEventListener('pointerdown', onChipPointerDown);
  // Also allow click-to-place for accessibility
  chip.addEventListener('click', onChipClick);
}

function onChipClick(e) {
  // Only act on click if we didn't drag (pointer moved < threshold)
  if (isDragging) return;
  const chip = e.currentTarget;
  placeChipInBlank(chip);
}

function onChipPointerDown(e) {
  if (e.button && e.button !== 0) return;  // left mouse / touch only
  const chip = e.currentTarget;
  if (chip.classList.contains('committed')) return;  // no drag after commit

  activePointerId = e.pointerId;
  draggedChip = chip;
  isDragging = false;

  const rect = chip.getBoundingClientRect();
  dragOffset.x = e.clientX - rect.left;
  dragOffset.y = e.clientY - rect.top;

  dragOrigin = {
    parent: chip.parentElement,
    nextSibling: chip.nextSibling,
    rect: rect
  };

  chip.setPointerCapture(e.pointerId);
  chip.addEventListener('pointermove', onChipPointerMove);
  chip.addEventListener('pointerup', onChipPointerUp);
  chip.addEventListener('pointercancel', onChipPointerUp);

  e.preventDefault();
}

function onChipPointerMove(e) {
  if (!draggedChip || e.pointerId !== activePointerId) return;

  // Start dragging after small threshold to distinguish from click
  if (!isDragging) {
    const rect = draggedChip.getBoundingClientRect();
    const dx = Math.abs(e.clientX - rect.left - dragOffset.x);
    const dy = Math.abs(e.clientY - rect.top - dragOffset.y);
    if (dx + dy < 5) return;
    isDragging = true;

    // Lift chip: fixed position, move with pointer
    draggedChip.classList.add('dragging');
    // Capture dimensions before floating
    const w = draggedChip.offsetWidth;
    const h = draggedChip.offsetHeight;
    draggedChip.style.position = 'fixed';
    draggedChip.style.width = w + 'px';
    draggedChip.style.height = h + 'px';
    draggedChip.style.zIndex = '10000';
    draggedChip.style.pointerEvents = 'none';
    document.body.appendChild(draggedChip);  // reparent to body (avoid clipping)

    // Highlight blank as drop target
    const blank = document.getElementById('blank');
    if (blank) blank.classList.add('drop-target-active');
  }

  draggedChip.style.left = (e.clientX - dragOffset.x) + 'px';
  draggedChip.style.top  = (e.clientY - dragOffset.y) + 'px';
}

function onChipPointerUp(e) {
  if (!draggedChip || e.pointerId !== activePointerId) return;

  const chip = draggedChip;
  chip.removeEventListener('pointermove', onChipPointerMove);
  chip.removeEventListener('pointerup', onChipPointerUp);
  chip.removeEventListener('pointercancel', onChipPointerUp);

  if (isDragging) {
    // Check if dropped on blank
    const blank = document.getElementById('blank');
    blank.classList.remove('drop-target-active');

    const overBlank = pointerOverElement(e.clientX, e.clientY, blank);

    // Reset chip floating styles
    chip.style.pointerEvents = '';

    if (overBlank) {
      placeChipInBlank(chip);
    } else {
      returnChipToRow(chip);
    }
  } else {
    // Not a drag — was just a tap. Cleanup floating styles if any were set.
    resetChipFloatStyles(chip);
  }

  draggedChip = null;
  dragOrigin = null;
  isDragging = false;
  activePointerId = null;
}

function pointerOverElement(x, y, el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function resetChipFloatStyles(chip) {
  chip.classList.remove('dragging');
  chip.style.position = '';
  chip.style.left = '';
  chip.style.top = '';
  chip.style.width = '';
  chip.style.height = '';
  chip.style.zIndex = '';
  chip.style.pointerEvents = '';
}

// ═══════════════════════════════════════════════
//  PLACE / RETURN
// ═══════════════════════════════════════════════
function placeChipInBlank(chip) {
  const blank = document.getElementById('blank');
  if (!blank) return;

  // If a chip is already in blank, pop it back to its original slot first
  const existing = blank.querySelector('.verb-chip');
  if (existing) {
    popChipBackToRow(existing);
  }

  // Move chip into blank
  resetChipFloatStyles(chip);
  blank.appendChild(chip);
  blank.classList.remove('empty');
  blank.classList.add('filled');
  chip.classList.add('placed');

  // Update state
  const text = chip.dataset.text;
  const isCorrect = chip.dataset.correct === '1';

  const isFirstAnswer = !answered;
  if (isFirstAnswer) {
    answered = true;
    totalAnswered++;
  }

  pendingChoice = { text, isCorrect };

  // Send to teacher
  const q = DataAdapter.getByIndex(currentQIdx);
  SYNC.send(SYNC.MSG.STUDENT_ANSWERED, {
    isCorrect: isCorrect,
    chosenText: text,
    verb: q.correct,
    attemptNumber: totalAnswered,
    isRevision: !isFirstAnswer
  });

  if (isFirstAnswer) {
    showNeutralBanner();
    SYNC.send(SYNC.MSG.STUDENT_WAIT_NEXT, { isCorrect });
  }
}

function popChipBackToRow(chip) {
  // Find the original slot by slotIdx
  const chipsRow = document.getElementById('chips-row');
  resetChipFloatStyles(chip);
  chip.classList.remove('placed');
  // Reinsert in correct position (by slotIdx)
  const idx = parseInt(chip.dataset.slotIdx, 10);
  const siblings = Array.from(chipsRow.children)
    .filter(c => c !== chip)
    .map(c => ({ el: c, idx: parseInt(c.dataset.slotIdx, 10) }));
  let inserted = false;
  for (const s of siblings) {
    if (s.idx > idx) {
      chipsRow.insertBefore(chip, s.el);
      inserted = true;
      break;
    }
  }
  if (!inserted) chipsRow.appendChild(chip);

  const blank = document.getElementById('blank');
  blank.classList.remove('filled');
  blank.classList.add('empty');
}

function returnChipToRow(chip) {
  // Chip wasn't dropped on blank → animate back to row
  popChipBackToRow(chip);
}

// ═══════════════════════════════════════════════
//  BANNER
// ═══════════════════════════════════════════════
function showNeutralBanner() {
  const banner = document.getElementById('feedback-banner');
  if (!banner) return;
  banner.className = 'feedback-banner fb-neutral';
  banner.innerHTML = '&#128483; <strong>Listen to your teacher</strong> <span>— you can drag a different verb if you change your mind</span>';
  banner.classList.remove('hidden');
}

function hideFeedbackBanner() {
  const banner = document.getElementById('feedback-banner');
  if (banner) banner.classList.add('hidden');
}

// ═══════════════════════════════════════════════
//  COMMIT + NAVIGATION (triggered by TEACHER_NEXT / TEACHER_SKIP)
// ═══════════════════════════════════════════════
function commitPendingChoice() {
  if (!pendingChoice) return;
  const q = DataAdapter.getByIndex(currentQIdx);

  if (pendingChoice.isCorrect) {
    completedCount++;
  } else {
    mistakes++;
    mistakeMap[q.correct] = (mistakeMap[q.correct] || 0) + 1;
  }
  pendingChoice = null;
}

function nextStep() {
  commitPendingChoice();
  questionPos++;
  if (questionPos >= DataAdapter.getCount()) {
    winGame();
  } else {
    showQuestion();
  }
}

function skipQuestion() {
  // Don't count as attempted
  pendingChoice = null;
  questionPos++;
  if (questionPos >= DataAdapter.getCount()) {
    winGame();
  } else {
    showQuestion();
  }
}

function winGame() {
  document.getElementById('game-screen').style.display = 'none';
  const winScreen = document.getElementById('win-screen');
  winScreen.style.display = 'flex';

  document.getElementById('total-completed').textContent = completedCount;
  document.getElementById('total-mistakes').textContent = mistakes;
  document.getElementById('total-questions').textContent = DataAdapter.getCount();

  SYNC.send(SYNC.MSG.STUDENT_WON, {
    completedCount, mistakes, totalAnswered,
    mistakeMap
  });
}
