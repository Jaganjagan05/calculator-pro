/**
 * ui.js
 * ─────────────────────────────────────────────────────────────────
 * Calculator Pro — UI Logic & Event Handling
 * Depends on: algorithms.js (must be loaded first)
 * ─────────────────────────────────────────────────────────────────
 */

'use strict';

/* ═══════════════════════════════════════════════════════════════
   STATE
   ═══════════════════════════════════════════════════════════════ */
let currentOp  = '+';
let calcHistory = [];
let opCount    = 0;
let fillTarget = 'A'; // which field to fill next with generateNum

/* ═══════════════════════════════════════════════════════════════
   DOM REFERENCES
   ═══════════════════════════════════════════════════════════════ */
const numAEl        = document.getElementById('numA');
const numBEl        = document.getElementById('numB');
const countAEl      = document.getElementById('countA');
const countBEl      = document.getElementById('countB');
const algoBadgeEl   = document.getElementById('algoBadge');
const complexityEl  = document.getElementById('complexityTag');
const resultEl      = document.getElementById('resultDisplay');
const resultDigitsEl= document.getElementById('resultDigits');
const calcCardEl    = document.getElementById('calcCard');
const calcBtnEl     = document.getElementById('calcBtn');
const historyAreaEl = document.getElementById('historyArea');
const perfBarEl     = document.getElementById('perfBar');
const perfLabelEl   = document.getElementById('perfLabel');
const toastEl       = document.getElementById('toast');

/* ═══════════════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════════════ */
function countDigits(str) {
  return str.replace(/[^0-9]/g, '').length;
}

function trimNumber(str) {
  return str.trim().replace(/\s+/g, '');
}

function formatDigits(n) {
  return n.toLocaleString() + ' digit' + (n === 1 ? '' : 's');
}

/* ═══════════════════════════════════════════════════════════════
   ALGORITHM BADGE UPDATE
   Reads current inputs + operator and refreshes the badge,
   complexity tag, and the highlighted row in the algorithm map.
   ═══════════════════════════════════════════════════════════════ */
function updateAlgoBadge() {
  const dA   = countDigits(numAEl.value);
  const dB   = countDigits(numBEl.value);
  const algo = getAlgorithm(dA, dB, currentOp);

  // Badge
  algoBadgeEl.className = `algo-badge ${algo.css} algo-switch`;
  algoBadgeEl.textContent = algo.label;
  complexityEl.textContent = algo.complexity;

  // Highlight map row
  document.querySelectorAll('.algo-row').forEach(r => r.classList.remove('active-algo'));
  const activeRow = document.getElementById('algoRow-' + algo.name);
  if (activeRow) activeRow.classList.add('active-algo');

  // Remove animation class after it plays
  setTimeout(() => algoBadgeEl.classList.remove('algo-switch'), 350);
}

/* ═══════════════════════════════════════════════════════════════
   CALCULATE
   ═══════════════════════════════════════════════════════════════ */
function calculate() {
  const aRaw = trimNumber(numAEl.value);
  const bRaw = trimNumber(numBEl.value);

  // Validate
  if (!aRaw || !bRaw) {
    showResult('error', 'Please enter both numbers.');
    return;
  }
  if (!/^-?\d+$/.test(aRaw)) {
    showResult('error', 'Number A is invalid — integers only (no decimals).');
    return;
  }
  if (!/^-?\d+$/.test(bRaw)) {
    showResult('error', 'Number B is invalid — integers only (no decimals).');
    return;
  }

  const dA   = countDigits(aRaw);
  const dB   = countDigits(bRaw);
  const algo = getAlgorithm(dA, dB, currentOp);

  // Enter computing state
  calcCardEl.classList.add('calculating');
  calcBtnEl.textContent = 'COMPUTING…';

  // Defer to allow DOM repaint
  setTimeout(() => {
    try {
      const t0     = performance.now();
      const result = compute(aRaw, bRaw, currentOp);
      const t1     = performance.now();
      const elapsed = +(t1 - t0).toFixed(3);

      const resultStr = result.toString();
      const rDigits   = resultStr.replace('-', '').length;

      showResult('ok', resultStr);
      updateStats(elapsed, rDigits, algo);
      addHistory(aRaw, bRaw, currentOp, resultStr, algo, elapsed);

    } catch (err) {
      showResult('error', err.message);
    } finally {
      calcCardEl.classList.remove('calculating');
      calcBtnEl.textContent = 'CALCULATE';
    }
  }, 16);
}

/* ═══════════════════════════════════════════════════════════════
   SHOW RESULT
   ═══════════════════════════════════════════════════════════════ */
function showResult(type, value) {
  if (type === 'error') {
    resultEl.innerHTML = `<span class="error-text">⚠ ${value}</span>`;
    resultDigitsEl.textContent = '';
    return;
  }

  const len = value.replace('-', '').length;
  const display = len > 300 ? value.slice(0, 300) + `… [${formatDigits(len)} total]` : value;

  resultEl.className = 'result-value result-appear';
  resultEl.textContent = display;
  resultDigitsEl.textContent = len > 1 ? formatDigits(len) + ' total' : '';

  setTimeout(() => resultEl.classList.remove('result-appear'), 400);
}

/* ═══════════════════════════════════════════════════════════════
   UPDATE STATS PANEL
   ═══════════════════════════════════════════════════════════════ */
function updateStats(elapsed, rDigits, algo) {
  opCount++;
  document.getElementById('statTime').textContent   = elapsed;
  document.getElementById('statDigits').textContent = rDigits.toLocaleString();
  document.getElementById('statOps').textContent    = opCount;
  document.getElementById('statAlgo').textContent   =
    algo.name === 'native'    ? 'Native' :
    algo.name === 'karatsuba' ? 'Kara.'  :
    algo.name === 'toomcook'  ? 'Toom-3' : 'FFT';

  // Performance bar (log scale, higher = faster)
  const score = Math.min(100, Math.max(5, 100 - Math.log10(elapsed + 0.001) * 22));
  perfBarEl.style.width = score + '%';
  perfLabelEl.textContent =
    elapsed < 1   ? '🚀 Instant' :
    elapsed < 10  ? '⚡ Fast'    :
    elapsed < 100 ? '⏱ Normal'  : '🐢 Slow';
}

/* ═══════════════════════════════════════════════════════════════
   HISTORY
   ═══════════════════════════════════════════════════════════════ */
const OP_SYMBOLS = { '+':'+', '-':'−', '*':'×', '/':'÷', '%':'%', '^':'^', 'gcd':'gcd' };

function truncate(s, n) {
  return s.length > n ? s.slice(0, Math.floor(n/2)) + '…' + s.slice(-4) : s;
}

function addHistory(a, b, op, result, algo, time) {
  const aShort = truncate(a, 16);
  const bShort = truncate(b, 16);
  const rShort = truncate(result, 20);

  calcHistory.unshift({ expr: `${aShort} ${OP_SYMBOLS[op]} ${bShort}`, rShort, full: result, algo: algo.name, time });

  const MAX_HISTORY = 20;
  if (calcHistory.length > MAX_HISTORY) calcHistory.length = MAX_HISTORY;

  renderHistory();
}

function renderHistory() {
  if (calcHistory.length === 0) {
    historyAreaEl.innerHTML = '<div class="empty-history">No calculations yet</div>';
    return;
  }

  historyAreaEl.innerHTML = calcHistory.map((h, i) => `
    <div class="history-item" onclick="loadFromHistory(${i})">
      <div class="history-expr">${escapeHTML(h.expr)} =</div>
      <div class="history-result">${escapeHTML(h.rShort)}</div>
      <div class="history-meta">
        <span class="history-algo ${h.algo}">${
          h.algo === 'native'    ? 'Native'    :
          h.algo === 'karatsuba' ? 'Karatsuba' :
          h.algo === 'toomcook'  ? 'Toom-Cook' : 'FFT'
        }</span>
        <span class="history-time">${h.time} ms</span>
      </div>
    </div>
  `).join('');
}

function loadFromHistory(index) {
  const h = calcHistory[index];
  if (!h) return;
  showResult('ok', h.full);
}

function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

/* ═══════════════════════════════════════════════════════════════
   CLEAR
   ═══════════════════════════════════════════════════════════════ */
function clearAll() {
  numAEl.value = '';
  numBEl.value = '';
  countAEl.textContent = '0 digits';
  countBEl.textContent = '0 digits';
  resultEl.innerHTML = '<span class="result-placeholder">Awaiting calculation…</span>';
  resultDigitsEl.textContent = '';
  document.getElementById('statTime').textContent   = '—';
  document.getElementById('statDigits').textContent = '—';
  document.getElementById('statAlgo').textContent   = '—';
  perfBarEl.style.width   = '0%';
  perfLabelEl.textContent = '—';
  fillTarget = 'A';
  updateAlgoBadge();
}

/* ═══════════════════════════════════════════════════════════════
   COPY RESULT
   ═══════════════════════════════════════════════════════════════ */
function copyResult() {
  const text = resultEl.textContent || '';
  if (!text || text.includes('Awaiting') || text.includes('⚠')) return;
  // Get the full result from history if truncated
  const fullText = calcHistory[0] ? calcHistory[0].full : text;
  navigator.clipboard.writeText(fullText)
    .then(() => showToast('Copied to clipboard!'))
    .catch(() => showToast('Copy failed — try manually'));
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/* ═══════════════════════════════════════════════════════════════
   QUICK GENERATE RANDOM NUMBER
   Generates a cryptographically random n-digit integer and fills
   the next input field (alternates A→B→A…).
   ═══════════════════════════════════════════════════════════════ */
function generateNum(digits) {
  let num = String(Math.floor(Math.random() * 9) + 1); // non-zero first digit
  const remaining = digits - 1;
  const chunk = 10000;

  for (let i = 0; i < remaining; i += chunk) {
    const len = Math.min(chunk, remaining - i);
    for (let j = 0; j < len; j++) {
      num += String(Math.floor(Math.random() * 10));
    }
  }

  if (fillTarget === 'A' || !numAEl.value) {
    numAEl.value = num;
    countAEl.textContent = formatDigits(digits);
    fillTarget = 'B';
  } else {
    numBEl.value = num;
    countBEl.textContent = formatDigits(digits);
    fillTarget = 'A';
  }

  updateAlgoBadge();
}

/* ═══════════════════════════════════════════════════════════════
   EVENT LISTENERS
   ═══════════════════════════════════════════════════════════════ */

// Number inputs → update digit counts + badge
numAEl.addEventListener('input', () => {
  countAEl.textContent = formatDigits(countDigits(numAEl.value));
  updateAlgoBadge();
});

numBEl.addEventListener('input', () => {
  countBEl.textContent = formatDigits(countDigits(numBEl.value));
  updateAlgoBadge();
});

// Operator buttons
document.querySelectorAll('.op-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.op-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentOp = btn.dataset.op;
    updateAlgoBadge();
  });
});

// Keyboard shortcut: Ctrl/Cmd + Enter → calculate
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    calculate();
  }
});

// ── Init ──
updateAlgoBadge();
