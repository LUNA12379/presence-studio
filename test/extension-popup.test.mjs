import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../extension/popup.html', import.meta.url), 'utf8');
const script = fs.readFileSync(new URL('../extension/popup.js', import.meta.url), 'utf8');

test('popup guides users from offline through pairing, detection and disconnect in both languages', async () => {
  const nodes = new Map();
  for (const [,id] of html.matchAll(/ id="([^"]+)"/g)) {
    nodes.set(id,{ classList:{toggle(){}}, value:'' });
  }
  const labels = [...html.matchAll(/data-text="([^"]+)"/g)].map(([,text])=>({dataset:{text}}));
  const document = {documentElement:{}, getElementById:id=>nodes.get(id), querySelectorAll:()=>labels};
  const node = id => nodes.get(id);
  let response = {available:false,connected:false};
  const chrome = {
    runtime:{getManifest:()=>({version:'1.4.1'}),sendMessage:async()=>response},
    storage:{local:{get:async()=>({}),set:async()=>{}}},
    i18n:{getUILanguage:()=> 'en'}
  };
  await vm.runInNewContext(script,{chrome,document});
  assert.equal(node('getApp').hidden,false);
  assert.equal(node('openApp').hidden,true);
  assert.equal(node('pairForm').hidden,true);
  assert.ok(labels.every(label=>label.textContent));
  response={available:true,connected:false};
  await node('retry').onclick();
  assert.equal(node('pairForm').hidden,false);
  assert.equal(node('getApp').hidden,true);
  node('language').onclick();
  assert.match(node('intro').textContent,/일회용/);
  const submit = async () => {
    node('pairForm').onsubmit({preventDefault(){}});
    await new Promise(resolve=>setImmediate(resolve));
  };
  node('code').value='ABCD-1234-1234';
  response={ok:false,error:'invalidCode'};
  await submit();
  assert.match(node('message').textContent,/12/);
  assert.ok(node('code').value);
  response={ok:false,error:'expiredCode'};
  await submit();
  assert.match(node('message').textContent,/만료/);
  assert.equal(node('code').value,'');
  response={ok:true,connected:true,mediaState:'waiting'};
  await submit();
  assert.equal(node('pairForm').hidden,true);
  assert.match(node('intro').textContent,/새로고침/);
  assert.equal(node('disconnect').hidden,false);
  for(const mediaState of ['playing','paused','unknown']) {
    response={connected:true,mediaState};
    await node('retry').onclick();
    assert.ok(node('title').textContent && node('intro').textContent);
  }
  response={ok:true,connected:false};
  await node('disconnect').onclick();
  assert.equal(node('pairForm').hidden,false);
  assert.match(node('message').textContent,/해제/);
});
