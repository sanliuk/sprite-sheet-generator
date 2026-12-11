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
const squareFrameInput = document.getElementById('squareFrameInput');

let frames = [];
let zoom = 1;
let lastEditedFrameDimension = 'width';
const undoStack = [];
const redoStack = [];
let historyBaseline;

function captureSnapshot() {
  return {
    frames: frames.slice(),
    columns: columnsInput.value,
    rows: rowsInput.value,
    width: widthInput.value,
    height: heightInput.value,
    padding: paddingInput.value,
    margin: marginInput.value,
    transparent: transparentInput.checked,
    squareFrame: squareFrameInput.checked
  };
}

function snapshotsEqual(first, second) {
  return first.frames.length === second.frames.length
    && first.frames.every((frame, index) => frame === second.frames[index])
    && first.columns === second.columns
    && first.rows === second.rows
    && first.width === second.width
    && first.height === second.height
    && first.padding === second.padding
    && first.margin === second.margin
    && first.transparent === second.transparent
    && first.squareFrame === second.squareFrame;
}

function updateHistoryButtons() {
  document.getElementById('undoButton').disabled = undoStack.length === 0;
  document.getElementById('redoButton').disabled = redoStack.length === 0;
}

function commitHistory() {
  const current = captureSnapshot();
  if (!historyBaseline || snapshotsEqual(historyBaseline, current)) return;
  undoStack.push(historyBaseline);
  if (undoStack.length > 100) undoStack.shift();
  redoStack.length = 0;
  historyBaseline = current;
  updateHistoryButtons();
}

function restoreSnapshot(snapshot) {
  frames = snapshot.frames.slice();
  columnsInput.value = snapshot.columns;
  rowsInput.value = snapshot.rows;
  widthInput.value = snapshot.width;
  heightInput.value = snapshot.height;
  paddingInput.value = snapshot.padding;
  marginInput.value = snapshot.margin;
  transparentInput.checked = snapshot.transparent;
  squareFrameInput.checked = snapshot.squareFrame;
  historyBaseline = captureSnapshot();
  renderFrames();
  drawSheet();
  updateHistoryButtons();
}

function undo() {
  commitHistory();
  if (!undoStack.length) return;
  redoStack.push(captureSnapshot());
  restoreSnapshot(undoStack.pop());
}

function redo() {
  commitHistory();
  if (!redoStack.length) return;
  undoStack.push(captureSnapshot());
  restoreSnapshot(redoStack.pop());
}

function setStatus(message) {
  document.getElementById('appStatus').textContent = message;
}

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

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error(`Could not read ${file.name}`));
    };
    reader.onerror = () => reject(reader.error || new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function decodeImage(url, name) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ name, img, url });
    img.onerror = () => reject(new Error(`Could not decode ${name}`));
    img.src = url;
  });
}

async function loadFiles(fileList) {
  const files = [...fileList];
  const imageFiles = files.filter(file => file.type.startsWith('image/'));
  if (!imageFiles.length) {
    if (files.length) setStatus('No supported images found.');
    return;
  }

  const results = await Promise.allSettled(imageFiles.map(async file => {
    const url = await readFileAsDataURL(file);
    return decodeImage(url, file.name);
  }));
  const loadedFrames = results.filter(result => result.status === 'fulfilled').map(result => result.value);
  const failedFiles = results
    .map((result, index) => result.status === 'rejected' ? imageFiles[index].name : null)
    .filter(Boolean);

  if (loadedFrames.length) {
    frames.push(...loadedFrames);
    renderFrames();
    suggestLayout(failedFiles.length ? `Could not load: ${failedFiles.join(', ')}` : undefined);
    return;
  }
  setStatus(`Could not load: ${failedFiles.join(', ')}`);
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
      commitHistory();
    });
    item.addEventListener('dragstart', event => event.dataTransfer.setData('text/plain', index));
    item.addEventListener('dragover', event => event.preventDefault());
    item.addEventListener('drop', event => {
      event.preventDefault();
      const from = Number(event.dataTransfer.getData('text/plain'));
      const to = Number(item.dataset.index);
      if (!Number.isInteger(from) || from < 0 || from >= frames.length || from === to) return;
      const [moved] = frames.splice(from, 1);
      frames.splice(to, 0, moved);
      renderFrames();
      drawSheet();
      commitHistory();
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

function suggestLayout(additionalStatus = '') {
  if (!frames.length) {
    setStatus('Add textures before arranging a sprite sheet.');
    return;
  }

  let width = Math.min(2048, Math.max(...frames.map(frame => frame.img.naturalWidth)));
  let height = Math.min(2048, Math.max(...frames.map(frame => frame.img.naturalHeight)));
  if (squareFrameInput.checked) {
    width = height = Math.max(width, height);
  }
  const count = frames.length;
  const padding = clampNumber(paddingInput, 0);
  const margin = clampNumber(marginInput, 0);
  let bestLayout = null;

  for (let columns = 1; columns <= Math.min(50, count); columns++) {
    const rows = Math.ceil(count / columns);
    if (rows > 50) continue;

    const sheetWidth = margin * 2 + columns * width + (columns - 1) * padding;
    const sheetHeight = margin * 2 + rows * height + (rows - 1) * padding;
    const unusedSlots = columns * rows - count;
    const shapePenalty = Math.abs(Math.log(sheetWidth / sheetHeight));
    const score = unusedSlots * 2 + shapePenalty * 2;
    if (!bestLayout || score < bestLayout.score) {
      bestLayout = { columns, rows, score };
    }
  }

  if (!bestLayout) {
    setStatus('A maximum of 2,500 textures can be arranged at once.');
    return;
  }

  widthInput.value = String(width);
  heightInput.value = String(height);
  columnsInput.value = String(bestLayout.columns);
  rowsInput.value = String(bestLayout.rows);
  drawSheet();
  commitHistory();
  const suggestion = `Suggested a ${bestLayout.columns}-column × ${bestLayout.rows}-row layout for ${count} textures. Adjust the settings or drag frames to refine it.`;
  setStatus(additionalStatus ? `${suggestion} ${additionalStatus}` : suggestion);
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

fileInput.addEventListener('change', event => {
  loadFiles(event.target.files);
  event.target.value = '';
});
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
  if (!frames.length) return;
  frames = [];
  renderFrames();
  drawSheet();
  commitHistory();
});

[columnsInput, rowsInput, widthInput, heightInput, paddingInput, marginInput].forEach(input => {
  input.addEventListener('input', () => {
    const result = evaluateArithmetic(input.value);
    if (result === null) return;

    const min = Number(input.min || 0);
    const max = Number(input.max || 100000);
    const value = Math.max(min, Math.min(max, Math.trunc(result)));
    input.value = String(value);
    if (input === widthInput || input === heightInput) {
      lastEditedFrameDimension = input === widthInput ? 'width' : 'height';
      if (squareFrameInput.checked) {
        (input === widthInput ? heightInput : widthInput).value = String(value);
      }
    }
    drawSheet();
  });
  input.addEventListener('change', commitHistory);
});
transparentInput.addEventListener('input', drawSheet);
transparentInput.addEventListener('change', () => {
  drawSheet();
  commitHistory();
});
squareFrameInput.addEventListener('change', () => {
  if (squareFrameInput.checked) {
    const sourceInput = lastEditedFrameDimension === 'width' ? widthInput : heightInput;
    (sourceInput === widthInput ? heightInput : widthInput).value = sourceInput.value;
    drawSheet();
  }
  commitHistory();
});

document.getElementById('undoButton').addEventListener('click', undo);
document.getElementById('redoButton').addEventListener('click', redo);
document.getElementById('autoLayoutButton').addEventListener('click', suggestLayout);
document.addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'z' && event.shiftKey) {
    event.preventDefault();
    redo();
  } else if (key === 'z') {
    event.preventDefault();
    undo();
  } else if (key === 'y') {
    event.preventDefault();
    redo();
  }
});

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

historyBaseline = captureSnapshot();
updateHistoryButtons();
drawSheet();
