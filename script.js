let worktime = 25;
let breaktime = 5;
let longbreaktime = 15;
let currentTime = worktime * 60;
let totalTime = currentTime;
let isRunning = false;
let isWOrkSession = true;
let sessionCount = 0;
let completedSessions = 0;
let totalMinutes = 0;
let currentStreak = 0;
let timer = null;

// IDs must match the ones in index.html
const timeDisplay = document.getElementById("timerdisplay");
const sessionType = document.getElementById("sessionType");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const progress = document.getElementById("progress");
const resetBtn = document.getElementById("resetBtn");
const skipBtn = document.getElementById("skipBtn");
const notification = document.getElementById("notification");
const notificationText = document.getElementById("notificationText");

const workTimeDisplay = document.getElementById("workTime");
const breakTimeDisplay = document.getElementById("breakTime");
const longBreakTimeDisplay = document.getElementById("longBreakTime");

const completedDisplay = document.getElementById("completedSessions");
const totalTimeDisplay = document.getElementById("totalTime");
const streakDisplay = document.getElementById("currentStreak");

function updateDisplay() {
  const minutes = Math.floor(currentTime / 60);
  const seconds = currentTime % 60;
  timeDisplay.textContent = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  sessionType.textContent = isWOrkSession
    ? "Work Session"
    : sessionCount % 4 === 0
      ? "Long Break"
      : "Break";
  progress.style.width = `${((totalTime - currentTime) / totalTime) * 100}%`;
}
function updateProgress() {
  const progressValue = 1 - currentTime / totalTime;
  const circumference = 2 * Math.PI * 120;
  const offset = circumference * (1 - progressValue);
  progress.style.strokeDashoffset = offset;
}
function updateStats() {
  completedDisplay.textContent = completedSessions;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  totalTimeDisplay.textContent = `${hours}h ${minutes}m`;
  streakDisplay.textContent = currentStreak;
}
function showNotification(text) {
  notificationText.textContent = text;
  notification.classList.add("show");
  setTimeout(() => {
    notification.classList.remove("show");
  }, 4000);
}
function startTimer() {
  if (!isRunning) {
    isRunning = true;
    startBtn.textContent = "Running...";
    startBtn.classList.add("pulsing");
    timer = setInterval(() => {
      currentTime--;
      updateDisplay();
      updateProgress();
      if (currentTime <= 0) {
        sessionComplete();
      }
    }, 1000);
  }
}
function pauseTimer() {
  if (isRunning) {
    isRunning = false;
    startBtn.textContent = "Start";
    startBtn.classList.remove("pulsing");
    clearInterval(timer);
  }
}
function resetTimer() {
  pauseTimer();
  currentTime = isWOrkSession
    ? worktime * 60
    : sessionCount % 4 === 0
      ? longbreaktime * 60
      : breaktime * 60;
  totalTime = currentTime;
  updateDisplay();
  updateProgress();
}
function skipSession() {
  pauseTimer();
  sessionComplete();
}
function sessionComplete() {
  pauseTimer();
  if (isWOrkSession) {
    completedSessions++;
    totalMinutes += worktime;
    currentStreak++;
    showNotification("Work session completed! Time for a break.");
  } else {
    currentStreak = 0;
    showNotification("Break over! Time to get back to work.");
  }
  isWOrkSession = !isWOrkSession;
  if (isWOrkSession) {
    currentTime = worktime * 60;
    progress.classList.remove("break");
    sessionType.textContent = "Work Session";
  } else {
    const isLongBreak = sessionCount % 4 === 0;
    currentTime = isLongBreak ? longbreaktime * 60 : breaktime * 60;
    progress.classList.add("break");
    sessionType.textContent = isLongBreak ? "Long Break" : "Short Break";
  }
  totalTime = currentTime;
  updateDisplay();
  updateProgress();
  updateStats();
}
function adjustTime(type, delta) {
  if (isRunning) return;

  switch (type) {
    case "work":
      worktime = Math.min(60, Math.max(1, worktime + delta));
      workTimeDisplay.textContent = worktime;
      if (isWOrkSession) {
        currentTime = worktime * 60;
        totalTime = currentTime;
      }
      break;

    case "break":
      breaktime = Math.min(30, Math.max(1, breaktime + delta));
      breakTimeDisplay.textContent = breaktime;
      if (!isWOrkSession && sessionCount % 4 !== 0) {
        currentTime = breaktime * 60;
        totalTime = currentTime;
      }
      break;

    case "longBreak":
      longbreaktime = Math.min(60, Math.max(5, longbreaktime + delta));
      longBreakTimeDisplay.textContent = longbreaktime;
      if (!isWOrkSession && sessionCount % 4 === 0) {
        currentTime = longbreaktime * 60;
        totalTime = currentTime;
      }
      break;
  }

  updateDisplay();
  updateProgress();
}
document.addEventListener("DOMContentLoaded", () => {
  updateDisplay();
  updateProgress();
  updateStats();

  startBtn.addEventListener("click", startTimer);
  pauseBtn.addEventListener("click", pauseTimer);
  resetBtn.addEventListener("click", resetTimer);
  skipBtn.addEventListener("click", skipSession);

  document.getElementById("workPlus").addEventListener("click", () => adjustTime("work", 1));
  document.getElementById("workMinus").addEventListener("click", () => adjustTime("work", -1));
  document.getElementById("breakPlus").addEventListener("click", () => adjustTime("break", 1));
  document.getElementById("breakMinus").addEventListener("click", () => adjustTime("break", -1));
  document.getElementById("longBreakPlus").addEventListener("click", () => adjustTime("longBreak", 1));
  document.getElementById("longBreakMinus").addEventListener("click", () => adjustTime("longBreak", -1));
} );
