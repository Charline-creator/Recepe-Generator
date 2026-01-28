const LS_KEY = "recetteMystere.lists.v1";

const DEFAULTS = {
  ingredients: [
    "œufs","tomates","agneau","riz","champignons","citron","ail","gingembre",
    "fromage","miel","oignons","poulet","tofu","beurre","crème","pâtes",
    "épinards","poivron","yaourt","poisson"
  ],
  constraints: [
    "sans four","sans huile","végétarien·ne","budget mini","10 minutes",
    "pour un enfant difficile","sans lactose","sans gluten","un seul ustensile"
  ],
  techniques: [
    "poêler","rôtir","mijoter","griller","cuire à la vapeur","mariner",
    "faire revenir","caraméliser","blanchir","réduire (une sauce)"
  ]
};

let state = loadLists();      // editable lists
let pool = makePool(state);   // draw pool (can be reduced if noRepeat)

const $ = (id) => document.getElementById(id);

function uniqCleanLines(text) {
  return [...new Set(
    text.split("\n")
      .map(s => s.trim())
      .filter(Boolean)
  )];
}

function loadLists() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return structuredClone(DEFAULTS);
    const obj = JSON.parse(raw);
    // basic validation
    return {
      ingredients: Array.isArray(obj.ingredients) ? obj.ingredients : structuredClone(DEFAULTS.ingredients),
      constraints: Array.isArray(obj.constraints) ? obj.constraints : structuredClone(DEFAULTS.constraints),
      techniques: Array.isArray(obj.techniques) ? obj.techniques : structuredClone(DEFAULTS.techniques),
    };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function saveLists(obj) {
  localStorage.setItem(LS_KEY, JSON.stringify(obj));
}

function makePool(lists) {
  return {
    ingredients: [...lists.ingredients],
    constraints: [...lists.constraints],
    techniques: [...lists.techniques],
  };
}

function pickN(arr, n) {
  if (n <= 0) return { picked: [], remaining: arr };
  if (arr.length < n) return { picked: null, remaining: arr };

  const a = [...arr];
  // Fisher–Yates shuffle (partial)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  const picked = a.slice(0, n);
  const remaining = a.slice(n);
  return { picked, remaining };
}

function renderOutputs(listId, items) {
  const ul = $(listId);
  ul.innerHTML = "";
  for (const it of items) {
    const li = document.createElement("li");
    li.textContent = it;
    ul.appendChild(li);
  }
}

function warn(msg) {
  $("warning").textContent = msg || "";
}

function syncEditors() {
  $("txtIngredients").value = state.ingredients.join("\n");
  $("txtConstraints").value = state.constraints.join("\n");
  $("txtTechniques").value = state.techniques.join("\n");
}

function applyEditorsToState() {
  state.ingredients = uniqCleanLines($("txtIngredients").value);
  state.constraints = uniqCleanLines($("txtConstraints").value);
  state.techniques = uniqCleanLines($("txtTechniques").value);
}

function resetPoolFromState() {
  pool = makePool(state);
}

function doDraw() {
  warn("");

  const nI = Number($("nIngredients").value) || 0;
  const nC = Number($("nConstraints").value) || 0;
  const nT = Number($("nTechniques").value) || 0;
  const noRepeat = $("noRepeat").checked;

  const src = noRepeat ? pool : makePool(state);

  const rI = pickN(src.ingredients, nI);
  const rC = pickN(src.constraints, nC);
  const rT = pickN(src.techniques, nT);

  if (rI.picked === null || rC.picked === null || rT.picked === null) {
    warn("⚠️ Pas assez d’items dans une des listes/pools. Réinitialise ou ajoute des items.");
    return;
  }

  renderOutputs("outIngredients", rI.picked);
  renderOutputs("outConstraints", rC.picked);
  renderOutputs("outTechniques", rT.picked);

  if (noRepeat) {
    pool.ingredients = rI.remaining;
    pool.constraints = rC.remaining;
    pool.techniques = rT.remaining;
  }
}

function resetAll() {
  resetPoolFromState();
  renderOutputs("outIngredients", []);
  renderOutputs("outConstraints", []);
  renderOutputs("outTechniques", []);
  warn("");
}

// ------- Timer -------
let timer = null;
let remainingSec = 0;

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function startTimer(sec) {
  stopTimer();
  remainingSec = sec;
  $("timerDisplay").textContent = formatTime(remainingSec);

  timer = setInterval(() => {
    remainingSec--;
    if (remainingSec <= 0) {
      $("timerDisplay").textContent = "00:00";
      stopTimer();
      // 小提醒：振动（若支持）
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      return;
    }
    $("timerDisplay").textContent = formatTime(remainingSec);
  }, 1000);
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

// ------- Init UI -------
function init() {
  syncEditors();
  resetPoolFromState();

  $("drawBtn").addEventListener("click", doDraw);
  $("resetBtn").addEventListener("click", resetAll);

  $("saveLists").addEventListener("click", () => {
    applyEditorsToState();
    saveLists(state);
    resetAll();
    warn("✅ Listes sauvegardées.");
  });

  $("restoreDefaults").addEventListener("click", () => {
    state = structuredClone(DEFAULTS);
    saveLists(state);
    syncEditors();
    resetAll();
    warn("✅ Listes par défaut restaurées.");
  });

  $("prep1").addEventListener("click", () => startTimer(60));
  $("talk2").addEventListener("click", () => startTimer(120));
  $("stopTimer").addEventListener("click", stopTimer);

  $("timerDisplay").textContent = "00:00";
}

init();
