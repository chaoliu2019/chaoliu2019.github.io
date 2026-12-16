/* Integrate the official iframe only upon a user's selection.
   Native media supplies a clock. For embeds keep the last requested anchor. */
const item=document.body.dataset.lecture;
const en=item.endsWith("en"), say=(cn,eng)=>en?eng:cn;
const source=window.BKL_MEDIA[item]||{};
const hasBili=/^BV[a-zA-Z0-9]{10}$/.test(source.bvid);
const hasFile=!!source.mp4;
const startTime=f=>Math.max(0,Math.floor(f/fps));
const chapterAt=f=>loc(chapters,f);
const bestChannel=hasFile?"native":hasBili?"bili":"read";
let channel=bestChannel, selectedFile=null;
const native=()=>channel==="native"||channel==="local";
const newTab=$("online"), localFile=$("pick");
const standalone=document.createElement("a");
standalone.textContent=say("独立播放 ↗","Separate player ↗");
standalone.rel="noopener";standalone.target="_blank";standalone.hidden=!hasBili;
newTab.before(standalone);
const biliTarget=(frame,embed)=>{
 const page=chapterAt(frame), split=source.parts===true;
 const t=startTime(frame-(split?chapters[page].f:0));
 const params=new URLSearchParams({t});
 if(split) params.set("p",String(page+1));
 if(!embed)return "https://www.bilibili.com/video/"+source.bvid+"/?"+params;
 const official=new URLSearchParams({isOutside:"true"});
 if(source.aid)official.set("aid",source.aid);
 official.set("bvid",source.bvid);
 const cid=split?source.cids?.[page]:source.cid;
 if(cid)official.set("cid",cid);
 official.set("p",String(split?page+1:1));
 official.set("t",String(t));
 official.set("danmaku","0");
 official.set("autoplay","1");
 return "https://player.bilibili.com/player.html?"+official;
};
function setPart(chapter,frame){
 const a=$("part"),full=$("full");
 a.hidden=full.hidden=channel==="read";
 if(hasBili){newTab.href=biliTarget(frame,false);standalone.href=biliTarget(frame,true);}
 if(channel==="bili"){
  a.href=biliTarget(chapter.f,false);full.href=biliTarget(0,false);
 }else if(native()){
  const src=channel==="local"?selectedFile:source.mp4;
  const next=chapters[chapterAt(chapter.f)+1];
  a.href=src+"#t="+chapter.f/fps+","+(next?next.f:data.end)/fps;
  full.href=src;
 }
}
const originalHint=document.querySelector(".hint").firstChild.textContent;
function selectMedia(kind){
 if(kind==="bili"&&!hasBili||kind==="native"&&!hasFile||kind==="local"&&!selectedFile)return;
 channel=kind;
 $("passage").hidden=channel!=="read";
 $("again").textContent=channel==="read"?say("本步字幕","Captions"):say("重听","Replay");
 document.querySelector(".hint").firstChild.textContent=originalHint;
 video.pause();
 pending=null;
 $("frame").replaceChildren();
 $("fallback").hidden=true;
 $("cover").hidden=false;
 video.hidden=!native();
 if(native()){
  video.src=kind==="local"?selectedFile:source.mp4;
  pending=current;
  video.load();
 }
 document.querySelectorAll("[data-player]").forEach(b=>{
  b.setAttribute("aria-pressed",String(b.dataset.player===channel));
  b.hidden=b.dataset.player==="native"?(!hasFile||!hasBili&&!selectedFile):(!hasBili||!hasFile&&!selectedFile);
 });
 $("pickButton").textContent=channel==="local"?say("更换视频","Choose another MP4"):say("选择本地视频","Open local MP4");
 $("playerNote").textContent=channel==="bili"?
  say("页码跟随点选的章节或字幕。若嵌入播放受限，请点独立播放。","Notes follow your last selection. If playback fails, open the separate player."):
  channel==="read"?say("本版视频暂未上线。可查阅字幕和讲义，或选择本机完整 MP4 同步播放。","Recording not yet online. Browse captions and notes or open the matching MP4 to follow along."):
  say("字幕、页码和语言切换跟随播放进度。","Captions, notes and language switching follow playback.");
 if(channel==="bili")document.querySelector(".hint").firstChild.textContent=say("选择章节、步骤或字幕，跳至相应位置。 ","Select a chapter, step or caption to play from that point. ");
 if(channel==="read")document.querySelector(".hint").firstChild.textContent=say("选择章节或字幕，查看对应的讲义页。 ","Choose a chapter or caption to locate its page in the notes. ");
 const tag=document.querySelector(".watch");
 tag.textContent=channel==="read"?say("选择本地 MP4","Choose local MP4"):channel==="bili"?say("在本页播放 · B 站","Play here · Bilibili"):say("开始播放","Play video");
 $("cover").setAttribute("aria-label",tag.textContent);
 setPart(chapters[chapterAt(current)],current);
}
function embedAt(f){
 const iframe=document.createElement("iframe");
 iframe.title=document.title+" · Bilibili";
 iframe.allow="autoplay; fullscreen; picture-in-picture; encrypted-media";
 iframe.allowFullscreen=true;
 iframe.referrerPolicy="strict-origin-when-cross-origin";
 iframe.src=biliTarget(f,true);
 $("frame").replaceChildren(iframe);
 $("cover").hidden=true;
}
function externalSeek(f,play){
 sync(f);setPart(chapters[chapterAt(f)],f);
 if(channel==="bili"&&play)embedAt(f);
 else if(channel==="read"&&play&&mode==="chapters"&&document.activeElement===$("again"))show("transcript");
}
function launch(){
 if(channel==="read"){localFile.click();return}
 if(channel==="bili"){embedAt(current);return}
 jump(current,true);
}
function initMedia(){
 newTab.hidden=!hasBili;
 $("pickButton").onclick=()=>localFile.click();
 document.querySelectorAll("[data-player]").forEach(b=>b.onclick=()=>{
  if(channel===b.dataset.player){if(!$("cover").hidden)launch();else if(channel==="bili")$("frame").querySelector("iframe").focus();else video.focus();return}
  selectMedia(b.dataset.player);launch();
 });
 localFile.onchange=()=>{
  if(!localFile.files.length)return;
  const file=localFile.files[0],url=URL.createObjectURL(file),probe=document.createElement("video");
  localFile.value="";
  function fail(){URL.revokeObjectURL(url);$("playerNote").textContent=say("请选择本讲完整视频 ","Select the complete recording ")+document.body.dataset.name;}
  probe.onloadedmetadata=()=>{
   if(!Number.isFinite(probe.duration)||Math.abs(probe.duration-data.end/fps)>.3){fail();return}
   if(selectedFile)URL.revokeObjectURL(selectedFile);
   selectedFile=url;selectMedia("local");launch();
  };
  probe.onerror=fail;probe.preload="metadata";probe.src=url;
 };
 selectMedia(bestChannel);
}
function readStep(i,f){
 const p=$("passage");p.replaceChildren();p.hidden=false;
 const line=cues.filter(q=>q.i===i);
 const selected=line.filter(q=>q.f<=f).pop()||line[0];
 for(const cue of line){
  const span=document.createElement(cue===selected?"mark":"span");
  span.textContent=cue.t+" ";p.append(span);
 }
 const mark=p.querySelector("mark");
 p.scrollTop=mark?mark.offsetTop-p.offsetTop:0;
}
function searchForm(text){
 const names={"einstein":"爱因斯坦","kasner":"卡斯纳","taub":"陶布","hubble":"哈勃","gaussian":"高斯","riemann":"黎曼","ricci":"里奇","christoffel":"克里斯托费尔"};
 if(en){for(const [term,zh] of Object.entries(names))text=text.replaceAll(zh,term);return text}
 return text.replace(/einstein|kasner|taub|hubble|gaussian|riemann|ricci|christoffel/g,key=>names[key]);
}
