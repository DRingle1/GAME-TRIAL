(function () {
  const panel = document.createElement('div');
  panel.id = 'multiplayerPanel';
  panel.className = 'panel';
  panel.title = 'Игроки видят друг друга в одном мире; личный прогресс и добыча не синхронизируются.';
  panel.style.cssText = 'position:absolute;left:8px;top:58px;z-index:4;display:flex;gap:8px;align-items:center;max-width:62vw;padding:6px 8px;font-size:12px;pointer-events:auto';
  const countLabel = document.createElement('span');
  countLabel.textContent = '🌐 Онлайн ';
  const countElement = document.createElement('b');
  countElement.id = 'onlineCount';
  countElement.textContent = '0/6';
  countLabel.appendChild(countElement);
  const roomSelect = document.createElement('select');
  roomSelect.id = 'networkRoomSelect';
  roomSelect.title = 'Выбрать комнату';
  roomSelect.style.cssText = 'max-width:76px;padding:4px 5px;font-size:10px;border-radius:6px';
  for (let room = 1; room <= 5; room++) {
    const option = document.createElement('option');
    option.value = String(room);
    option.textContent = 'Комната ' + room;
    roomSelect.appendChild(option);
  }
  const statusElement = document.createElement('span');
  statusElement.id = 'multiplayerStatus';
  statusElement.textContent = 'Подключение…';
  statusElement.style.cssText = 'max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px';
  const nameButton = document.createElement('button');
  nameButton.id = 'networkNameButton';
  nameButton.type = 'button';
  nameButton.style.cssText = 'padding:5px 7px;font-size:10px;background:#203d30;color:#fff;border:1px solid #ffffff55;box-shadow:none;white-space:nowrap;max-width:100px;overflow:hidden;text-overflow:ellipsis';
  nameButton.addEventListener('click', function () {
    window.setNetworkName();
  });
  panel.appendChild(countLabel);
  panel.appendChild(roomSelect);
  panel.appendChild(statusElement);
  panel.appendChild(nameButton);
  document.getElementById('ui').appendChild(panel);
  let socket = null;
  let playerId = null;
  let reconnectDelay = 1000;
  let reconnectTimer = 0;
  let serverFull = false;

  function getRoom() {
    try {
      const room = Number(localStorage.getItem('petWorldRoomV1'));
      return Number.isInteger(room) && room >= 1 && room <= 5 ? room : 1;
    } catch (error) {
      return 1;
    }
  }

  function getName() {
    try {
      let name = localStorage.getItem('petWorldNetworkNameV1');
      if (!name) {
        name = 'Игрок-' + Math.floor(1000 + Math.random() * 9000);
        localStorage.setItem('petWorldNetworkNameV1', name);
      }
      return name.slice(0, 18);
    } catch (error) {
      return 'Игрок';
    }
  }

  function setStatus(text, connected) {
    if (!statusElement) return;
    statusElement.textContent = text;
    statusElement.dataset.connected = connected ? 'true' : 'false';
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = window.setTimeout(function () {
      reconnectTimer = 0;
      connect();
    }, serverFull ? 5000 : reconnectDelay);
    reconnectDelay = Math.min(10000, reconnectDelay * 1.7);
  }

  function handleMessage(event) {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch (error) {
      console.warn('Invalid multiplayer message.', error);
      return;
    }

    if (message.type === 'welcome') {
      playerId = message.id;
      serverFull = false;
      reconnectDelay = 1000;
      setStatus('На сервере', true);
      window.__petWorldNetApi.online = true;
      if (countElement) countElement.textContent = (message.players || []).length + '/' + (message.maxPlayers || 6);
      window.__petWorldNetApi.applySnapshot(message.players || [], playerId);
      window.__petWorldNetApi.updateLeaderboard(message.topPlayers || []);
      window.__petWorldNetApi.applySharedWorld(message.sharedWorld);
      window.sendMultiplayerAction('boss-register', { bosses: window.__petWorldNetApi.getBossRegistry() });
      return;
    }
    if (message.type === 'players') {
      if (countElement) countElement.textContent = (message.count || 0) + '/' + (message.maxPlayers || 6);
      window.__petWorldNetApi.applySnapshot(message.players || [], playerId);
      window.__petWorldNetApi.updateLeaderboard(message.topPlayers || []);
      return;
    }
    if (message.type === 'shared-world') {
      window.__petWorldNetApi.applySharedWorld(message.sharedWorld);
      return;
    }
    if (message.type === 'boss-reward') {
      window.__petWorldNetApi.applyBossReward(message);
      return;
    }
    if (message.type === 'egg-started') {
      window.__petWorldNetApi.acceptEggStart(message.egg);
      return;
    }
    if (message.type === 'egg-transfer-bought') {
      window.__petWorldNetApi.acceptEggTransfer(message);
      return;
    }
    if (message.type === 'egg-transfer-sold') {
      window.__petWorldNetApi.completeEggSale(message);
      return;
    }
    if (message.type === 'full') {
      serverFull = true;
      setStatus('Сервер заполнен', false);
    }
  }

  function connect() {
    if (!window.__petWorldNetApi || !window.WebSocket || !window.location.host) {
      setStatus('Мультиплеер недоступен', false);
      return;
    }
    const scheme = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    try {
      socket = new WebSocket(scheme + '//' + window.location.host + '/multiplayer?room=' + getRoom());
    } catch (error) {
      setStatus('Нет соединения с сервером', false);
      scheduleReconnect();
      return;
    }
    setStatus('Подключение…', false);
    socket.addEventListener('open', function () {
      serverFull = false;
      reconnectDelay = 1000;
      setStatus('Подключено', true);
    });
    socket.addEventListener('message', handleMessage);
    socket.addEventListener('error', function () {
      setStatus('Нет соединения с сервером', false);
    });
    socket.addEventListener('close', function () {
      playerId = null;
      window.__petWorldNetApi.online = false;
      window.__petWorldNetApi.applySnapshot([], null);
      if (!serverFull) setStatus('Переподключение…', false);
      scheduleReconnect();
    });
  }

  window.setNetworkName = function () {
    const entered = window.prompt('Имя в игре (до 18 символов):', getName());
    if (entered === null) return;
    const name = entered.replace(/[<>]/g, '').trim().slice(0, 18);
    if (!name) return;
    try {
      localStorage.setItem('petWorldNetworkNameV1', name);
    } catch (error) {
      console.warn('Player name could not be saved.', error);
    }
    if (nameButton) nameButton.textContent = name;
  };
  window.sendMultiplayerAction = function (type, payload) {
    if (!socket || socket.readyState !== WebSocket.OPEN || !playerId) return false;
    socket.send(JSON.stringify(Object.assign({ type: type }, payload || {})));
    return true;
  };

  if (nameButton) nameButton.textContent = getName();
  roomSelect.value = String(getRoom());
  roomSelect.addEventListener('change', function () {
    try {
      localStorage.setItem('petWorldRoomV1', roomSelect.value);
    } catch (error) {
      console.warn('Room choice could not be saved.', error);
    }
    window.location.reload();
  });
  connect();
  window.setInterval(function () {
    if (!socket || socket.readyState !== WebSocket.OPEN || !playerId) return;
    const state = window.__petWorldNetApi.getState();
    socket.send(JSON.stringify({
      type: 'state',
      name: getName(),
      world: state.world,
      x: state.x,
      y: state.y,
      z: state.z,
      yaw: state.yaw,
      power: state.power
    }));
  }, 100);
})();
