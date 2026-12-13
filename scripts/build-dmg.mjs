import {readFile,symlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {prepareMacApp,run,PRODUCT_NAME} from './mac-bundle.mjs';

const root=resolve(import.meta.dirname,'..');
if (process.platform !== 'darwin') {
  console.error('这个脚本只在 macOS 上运行：它需要 Electron.app、codesign 与 hdiutil。');
  process.exit(1);
}
run('npm',['run','build:ui']);
const pkg=JSON.parse(await readFile(join(root,'package.json'),'utf8'));
const stage=join(root,'dist','mac-'+process.arch);
const app=await prepareMacApp({
  root,
  stage,
  pkg,
  sourceApp:join(root,'node_modules/electron/dist/Electron.app')
});
run('/usr/bin/codesign',['--force','--deep','--sign','-',app]);
run('/usr/bin/codesign',['--verify','--deep','--strict',app]);
run(process.execPath,[join(root,'scripts/verify-packaged.mjs'),app]);
await symlink('/Applications',join(stage,'Applications'));
const image=join(root,'dist',`logone-${pkg.version}-macOS-${process.arch}.dmg`);
run('/usr/bin/hdiutil',['create','-volname',PRODUCT_NAME,'-srcfolder',stage,'-ov','-format','UDZO',image]);
run('/usr/bin/hdiutil',['verify',image]);
console.log(`Built ${image}`);
