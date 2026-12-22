import test from 'node:test';
import assert from 'node:assert/strict';
import {selectOfficialInstaller} from '../src/lib/installerPolicy.ts';
const owner='opc04382-cyber',repo='Zavi-ai-3',name='ZAVI-AI-Setup.exe',tag='v1.0.0';
const asset={name,state:'uploaded',size:123,browser_download_url:'https://github.com/'+owner+'/'+repo+'/releases/download/'+tag+'/'+name,digest:'sha256:'+'a'.repeat(64)};
test('existing website accepts only exact official asset and digest',()=>{
 assert.equal(selectOfficialInstaller(owner,repo,name,tag,[asset]),asset);
 for(const bad of [{...asset,name:'Faizan-Service-Setup.exe'},{...asset,name:'other.exe'},{...asset,digest:null},{...asset,state:'starter'},{...asset,browser_download_url:'https://github.com/other/repo/releases/download/v1.0.0/'+name}])
 assert.equal(selectOfficialInstaller(owner,repo,name,tag,[bad]),undefined);
 assert.equal(selectOfficialInstaller(owner,'other',name,tag,[asset]),undefined);
});
