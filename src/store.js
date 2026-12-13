import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {hash} from './adapters.js';
import {enrichConversationMeta, hallForSource, projectKeyFromPath, projectLabel, HALL_LABELS} from './library-shelf.mjs';
import {BROWSER_SOURCES} from './browser-bridge.js';
import {messageKey} from './sync-snapshots.js';
import {DB_FILE} from './constants.js';
import {backupDatabase} from './backup.mjs';
import {existsSync,renameSync} from 'node:fs';
const SHELF_VERSION=4;
function openDatabase(root){
  const dbPath=join(root,DB_FILE);
  const legacy=join(root,'memo.sqlite');
  if(!existsSync(dbPath)&&existsSync(legacy))renameSync(legacy,dbPath);
  return new DatabaseSync(dbPath);
}
export class Store {
  constructor(root) {
    this.root=root;this.closed=false;mkdirSync(root,{recursive:true,mode:0o700}); this.db=openDatabase(root);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS conversations(id INTEGER PRIMARY KEY, source TEXT NOT NULL, thread TEXT NOT NULL, title TEXT NOT NULL, updated TEXT NOT NULL, body TEXT NOT NULL, text TEXT NOT NULL, version TEXT NOT NULL, UNIQUE(source,thread));
    CREATE VIRTUAL TABLE IF NOT EXISTS search USING fts5(title,text,content='conversations',content_rowid='id',tokenize='trigram');
    CREATE TRIGGER IF NOT EXISTS ci AFTER INSERT ON conversations BEGIN INSERT INTO search(rowid,title,text) VALUES(new.id,new.title,new.text); END;
    CREATE TRIGGER IF NOT EXISTS cd AFTER DELETE ON conversations BEGIN INSERT INTO search(search,rowid,title,text) VALUES('delete',old.id,old.title,old.text); END;
    CREATE TRIGGER IF NOT EXISTS cu AFTER UPDATE ON conversations BEGIN INSERT INTO search(search,rowid,title,text) VALUES('delete',old.id,old.title,old.text); INSERT INTO search(rowid,title,text) VALUES(new.id,new.title,new.text); END;
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS ingestion_events(id INTEGER PRIMARY KEY,source TEXT NOT NULL,thread TEXT NOT NULL,created TEXT NOT NULL,messages INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS contexts(id TEXT PRIMARY KEY,caller TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS deliveries(id TEXT PRIMARY KEY,process TEXT NOT NULL REFERENCES contexts(id),request TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('prepared','committed','abandoned')),created TEXT NOT NULL,query TEXT NOT NULL,payload TEXT NOT NULL,UNIQUE(process,request));`);
    // A process restart cannot establish delivery of an in-flight response.
    this.db.exec("UPDATE deliveries SET status='abandoned' WHERE status='prepared'");
    try{this.db.exec('ALTER TABLE conversations ADD COLUMN shelf_project TEXT NOT NULL DEFAULT \'\'');}catch{/* column exists */}
    try{this.db.exec('CREATE INDEX IF NOT EXISTS idx_conv_shelf ON conversations(source, shelf_project)');}catch{}
    const shelfVersion=this.getSetting('shelfProjectVersion',0);
    if(shelfVersion<SHELF_VERSION){
      this.db.exec("UPDATE conversations SET shelf_project = ''");
      this.setSetting('shelfProjectVersion',SHELF_VERSION);
      this.backfillShelfProjects();
    }
    this.reclaimSpace();
    this.reclaimFree();
  }
  /** Merge FTS5 segments and rebuild the file. Trigram indexes fragment badly after re-syncs. */
  compact(){
    try{this.db.exec("INSERT INTO search(search) VALUES('optimize')");}catch{/* FTS not built yet */}
    this.db.exec('VACUUM');
  }
  /** Consistent snapshot without stopping the server (`VACUUM INTO`, not `cp`). */
  backup({dir=join(this.root,'backups'),now=new Date()}={}){
    return backupDatabase(this.db,{dir,now});
  }
  /** Return free pages after a bulk rewrite (shelf backfill, sync) instead of leaving them in the file. */
  reclaimFree(min=32){
    try{if(this.db.prepare('PRAGMA freelist_count').get().freelist_count>min)this.db.exec('PRAGMA incremental_vacuum');}catch{}
  }
  /**
   * One-shot storage maintenance: adopt incremental auto-vacuum and return the
   * pages left behind by re-syncs. Without this the file only ever grows — the
   * trigram index rewrites rows on every body change.
   */
  reclaimSpace(){
    if(this.getSetting('autoVacuumVersion',0)>=1)return;
    try{
      const mode=this.db.prepare('PRAGMA auto_vacuum').get().auto_vacuum;
      if(mode!==2){
        this.db.exec('PRAGMA auto_vacuum=INCREMENTAL');
        if(this.db.prepare('PRAGMA page_count').get().page_count>1)this.db.exec('VACUUM');
      }
      this.setSetting('autoVacuumVersion',1);
      this.db.exec('PRAGMA incremental_vacuum');
    }catch{/* busy or read-only: retry on next open */}
  }
  backfillShelfProjects(){
    if(this.closed)return;
    const rows=this.db.prepare("SELECT id, source, body FROM conversations WHERE shelf_project = ''").all();
    if(!rows.length)return;
    const updShelf=this.db.prepare('UPDATE conversations SET shelf_project = ? WHERE id = ?');
    const updBody=this.db.prepare('UPDATE conversations SET body = ? WHERE id = ?');
    for(const row of rows){
      try{
        const conv=JSON.parse(row.body);
        enrichConversationMeta(conv.meta);
        const key=conv.meta.projectKey||'';
        updShelf.run(key,row.id);
        updBody.run(JSON.stringify(conv),row.id);
      }catch{/* skip corrupt row */}
    }
  }
  getSetting(key,fallback){if(this.closed)return fallback;const row=this.db.prepare('SELECT value FROM settings WHERE key=?').get(key);return row?JSON.parse(row.value):fallback;}
  setSetting(key,value){if(this.closed)return;this.db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(key,JSON.stringify(value));}
  save(c){enrichConversationMeta(c.meta);const shelf=c.meta.projectKey||projectKeyFromPath(c.meta.channelId,c.meta.sourcePath||'');c.meta.projectKey=shelf;const body=JSON.stringify(c),version=hash(body);const prior=this.db.prepare('SELECT version,body FROM conversations WHERE source=? AND thread=?').get(c.meta.channelId,c.meta.threadId);if(prior?.version===version)return false;
    const old=new Map();for(const r of prior?JSON.parse(prior.body).records:[]){const key=messageKey(r);old.set(key,(old.get(key)||0)+1);}
    let messages=0;for(const r of c.records){const key=messageKey(r),count=old.get(key)||0;if(count)old.set(key,count-1);else messages++;}
    this.db.exec('BEGIN IMMEDIATE');try{
      this.db.prepare('INSERT INTO conversations(source,thread,title,updated,body,text,version,shelf_project) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(source,thread) DO UPDATE SET title=excluded.title,updated=excluded.updated,body=excluded.body,text=excluded.text,version=excluded.version,shelf_project=excluded.shelf_project').run(c.meta.channelId,c.meta.threadId,c.meta.title,c.meta.lastActiveAt,body,c.records.map(x=>x.text).join('\n'),version,shelf);
      if(messages)this.db.prepare('INSERT INTO ingestion_events(source,thread,created,messages) VALUES(?,?,?,?)').run(c.meta.channelId,c.meta.threadId,new Date().toISOString(),messages);
      this.db.exec('COMMIT');return true;
    }catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  list({q='',source='',hall='',project='',limit=200,offset=0}={}){
    const clauses=[],args=[];
    if(source){clauses.push('source=?');args.push(source);}
    if(project){clauses.push('shelf_project=?');args.push(project);}
    else if(hall==='local')clauses.push("source NOT LIKE 'browser-%'");
    else if(hall==='web')clauses.push("source LIKE 'browser-%'");
    if(q && [...q].length>=3 && !/[\s%_]/.test(q)){clauses.push('id IN (SELECT rowid FROM search WHERE search MATCH ?)');args.push('"'+q.replaceAll('"','""')+'"');}
    if(q){clauses.push("(title LIKE ? ESCAPE '\\' OR text LIKE ? ESCAPE '\\')");const pattern='%'+q.replace(/[\\%_]/g,'\\$&')+'%';args.push(pattern,pattern);}
    // Trigram narrows long literals; LIKE preserves exact substring/short-query behavior.
    const where=clauses.length?' WHERE '+clauses.join(' AND '):'';
    const total=this.db.prepare('SELECT count(*) AS n FROM conversations'+where).get(...args).n;
    const items=this.db.prepare('SELECT id,source,thread,title,updated,substr(text,1,160) AS preview FROM conversations'+where+' ORDER BY updated DESC,id DESC LIMIT ? OFFSET ?').all(...args,Math.min(200,Math.max(1,limit)),Math.max(0,offset));return {items,total};
  }
  read(id){const r=this.db.prepare('SELECT body FROM conversations WHERE id=?').get(id);return r?JSON.parse(r.body):null;}
  all(sources){return this.db.prepare('SELECT body FROM conversations').all().map(r=>JSON.parse(r.body)).filter(c=>!sources?.length||sources.includes(c.meta.channelId));}
  context(id,caller){if(!id){id=randomUUID();this.db.prepare('INSERT INTO contexts VALUES(?,?)').run(id,caller);}else{const row=this.db.prepare('SELECT caller FROM contexts WHERE id=?').get(id);if(!row||row.caller!==caller)throw new Error('process_id 不存在或不属于当前调用方');}return id;}
  seen(process){return this.db.prepare("SELECT payload FROM deliveries WHERE process=? AND status IN ('committed','prepared')").all(process).flatMap(r=>JSON.parse(r.payload).evidence.flatMap(e=>e.unitIds));}
  prepare(process,request,query,payload){const prior=this.db.prepare('SELECT * FROM deliveries WHERE process=? AND request=?').get(process,request);if(prior)return prior;
    const row={id:randomUUID(),process,request,status:'prepared',created:new Date().toISOString(),query,payload:JSON.stringify(payload)};
    this.db.prepare('INSERT INTO deliveries VALUES(?,?,?,?,?,?,?)').run(row.id,row.process,row.request,row.status,row.created,row.query,row.payload);return row;}
  finish(id,status){if(this.closed)return;this.db.prepare("UPDATE deliveries SET status=? WHERE id=? AND status='prepared'").run(status,id);}
  activity(){return this.db.prepare('SELECT d.*,c.caller FROM deliveries d JOIN contexts c ON c.id=d.process ORDER BY d.created DESC LIMIT 100').all().map(r=>({...r,payload:JSON.parse(r.payload)}));}
  stats(){return {conversations:this.db.prepare('SELECT count(*) n FROM conversations').get().n,messages:this.all().reduce((n,c)=>n+c.records.length,0),recalls:this.db.prepare("SELECT count(*) n FROM deliveries WHERE status='committed'").get().n};}
  sources(){return this.db.prepare('SELECT source, count(*) AS count FROM conversations GROUP BY source ORDER BY count DESC, source ASC').all();}
  libraryTree(){
    const total=this.db.prepare('SELECT count(*) n FROM conversations').get().n;
    const sourceRows=this.db.prepare('SELECT source, count(*) AS count FROM conversations GROUP BY source').all();
    const projectRows=this.db.prepare("SELECT source, shelf_project AS projectKey, count(*) AS count FROM conversations WHERE shelf_project != '' GROUP BY source, shelf_project ORDER BY count DESC, projectKey ASC").all();
    const projectsBySource=new Map();
    for(const row of projectRows){
      if(!projectsBySource.has(row.source))projectsBySource.set(row.source,[]);
      projectsBySource.get(row.source).push({key:row.projectKey,label:projectLabel(row.source,row.projectKey),count:row.count});
    }
    const halls=[{id:'all',label:HALL_LABELS.all,count:total,sources:[]}];
    for(const hallId of ['local','web']){
      let sources;
      if(hallId==='web'){
        const counts=new Map(sourceRows.filter(r=>hallForSource(r.source)==='web').map(r=>[r.source,r.count]));
        sources=BROWSER_SOURCES.map(id=>({id,count:counts.get(id)||0,projects:projectsBySource.get(id)||[]}));
      }else{
        sources=sourceRows.filter(r=>hallForSource(r.source)===hallId).map(r=>({
          id:r.source,
          count:r.count,
          projects:projectsBySource.get(r.source)||[],
        }));
      }
      const count=sources.reduce((n,s)=>n+s.count,0);
      if(hallId==='web'||count)halls.push({id:hallId,label:HALL_LABELS[hallId],count,sources});
    }
    return {total,halls};
  }
  close(){if(this.closed)return;this.closed=true;this.db.close();}
}
