const $ = id => document.getElementById(id);
const messages = {
  en: {
    checking:'Checking connection…', offline:'Windows app not responding', pair:'Ready to pair', connected:'Desktop app connected',
    offlineTitle:'Start Presence Studio', offlineHint:'This extension needs the Windows app to reach Discord. Install or start Presence Studio 2.9.0 or later on this PC, then retry.',
    pairTitle:'Connect this browser', pairHint:'In Presence Studio, open Connections & settings → Create one-time pairing code. Paste it here. Each browser profile needs its own code.',
    playingTitle:'Playback detected', pausedTitle:'Playback paused', playingHint:'To show it on Discord, run Discord desktop and turn on sharing and Auto detect in Presence Studio.',
    waitingTitle:'Waiting for playback', waitingHint:'Refresh any open YouTube, YouTube Music or SoundCloud tabs, start playback, then check again.',
    unknownTitle:'Browser connected', unknownHint:'Refresh your media tabs and check playback in Presence Studio. Update the app to see playback status here.',
    connect:'Connect this browser', codeLabel:'One-time code · valid for 3 minutes', retry:'Check again', openApp:'Open settings', disconnect:'Disconnect this browser',
    download:'Download the Windows app', privacy:'Privacy', working:'Connecting…', removed:'Browser disconnected.',
    invalidCode:'Check the 12 characters. Use the newest code from the app.', expiredCode:'This code has expired or was already used. Create a new one in the app.',
    pairingFull:'Remove an unused browser from the app before trying again.', pairingFailed:'Pairing failed. Update the app and create a new code.',
    permission:'Once connected, this extension sends playback details only to Presence Studio on this PC. The app can share them with Discord.'
  },
  ko: {
    checking:'연결 확인 중…', offline:'Windows 앱 응답 없음', pair:'연결 코드 필요', connected:'데스크톱 앱 연결됨',
    offlineTitle:'Presence Studio를 실행해 주세요', offlineHint:'Discord에 활동을 보내려면 이 PC에 Windows 앱이 필요해요. Presence Studio 2.9.0 이상을 설치하거나 실행한 뒤 다시 확인해 주세요.',
    pairTitle:'이 브라우저를 연결해요', pairHint:'앱에서 연결 & 설정 → 일회용 연결 코드 만들기를 누르고 여기에 붙여 넣어 주세요. 브라우저 프로필마다 새 코드가 필요해요.',
    playingTitle:'재생을 감지했어요', pausedTitle:'재생이 일시정지됐어요', playingHint:'Discord 데스크톱을 실행하고 앱에서 활동 공유와 자동 감지를 켜면 재생 중인 활동을 공유할 수 있어요.',
    waitingTitle:'재생을 기다리고 있어요', waitingHint:'열려 있는 YouTube·YouTube Music·SoundCloud 탭을 새로고침하고 재생한 뒤 다시 확인해 주세요.',
    unknownTitle:'브라우저를 연결했어요', unknownHint:'미디어 탭을 새로고침한 뒤 앱에서 감지 상태를 확인하세요. 앱을 업데이트하면 여기서도 재생 상태를 볼 수 있어요.',
    connect:'이 브라우저 연결', codeLabel:'일회용 연결 코드 · 3분 동안 유효', retry:'다시 확인', openApp:'설정 열기', disconnect:'이 브라우저 연결 해제',
    download:'Windows 앱 다운로드', privacy:'개인정보 안내', working:'연결 중…', removed:'이 브라우저의 연결을 해제했어요.',
    invalidCode:'앱에서 가장 최근에 만든 코드 12자리를 확인해 주세요.', expiredCode:'만료되었거나 이미 사용한 코드예요. 앱에서 새 코드를 만들어 주세요.',
    pairingFull:'앱에서 사용하지 않는 브라우저를 해제한 뒤 다시 시도해 주세요.', pairingFailed:'연결하지 못했어요. 앱을 업데이트하고 새 코드를 만들어 주세요.',
    permission:'연결 후 이 PC의 Presence Studio에만 재생 정보를 보냅니다. 앱에서 이 정보를 Discord에 공유할 수 있어요.'
  }
};
let language = chrome.i18n.getUILanguage().startsWith('ko') ? 'ko' : 'en';
let state = 'checking', notice = '', busy = false, legacy = false;
function render() {
  const m = messages[language], connected = ['playing','paused','waiting','unknown'].includes(state);
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-text]')) element.textContent = m[element.dataset.text];
  $('language').textContent = language === 'en' ? '한국어' : 'EN';
  $('version').textContent = 'v' + chrome.runtime.getManifest().version;
  $('status').textContent = m[connected ? 'connected' : state];
  $('status').classList.toggle('connected', connected);
  $('title').textContent = m[state + 'Title'] || '';
  $('intro').textContent = m[(state === 'paused' ? 'playing' : state) + 'Hint'] || '';
  $('message').textContent = m[notice] || '';
  $('getApp').hidden = state !== 'offline';
  $('download').hidden = state === 'offline';
  $('pairForm').hidden = state !== 'pair';
  $('openApp').hidden = !connected && state !== 'pair';
  $('disconnect').hidden = !connected || legacy;
  for (const id of ['retry','connect','disconnect','code']) $(id).disabled = busy;
}
async function perform(kind, extra = {}) {
  if (busy) return;
  busy = true; notice = kind === 'studio-pair' ? 'working' : '';
  render();
  try {
    const result = await chrome.runtime.sendMessage({ kind, ...extra });
    if (!result || result.error === 'appUnavailable' || result.available === false) throw Error();
    if (result.legacy !== undefined) legacy = result.legacy;
    notice = result.error || (kind === 'studio-disconnect' ? 'removed' : '');
    state = result.connected ? result.mediaState || 'unknown' : 'pair';
    if (result.connected || notice === 'expiredCode') $('code').value = '';
  } catch { state = 'offline'; notice = ''; }
  finally { busy = false; render(); }
}
$('language').onclick = () => {
  language = language === 'en' ? 'ko' : 'en'; render();
  chrome.storage.local.set({ popupLanguage:language });
};
$('openApp').onclick = () => chrome.runtime.sendMessage({ kind:'studio-open' });
$('retry').onclick = () => perform('studio-status');
$('pairForm').onsubmit = event => { event.preventDefault(); perform('studio-pair', { code:$('code').value }); };
$('disconnect').onclick = () => perform('studio-disconnect');
(async () => {
  const saved = await chrome.storage.local.get('popupLanguage');
  if (['en','ko'].includes(saved.popupLanguage)) language = saved.popupLanguage;
  await perform('studio-status');
})();
