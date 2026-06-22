const display = document.getElementById('display');
const buttons = document.querySelectorAll('button');
const tray = document.getElementById('fraction-tray');

let expression = '';

function updateDisplay() {
  display.value = expression || '0';
}

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a || 1;
}

// Continued-fraction convergents: returns the first convergent that either
// reproduces x within tol, or whose denominator is about to exceed maxDen.
function convergentFraction(x, maxDen, tol) {
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);

  let hPrev2 = 0, kPrev2 = 1;
  let hPrev1 = 1, kPrev1 = 0;
  let remainder = x;
  let h = 0, k = 1;

  for (let i = 0; i < 64; i++) {
    const a = Math.floor(remainder);
    const h0 = a * hPrev1 + hPrev2;
    const k0 = a * kPrev1 + kPrev2;

    if (k0 > maxDen) {
      if (kPrev1 > 0) {
        h = hPrev1;
        k = kPrev1;
      }
      break;
    }

    h = h0;
    k = k0;

    if (Math.abs(h / k - x) <= tol) break;

    const frac = remainder - a;
    if (frac === 0) break;

    hPrev2 = hPrev1; kPrev2 = kPrev1;
    hPrev1 = h0; kPrev1 = k0;
    remainder = 1 / frac;
  }

  const g = gcd(h, k);
  return { num: (sign * h) / g, den: k / g };
}

function fractionOptions(x) {
  const settings = [
    [100, 1e-4],
    [10000, 1e-9],
    [1000000, 1e-15],
  ];
  const seen = new Set();
  const results = [];
  for (const [maxDen, tol] of settings) {
    const fraction = convergentFraction(x, maxDen, tol);
    const key = `${fraction.num}/${fraction.den}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(fraction);
    }
  }
  return results;
}

function formatImproper({ num, den }) {
  return den === 1 ? `${num}` : `${num}/${den}`;
}

function formatMixed({ num, den }) {
  if (den === 1) return `${num}`;
  const sign = num < 0 ? '-' : '';
  const absNum = Math.abs(num);
  const whole = Math.floor(absNum / den);
  const rem = absNum % den;
  if (rem === 0) return `${sign}${whole}`;
  if (whole === 0) return `${sign}${rem}/${den}`;
  return `${sign}${whole}+${rem}/${den}`;
}

function closeTray() {
  tray.classList.remove('visible');
  tray.classList.add('hidden');
  tray.innerHTML = '';
}

function openTray(button, mode) {
  const value = Number(display.value);
  if (!isFinite(value)) return;

  const options = fractionOptions(value);
  const format = mode === 'mixed' ? formatMixed : formatImproper;

  tray.innerHTML = '';
  options.forEach(({ num, den }) => {
    const text = format({ num, den });
    const optionButton = document.createElement('button');
    optionButton.textContent = text;
    optionButton.addEventListener('click', (e) => {
      e.stopPropagation();
      expression = text;
      updateDisplay();
      closeTray();
    });
    tray.appendChild(optionButton);
  });

  tray.classList.remove('hidden');

  const calcRect = button.closest('.calculator').getBoundingClientRect();
  const btnRect = button.getBoundingClientRect();
  tray.style.left = `${btnRect.left - calcRect.left + btnRect.width / 2}px`;
  tray.style.bottom = `${calcRect.bottom - btnRect.top + 10}px`;

  requestAnimationFrame(() => tray.classList.add('visible'));
}

function evaluateExpression() {
  if (!/^[0-9+\-*/(). ]+$/.test(expression)) {
    return 'Error';
  }
  try {
    const result = Function(`"use strict"; return (${expression})`)();
    if (!isFinite(result)) return 'Error';
    return String(result);
  } catch {
    return 'Error';
  }
}

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    const trayOpen = !tray.classList.contains('hidden');
    if (trayOpen && !button.classList.contains('frac-btn')) {
      closeTray();
      return;
    }

    const { action, value } = button.dataset;

    if (action === 'clear') {
      expression = '';
    } else if (action === 'backspace') {
      expression = expression.slice(0, -1);
    } else if (action === 'equals') {
      expression = evaluateExpression();
    } else if (action === 'fraction') {
      openTray(button, button.dataset.mode);
      return;
    } else if (value !== undefined) {
      expression += value;
    }

    updateDisplay();
  });
});

document.addEventListener('click', (e) => {
  if (tray.classList.contains('hidden')) return;
  if (e.target.closest('button')) return;
  closeTray();
});

document.addEventListener('keydown', (e) => {
  if (!tray.classList.contains('hidden')) {
    closeTray();
    return;
  }
  if (/[0-9+\-*/().]/.test(e.key)) {
    expression += e.key;
    updateDisplay();
  } else if (e.key === 'Enter' || e.key === '=') {
    expression = evaluateExpression();
    updateDisplay();
  } else if (e.key === 'Backspace') {
    expression = expression.slice(0, -1);
    updateDisplay();
  } else if (e.key === 'Escape') {
    expression = '';
    updateDisplay();
  }
});

updateDisplay();
