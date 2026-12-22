async function testPlayback(load){
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++};
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.parent=null;this.style={};this.events={};this.textContent='';}
  get isConnected(){return this.tag==='root'||!!this.parent?.isConnected}
  append(...xs){for(const x of xs){x.remove();this.children.push(x);x.parent=this}}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}
  replaceChildren(...xs){for(const x of [...this.children])x.remove();this.append(...xs)}
  after(n){if(this.parent){let i=this.parent.children.indexOf(this);n.remove();this.parent.children.splice(i+1,0,n);n.parent=this.parent}}
  setAttribute(k,v){this[k]=v}
  addEventListener(k,v){this.events[k]=v}
  scrollIntoView(){}
  contains(n){return this===n||this.children.some(x=>x.contains(n))}
 }
 const root=new Node('root'),head=new Node('head'),mount=new Node('mount'),card=new Node('card');root.append(head,mount,card);
 const doc={head,createElement:t=>new Node(t)};
 const events=[];let destroyed=0;
 const win={location:{origin:'https://example.test'},HS_PLAYBACK_LINKS:{A:{youtube:'abcdefghijk',spotify:'0123456789012345678901'},B:{spotify:'abcdefghijklmnopqrstuv'},BAD:{youtube:'bad',spotify:'bad'}},YT:{Player:function(iframe,cfg){events.push(cfg.events);this.destroy=()=>{destroyed++}}}};
 load(win,doc);
 const api=win.HSPlayback;
 const walk=(n,p)=>p(n)?n:n.children.map(x=>walk(x,p)).find(Boolean);
 const iframe=()=>walk(root,n=>n.tag==='iframe');
 const click=(n,label)=>walk(n,x=>x.tag==='button'&&x.textContent===label).events.click();
 ok(Object.keys(api.sourcesFor('BAD')).length===0,'malformed mapping rejected');
 ok(api.sourcesFor('A').youtube==='abcdefghijk','valid mapping');
 win.HS_LISTENING_PLAYBACK_LINKS={A:{youtube:null,spotify:'bad'}};
 ok(api.sourcesFor('A').youtube==='abcdefghijk','invalid listening YouTube ID must preserve valid fallback');
 ok(api.sourcesFor('A').spotify==='0123456789012345678901','invalid listening Spotify ID must preserve valid fallback');
 win.HS_LISTENING_PLAYBACK_LINKS.A.youtube='zyxwvutsrqp';
 ok(api.sourcesFor('A').youtube==='zyxwvutsrqp','valid listening ID keeps priority');
 delete win.HS_LISTENING_PLAYBACK_LINKS;
 api.open({id:'A',title:'A',artist:'test'},card,mount);await Promise.resolve();await Promise.resolve();
 ok(iframe().src.includes('youtube-nocookie.com'),'YT first');
 const first=iframe(),owner=mount.children[0];ok(api.retainFor(mount,['A','B'])&&iframe()===first,'retained mount and iframe');
 events[0].onError({data:150});ok(iframe().src.includes('open.spotify.com'),'fallback');
 events[0].onError({data:150});ok(iframe().src.includes('open.spotify.com'),'stale error ignored');
 ok(destroyed===1,'disposed first player');
 click(owner,'Nghe bằng YouTube');await Promise.resolve();await Promise.resolve();ok(iframe().src.includes('youtube-nocookie.com'),'manual return');
 api.open({id:'B',title:'B',artist:'test'},card,mount);ok(iframe().src.includes('open.spotify.com'),'new track');
 events[1].onError({data:101});ok(iframe().src.includes('abcdefghijklmnopqrstuv'),'old callback ignored');
 click(owner,'Nghe bằng YouTube');ok(iframe().src.includes('abcdefghijklmnopqrstuv'),'detached controls ignored');

 const staleClose=walk(owner,x=>x.tag==='button'&&x.textContent==='Đóng trình phát');
 staleClose.events.click();ok(iframe()?.src.includes('abcdefghijklmnopqrstuv'),'stale close must not stop current track');
 const orphanCard=new Node('card');api.open({id:'A',title:'stale',artist:'test'},orphanCard,mount);
 ok(iframe()?.src.includes('abcdefghijklmnopqrstuv'),'detached card cannot interrupt current track');
 const orphanMount=new Node('mount');api.open({id:'A',title:'stale',artist:'test'},card,orphanMount);
 ok(iframe()?.src.includes('abcdefghijklmnopqrstuv'),'detached mount cannot interrupt current track');
 const activeClose=walk(mount,x=>x.tag==='button'&&x.textContent==='Đóng trình phát');activeClose.events.click();ok(!iframe(),'active close still works');
 api.open({id:'B',title:'B',artist:'test'},card,mount);
 ok(!api.retainFor(mount,['A'])&&!iframe(),'removed song stops');
 api.open({id:'A',title:'A',artist:'test'},card,mount);api.stop();await Promise.resolve();await Promise.resolve();ok(!iframe(),'close before API callback');
 api.open({id:'BAD',title:'bad',artist:'test'},card,mount);ok(!iframe(),'invalid source search-only');api.stop();
 // The first source may fail before YouTube can emit an error event.
 delete win.YT;
 api.open({id:'A',title:'A',artist:'test'},card,mount);
 walk(head,n=>n.tag==='script').onerror();
 await new Promise(resolve=>setImmediate(resolve));
 ok(iframe().src.includes('open.spotify.com/embed/track/0123456789012345678901'),'API load failure switches to the same track on Spotify');
 const fallbackOwner=mount.children[0];
 ok(walk(fallbackOwner,n=>n.tag==='a'&&n.textContent==='Mở trực tiếp trên Spotify').href.endsWith('/0123456789012345678901'),'direct Spotify link keeps the same track');
 click(fallbackOwner,'Nghe bằng YouTube');
 walk(head,n=>n.tag==='script').onerror();
 await new Promise(resolve=>setImmediate(resolve));
 ok(iframe().src.includes('youtube-nocookie.com'),'manual YouTube selection remains available if the API fails again');
 ok(walk(fallbackOwner,n=>n.tag==='a'&&n.textContent==='Mở trực tiếp trên YouTube').href.endsWith('?v=abcdefghijk'),'direct YouTube link keeps the same video');
 api.stop();
 return checks;
}
const fs=require('node:fs');const path=require('node:path');testPlayback((w,d)=>new Function('window','document',fs.readFileSync(path.join(__dirname,'../playback.js'),'utf8'))(w,d)).then(n=>console.log('PASS: '+n+' mock playback checks')).catch(e=>{console.error(e);process.exitCode=1});
