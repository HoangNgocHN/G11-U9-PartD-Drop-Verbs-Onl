/* ============================================================
   TEACHER — Control panel for Verb Drop Zone
   ============================================================ */

window.teacherState = {
  currentQuestion: null,
  studentOnline: false,
  gameStarted: false,
  gameWon: false,

  studentAnswered: false,
  studentCorrect: false,
  lastAnswerData: null,
  attemptsThisQ: [],

  // Totals (commit when teacher bấm Next)
  totalCorrect: 0,
  totalWrong: 0,
  totalSkipped: 0,

  annotationHistory: []
};

var teacherState = window.teacherState;

window.initTeacher = function () {
  setupTeacherSyncHandlers();
  setupTeacherButtons();
  updateTeacherUI();
};

// ============== SYNC HANDLERS ==============
function setupTeacherSyncHandlers() {
  SYNC.on(SYNC.MSG.STUDENT_HELLO, () => {
    teacherState.studentOnline = true;
    updateStudentStatus();
  });

  SYNC.on(SYNC.MSG.STUDENT_READY, (data) => {
    teacherState.currentQuestion = data;
    teacherState.studentAnswered = false;
    teacherState.studentCorrect = false;
    teacherState.lastAnswerData = null;
    teacherState.attemptsThisQ = [];
    teacherState.gameStarted = true;
    teacherState.gameWon = false;
    updateTeacherUI();
    renderAttempts();
  });

  SYNC.on(SYNC.MSG.STUDENT_ANSWERED, (data) => {
    teacherState.studentAnswered = true;
    teacherState.studentCorrect = data.isCorrect;
    teacherState.lastAnswerData = data;
    teacherState.attemptsThisQ.push({
      chosen: data.chosenText,
      isCorrect: data.isCorrect,
      attemptNumber: data.attemptNumber,
      isRevision: data.isRevision
    });
    // Don't commit stats yet — commit on Next
    updateStudentAnswerDisplay(data);
    renderAttempts();
    updateNextButton();
  });

  SYNC.on(SYNC.MSG.STUDENT_WAIT_NEXT, () => {
    updateNextButton();
  });

  SYNC.on(SYNC.MSG.STUDENT_WON, (data) => {
    teacherState.gameWon = true;
    teacherState.currentQuestion = null;
    document.getElementById('t-student-answer').innerHTML =
      '&#127881; <strong>Student finished!</strong> ' +
      data.completedCount + ' correct, ' + data.mistakes + ' mistakes';
    updateTeacherUI();
    updateNextButton();
  });

  SYNC.onPeerOnline(() => {
    teacherState.studentOnline = true;
    updateStudentStatus();
  });
  SYNC.onPeerOffline(() => {
    teacherState.studentOnline = false;
    updateStudentStatus();
  });
}

// ============== BUTTON HANDLERS ==============
function setupTeacherButtons() {
  document.getElementById('t-start-btn').addEventListener('click', onStartClicked);
  document.getElementById('t-next-btn').addEventListener('click', onNextClicked);
  document.getElementById('t-skip-btn').addEventListener('click', onSkipClicked);
  document.getElementById('t-restart-btn').addEventListener('click', onRestartClicked);
  document.getElementById('t-anno-send').addEventListener('click', onSendAnnotation);
  document.getElementById('t-anno-clear').addEventListener('click', onClearAnnotations);

  document.getElementById('t-anno-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') onSendAnnotation();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.id === 't-anno-input') return;
    if (e.key === 'Enter') {
      const nextBtn  = document.getElementById('t-next-btn');
      const startBtn = document.getElementById('t-start-btn');
      if (!nextBtn.disabled && nextBtn.offsetParent !== null) onNextClicked();
      else if (!startBtn.disabled && startBtn.offsetParent !== null) onStartClicked();
    }
    if (e.key === 's' || e.key === 'S') {
      const skipBtn = document.getElementById('t-skip-btn');
      if (!skipBtn.disabled && skipBtn.offsetParent !== null) onSkipClicked();
    }
  });
}

function onStartClicked() {
  if (!teacherState.studentOnline) {
    alert('Student is not connected yet. Wait for student to join first.');
    return;
  }
  SYNC.send(SYNC.MSG.TEACHER_START, {});
  teacherState.gameStarted = true;
  document.getElementById('t-start-btn').style.display = 'none';
  document.getElementById('t-next-btn').style.display  = 'flex';
  document.getElementById('t-skip-btn').style.display  = 'flex';
}

function onNextClicked() {
  // Commit stats based on final choice
  if (teacherState.studentAnswered) {
    if (teacherState.studentCorrect) teacherState.totalCorrect++;
    else                             teacherState.totalWrong++;
    updateStats();
  }
  SYNC.send(SYNC.MSG.TEACHER_NEXT, {});
  teacherState.studentAnswered = false;
  teacherState.studentCorrect = false;
  teacherState.lastAnswerData = null;
  teacherState.attemptsThisQ = [];
  document.getElementById('t-next-btn').disabled = true;
  document.getElementById('t-next-sub').textContent = 'Waiting for student to answer...';
  document.getElementById('t-student-answer').textContent = 'Student is reading the new question...';
  renderAttempts();
}

function onSkipClicked() {
  if (!confirm('Skip this question? No points will be counted for this verb.')) return;
  SYNC.send(SYNC.MSG.TEACHER_SKIP, {});
  teacherState.totalSkipped++;
  teacherState.studentAnswered = false;
  teacherState.studentCorrect = false;
  teacherState.lastAnswerData = null;
  teacherState.attemptsThisQ = [];
  document.getElementById('t-next-btn').disabled = true;
  document.getElementById('t-next-sub').textContent = 'Waiting for next question...';
  document.getElementById('t-student-answer').textContent = '⏭️ Skipped';
  renderAttempts();
  updateStats();
}

function onRestartClicked() {
  SYNC.send(SYNC.MSG.TEACHER_RESTART, {});
  teacherState.totalCorrect = 0;
  teacherState.totalWrong = 0;
  teacherState.totalSkipped = 0;
  teacherState.studentAnswered = false;
  teacherState.studentCorrect = false;
  teacherState.lastAnswerData = null;
  teacherState.attemptsThisQ = [];
  teacherState.gameWon = false;
  teacherState.gameStarted = false;
  teacherState.currentQuestion = null;
  updateStats();
  updateTeacherUI();
  renderAttempts();
  document.getElementById('t-restart-btn').style.display = 'none';
  document.getElementById('t-next-btn').style.display    = 'none';
  document.getElementById('t-skip-btn').style.display    = 'none';
  document.getElementById('t-start-btn').style.display   = 'flex';
}

function onSendAnnotation() {
  const input = document.getElementById('t-anno-input');
  const text = input.value.trim();
  if (!text) return;
  SYNC.send(SYNC.MSG.TEACHER_ANNOTATION, { text });
  addAnnotationToHistory(text);
  input.value = '';
  input.focus();
}

function onClearAnnotations() {
  SYNC.send(SYNC.MSG.TEACHER_CLEAR_ANNO, {});
  teacherState.annotationHistory = [];
  renderAnnotationHistory();
}

function sendQuickWord(word) {
  SYNC.send(SYNC.MSG.TEACHER_ANNOTATION, { text: word });
  addAnnotationToHistory(word);
}

function addAnnotationToHistory(text) {
  teacherState.annotationHistory.unshift({
    text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });
  renderAnnotationHistory();
}

function renderAnnotationHistory() {
  const list = document.getElementById('t-anno-history');
  list.innerHTML = '';
  if (teacherState.annotationHistory.length === 0) {
    list.innerHTML = '<li class="empty">No words sent yet</li>';
    return;
  }
  teacherState.annotationHistory.forEach(entry => {
    const li = document.createElement('li');
    li.innerHTML = '<span>' + entry.text + '</span><span class="anno-time">' + entry.time + '</span>';
    list.appendChild(li);
  });
}

// ============== UI UPDATES ==============
function updateTeacherUI() {
  const q = teacherState.currentQuestion;

  if (teacherState.gameWon) {
    document.getElementById('t-target-verb').textContent = '🏁 Finished';
    document.getElementById('t-sentence').textContent = 'Click "Play Again" to restart';
    document.getElementById('t-meaning').textContent = '';
    document.getElementById('t-progress').textContent = 'Done';
    document.getElementById('t-anno-quick-btns').innerHTML = '';
    document.getElementById('t-next-btn').style.display    = 'none';
    document.getElementById('t-skip-btn').style.display    = 'none';
    document.getElementById('t-start-btn').style.display   = 'none';
    document.getElementById('t-restart-btn').style.display = 'flex';
    return;
  }

  if (!q) {
    document.getElementById('t-target-verb').textContent = '—';
    document.getElementById('t-sentence').textContent = 'Waiting for student to connect, then click Start';
    document.getElementById('t-meaning').textContent = '';
    document.getElementById('t-progress').textContent = '—';
    document.getElementById('t-anno-quick-btns').innerHTML = '';
    return;
  }

  document.getElementById('t-target-verb').textContent = q.verb;
  const parts = (q.sentence || '').split('_____');
  document.getElementById('t-sentence').innerHTML =
    escapeHTMLTeacher(parts[0]) + '<strong style="color:#2d7a4f">' + escapeHTMLTeacher(q.verb) + '</strong>' + escapeHTMLTeacher(parts[1] || '');
  document.getElementById('t-meaning').innerHTML = '<em>' + escapeHTMLTeacher(q.meaning || '') + '</em>';
  document.getElementById('t-progress').textContent =
    q.questionIndex + ' / ' + q.totalQuestions;

  renderQuickButtons(q);
  updateNextButton();
}

function escapeHTMLTeacher(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderAttempts() {
  const list = document.getElementById('t-attempts-list');
  if (!list) return;
  list.innerHTML = '';
  if (teacherState.attemptsThisQ.length === 0) {
    list.innerHTML = '<li class="empty">No drops yet</li>';
    return;
  }
  teacherState.attemptsThisQ.forEach(a => {
    const li = document.createElement('li');
    const icon = a.isCorrect ? '✅' : '❌';
    const cls  = a.isCorrect ? 'attempt-correct' : 'attempt-wrong';
    const tag  = a.isRevision ? ' <span class="revision-tag">(changed ↻)</span>' : '';
    li.className = cls;
    li.innerHTML = `<span class="attempt-num">#${a.attemptNumber}</span> ${icon} <span class="attempt-text">"${escapeHTMLTeacher(a.chosen)}"</span>${tag}`;
    list.appendChild(li);
  });
}

function renderQuickButtons(question) {
  const container = document.getElementById('t-anno-quick-btns');
  container.innerHTML = '';
  if (!question) return;
  const words = [question.verb];
  const meaningWords = (question.meaning || '')
    .replace(/[(),.\/"']/g, '')
    .split(' ')
    .filter(w => w.length > 3);
  const allWords = [...new Set([...words, ...meaningWords])].slice(0, 10);
  allWords.forEach(word => {
    const btn = document.createElement('button');
    btn.className = 't-quick-btn';
    btn.textContent = word;
    btn.onclick = () => sendQuickWord(word);
    container.appendChild(btn);
  });
}

function updateStudentAnswerDisplay(data) {
  const el = document.getElementById('t-student-answer');
  const revisionTag = data.isRevision
    ? ' <span style="color:#ff8b3d; font-size:0.8em; font-weight:600;">(changed ↻)</span>'
    : '';
  if (data.isCorrect) {
    el.innerHTML = '&#9989; <strong>CORRECT</strong> — dropped: "' + escapeHTMLTeacher(data.chosenText) + '"' + revisionTag;
    el.style.color = '#2d7a4f';
  } else {
    el.innerHTML = '&#10060; <strong>WRONG</strong> — dropped: "' + escapeHTMLTeacher(data.chosenText) + '"' + revisionTag;
    el.style.color = '#d43a3a';
  }
}

function updateNextButton() {
  const btn = document.getElementById('t-next-btn');
  const sub = document.getElementById('t-next-sub');
  if (!btn) return;

  if (teacherState.gameWon) {
    btn.style.display = 'none';
    return;
  }
  if (!teacherState.gameStarted) {
    btn.disabled = true;
    sub.textContent = 'Click Start first';
    return;
  }

  if (teacherState.studentAnswered) {
    btn.disabled = false;
    if (teacherState.studentCorrect) {
      sub.textContent = '✅ Student dropped correctly — click to continue';
    } else {
      sub.textContent = '📚 Explain — student can change drop. Click Next to commit.';
    }
  } else {
    btn.disabled = true;
    sub.textContent = 'Waiting for student to drop a verb...';
  }
}

function updateStudentStatus() {
  const el = document.getElementById('teacher-student-status');
  if (!el) return;
  if (teacherState.studentOnline) {
    el.textContent = '🟢 Student online';
    el.className = 'status-online';
  } else {
    el.textContent = '⚪ Student offline';
    el.className = 'status-offline';
  }
}

function updateStats() {
  document.getElementById('t-stat-correct').textContent = teacherState.totalCorrect;
  document.getElementById('t-stat-wrong').textContent   = teacherState.totalWrong;
  document.getElementById('t-stat-skipped').textContent = teacherState.totalSkipped;
}
