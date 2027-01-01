const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
let schedule = null;
let timerSec = 3600;
let intervalId = null;

function todayKey() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function getLog(dateKey) {
  return JSON.parse(localStorage.getItem("log_" + dateKey) || "null") || {
    date: dateKey,
    checks: {},
    overflowUsed: false,
    win: "",
    leak: "",
    rule: ""
  };
}

function saveLog(dateKey, data) {
  localStorage.setItem("log_" + dateKey, JSON.stringify(data));
}

function calcScore(data, totalItems) {
  if (!totalItems) return 0;
  const done = Object.values(data.checks || {}).filter(Boolean).length;
  return Math.round((done / totalItems) * 100);
}

function renderTimer() {
  const m = String(Math.floor(timerSec / 60)).padStart(2, "0");
  const s = String(timerSec % 60).padStart(2, "0");
  document.getElementById("timerDisplay").textContent = `${m}:${s}`;
}

function renderDay() {
  const day = document.getElementById("daySelect").value;
  const cfg = schedule.week[day];
  const dKey = todayKey();
  const log = getLog(dKey);

  document.getElementById("dayInfo").textContent = `التاريخ: ${dKey} | التدواش: ${cfg.shower ? "نعم" : "لا"}`;
  document.getElementById("dayMeta").textContent =
    `المراجعة: ${cfg.study_min}د (${cfg.study_focus.join("، ")}) | السبور: ${cfg.sport} | السكيلز: ${cfg.skills}`;

  timerSec = (cfg.study_min || 30) * 60;
  renderTimer();

  const list = document.getElementById("nonNegList");
  list.innerHTML = "";
  const items = [
    ...schedule.non_negotiables_daily,
    `study_session_${cfg.study_min}min`,
    `sport_session`
  ];

  items.forEach((key) => {
    const lbl = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = Boolean(log.checks[key]);
    cb.onchange = () => {
      log.checks[key] = cb.checked;
      saveLog(dKey, log);
      document.getElementById("score").textContent = calcScore(log, items.length) + "%";
    };
    lbl.appendChild(cb);
    lbl.append(key);
    list.appendChild(lbl);
  });

  document.getElementById("score").textContent = calcScore(log, items.length) + "%";
  document.getElementById("logWin").value = log.win || "";
  document.getElementById("logLeak").value = log.leak || "";
  document.getElementById("logRule").value = log.rule || "";
  document.getElementById("overflowStatus").textContent = log.overflowUsed
    ? "استثناء 25د مستعمل اليوم (overflow_hw)."
    : "استثناء 25د متاح مرة وحدة للتمارين الطويلة.";
}

async function init() {
  const res = await fetch("./schedule.json");
  schedule = await res.json();

  const sel = document.getElementById("daySelect");
  DAYS.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    sel.appendChild(opt);
  });

  const jsDay = new Date().getDay();
  sel.value = DAYS[(jsDay + 6) % 7];
  sel.onchange = renderDay;
  renderDay();
}

document.getElementById("startTimer").onclick = () => {
  if (intervalId) return;
  intervalId = setInterval(() => {
    if (timerSec > 0) { timerSec--; renderTimer(); }
    else { clearInterval(intervalId); intervalId = null; }
  }, 1000);
};
document.getElementById("pauseTimer").onclick = () => { clearInterval(intervalId); intervalId = null; };
document.getElementById("resetTimer").onclick = () => { clearInterval(intervalId); intervalId = null; renderDay(); };

document.getElementById("overflowBtn").onclick = () => {
  const dKey = todayKey();
  const log = getLog(dKey);
  if (log.overflowUsed) return;
  timerSec += schedule.core_rules.homework_overflow_cap_min * 60;
  log.overflowUsed = true;
  saveLog(dKey, log);
  renderTimer();
  document.getElementById("overflowStatus").textContent = "استثناء 25د مستعمل اليوم (overflow_hw).";
};

document.getElementById("saveLog").onclick = () => {
  const dKey = todayKey();
  const log = getLog(dKey);
  log.win = document.getElementById("logWin").value.trim();
  log.leak = document.getElementById("logLeak").value.trim();
  log.rule = document.getElementById("logRule").value.trim();
  saveLog(dKey, log);
  alert("تم الحفظ.");
};

document.getElementById("exportWeek").onclick = () => {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith("log_")).sort().slice(-7);
  const summary = keys.map((k) => JSON.parse(localStorage.getItem(k)));
  document.getElementById("exportBox").value = JSON.stringify(summary, null, 2);
};

init();