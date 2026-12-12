import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {EXEC_NAME} from './mac-bundle.mjs';
const app=resolve(process.argv[2]);
const bin=join(app,'Contents/MacOS',EXEC_NAME);
const server=pathToFileURL(join(app,'Contents/Resources/app/src/server.js')).href;
const code=`import {start} from ${JSON.stringify(server)};
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';import assert from 'node:assert/strict';
const directory=await mkdtemp(join(tmpdir(),'memocat-package-'));let app;
try{app=await start({port:0,dataDir:directory});
const home=await fetch(app.url+'/');assert.equal(home.status,200,'/');const html=await home.text();assert.match(html,/logone/);
const script=html.match(/src="(\\/static\\/[^"]+\\.js)"/);assert.ok(script,'vite bundle');
const bundle=await fetch(app.url+script[1]);assert.equal(bundle.status,200,script[1]);await bundle.arrayBuffer();
for(const path of ['/api/state','/api/browser/config','/assets/app-icon-64.png']){const response=await fetch(app.url+path);assert.equal(response.status,200,path);await response.arrayBuffer();}
console.log('Packaged Electron backend and UI assets verified');
}finally{await app?.close();await rm(directory,{recursive:true,force:true});}`;
execFileSync(bin,['--input-type=module','-e',code],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},stdio:'inherit',timeout:30000,cwd:'/private/tmp'});

const env={...process.env,MEMOCAT_VERIFY_PACKAGE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const output=execFileSync(bin,[],{env,encoding:'utf8',timeout:30000,cwd:'/private/tmp'});
const status=JSON.parse(output.split('\n').find(line=>line.startsWith('MEMOCAT_PACKAGE '))?.slice(16)||'{}');
if(!status.packaged||!status.loginApi)throw new Error('Installed desktop startup capability verification failed');
console.log('Packaged app identity and login-item API verified');
