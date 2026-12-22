const $=id=>document.getElementById(id);
let token='';
const fields=['productName','companyName','founderName','assistantName','heroTitle','heroDescription','videoUrl'];
function report(message){$('message').textContent=message}
async function api(route,body){const res=await fetch('/api/'+route,{method:body===undefined?'GET':'POST',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});const result=await res.json();if(!res.ok)throw Error(result.error||'Request failed');return result}
function wrap(fn){return async e=>{e.preventDefault();try{await fn()}catch(e){report(e.message)}}}
function addShot(shot={}){
 if($('screenshots').children.length>=6){report('Maximum six screenshots');return}
 const group=document.createElement('fieldset');
 for(const [key,title,max] of [['url','Screenshot HTTPS URL',500],['title','Feature title',80],['description','Feature description',300]]){
  const label=document.createElement('label');label.textContent=title;const input=document.createElement(key==='description'?'textarea':'input');input.name=key;input.required=true;input.maxLength=max;if(key==='url')input.type='url';input.value=shot[key]||'';label.append(input);group.append(label);
 }
 const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Remove';button.onclick=()=>group.remove();group.append(button);$('screenshots').append(group);
}
function renderContent(c){for(const key of fields)$(key).value=c[key]||'';$('screenshots').replaceChildren();c.screenshots.forEach(addShot)}
function renderDraft(d){$('draft').textContent=d?d.fileName+'\n'+d.size.toLocaleString()+' bytes\nSHA-256 '+d.sha256+'\nPrivate draft — not published':'No installer draft yet';$('draftDownload').hidden=!d}
$('loginForm').onsubmit=wrap(async()=>{let r;try{r=await api('login',{email:$('email').value,password:$('password').value})}finally{$('password').value=''}token=r.accessToken;try{const me=await api('me');if(!me.owner)throw Error('Verified owner access required');const [{content},{draft}]=await Promise.all([api('website-content'),api('installer-draft')]);renderContent(content);renderDraft(draft);$('login').hidden=true;$('owner').hidden=false;report('Owner signed in')}catch(e){token='';throw e}});
$('logout').onclick=()=>{token='';location.reload()};
$('addShot').onclick=()=>addShot();
$('contentForm').onsubmit=wrap(async()=>{const content=Object.fromEntries(fields.map(key=>[key,$(key).value]));content.screenshots=[...$('screenshots').children].map(group=>Object.fromEntries([...group.querySelectorAll('input,textarea')].map(input=>[input.name,input.value])));const r=await api('website-content',content);renderContent(r.content);report('Website content saved. Open the website preview to see the changes.');});
$('uploadForm').onsubmit=wrap(async()=>{const file=$('installer').files[0];if(!file||!/\.exe$/i.test(file.name)||file.size>200*1024*1024)throw Error('Choose an EXE up to 200 MiB');$('uploadButton').disabled=true;report('Uploading private draft…');try{const res=await fetch('/api/installer-draft',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream'},body:file});const r=await res.json();if(!res.ok)throw Error(r.error||'Upload failed');renderDraft(r.draft);$('installer').value='';report('Installer uploaded privately. It is not publicly available.')}finally{$('uploadButton').disabled=false}});
$('draftDownload').onclick=wrap(async()=>{const res=await fetch('/api/installer-draft/download',{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!res.ok)throw Error('Private download failed');const url=URL.createObjectURL(await res.blob());const a=document.createElement('a');a.href=url;a.download='ZAVI-AI-Setup.exe';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)});
