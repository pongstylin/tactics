import popup from 'components/popup.js';

const isOnlinePage = location.pathname.endsWith('/online.html');

let handledGameId = null;
let lobbyPopup = null;
let groupPath = null;
let joinAttempted = false;
let liveEventSeen = false;

function isViewingGame(gameId) {
  if (!location.pathname.endsWith('/game.html'))
    return false;

  return location.search.slice(1).replace(/[&=].*$/, '') === gameId;
}
function applyActiveGame(gameId) {
  if (gameId === null) {
    handledGameId = null;
    closeLobbyGameAlert();
    return;
  }

  if (handledGameId === gameId)
    return;

  handledGameId = gameId;

  if (!isViewingGame(gameId))
    showLobbyGameAlert(gameId);
}
export function showLobbyGameAlert(gameId) {
  closeLobbyGameAlert();

  const alert = popup({
    message: 'You have an active lobby game!',
    buttons: [
      {
        label: 'Play Now',
        onClick: () => location.href = `game.html?${gameId}`,
      },
      {
        label: 'Ignore',
        onClick: () => {},
      },
    ],
  });
  lobbyPopup = alert;

  alert.whenClosed.then(() => {
    if (lobbyPopup === alert)
      lobbyPopup = null;
  });

  return alert;
}
export function closeLobbyGameAlert() {
  if (lobbyPopup?.isOpen)
    lobbyPopup.close();
  lobbyPopup = null;
}
function start(authClient, gameClient) {
  if (isOnlinePage || joinAttempted)
    return;

  const playerId = authClient.playerId;
  if (!playerId)
    return;

  joinAttempted = true;
  liveEventSeen = false;

  const joinGroupPath = `/activeLobbyGame/${playerId}`;
  groupPath = joinGroupPath;

  gameClient.joinActiveLobbyGameGroup()
    .then(gameId => {
      if (groupPath !== joinGroupPath || liveEventSeen)
        return;

      applyActiveGame(gameId ?? null);
    })
    .catch(error => {
      if (groupPath === joinGroupPath)
        joinAttempted = false;

      if (error !== 'Connection reset')
        console.error(error);
    });
}
export function startLobbyGameAlert() {
  if (isOnlinePage)
    return;

  const { authClient, gameClient } = Tactics;

  authClient.whenReady.then(() => {
    start(authClient, gameClient);

    authClient.on('login', () => {
      joinAttempted = false;
      start(authClient, gameClient);
    });
    authClient.on('logout', () => {
      joinAttempted = false;
      groupPath = null;
      handledGameId = null;
      closeLobbyGameAlert();
    });
  });

  gameClient
    .on('event', ({ type, body }) => {
      if (type !== 'event' || !groupPath || body.group !== groupPath) return;

      if (body.type === 'started') {
        liveEventSeen = true;
        applyActiveGame(body.data);
      } else if (body.type === 'ended') {
        liveEventSeen = true;
        applyActiveGame(null);
      }
    })
    .on('close', () => {
      joinAttempted = false;
    })
    .on('open', ({ data }) => {
      if (data.reason === 'resume') return;

      start(authClient, gameClient);
    });
}
