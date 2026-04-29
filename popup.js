let currentParams = {};
let pathSegments = [];
let tabId = null;
let urlOrigin = '';
let urlHash = '';

document.addEventListener('DOMContentLoaded', async () => {
  const list = document.getElementById('params-list');
  const status = document.getElementById('status');

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    tabId = tab.id;

    if (
      !tab.url ||
      tab.url.startsWith('chrome://') ||
      tab.url.startsWith('chrome-extension://')
    ) {
      status.textContent = 'Página não suportada';
      document.getElementById('btn').style.display = 'none';
      return;
    }

    const url = new URL(tab.url);
    urlOrigin = url.origin;
    urlHash = url.hash;
    pathSegments = url.pathname.split('/');
    const searchParams = url.searchParams;
    const queryEntries = [...searchParams.entries()];

    // Detect numeric path params
    const pathParams = [];
    pathSegments.forEach((seg, i) => {
      if (/^\d+(\.\d+)?$/.test(seg)) {
        const label = getPathLabel(pathSegments, i);
        pathParams.push({ index: i, label, value: seg });
      }
    });

    const total = queryEntries.length + pathParams.length;

    if (total === 0) {
      status.textContent = 'Nenhum parâmetro encontrado na URL';
      document.getElementById('btn').style.display = 'none';
      return;
    }

    status.textContent = `${total} parâmetro(s) encontrado(s)`;

    // Render path params
    pathParams.forEach(({ index, label, value }) => {
      list.appendChild(createPathParamRow(index, label, value));
    });

    // Render query params
    queryEntries.forEach(([key, value]) => {
      currentParams[key] = value;
      list.appendChild(createParamRow(key, value));
    });
  } catch (e) {
    status.textContent = 'Erro ao ler URL da aba';
    document.getElementById('btn').style.display = 'none';
  }
});

function getPathLabel(segments, index) {
  const prev = segments[index - 1];
  if (prev && prev.length > 0 && !/^\d+(\.\d+)?$/.test(prev)) {
    return `/${prev}/:id`;
  }
  return `path[${index}]`;
}

function createPathParamRow(segIndex, label, value) {
  const row = document.createElement('div');
  row.className = 'param-row';

  const name = document.createElement('span');
  name.className = 'param-name path-label';
  name.textContent = label;
  name.title = `Segmento do path: posição ${segIndex}`;

  const decBtn = document.createElement('button');
  decBtn.className = 'param-btn';
  decBtn.textContent = '−';
  decBtn.addEventListener('click', () => {
    const input = row.querySelector('.param-value');
    const num = parseFloat(input.value);
    if (!isNaN(num)) {
      input.value = num - 1;
      pathSegments[segIndex] = String(num - 1);
    }
  });

  const input = document.createElement('input');
  input.className = 'param-value';
  input.type = 'text';
  input.value = value;
  input.addEventListener('input', () => {
    pathSegments[segIndex] = input.value;
  });

  const incBtn = document.createElement('button');
  incBtn.className = 'param-btn';
  incBtn.textContent = '+';
  incBtn.addEventListener('click', () => {
    const num = parseFloat(input.value);
    if (!isNaN(num)) {
      input.value = num + 1;
      pathSegments[segIndex] = String(num + 1);
    }
  });

  row.append(name, decBtn, input, incBtn);
  return row;
}

function createParamRow(key, value) {
  const row = document.createElement('div');
  row.className = 'param-row';

  const name = document.createElement('span');
  name.className = 'param-name';
  name.textContent = key;
  name.title = key;

  const decBtn = document.createElement('button');
  decBtn.className = 'param-btn';
  decBtn.textContent = '−';
  decBtn.addEventListener('click', () => {
    const input = row.querySelector('.param-value');
    const num = parseFloat(input.value);
    if (!isNaN(num)) {
      input.value = num - 1;
      currentParams[key] = String(num - 1);
    }
  });

  const input = document.createElement('input');
  input.className = 'param-value';
  input.type = 'text';
  input.value = value;
  input.addEventListener('input', () => {
    currentParams[key] = input.value;
  });

  const incBtn = document.createElement('button');
  incBtn.className = 'param-btn';
  incBtn.textContent = '+';
  incBtn.addEventListener('click', () => {
    const num = parseFloat(input.value);
    if (!isNaN(num)) {
      input.value = num + 1;
      currentParams[key] = String(num + 1);
    }
  });

  row.append(name, decBtn, input, incBtn);
  return row;
}

document.getElementById('btn').addEventListener('click', () => {
  const pathname = pathSegments.join('/');
  const queryStr = new URLSearchParams(currentParams).toString();
  let newUrl = urlOrigin + pathname;
  if (queryStr) newUrl += '?' + queryStr;
  if (urlHash) newUrl += urlHash;
  chrome.tabs.update(tabId, { url: newUrl });
  window.close();
});
