const $ = id => document.getElementById(id);
let bearer = '';
let pairingToken = new URLSearchParams(location.hash.slice(1)).get('pair') || '';
if (pairingToken) history.replaceState(null, '', location.pathname);
async function api(path, body) {
  const response = await fetch('/api/' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{...(bearer ? {Authorization:'Bearer '+bearer} : {}), ...(body === undefined ? {} : {'Content-Type':'application/json'})},
    body:body === undefined ? undefined : JSON.stringify(body), cache:'no-store'});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed');
  return result;
}
function report(text) { $('message').textContent = text; }
function safe(fn) { return async event => { event.preventDefault(); try { await fn(); } catch (e) { report(e.message); } }; }
function renderSettings(result) {
  $('status').textContent = 'Gemini: '+(result.geminiConfigured?'configured':'not configured')+
    '\nElevenLabs: '+(result.elevenlabsConfigured?'configured':'not configured')+'\nModel: '+(result.model || 'not selected');
}
$('loginForm').onsubmit = safe(async () => {
  let result; try { result=await api('login',{email:$('email').value,password:$('password').value}); }
  finally {$('password').value='';}
  bearer=result.accessToken;
  const me=await api('me');
  $('login').hidden=true; $('account').hidden=false; $('pairing').hidden=false;
  $('settings').hidden=!me.owner; $('confirmForm').hidden=!pairingToken; $('startForm').hidden=!!pairingToken;
  if(me.owner) renderSettings(await api('settings'));
  report('Signed in.');
});
$('logout').onclick=()=>{bearer='';location.reload();};
$('settingsForm').onsubmit=safe(async()=>{
  const body={};for(const id of ['geminiKey','elevenlabsKey','model']) if($(id).value.trim()) body[id]=$(id).value.trim();
  try {renderSettings(await api('settings',body));report('Session settings saved.');}
  finally {$('geminiKey').value='';$('elevenlabsKey').value='';}
});
$('startForm').onsubmit=safe(async()=>{
  const result=await api('pair/start',{deviceLabel:$('laptop').value});
  $('qr').src=result.qr;$('qr').hidden=false;$('pairStatus').textContent='Expires: '+new Date(result.expiresAt).toLocaleTimeString();
});
$('confirmForm').onsubmit=safe(async()=>{
  const result=await api('pair/confirm',{confirm:true,token:pairingToken,deviceLabel:$('phone').value});
  pairingToken='';$('confirmForm').hidden=true;$('pairStatus').textContent='Account linked to '+result.laptop+'; no control permissions.';
});
$('check').onclick=safe(async()=>{
  $('download').hidden=true;$('download').removeAttribute('href');
  const {release}=await api('release');
  if(!release){$('releaseStatus').textContent='No eligible published installer.';return;}
  $('releaseStatus').textContent=release.version+' · SHA-256 '+release.sha256;
  $('download').href=release.url;$('download').hidden=false;
});
