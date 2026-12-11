const fileInput = document.getElementById('fileInput');
const dropZone = document.getElementById('dropZone');
const frameList = document.getElementById('frameList');
const emptyState = document.getElementById('emptyState');
const canvas = document.getElementById('spriteCanvas');
const ctx = canvas.getContext('2d');
const canvasStage = document.getElementById('canvasStage');
const canvasEmpty = document.getElementById('canvasEmpty');

const columnsInput = document.getElementById('columnsInput');
const rowsInput = document.getElementById('rowsInput');
const widthInput = document.getElementById('widthInput');
const heightInput = document.getElementById('heightInput');
const paddingInput = document.getElementById('paddingInput');
const marginInput = document.getElementById('marginInput');
const transparentInput = document.getElementById('transparentInput');

let frames = [];
let zoom = 1;

function evaluateArithmetic(expression) {
  expression = expression.trim();
  const tokens = [];
  const tokenPattern = /\s*(\d+(?:\.\d*)?|\.\d+|[()+\-*/])/gy;
  let position = 0;

  while (position < expression.length) {
    tokenPattern.lastIndex = position;
    const match = tokenPattern.exec(expression);
    if (!match) return null;
    tokens.push(match[1]);
    position = tokenPattern.lastIndex;
  }

  if (!tokens.length) return null;
  let index = 0;

  function parseExpression() {
    let value = parseTerm();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  function parseTerm() {
    let value = parseFactor();
    while (tokens[index] === '*' || tokens[index] === '/') {
      const operator = tokens[index++];
      const right = parseFactor();
      if (operator === '/' && right === 0) throw new Error('Division by zero');
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }

  function parseFactor() {
    if (tokens[index] === '+' || tokens[index] === '-') {
      const sign = tokens[index++] === '-' ? -1 : 1;
      return sign * parseFactor();
    }
    if (tokens[index] === '(') {
      index++;
      const value = parseExpression();
      if (tokens[index++] !== ')') throw new Error('Missing closing parenthesis');
      return value;
    }
    const token = tokens[index++];
    if (token === undefined || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      throw new Error('Expected a number');
    }
    return Number(token);
  }

  try {
    const value = parseExpression();
    return index === tokens.length && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function clampNumber(input, fallback = 1) {
  const value = Number.parseInt(input.value, 10);
  return Number.isFinite(value) ? Math.max(Number(input.min || 0), Math.min(Number(input.max || 100000), value)) : fallback;
}

function loadFiles(fileList) {
  const files = [...fileList].filter(file => file.type.startsWith('image/'));
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = event => {
      const img = new Image();
      img.onload = () => {
        frames.push({ name: file.name, img, url: event.target.result });
        renderFrames();
        drawSheet();
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderFrames() {
  frameList.innerHTML = '';
  if (!frames.length) {
    frameList.appendChild(emptyState);
    emptyState.style.display = '';
    return;
  }
  frames.forEach((frame, index) => {
    const item = document.createElement('div');
    item.className = 'frame-item';
    item.draggable = true;
    item.dataset.index = index;
    item.innerHTML = `<img src="${frame.url}" alt=""><span class="index">${index + 1}</span><button class="remove" aria-label="Remove frame">×</button>`;
    item.querySelector('.remove').addEventListener('click', event => {
      event.stopPropagation();
      frames.splice(index, 1);
      renderFrames();
      drawSheet();
    });
    item.addEventListener('dragstart', event => event.dataTransfer.setData('text/plain', index));
    item.addEventListener('dragover', event => event.preventDefault());
    item.addEventListener('drop', event => {
      event.preventDefault();
      const from = Number(event.dataTransfer.getData('text/plain'));
      const to = Number(item.dataset.index);
      if (from === to) return;
      const [moved] = frames.splice(from, 1);
      frames.splice(to, 0, moved);
      renderFrames();
      drawSheet();
    });
    frameList.appendChild(item);
  });
}

function getLayout() {
  return {
    columns: clampNumber(columnsInput, 4),
    rows: clampNumber(rowsInput, 4),
    width: clampNumber(widthInput, 128),
    height: clampNumber(heightInput, 128),
    padding: clampNumber(paddingInput, 0),
    margin: clampNumber(marginInput, 0)
  };
}

function drawSheet() {
  const layout = getLayout();
  const sheetWidth = layout.margin * 2 + layout.columns * layout.width + (layout.columns - 1) * layout.padding;
  const sheetHeight = layout.margin * 2 + layout.rows * layout.height + (layout.rows - 1) * layout.padding;
  canvas.width = sheetWidth;
  canvas.height = sheetHeight;
  canvas.style.width = `${sheetWidth}px`;
  canvas.style.height = `${sheetHeight}px`;
  canvasStage.style.width = `${sheetWidth}px`;
  canvasStage.style.height = `${sheetHeight}px`;
  document.getElementById('canvasSize').textContent = `${sheetWidth} × ${sheetHeight} px`;

  ctx.clearRect(0, 0, sheetWidth, sheetHeight);
  if (!transparentInput.checked) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheetWidth, sheetHeight);
  }

  frames.forEach((frame, index) => {
    if (index >= layout.columns * layout.rows) return;
    const col = index % layout.columns;
    const row = Math.floor(index / layout.columns);
    const x = layout.margin + col * (layout.width + layout.padding);
    const y = layout.margin + row * (layout.height + layout.padding);
    const scale = Math.min(layout.width / frame.img.naturalWidth, layout.height / frame.img.naturalHeight);
    const drawWidth = frame.img.naturalWidth * scale;
    const drawHeight = frame.img.naturalHeight * scale;
    ctx.drawImage(frame.img, x + (layout.width - drawWidth) / 2, y + (layout.height - drawHeight) / 2, drawWidth, drawHeight);
  });

  canvasEmpty.classList.toggle('hidden', frames.length > 0);
  applyZoom();
}

function applyZoom() {
  const layout = getLayout();
  const baseWidth = canvas.width;
  const baseHeight = canvas.height;
  canvas.style.width = `${baseWidth * zoom}px`;
  canvas.style.height = `${baseHeight * zoom}px`;
  canvasStage.style.width = `${baseWidth * zoom}px`;
  canvasStage.style.height = `${baseHeight * zoom}px`;
  document.getElementById('zoomValue').textContent = `${Math.round(zoom * 100)}%`;
}

fileInput.addEventListener('change', event => loadFiles(event.target.files));
['dragenter','dragover'].forEach(name => dropZone.addEventListener(name, event => {
  event.preventDefault();
  dropZone.classList.add('dragging');
}));
['dragleave','drop'].forEach(name => dropZone.addEventListener(name, event => {
  event.preventDefault();
  dropZone.classList.remove('dragging');
}));
dropZone.addEventListener('drop', event => loadFiles(event.dataTransfer.files));

document.getElementById('clearButton').addEventListener('click', () => {
  frames = [];
  renderFrames();
  drawSheet();
});

[columnsInput, rowsInput, widthInput, heightInput, paddingInput, marginInput].forEach(input => {
  input.addEventListener('input', () => {
    const result = evaluateArithmetic(input.value);
    if (result === null) return;

    const min = Number(input.min || 0);
    const max = Number(input.max || 100000);
    const value = Math.max(min, Math.min(max, Math.trunc(result)));
    input.value = String(value);
    drawSheet();
  });
});
transparentInput.addEventListener('input', drawSheet);
transparentInput.addEventListener('change', drawSheet);

document.getElementById('zoomIn').addEventListener('click', () => { zoom = Math.min(3, zoom + .25); applyZoom(); });
document.getElementById('zoomOut').addEventListener('click', () => { zoom = Math.max(.25, zoom - .25); applyZoom(); });
document.getElementById('fitButton').addEventListener('click', () => {
  const scroll = document.getElementById('canvasScroll');
  const availableWidth = scroll.clientWidth - 88;
  const availableHeight = scroll.clientHeight - 88;
  zoom = Math.max(.25, Math.min(2, availableWidth / canvas.width, availableHeight / canvas.height));
  applyZoom();
});

document.getElementById('exportButton').addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = 'sprite-sheet.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
});

const themeButton = document.getElementById('themeButton');

function setTheme(theme) {
  const isDark = theme === 'dark';
  document.body.classList.toggle('dark', isDark);
  themeButton.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  localStorage.setItem('sprite-sheet-theme', theme);
}

themeButton.addEventListener('click', () => {
  setTheme(document.body.classList.contains('dark') ? 'light' : 'dark');
});

const savedTheme = localStorage.getItem('sprite-sheet-theme');
setTheme(savedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

drawSheet();
