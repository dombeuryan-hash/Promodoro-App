// ── State ────────────────────────────────────────────────────────
let worktime      = 25;
let breaktime     = 5;
let longbreaktime = 15;
let currentTime   = worktime * 60;
let totalTime     = currentTime;
let isRunning     = false;
let isWorkSession = true;
let completedSessions = 0;
let totalMinutes      = 0;
let currentStreak     = 0;
let timer = null;

const CIRCUMFERENCE  = 2 * Math.PI * 110; // r=110 → ≈ 691.15
const HISTORY_KEY    = 'pomodoroflow_history';

// ── DOM refs ─────────────────────────────────────────────────────
const timeDisplay   = document.getElementById('timerdisplay');
const sessionType   = document.getElementById('sessionType');
const startBtn      = document.getElementById('startBtn');
const resetBtn      = document.getElementById('resetBtn');
const skipBtn       = document.getElementById('skipBtn');
const progressRing  = document.getElementById('progress');
const notification  = document.getElementById('notification');
const notifText     = document.getElementById('notificationText');
const toastIcon     = document.getElementById('toastIcon');
const bgGlow        = document.getElementById('bgGlow');
const brandDot      = document.getElementById('brandDot');
const modeLabel     = document.getElementById('modeLabel');

const workTimeDisplay      = document.getElementById('workTime');
const breakTimeDisplay     = document.getElementById('breakTime');
const longBreakTimeDisplay = document.getElementById('longBreakTime');
const completedDisplay     = document.getElementById('completedSessions');
const totalTimeDisplay     = document.getElementById('totalTime');
const streakDisplay        = document.getElementById('currentStreak');

// ── History (localStorage) ────────────────────────────────────────
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch { return []; }
}

function saveSession(type, duration) {
  const history = loadHistory();
  history.unshift({ type, duration, timestamp: Date.now(), date: new Date().toDateString() });
  if (history.length > 300) history.splice(300);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

// ── Display helpers ───────────────────────────────────────────────
function fmtMinutes(m) {
  if (m === 0) return '0m';
  const h = Math.floor(m / 60);
  const min = m % 60;
  return h > 0 ? `${h}h ${min}m` : `${min}m`;
}

function updateDisplay() {
  const mins = Math.floor(currentTime / 60);
  const secs = currentTime % 60;
  timeDisplay.textContent = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;

  if (isWorkSession) {
    sessionType.textContent = 'FOCUS';
  } else {
    const isLong = completedSessions % 4 === 0;
    sessionType.textContent = isLong ? 'LONG BREAK' : 'BREAK';
  }
}

function updateProgress() {
  const fraction = 1 - currentTime / totalTime;
  progressRing.style.strokeDashoffset = CIRCUMFERENCE * (1 - fraction);
}

function updateStats() {
  completedDisplay.textContent = completedSessions;
  totalTimeDisplay.textContent = fmtMinutes(totalMinutes);
  streakDisplay.textContent    = currentStreak;
}

function updateCycleDots() {
  const dots = document.querySelectorAll('.dot');
  // How many work sessions done in this cycle (0-3)
  const done = completedSessions % 4;
  dots.forEach((dot, i) => {
    dot.classList.remove('active', 'done', 'break-active');
    if (i < done) {
      dot.classList.add('done');
    } else if (i === done) {
      if (isWorkSession) {
        dot.classList.add('active');
      } else {
        dot.classList.add('break-active');
      }
    }
  });
}

function updateTheme() {
  const breakMode = !isWorkSession;
  progressRing.classList.toggle('break-mode', breakMode);
  startBtn.classList.toggle('break-mode', breakMode);
  bgGlow.classList.toggle('break-mode', breakMode);
  brandDot.classList.toggle('break-mode', breakMode);
  modeLabel.textContent = breakMode ? 'Break Mode' : 'Focus Mode';
}

// ── Notifications ─────────────────────────────────────────────────
function showNotification(text, type = 'work') {
  notifText.textContent = text;
  toastIcon.textContent = type === 'work' ? '✓' : '☕';
  toastIcon.className   = `toast-icon${type !== 'work' ? ' break-mode' : ''}`;
  notification.classList.add('show');
  setTimeout(() => notification.classList.remove('show'), 4000);
}

// ── Timer core ────────────────────────────────────────────────────
function startTimer() {
  if (!isRunning) {
    isRunning = true;
    startBtn.textContent = 'Pause';
    startBtn.classList.add('pulsing');
    timer = setInterval(() => {
      currentTime--;
      updateDisplay();
      updateProgress();
      if (currentTime <= 0) sessionComplete();
    }, 1000);
  } else {
    pauseTimer();
  }
}

function pauseTimer() {
  if (isRunning) {
    isRunning = false;
    clearInterval(timer);
    startBtn.textContent = 'Resume';
    startBtn.classList.remove('pulsing');
  }
}

function resetTimer() {
  pauseTimer();
  startBtn.textContent = 'Start';
  currentTime = isWorkSession
    ? worktime * 60
    : (completedSessions % 4 === 0 ? longbreaktime * 60 : breaktime * 60);
  totalTime = currentTime;
  updateDisplay();
  updateProgress();
}

function skipSession() {
  pauseTimer();
  sessionComplete();
}

function sessionComplete() {
  clearInterval(timer);
  isRunning = false;
  startBtn.textContent = 'Start';
  startBtn.classList.remove('pulsing');

  if (isWorkSession) {
    completedSessions++;
    totalMinutes += worktime;
    currentStreak++;
    saveSession('work', worktime);
    showNotification('Focus session done — time for a break!', 'work');
    // Switch to break
    isWorkSession = false;
    const isLong = completedSessions % 4 === 0;
    currentTime = isLong ? longbreaktime * 60 : breaktime * 60;
  } else {
    const prevIsLong = completedSessions % 4 === 0;
    saveSession(prevIsLong ? 'longBreak' : 'break', prevIsLong ? longbreaktime : breaktime);
    currentStreak = 0;
    showNotification('Break over — back to work!', 'break');
    // Switch to work
    isWorkSession = true;
    currentTime = worktime * 60;
  }

  totalTime = currentTime;
  updateDisplay();
  updateProgress();
  updateStats();
  updateTheme();
  updateCycleDots();

  // Refresh dashboard if it's open
  if (!document.getElementById('viewDashboard').classList.contains('hidden')) {
    refreshDashboard();
  }
}

// ── Settings ──────────────────────────────────────────────────────
function adjustTime(type, delta) {
  if (isRunning) return;
  switch (type) {
    case 'work':
      worktime = Math.min(60, Math.max(1, worktime + delta));
      workTimeDisplay.textContent = worktime;
      if (isWorkSession) { currentTime = worktime * 60; totalTime = currentTime; }
      break;
    case 'break':
      breaktime = Math.min(30, Math.max(1, breaktime + delta));
      breakTimeDisplay.textContent = breaktime;
      if (!isWorkSession && completedSessions % 4 !== 0) {
        currentTime = breaktime * 60; totalTime = currentTime;
      }
      break;
    case 'longBreak':
      longbreaktime = Math.min(60, Math.max(5, longbreaktime + delta));
      longBreakTimeDisplay.textContent = longbreaktime;
      if (!isWorkSession && completedSessions % 4 === 0) {
        currentTime = longbreaktime * 60; totalTime = currentTime;
      }
      break;
  }
  updateDisplay();
  updateProgress();
}

// ── View switching ────────────────────────────────────────────────
function switchView(view) {
  document.getElementById('viewTimer').classList.toggle('hidden', view !== 'timer');
  document.getElementById('viewDashboard').classList.toggle('hidden', view !== 'dashboard');
  document.getElementById('tabTimer').classList.toggle('active', view === 'timer');
  document.getElementById('tabDash').classList.toggle('active', view === 'dashboard');
  if (view === 'dashboard') refreshDashboard();
}

// ── Dashboard ─────────────────────────────────────────────────────
function refreshDashboard() {
  const history = loadHistory();
  const today   = new Date().toDateString();

  // Today's work sessions
  const todaySessions = history.filter(s => s.date === today && s.type === 'work');
  const todayMins     = todaySessions.reduce((a, s) => a + s.duration, 0);
  document.getElementById('dashTodaySessions').textContent = todaySessions.length;
  document.getElementById('dashTodayTime').textContent     = fmtMinutes(todayMins);
  document.getElementById('dashStreak').textContent        = currentStreak;

  // Best day
  const dayMap = {};
  history.filter(s => s.type === 'work').forEach(s => {
    dayMap[s.date] = (dayMap[s.date] || 0) + s.duration;
  });
  const bestDay = Math.max(0, ...Object.values(dayMap).concat(0));
  document.getElementById('dashBestDay').textContent = fmtMinutes(bestDay);

  renderWeekChart(dayMap);
  renderSessionLog(history);
}

function renderWeekChart(dayMap) {
  const chart   = document.getElementById('weekChart');
  const days    = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const today   = new Date();
  const values  = [];
  const entries = [];

  for (let i = 6; i >= 0; i--) {
    const d   = new Date(today);
    d.setDate(d.getDate() - i);
    const key  = d.toDateString();
    const mins = dayMap[key] || 0;
    values.push(mins);
    entries.push({ d, key, mins, isToday: i === 0 });
  }

  const maxVal = Math.max(1, ...values);

  chart.innerHTML = entries.map(({ d, mins, isToday }) => {
    const pct = (mins / maxVal) * 100;
    const barClass = mins === 0 ? 'chart-bar empty' : isToday ? 'chart-bar today' : 'chart-bar';
    const valStr   = mins > 0 ? (mins >= 60 ? `${Math.floor(mins/60)}h` : `${mins}m`) : '';
    return `
      <div class="chart-day">
        <div class="chart-bar-wrap">
          <div class="${barClass}" style="height:${Math.max(3, pct)}%" title="${mins}min"></div>
        </div>
        <div class="chart-label">${days[d.getDay()]}</div>
        <div class="chart-val">${valStr}</div>
      </div>`;
  }).join('');
}

function renderSessionLog(history) {
  const log = document.getElementById('sessionLog');
  if (history.length === 0) {
    log.innerHTML = '<div class="log-empty">No sessions yet — start your first focus block!</div>';
    return;
  }
  log.innerHTML = history.slice(0, 60).map(s => {
    const date    = new Date(s.timestamp);
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = date.toDateString() === new Date().toDateString()
      ? 'Today'
      : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const label = s.type === 'work' ? 'Focus Session'
                : s.type === 'longBreak' ? 'Long Break' : 'Short Break';
    const badge = s.type === 'work' ? 'work' : 'break';
    return `
      <div class="log-item">
        <div class="log-badge ${badge}"></div>
        <div class="log-info">
          <div class="log-type">${label}</div>
          <div class="log-time">${dateStr} at ${timeStr}</div>
        </div>
        <div class="log-duration">${s.duration}min</div>
      </div>`;
  }).join('');
}

// ── Draggable timer ───────────────────────────────────────────────
function initDraggable() {
  const card   = document.getElementById('timerCard');
  const handle = document.getElementById('dragHandle');
  let isDragging = false;
  let startX, startY, startLeft, startTop;

  function getClient(e) {
    return e.touches
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
      : { x: e.clientX,            y: e.clientY            };
  }

  function onStart(e) {
    const { x, y } = getClient(e);

    // First drag: convert to fixed positioning
    if (!card.classList.contains('is-floating')) {
      const rect = card.getBoundingClientRect();
      card.style.left   = rect.left + 'px';
      card.style.top    = rect.top  + 'px';
      card.style.width  = rect.width + 'px';
      card.classList.add('is-floating');
    }

    isDragging = true;
    card.classList.add('dragging');
    startX    = x;
    startY    = y;
    startLeft = parseFloat(card.style.left) || 0;
    startTop  = parseFloat(card.style.top)  || 0;
    e.preventDefault();
  }

  function onMove(e) {
    if (!isDragging) return;
    const { x, y } = getClient(e);
    const newLeft = Math.max(0, Math.min(window.innerWidth  - card.offsetWidth,  startLeft + x - startX));
    const newTop  = Math.max(0, Math.min(window.innerHeight - card.offsetHeight, startTop  + y - startY));
    card.style.left = newLeft + 'px';
    card.style.top  = newTop  + 'px';
    e.preventDefault();
  }

  function onEnd() {
    isDragging = false;
    card.classList.remove('dragging');
  }

  handle.addEventListener('mousedown',  onStart);
  handle.addEventListener('touchstart', onStart, { passive: false });
  document.addEventListener('mousemove',  onMove);
  document.addEventListener('touchmove',  onMove, { passive: false });
  document.addEventListener('mouseup',    onEnd);
  document.addEventListener('touchend',   onEnd);
}

// ── Init ──────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Set up ring dimensions
  progressRing.style.strokeDasharray  = CIRCUMFERENCE;
  progressRing.style.strokeDashoffset = CIRCUMFERENCE;

  initDraggable();
  updateDisplay();
  updateProgress();
  updateStats();
  updateTheme();
  updateCycleDots();

  // Control buttons
  startBtn.addEventListener('click', startTimer);
  resetBtn.addEventListener('click', resetTimer);
  skipBtn.addEventListener('click',  skipSession);

  // Settings buttons
  document.getElementById('workPlus').addEventListener('click',      () => adjustTime('work', 1));
  document.getElementById('workMinus').addEventListener('click',     () => adjustTime('work', -1));
  document.getElementById('breakPlus').addEventListener('click',     () => adjustTime('break', 1));
  document.getElementById('breakMinus').addEventListener('click',    () => adjustTime('break', -1));
  document.getElementById('longBreakPlus').addEventListener('click', () => adjustTime('longBreak', 1));
  document.getElementById('longBreakMinus').addEventListener('click',() => adjustTime('longBreak', -1));
});
