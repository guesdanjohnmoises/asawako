const id = key => document.getElementById(key);
const core = ['index.html','album.js','player.js','editor.html','editor.js','zip.js','letter.txt','photo-credits.txt','START-HERE.txt'];
let files = new Map(), album;
const status = message => { id('status').textContent = message; };
id('folder').onchange = async event => {
  id('controls').disabled = true;
  const selected = new Map(Array.from(event.target.files, f => [f.webkitRelativePath.split('/').slice(1).join('/'), f]));
  try {
    for (const path of core) if (!selected.has(path)) throw Error('Choose the scrapbook folder that directly contains editor.html.');
    const data = JSON.parse((await selected.get('album.js').text()).replace(/^window\.scrapbook\s*=\s*/, '').replace(/;\s*$/, ''));
    for (const item of [...data.photos,...data.videos,...(data.music?[data.music]:[])]) {
      if (!selected.has(item.src)) throw Error('A media file is missing: '+item.src);
    }
    files = selected; album = data; render();
    id('controls').disabled = false;
    status('Folder loaded. Add media or edit the captions.');
  } catch (error) { status(error.message); }
};
function render() {
  for (const [group,listId] of [['photos','photoList'],['videos','videoList'],['music','musicList']]) {
    const list = id(listId);
    list.replaceChildren();
    const items = group === 'music' ? (album.music ? [album.music] : []) : album[group];
    items.forEach((item,i) => {
      const li=document.createElement('li'), title=document.createElement('input'), remove=document.createElement('button');
      title.type='text'; title.value=item.title; title.setAttribute('aria-label',group+' caption '+(i+1));
      title.oninput=()=>{item.title=title.value;};
      remove.textContent='Remove'; remove.onclick=()=>{
        if(group==='music') album.music=null;
        else items.splice(i,1);
        render();
      };
      li.append(title,remove);list.append(li);
    });
  }
}
for (const group of ['photos','videos','music']) {
  id(group).onchange = event => {
    const added = Array.from(event.target.files);
    for (const file of added) {
      const name = file.name.replace(/[^a-zA-Z0-9_.-]/g,'_');
      let src='media/'+name;
      for(let i=2;files.has(src);i++) src='media/'+i+'-'+name;
      files.set(src,file);
      const item = {src,title:file.name.replace(/\.[^.]+$/,'').replace(/[_-]/g,' ')};
      if(group==='music') album.music=item;
      else album[group].push(item);
    }
    event.target.value='';render();
    status(added.length+' file(s) added.'+(added.some(f=>f.size>25*1024*1024)?' A file exceeds the GitHub browser upload limit of 25 MiB. Use a smaller version for that workflow.':''));
  };
}
id('save').onclick = async () => {
  id('controls').disabled=true;id('folder').disabled=true;
  status('Preparing your personalized scrapbook…');
  try {
    const entries = new Map(core.map(path=>[path,files.get(path)]));
    entries.set('album.js',new Blob(['window.scrapbook = ',JSON.stringify(album),';\n']));
    for(const item of [...album.photos,...album.videos,...(album.music?[album.music]:[])]) entries.set(item.src,files.get(item.src));
    const url=URL.createObjectURL(await makeZip(entries));
    const a=document.createElement('a');a.href=url;a.download='Our-Personalized-Scrapbook.zip';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    status('Download ready. Extract the new ZIP and open index.html to preview.');
  } catch(error) { status('Export failed. '+error.message); }
  finally {id('controls').disabled=false;id('folder').disabled=false;}
};
