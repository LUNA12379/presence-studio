// Invoked only by the desktop verifier against an isolated test data directory.
(async()=>{
  window.studioVerification={done:false};
  const assert=(condition,message)=>{if(!condition)throw new Error(message);};
  const wait=async predicate=>{for(let i=0;i<60;i++){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,100));}throw new Error('UI update timed out');};
  try{
    await wait(()=>!!latest);
    assert($('guideDialog').open,'Startup guide did not open');
    for(let i=1;i<guideSteps.length;i++)$('guideNext').click();
    assert($('guideProgress').max===guideSteps.length,'Guide progress does not match its pages');
    assert(!$('guidePreference').hidden,'Final page preference is missing');
    $('guideNeverAgain').checked=true;$('guideFinish').click();
    await wait(()=>!$('guideDialog').open);assert(latest.config.showGuideOnStartup===false,'Guide preference was not saved');
    panel('settings');$('openGuide').click();assert($('guideDialog').open,'Settings cannot reopen the guide');$('guideClose').click();
    panel('custom');
    await wait(()=>!$('refreshDiscordImages').disabled);
    assert($('discordImage').options.length===1,'Fixture should start with a cached empty list');
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=320;const context=canvas.getContext('2d');const gradient=context.createLinearGradient(0,0,480,320);gradient.addColorStop(0,'#8b9dff');gradient.addColorStop(1,'#152d4c');context.fillStyle=gradient;context.fillRect(0,0,480,320);context.fillStyle='#e5eaff';context.font='bold 160px sans-serif';context.textAlign='center';context.fillText('P',240,215);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),file=new File([blob],'내 활동.png',{type:'image/png'}),beforeCount=imageCatalog.length,beforeSelection=$('localImage').value;
    let importing=importImage(file);await wait(()=>$('cropDialog').open);
    $('cropCancel').click();await importing;
    assert(imageCatalog.length===beforeCount&&$('localImage').value===beforeSelection,'Cancel changed saved images');
    importing=importImage(file);await wait(()=>$('cropDialog').open);
    assert($('cropSize').value==='1024'&&!$('cropUpscale').hidden,'Small source should offer Discord size and explain enlargement');
    $('cropZoom').value='1.7';$('cropZoom').dispatchEvent(new Event('input',{bubbles:true}));
    const beforeMove=$('cropCanvas').toDataURL();$('cropCanvas').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',shiftKey:true,bubbles:true}));
    assert($('cropCanvas').toDataURL()!==beforeMove,'Keyboard pan did not change the cropped image');
    $('cropMode').value='contain';$('cropMode').dispatchEvent(new Event('change',{bubbles:true}));
    assert($('cropCanvas').getContext('2d').getImageData(0,0,1,1).data[3]===0,'Whole-image mode did not preserve transparent padding');
    assert($('cropZoom').disabled,'Zoom should be disabled while fitting the whole image');
    $('cropMode').value='crop';$('cropMode').dispatchEvent(new Event('change',{bubbles:true}));$('cropReset').click();
    if(window.studioCaptureCrop){window.studioCropReady=true;await wait(()=>window.studioCropCaptured);}
    $('cropSave').click();await importing;
    const imageId=$('localImage').value;assert(imageId.length===64,'File image was not selected');
    await wait(()=>$('manualPreviewImage').complete&&$('manualPreviewImage').naturalWidth>0);
    assert($('manualPreviewImage').naturalWidth===1024&&$('manualPreviewImage').naturalHeight===1024,'Output is not 1024 square');
    const editing=editLocalImage();await wait(()=>$('cropDialog').open);$('cropSize').value='512';$('cropSize').dispatchEvent(new Event('change',{bubbles:true}));$('cropSave').click();await editing;
    assert(imageCatalog.some(item=>item.id===imageId)&&$('localImage').value!==imageId,'Editing overwrote the original image');
    const smaller=await createImageBitmap(await(await fetch(imageCatalog.find(item=>item.id===$('localImage').value).url)).blob());
    assert(smaller.width===512&&smaller.height===512,'512 output size was ignored');smaller.close();
    $('localImage').value=imageId;$('localImage').dispatchEvent(new Event('change',{bubbles:true}));
    $('refreshDiscordImages').click();await wait(()=>!$('refreshDiscordImages').disabled);
    assert($('discordImage').options.length===3,'Refresh did not replace the cached empty list');
    const discordId=$('discordImage').options[1].value;
    $('discordImage').value=discordId;$('discordImage').dispatchEvent(new Event('change',{bubbles:true}));
    assert($('localImage').value===imageId,'Choosing a Discord image changed the local image');
    assert($('previewDiscord').getAttribute('aria-pressed')==='true','Choosing a Discord image did not show its preview');
    $('previewLocal').click();
    assert($('manualPreviewImage').getAttribute('src')===imageCatalog.find(item=>item.id===imageId).url,'Local preview must retain its own image');
    $('manualTitle').value='이미지와 함께 집중';$('manualTitle').dispatchEvent(new Event('input',{bubbles:true}));$('manualForm').requestSubmit();
    await wait(()=>latest.config.manual.imageId===imageId&&latest.config.manual.discordAssetId===discordId);
    const publishedManual=JSON.stringify(latest.config.manual);
    assert($('savedPreset').disabled&&$('savedPreset').options.length===1,'Empty preset picker should be clear');
    const focus={...getManual(),title:'집중 · 45분',state:'사진과 음악을 곁들인 작업',type:'listening',timer:'countdown',minutes:45,buttonLabel:'작업 보기',buttonUrl:'https://example.com/work',imageUrl:'https://example.com/fallback.png'};
    setManual(focus);$('manualTitle').dispatchEvent(new Event('input',{bubbles:true}));
    $('savePreset').click();$('savePreset').click();
    await wait(()=>!presetBusy&&latest.config.presets.length===1);
    const focusId=latest.config.presets[0].id;
    assert(latest.config.presets[0].name===focus.title,'Preset should use the activity title');
    assert($('savedPreset').value===focusId&&$('savedPreset').options.length===2,'Saved preset did not immediately appear selected');
    assert(latest.config.presets[0].manual.imageId===imageId&&latest.config.presets[0].manual.discordAssetId===discordId,'Preset lost its two image selections');
    const rest={...focus,title:'잠깐 쉬는 시간',state:'조금 뒤 돌아올게요',type:'playing',timer:'none',minutes:10,imageId:'',discordAssetId:'',discordAssetAppId:'',imageUrl:'',buttonLabel:'',buttonUrl:''};
    setManual(rest);$('manualTitle').dispatchEvent(new Event('input',{bubbles:true}));$('savePreset').click();
    await wait(()=>!presetBusy&&latest.config.presets.length===2);
    const restId=$('savedPreset').value;
    assert(restId!==focusId,'New save should add a separate preset');
    assert(JSON.stringify(latest.config.manual)===publishedManual,'Saving a preset changed the shared activity');
    render(await api('config',{enabled:false}));
    $('savedPreset').value=focusId;$('savedPreset').dispatchEvent(new Event('change',{bubbles:true}));
    assert($('resumeDialog').open,'Sharing off must require consent');$('cancelResume').click();
    await wait(()=>!$('resumeDialog').open&&$('savedPreset').value===restId);
    assert(!latest.config.enabled,'Cancelling enabled sharing');
    render(await api('config',{enabled:true}));
    const normalApi=api,oldState=await api('status');let releaseOldPoll,pollStarted=false;
    api=(endpoint,body)=>{if(endpoint==='status'&&!pollStarted){pollStarted=true;return new Promise(resolve=>releaseOldPoll=resolve);}return normalApi(endpoint,body);};
    const oldPoll=refresh();await wait(()=>pollStarted);
    try{
      $('savedPreset').value=focusId;$('savedPreset').dispatchEvent(new Event('change',{bubbles:true}));
      assert($('savedPreset').disabled,'Preset picker stayed enabled while applying');
      await wait(()=>!presetBusy&&latest.config.manual.title===focus.title);
      assert(latest.config.sourceMode==='manual'&&latest.config.enabled,'Selecting a saved preset did not enable the activity');
      releaseOldPoll(oldState);await oldPoll;
      assert(latest.config.manual.title===focus.title,'A late status response reverted the selected activity');
    }finally{releaseOldPoll?.(oldState);api=normalApi;}
    const currentState=await normalApi('status'),pendingPolls=[],manualPoll=refresh;
    // Only the four requests below may participate in this controlled race.
    refresh=async()=>{};
    api=(endpoint,body)=>endpoint==='status'?new Promise(resolve=>pendingPolls.push(resolve)):normalApi(endpoint,body);
    try{
      const first=manualPoll();await wait(()=>pendingPolls.length===1);
      const second=manualPoll();await wait(()=>pendingPolls.length===2);
      pendingPolls[0]({...currentState,error:'First slow response'});await first;
      assert(latest.error==='First slow response','A pending newer poll starved a valid slow response');
      pendingPolls[1]({...currentState,error:'Second slow response'});await second;
      const third=manualPoll();await wait(()=>pendingPolls.length===3);
      const fourth=manualPoll();await wait(()=>pendingPolls.length===4);
      pendingPolls[3]({...currentState,error:'Newest response'});await fourth;
      pendingPolls[2]({...currentState,error:'Outdated response'});await third;
      assert(latest.error==='Newest response','An older poll replaced a newer response');
    }finally{refresh=manualPoll;for(const resolve of pendingPolls)resolve(currentState);api=normalApi;render(currentState);}
    for(const [key,value] of Object.entries(focus))assert(getManual()[key]===value,`Loading preset did not restore ${key}`);
    await refresh();
    assert($('savedPreset').value===focusId&&$('manualTitle').value===focus.title,'Status refresh overwrote the loaded preset');
    assert(!$('minutesRow').hidden&&$('manualPreviewTimer').textContent==='45분 남음','Loaded countdown did not update its preview');
    const appliedFocus=JSON.stringify(latest.config.manual);
    $('manualTitle').value='집중 · 50분';$('manualMinutes').value='50';$('manualTitle').dispatchEvent(new Event('input',{bubbles:true}));$('updatePreset').click();
    await wait(()=>!presetBusy&&latest.config.presets.find(p=>p.id===focusId)?.manual.minutes===50);
    assert(latest.config.presets.length===2&&latest.config.presets.find(p=>p.id===focusId).name===focus.title,'Overwrite should keep the original ID and preset name');
    assert(JSON.stringify(latest.config.manual)===appliedFocus,'Overwriting a preset changed the shared activity');
    const editedFocus=JSON.stringify(getManual());
    api=(endpoint,body)=>endpoint==='presets/apply'?Promise.reject(Error('Verification: preset request failed')):normalApi(endpoint,body);
    try{
      $('savedPreset').value=restId;$('savedPreset').dispatchEvent(new Event('change',{bubbles:true}));
      await wait(()=>!presetBusy);
      assert($('savedPreset').value===focusId&&JSON.stringify(getManual())===editedFocus&&JSON.stringify(latest.config.manual)===appliedFocus,'Failed preset apply changed the selection, editor or activity');
    }finally{api=normalApi;}
    let releaseApply,applyCalls=0;
    api=async(endpoint,body)=>{if(endpoint==='presets/apply'){applyCalls++;await new Promise(resolve=>releaseApply=resolve);}return normalApi(endpoint,body);};
    try{
      $('savedPreset').value=restId;$('savedPreset').dispatchEvent(new Event('change',{bubbles:true}));
      await wait(()=>!!releaseApply);
      $('savedPreset').dispatchEvent(new Event('change',{bubbles:true}));
      $('manualState').value='Keep edits while applying';$('manualState').dispatchEvent(new Event('input',{bubbles:true}));
      releaseApply();await wait(()=>!presetBusy);
      assert(applyCalls===1&&latest.config.manual.title===rest.title,'Pending selection sent duplicate requests or failed to apply');
      assert($('manualState').value==='Keep edits while applying','An apply response discarded a newer editor change');
    }finally{releaseApply?.();api=normalApi;}
    dirty.delete('manualForm');render(latest);
    assert($('minutesRow').hidden&&$('manualPreviewTimer').textContent===''&&!$('localImage').value&&!$('discordImage').value,'Loading a preset did not clear previous timer and image values');
    panel('presets');
    const restCard=Array.from($('presetsList').children).find(card=>card.querySelector('h3')?.textContent===rest.title);
    Array.from(restCard.querySelectorAll('button')).find(button=>button.textContent==='삭제').click();
    await wait(()=>latest.config.presets.length===1);
    assert($('savedPreset').options.length===2&&!$('savedPreset').value&&$('updatePreset').hidden,'Deleting a selected preset left a stale picker or overwrite action');
    const beforeEditOnly=JSON.stringify(latest.config.manual);
    Array.from($('presetsList').querySelectorAll('button')).find(button=>button.textContent==='편집만 하기').click();
    assert(!$('panel-custom').hidden&&$('manualTitle').value==='집중 · 50분'&&$('savedPreset').value===focusId,'Gallery load did not open the saved editor');
    assert(JSON.stringify(latest.config.manual)===beforeEditOnly,'Edit only published an activity');
    assert($('manualForm').autocomplete==='off','Browser suggestions should not be presented as saved presets');
    render(await api('config',{enabled:false}));
    $('manualForm').requestSubmit();assert($('resumeDialog').open,'Manual share must also ask for consent');
    $('confirmResume').click();await wait(()=>latest.config.enabled&&latest.config.manual.title==='집중 · 50분');
    assert(latest.config.manual.minutes===50&&latest.config.manual.imageId===imageId,'Explicit apply did not publish the loaded preset');
    await loadDiscordImages(true);assert($('localImage').value===imageId&&$('discordImage').value===discordId,'Refreshing Discord images changed a saved selection');
    window.studioVerification={done:true,imageSaved:true,presetImageSaved:true,presetImmediateList:true,presetImmediateApply:true,presetAllFieldsRestored:true,presetPollingSafe:true,presetStalePollIgnored:true,presetApplyFailureSafe:true,presetInFlightEditsPreserved:true,presetSaveDoesNotPublish:true,presetOverwrite:true,presetDeleteSynced:true,presetGalleryEditOnly:true,presetExplicitApply:true,presetDuplicateClickSafe:true,guidePreferenceSaved:true,guideReopened:true,emptyListRefreshFixed:true,separateImageSelectionsSaved:true,cropCancelSafe:true,cropAndKeyboardPan:true,containTransparency:true,output1024:true,output512:true,recropPreservesOriginal:true,imageId};
  }catch(error){window.studioVerification={done:true,error:error.stack||error.message};}
})();
