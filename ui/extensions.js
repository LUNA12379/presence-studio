let extensionSignature = '';
function renderExtensionVersions(extension) {
  if (!extension) return;
  const signature = JSON.stringify([uiLanguage, extension]);
  if (signature === extensionSignature) return;
  extensionSignature = signature;
  $('extensionUpdateBanner').hidden = !extension.needsAttention;
  $('extensionBannerText').textContent = t('앱과 브라우저 확장 버전이 맞지 않아요. 연결된 확장을 확인해 주세요.');
  $('extensionRequired').textContent = t('이 앱에 필요한 확장 버전: {version}', { version: [...new Set([extension.minimumVersion, extension.requiredVersion].filter(Boolean))].join(' – ') });
  $('extensionVersions').replaceChildren();
  $('extensionVersionWaiting').hidden = extension.clients.length > 0;
  $('extensionReloadHelp').hidden = !extension.clients.some(client => ['unknown', 'update-extension'].includes(client.state));
  $('extensionAppHelp').hidden = !extension.clients.some(client => client.state === 'update-app');
  const counts = {};
  for (const client of extension.clients) counts[client.browser] = (counts[client.browser] || 0) + 1;
  const seen = {};
  for (const client of extension.clients) {
    const row = document.createElement('div'); row.className = 'extension-version-row';
    const info = document.createElement('div');
    const name = document.createElement('strong');
    const browser = { edge: 'Edge', chrome: 'Chrome' }[client.browser] || t('브라우저 확장');
    const number = seen[client.browser] = (seen[client.browser] || 0) + 1;
    name.textContent = browser + (counts[client.browser] > 1 ? ` (${number})` : '');
    const version = document.createElement('span'); version.className = 'hint';
    version.textContent = client.version ? t('연결된 버전 {version}', { version: client.version }) : t('버전 정보를 보내지 않는 이전 확장이에요.');
    info.append(name, version);
    const badge = document.createElement('span');
    badge.className = 'tag ' + (['current','compatible'].includes(client.state) ? 'green' : 'version-warning');
    badge.textContent = t({ current: '버전 일치', compatible: '호환됨', 'update-extension': '확장 업데이트 필요', 'update-app': '앱 업데이트 필요', unknown: '버전 확인 불가' }[client.state]);
    row.append(info, badge); $('extensionVersions').append(row);
  }
}
function initExtensionVersions() {
  initConnectionTools();
  $('showExtensionVersions').onclick = () => { panel('settings'); $('extensionConnection').scrollIntoView({ block: 'start' }); };
  $('copyChromeExtensions').onclick = () => copy('chrome://extensions', t('Chrome 확장 관리 주소를 복사했어요.'));
}

const deliveryLabels = {
  sent:'Discord에 전송됨', off:'공유 꺼짐', 'missing-id':'ID 필요', connecting:'연결 중…',
  pending:'전송 중…', offline:'Discord 대기', idle:'활동 대기', timeout:'응답 지연',
  'id-rejected':'ID 확인 필요', 'activity-rejected':'전송 실패'
};
const remedies = {
  off:'활동을 표시하려면 상단의 활동 공유를 켜세요.',
  'missing-id':'Discord 개발자 페이지에서 만든 Application ID를 저장하세요.',
  'id-rejected':'사용 중인 활동의 Application ID를 확인하고 다시 저장하세요.',
  'activity-rejected':'활동의 문구·이미지·링크를 확인하고 다시 적용하세요.',
  timeout:'Discord 응답이 늦어 다시 연결하고 있어요. 계속되면 Discord를 다시 실행하세요.',
  offline:'Discord 데스크톱을 실행하고 로그인하세요. 자동으로 다시 연결해요.',
  sent:'Discord 데스크톱이 현재 활동에 응답했어요. 친구에게 보이는지는 Discord의 활동 개인정보 설정에 따라 달라요.'
};
function deliveryNotice(data) {
  return t('활동을 저장했어요.') + ' · ' + t(deliveryLabels[data.delivery] || '활동 대기');
}
function confirmResume() {
  const dialog = $('resumeDialog');
  if (dialog.open) return false;
  dialog.returnValue = '';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'resume'), { once:true });
    dialog.showModal();
  });
}
// Build the preview from a closed set of fields. Never serialize the status or error objects.
function diagnosticsText(data) {
  const version = value => typeof value === 'string' && /^\d{1,5}(\.\d{1,5}){1,3}$/.test(value) ? value : 'unknown';
  const state = (value, choices) => choices.includes(value) ? value : 'unknown';
  const browsers = data.extension.clients.map(c => [
    state(c.browser,['edge','chrome']), version(c.version),
    state(c.state,['current','compatible','update-app','update-extension'])
  ].join(' '));
  return [
    'Presence Studio ' + version(data.version),
    'Windows UI: ' + (data.desktopConnected ? 'connected' : 'waiting'),
    'Discord: ' + (data.connected ? 'connected' : data.connecting ? 'connecting' : 'waiting'),
    'Extension: ' + (browsers.join(', ') || 'waiting'),
    'Playback: ' + state(data.mediaState,['playing','paused','waiting']),
    'Delivery: ' + state(data.delivery,Object.keys(deliveryLabels))
  ].join('\n');
}
function renderConnections(data) {
  const badge = (id, text, good) => {
    const el = $(id);
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('green', Boolean(good));
  };
  const client = data.extension.clients[0];
  const browser = { edge:'Edge', chrome:'Chrome' }[client?.browser];
  const waiting = data.browserPairings?.length ? '브라우저 대기' : '연결 대기';
  badge('discordState',t(data.connected ? '연결됨' : data.connecting ? '연결 중…' : '대기'),data.connected);
  badge('desktopState',t(data.desktopConnected ? '연결됨' : '브라우저 모드'),data.desktopConnected);
  badge('edgeState',!client ? t(waiting) : data.extension.clients.length === 1 && browser && client.version
    ? browser + ' ' + client.version : t('연결됨'),data.extensionConnected);
  badge('mediaState',t(({playing:'재생 감지됨',paused:'일시정지'})[data.mediaState] || '재생 대기'),data.mediaState === 'playing');
  for (const id of ['deliveryState','publishedTag']) badge(id,t(deliveryLabels[data.delivery] || '활동 대기'),data.published);
  const hints = [];
  if (remedies[data.delivery]) hints.push(t(remedies[data.delivery]));
  if (data.config.sourceMode === 'auto' && data.config.enabled) {
    if (!client) hints.push(t(data.browserPairings?.length ? '연결한 브라우저에서 확장을 켜고 다시 확인하세요.' : '스토어 확장을 설치하고 아래에서 연결 코드를 만드세요.'));
    else if (data.mediaState === 'waiting') hints.push(t('미디어 탭을 새로고침하고 YouTube·YouTube Music·SoundCloud를 재생하세요.'));
    else if (data.delivery === 'idle') hints.push(t('재생을 시작하고 고정한 탭과 제외할 단어를 확인하세요.'));
  }
  if (data.config.sourceMode === 'manual' && data.mediaState === 'playing') hints.push(t('직접 입력 모드예요. 재생 중인 미디어를 공유하려면 자동 감지를 선택하세요.'));
  const hint = hints.join('\n');
  if ($('connectionError').textContent !== hint) $('connectionError').textContent = hint;
  const preview = diagnosticsText(data);
  if ($('diagnostics').value !== preview) $('diagnostics').value = preview;
}
function initConnectionTools() {
  $('cancelResume').onclick = () => $('resumeDialog').close('cancel');
  $('confirmResume').onclick = () => $('resumeDialog').close('resume');
  $('troubleshoot').onclick = () => showGuide(guideSteps.findIndex(step => step.label === '문제 해결'));
  $('recheck').onclick = async () => {
    $('recheck').disabled = true;
    try { render(await mutate('connections/check',{})); notify(t('연결 상태를 다시 확인했어요.')); }
    catch { notify(t('앱 응답이 없어요. Presence Studio를 다시 실행하세요.')); }
    finally { $('recheck').disabled = false; }
  };
  $('copyDiagnostics').onclick = async () => {
    try { await navigator.clipboard.writeText($('diagnostics').value); notify(t('진단 정보를 복사했어요.')); }
    catch { $('diagnostics').select(); notify(t('선택된 진단 정보를 직접 복사해 주세요.')); }
  };
}
