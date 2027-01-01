/* TOWNREBUILD v70.63 南門／中央整區刪除重做（毛毛接手）
   舊區不再生成（源頭刪除，非隱藏疊圖）：
   - app.js buildGround/buildProps/buildParticles 對 prontera/prt_fild08
     直接 return：舊 420 地面、MEADOW 地面/拼貼、土路、樹、柵欄、
     路牌、遠景、粒子永不建立；WORLD2 DECOR town、town3D 舊噴泉停建。
   - worldplus townart.build / atmos.buildWorld / wildart 南門停建：
     舊地磚、彩旗、街景、燈籠、街燈、野外拼貼永不建立。
   - mapart town/grass 舊地面圖引用刪除，圖檔刪除（見交包清單）。
   新區只有：一張 150 寬平坦整圖平面（中央 60 寬精緻 RO 整圖＋
   邊緣同色延伸，無 underlay、無第二平面、無接縫）、出生/傳送
   功能、中央功能 NPC/攤位/居民、南門守衛與出口標示。
   本檔只建新區與守功能，不再每幀掃刪舊拼貼；legacyPurge 僅清
   本檔載入前 app 初始 buildZone 已生成的舊物件一次。 */
(function(){
'use strict'; if(window.__TOWNREBUILD__)return;
var V='?v=812';
var FULL={prt_fild08:'assets/map/south_full_sharp.webp'}; // v70.93 中央改路線A(routea.js),舊整圖停建真刪除
var GEO={prt_fild08:[0,-8.8,60]}; // 整圖中心x,z,邊長；v70.85 中央放大64寬置(0,1.2)覆蓋南拱門通道，無邊緣拉伸條
var FALLBACK={prontera:0x9a958a,prt_fild08:0x9a8a6a};
var PLANE_W=64; // v70.113 平面貼近整圖,外緣露下方草地不再整片土色
var imgCache={}, planeTexCache={};

function loadImg(file){
 if(imgCache[file])return imgCache[file];
 var img=new Image(); img.decoding='async'; img.__tries=0;
 img.onerror=function(){ if(++img.__tries<12)setTimeout(function(){img.src=file+V+'&rt='+img.__tries;},800*img.__tries); };
 img.onload=function(){ var R=window.__RO3__; if(R&&R.ZONE&&FULL[R.ZONE.id]===file)try{guardBodies(R);}catch(e){} };
 img.src=file+V; imgCache[file]=img; return img;
}
/* v70.334 南門地圖全黑根源修:舊版TextureLoader.load()立刻把未載完的
   貼圖塞進MeshBasicMaterial.map,three取樣空貼圖=整片黑,保底色被map
   蓋掉;且無onerror/逾時重抓,手機冷開載入失敗或掛住就永久黑。
   改:自有Image載入+失敗/掛住自動重抓(換rt參數繞壞快取),貼圖真就緒
   前地面只顯示保底色不掛map,就緒後ensurePlane週期檢查自動換上。 */
var texCache334={},imgLoad334={};
function loadTex334(file,opts){
 opts=opts||{};
 var key=file+'|'+(opts.repeat?opts.repeat.join(','):'')+'|'+(opts.offset?opts.offset.join(','):'');
 if(texCache334[key])return texCache334[key];
 /* 同一檔案不同repeat共用同一Image載入:舊版草地/磚路各抓2-3份
    同URL平行下載,手機冷開頻寬被切分、初心者sheet更慢到 */
 var L=imgLoad334[file];
 if(!L){
  var img=new Image();img.decoding='async';
  try{img.fetchPriority='low';}catch(e){} /* 讓初心者sheet先走 */
  L={img:img,tries:0,done:false,listeners:[]};
  imgLoad334[file]=L;
  L.attempt=function(){
   if(L.done||L.tries>=10)return;
   L.tries++;
   img.src=file+V+(L.tries>1?('&rt334='+L.tries):'');
   setTimeout(function(){ /* 掛住20s視同失敗重抓,不永久黑 */
    if(!L.done&&!(img.complete&&img.naturalWidth>1))L.attempt();
   },20000);
  };
  img.onload=function(){
   if(img.naturalWidth>1){L.done=true;
    L.listeners.forEach(function(fn){try{fn();}catch(e){}});
    var R=window.__RO3__;
    if(R&&R.ZONE&&R.ZONE.id==='prt_fild08')try{guardBodies(R);}catch(e){}}
  };
  img.onerror=function(){if(L.tries<10)setTimeout(L.attempt,800*L.tries);};
  L.attempt();
 }
 var t=new THREE.Texture(L.img);
 t.wrapS=t.wrapT=opts.wrap||THREE.ClampToEdgeWrapping;
 if(opts.repeat)t.repeat.set(opts.repeat[0],opts.repeat[1]);
 if(opts.offset)t.offset.set(opts.offset[0],opts.offset[1]);
 t.anisotropy=16;t.generateMipmaps=true;
 t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 t.userData=t.userData||{};t.userData.file334=file;
 t.userData.ready334=!!(L.done&&L.img.naturalWidth>1);
 if(!t.userData.ready334)L.listeners.push(function(){
  t.userData.ready334=true;t.needsUpdate=true;});
 texCache334[key]=t;return t;
}
function texReady334(t){
 return !!(t&&t.userData&&t.userData.ready334&&t.image&&t.image.naturalWidth>1);
}
/* 地面平面:貼圖就緒才掛map,未就緒保底色(不黑);週期呼叫自動換上 */
function groundSwap334(mesh,tex,readyColor,fallbackColor){
 if(!mesh||!mesh.material)return;
 mesh.userData.__tex334=tex;
 if(texReady334(tex)){
  if(mesh.material.map!==tex){mesh.material.map=tex;mesh.material.needsUpdate=true;}
  mesh.material.color.setHex(readyColor);
 }else{
  if(mesh.material.map){mesh.material.map=null;mesh.material.needsUpdate=true;}
  mesh.material.color.setHex(fallbackColor);
 }
}
function planeTex(zone,file,w){
 if(planeTexCache[file])return planeTexCache[file];
 var img=loadImg(file);
 if(!img.complete||!(img.naturalWidth>1))return null;
 try{
  var S=2048,c=document.createElement('canvas') // v70.113 整圖佔畫布1920px;c.width=S;c.height=S;
  var g=c.getContext('2d');
  g.fillStyle=zone==='prontera'?'#9a958a':'#9a8a6a';g.fillRect(0,0,S,S);
  var iw=S*w/PLANE_W,ix=(S-iw)/2,iw0=img.naturalWidth,ih0=img.naturalHeight;
  var fadeCol=zone==='prontera'?'154,149,138':'154,138,106';
  /* v70.84 移除鏡像延伸（萬花筒拼貼退回）：相機全夾制後視野不越
     整圖，整圖外僅拱門南條/震動/過渡幀可能瞥見。以整圖邊緣像素
     向外延伸（clamp-to-edge，無對稱倒影、無建築重複）填滿平面，
     遠處漸淡到同色；母檔不重壓、無第二平面 */
  var ex=ix+iw;
  g.drawImage(img,0,0,1,ih0,0,ix,ix,iw);            /* 左緣延伸 */
  g.drawImage(img,iw0-1,0,1,ih0,ex,ix,S-ex,iw);     /* 右緣延伸 */
  g.drawImage(img,0,0,iw0,1,ix,0,iw,ix);            /* 上緣延伸 */
  g.drawImage(img,0,ih0-1,iw0,1,ix,ex,iw,S-ex);     /* 下緣延伸 */
  g.drawImage(img,0,0,1,1,0,0,ix,ix);
  g.drawImage(img,iw0-1,0,1,1,ex,0,S-ex,ix);
  g.drawImage(img,0,ih0-1,1,1,0,ex,ix,S-ex);
  g.drawImage(img,iw0-1,ih0-1,1,1,ex,ex,S-ex,S-ex);
  g.drawImage(img,ix,ix,iw,iw);
  [[ix+iw,0,S,0],[ix,0,0,0],[0,ix+iw,0,S],[0,ix,0,0]].forEach(function(f){
   var gr=g.createLinearGradient(f[0],f[1],f[2],f[3]);
   gr.addColorStop(0,'rgba('+fadeCol+',0)');
   gr.addColorStop(1,'rgba('+fadeCol+',0.55)');
   g.fillStyle=gr;g.fillRect(0,0,S,S);});
  var t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=16;t.generateMipmaps=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter; // v70.95 南門整圖掠射角不糊
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  planeTexCache[file]=t;return t;
 }catch(e){return null;}
}
function disposeObj(o){
 try{if(o.parent)o.parent.remove(o);}catch(e){}
 try{if(o.geometry)o.geometry.dispose();}catch(e){}
 try{(Array.isArray(o.material)?o.material:(o.material?[o.material]:[])).forEach(function(m){if(m&&m.dispose)m.dispose();});}catch(e){}
}
function ensurePlane(R){
 var file=FULL[R.ZONE.id];if(!file)return;
 var geo=GEO[R.ZONE.id],plane=null;
 R.ZONE.group.traverse(function(o){if(o.userData&&o.userData.__newZone761===file)plane=o;});
 if(!plane){
  plane=new THREE.Mesh(new THREE.PlaneGeometry(PLANE_W,PLANE_W),
   new THREE.MeshBasicMaterial({color:FALLBACK[R.ZONE.id],side:THREE.DoubleSide}));
  plane.rotation.x=-Math.PI/2;
  plane.position.set(geo[0],0,geo[1]);
  plane.renderOrder=3;plane.frustumCulled=false;
  plane.userData.__newZone761=file;
  R.ZONE.group.add(plane);
 }
 if(R.ZONE.id==='prt_fild08'){ // v70.116 南門改路線A:平鋪銳利草地+土路+城門立面背景,整圖不再平鋪地面(近看糊直條)
  /* v70.334 貼圖未就緒不掛map(舊版掛未載完貼圖=整片黑),保底色先顯示,
     就緒後本函式週期呼叫(800ms守候+貼圖onload)自動換上真圖 */
  var GRASS='assets/map/routea/grass_asym_seamless_sharp.webp';
  var BRICK='assets/map/routea/brick_asym_seamless_sharp.webp';
  var gm=R.ZONE.group.getObjectByName('southGrass');
  if(!gm){
   gm=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshBasicMaterial({color:0x86a860}));
   gm.rotation.x=-Math.PI/2;gm.position.set(0,-0.04,geo[1]);gm.renderOrder=2;gm.frustumCulled=false;
   gm.name='southGrass';gm.userData.__newZone761='southGrass';R.ZONE.group.add(gm);
  }
  groundSwap334(gm,loadTex334(GRASS,{wrap:THREE.MirroredRepeatWrapping,repeat:[1.5,1.5]}),0xb9c9a0,0x86a860);
  plane.userData.__southA=1;
  groundSwap334(plane,loadTex334(GRASS,{wrap:THREE.MirroredRepeatWrapping,repeat:[1,1]}),0xd8e6c4,0x86a860);
  if(!R.ZONE.group.getObjectByName('southPath')){
   var path=new THREE.Mesh(new THREE.PlaneGeometry(5.6,58) /* v70.127 路寬7->5.6 */,new THREE.MeshBasicMaterial({color:0xb49a72}));
   path.rotation.x=-Math.PI/2;path.position.set(0,0.02,-9);path.renderOrder=4;path.name='southPath';path.userData.__newZone761='southPath';
   R.ZONE.group.add(path);
   var back=new THREE.Mesh(new THREE.PlaneGeometry(80,30),new THREE.MeshBasicMaterial({color:0x9a8a6a,side:THREE.DoubleSide,fog:false,depthTest:false,depthWrite:false}));
   back.position.set(0,12,-36);back.renderOrder=-1;back.frustumCulled=false;back.name='southGateBack';back.userData.__newZone761='southGateBack';
   R.ZONE.group.add(back);
   // v70.124 北邊真城門:重用包內AI生圖 city-gate/city-wall(原零引用),sprite開深度測試
   // 正確遮擋;門洞寬約3.3對齊碰撞門洞|x|<3.0,守衛+-4.2站門柱外,背景板退為遠景
   function gateSprite(gfile,w,h,x,z,name){
    var t=loadTex334(gfile,{});
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:true,depthWrite:true,alphaTest:0.35}) /* v70.144 城牆城門寫深度 */);
    sp.scale.set(w,h,1);sp.center.set(0.5,0.02);sp.position.set(x,0,z);
    sp.renderOrder=100+z;sp.frustumCulled=false;sp.name=name;sp.userData.__newZone761=name;
    sp.userData.__tex334=t;sp.visible=texReady334(t); /* v70.334 未就緒不露黑塊 */
    R.ZONE.group.add(sp);return sp;
   }
   gateSprite('assets/prop/town/city-wall.webp',18,13,-15.5,-22.8,'southWallL');
   gateSprite('assets/prop/town/city-wall.webp',18,13,15.5,-22.8,'southWallR');
   gateSprite('assets/prop/town/city-gate.webp',15,15.2,-0.3,-21.8,'southGate'); // v70.127 城門放大前移確保出生視野可見 // 門洞中心對齊x=0通道
   // v70.124 道路邊石:磚路兩側窄石邊條,道路與草地接順不硬斷
   [-2.95,2.95].forEach(function(ex,ei){
    var edge=new THREE.Mesh(new THREE.PlaneGeometry(0.55,58),new THREE.MeshBasicMaterial({color:0x8f8574}));
    edge.rotation.x=-Math.PI/2;edge.position.set(ex,0.03,-9);edge.renderOrder=5;
    edge.name='southPathEdge'+ei;edge.userData.__newZone761=edge.name;R.ZONE.group.add(edge);
   });
  }
  /* 週期換圖:路/背景/邊石/城門貼圖就緒自動補上,不用等切圖 */
  groundSwap334(R.ZONE.group.getObjectByName('southPath'),
   loadTex334(BRICK,{wrap:THREE.MirroredRepeatWrapping,repeat:[1,1.5]}),0xcbb490,0xb49a72);
  groundSwap334(R.ZONE.group.getObjectByName('southGateBack'),
   loadTex334(file,{repeat:[1,0.52],offset:[0,0.48]}),0xffffff,0x9a8a6a);
  [0,1].forEach(function(ei){
   groundSwap334(R.ZONE.group.getObjectByName('southPathEdge'+ei),
    loadTex334(BRICK,{wrap:THREE.MirroredRepeatWrapping,repeat:[0.2,1.5]}),0x8f8574,0x8f8574);
  });
  ['southWallL','southWallR','southGate'].forEach(function(nm){
   var sp=R.ZONE.group.getObjectByName(nm);
   if(sp&&sp.userData.__tex334)sp.visible=texReady334(sp.userData.__tex334);
  });
  plane.visible=true;return;
 }
 var pt=planeTex(R.ZONE.id,file,geo[2]);
 if(pt&&plane.material.map!==pt){plane.material.map=pt;plane.material.color.setHex(0xffffff);plane.material.needsUpdate=true;}
 plane.visible=true;
}
function planeReady(R){
 if(!R||!R.ZONE||!R.ZONE.group)return false;
 if(R.ZONE.id==='prontera'){
  // v70.125 ready只查貼圖快取不查場景:central群組未建時遮罩先放行=空白藍虛空只剩標籤血條
  var built=false;R.ZONE.group.traverse(function(o){if(o.userData&&o.userData.__central&&o.isGroup)built=true;});
  return built&&!!(window.__ROUTEA__&&window.__ROUTEA__.ready());
 }
 var file=FULL[R.ZONE.id];if(!file)return true;
 if(R.ZONE.id==='prt_fild08'){
  /* v70.334 舊版只查__southA旗標(map一塞就true),草地貼圖根本沒載完
     遮罩就放行=地圖全黑。改查草地貼圖真就緒+平面已掛上真圖。 */
  var gt334=loadTex334('assets/map/routea/grass_asym_seamless_sharp.webp',
   {wrap:THREE.MirroredRepeatWrapping,repeat:[1,1]});
  if(!texReady334(gt334))return false;
  var ok2=false;R.ZONE.group.traverse(function(o){
   if(o.userData&&o.userData.__southA===1&&o.material&&o.material.map===gt334)ok2=true;});
  return ok2;
 }
 var img=loadImg(file);
 if(!img.complete||!(img.naturalWidth>1))return false;
 var pt=planeTexCache[file];if(!pt)return false;
 var ok=false;
 R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__newZone761===file&&o.material&&o.material.map===pt)ok=true;});
 return ok;
}
/* 本檔載入前初始 buildZone 的舊物件一次性清除；之後源頭不再生成。
   保留：本體（身分）、中央功能 NPC/居民/攤位（renderOrder 白名單）、
   傳送功能物件、新平面、守衛、出口標示。 */
var NPC_KEEP={19:1,21:1,36:1,38:1,39:1};
function protectedSet(R){
 var prot=new Set();
 try{
  (R.G&&R.G.monsters||[]).forEach(function(m){[m.sprite,m.flash,m.shadow].forEach(function(o){if(o)prot.add(o);});});
  if(R.player){[R.player.sprite,R.player.shadow].forEach(function(o){if(o)prot.add(o);});}
  var pet=window.__PET__&&window.__PET__.sprite&&window.__PET__.sprite();
  if(pet)prot.add(pet);
  ((R.G&&(R.G.loot||R.G.loots))||[]).forEach(function(l){[l.sprite,l.shadow].forEach(function(o){if(o)prot.add(o);});});
  (R.ZONE.portals||[]).forEach(function(pt){[pt.sprite,pt.ring,pt.__artSprite,pt.__r4circle].forEach(function(o){if(o)prot.add(o);});});/* v70.88 R4 地面傳送圈保護 */
 }catch(e){}
 return prot;
}
function legacyPurge(R){
 var prot=protectedSet(R),kill=[],zone=R.ZONE.id;
 function walk(children){
  for(var i=0;i<children.length;i++){
   var o=children[i];
   if(prot.has(o))continue;
   /* v70.133 根源修:art126-133 新擺放/名牌標籤正名進白名單(grp與子物件,
      walk 跳過整棵子樹);南門 sprite 一律 dead 在此之後,白名單優先。
      真舊拼貼無這些標籤,照舊清除,不誤放。 */
   if(o.userData&&(o.userData.__routeA||o.userData.__newZone761||o.userData.__gateGuard||o.userData.__exitSign761||o.userData.__exitRing761||o.userData.__art126||o.userData.__art128||o.userData.__art129||o.userData.__art130||o.userData.__art131||o.userData.__art132||o.userData.__art132plate||o.userData.__art133||o.userData.__art134))continue;
   var dead=false;
   if(o.isSprite){
    if(zone==='prontera'&&(NPC_KEEP[o.renderOrder]||(o.userData.__z85&&o.userData.__z85!=='stall')))dead=false; // v70.93 攤位sprite不保留 // v70.85 z排序後renderOrder=100+z，靠標籤保留
    // v70.93 中央攤位/建築疊圖sprite真刪除,改routea.js 3D攤位/小屋
    else dead=true;
   }else if(o.isMesh||o.isInstancedMesh||o.isPoints||o.isLine)dead=true;
   if(dead)kill.push(o);
   else if(o.children&&o.children.length)walk(o.children);
  }
 }
 walk(R.ZONE.group.children);
 kill.forEach(disposeObj);
 return kill.length;
}
/* 守衛：預載真圖＋canvas 保底本體，冷載入也有本體 */
var guardImg=null,guardTex=null,guardFallback=null,shadowTex=null;
function guardFallbackTex(){
 if(guardFallback)return guardFallback;
 var c=document.createElement('canvas');c.width=256;c.height=368;var g=c.getContext('2d');
 g.fillStyle='#7a4a2b';g.fillRect(88,238,28,104);g.fillRect(140,238,28,104);
 g.fillStyle='#3d5a8a';g.fillRect(72,128,112,122);
 g.fillStyle='#c8d4e4';g.fillRect(72,128,112,26);g.fillRect(118,128,20,122);
 g.fillStyle='#f2c9a0';g.beginPath();g.arc(128,92,40,0,6.29);g.fill();
 g.fillStyle='#8a97a8';g.beginPath();g.arc(128,78,46,3.14,6.29);g.fill();g.fillRect(82,72,92,16);
 g.fillStyle='#c33';g.fillRect(120,18,16,34);
 g.fillStyle='#5a6b7d';g.fillRect(178,120,14,190);
 g.fillStyle='#a83232';g.fillRect(38,150,44,110);
 guardFallback=new THREE.CanvasTexture(c);
 guardFallback.minFilter=THREE.LinearFilter;guardFallback.magFilter=THREE.LinearFilter;guardFallback.generateMipmaps=false;
 if(THREE.SRGBColorSpace)guardFallback.colorSpace=THREE.SRGBColorSpace;
 return guardFallback;
}
var guardImgB=null,guardTexB=null;
function guardTextureB(){ // v70.98 南門第二守衛專屬換色圖,不再雙胞胎
 if(guardTexB)return guardTexB;
 guardImgB=new Image();guardImgB.decoding='async';try{guardImgB.fetchPriority='low';}catch(e){} /* v70.335 非關鍵守衛圖低優先,不搶冷開 */
 var t=new THREE.Texture(guardImgB);
 t.anisotropy=16;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 guardImgB.onload=function(){if(guardImgB.naturalWidth>1){t.needsUpdate=true;
  var R=window.__RO3__;if(R&&R.ZONE&&R.ZONE.id==='prt_fild08')try{guardBodies(R);}catch(e){}}};
 var triesB335=0;guardImgB.onerror=function(){if(++triesB335<3)setTimeout(function(){guardImgB.src='assets/char/npc/guard2-b.webp'+V+'&rt335='+triesB335;},4000*triesB335);}; /* v70.335 舊版無上限每3s重打不存在檔=連線風暴擋冷開/重載無回應;改上限2次退避,失敗留canvas保底後補 */
 guardTexB=t;guardImgB.src='assets/char/npc/guard2-b.webp'+V;
 return t;
}
function guardTexture(){
 if(guardTex)return guardTex;
 guardImg=new Image();guardImg.decoding='async';try{guardImg.fetchPriority='low';}catch(e){} /* v70.335 非關鍵守衛圖低優先 */
 var t=new THREE.Texture(guardImg);
 t.anisotropy=16;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter; // v70.95 守衛圖不糊
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 guardImg.onload=function(){if(guardImg.naturalWidth>1){t.needsUpdate=true;
  var R=window.__RO3__;if(R&&R.ZONE&&R.ZONE.id==='prt_fild08')try{guardBodies(R);}catch(e){}}};
 var tries335=0;guardImg.onerror=function(){if(++tries335<3)setTimeout(function(){guardImg.src='assets/char/npc/guard2.webp'+V+'&rt335='+tries335;},4000*tries335);}; /* v70.335 同上:重試上限2次退避,不無限打不存在檔 */
 guardTex=t;guardImg.src='assets/char/npc/guard2.webp'+V;
 return t;
}
function guardReady(){return !!(guardImg&&guardImg.complete&&guardImg.naturalWidth>1);}
var signCache={};
function signTex(text,sub){
 if(signCache[text])return signCache[text];
 var c=document.createElement('canvas');c.width=512;c.height=128;var g=c.getContext('2d');
 g.setTransform(1,0,0,1,0,0); // v70.65 canvas 恆正向繪字，不鏡像
 g.fillStyle='rgba(10,22,40,0.88)';g.beginPath();g.roundRect(6,14,500,100,22);g.fill();
 g.strokeStyle='rgba(125,220,255,0.95)';g.lineWidth=5;g.stroke();
 g.fillStyle='#eaf7ff';g.textAlign='center';
 g.font='900 52px "Noto Sans TC","Microsoft JhengHei",sans-serif';
 g.fillText(text,256,sub?66:80);
 if(sub){g.fillStyle='#9fd8ff';g.font='700 30px "Noto Sans TC",sans-serif';g.fillText(sub,256,104);}
 var t=new THREE.CanvasTexture(c);
 t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 signCache[text]=t;return t;
}
function ensureGuards(R){
 /* v70.141 ensureGuards只補本體存在:不再寫visible/depthTest/
    renderOrder/position打回art132成對決策(舊版800ms強制顯示=
    本體穿牆可見而牌被擋);舊sign源頭刪除不建立。貼圖保底->真圖
    與內容高scale仍在此換(不影響可見決策)。 */
 if(R.ZONE.id!=='prt_fild08')return;
 var guards=[],signs=[];
 R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__gateGuardSign!==undefined){signs.push(o);return;}
  if(o.userData&&o.userData.__gateGuard&&o.isSprite&&o.userData.__gateGuardShadow===undefined)guards.push(o);});
 signs.forEach(function(o){disposeObj(o);}); /* 舊sign源頭刪除 */
 var gt=guardTexture(),gtB=guardTextureB();
 function worldX141(o){var x=o.position.x,p=o.parent;
  while(p&&p!==R.ZONE.group){x+=p.position.x;p=p.parent;}return x;}
 [-4.2,4.2].forEach(function(gx,gi){
  var want=(gi===0?guardReady():(guardImgB&&guardImgB.complete&&guardImgB.naturalWidth>1))?(gi===0?gt:gtB):guardFallbackTex();
  var sp=null;
  guards.forEach(function(g){if(Math.abs(worldX141(g)-gx)<1.5)sp=g;});
  if(!sp){
   sp=new THREE.Sprite(new THREE.SpriteMaterial({map:want,transparent:true,depthWrite:true,depthTest:true,alphaTest:0.35,opacity:1}) /* v70.144 守衛本體寫深度 */); /* v70.143 真深度城牆自然遮擋 */
   sp.userData.__gateGuard=1;sp.frustumCulled=false;
   sp.center.set(0.5,0.02);sp.renderOrder=100-18.4;
   sp.position.set(gx,0,-18.4);
   R.ZONE.group.add(sp);guards.push(sp);
  }
  var gh791=2.05/(want===guardFallbackTex()?0.853:0.958);
  sp.scale.set(gh791*0.696,gh791,1); /* 內容高=玩家2.05 */
  if(sp.material.map!==want){sp.material.map=want;sp.material.needsUpdate=true;}
  var sh=null;
  R.ZONE.group.traverse(function(o){
   if(o.userData&&o.userData.__gateGuardShadow===gi)sh=o;});
  if(!sh){
   if(!shadowTex){
    var sc=document.createElement('canvas');sc.width=sc.height=128;var sg=sc.getContext('2d');
    var grd=sg.createRadialGradient(64,64,4,64,64,62);
    grd.addColorStop(0,'rgba(10,18,8,0.62)');grd.addColorStop(0.6,'rgba(10,18,8,0.34)');grd.addColorStop(1,'rgba(10,18,8,0)');
    sg.fillStyle=grd;sg.fillRect(0,0,128,128);
    shadowTex=new THREE.CanvasTexture(sc);
    shadowTex.minFilter=THREE.LinearFilter;shadowTex.magFilter=THREE.LinearFilter;shadowTex.generateMipmaps=false;
   }
   sh=new THREE.Mesh(new THREE.PlaneGeometry(1.45,0.85),
    new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:0.85,depthWrite:false}));
   sh.rotation.x=-Math.PI/2;sh.renderOrder=4;
   sh.userData.__gateGuard=1;sh.userData.__gateGuardShadow=gi;
   sh.position.set(gx,0.06,-18.4);R.ZONE.group.add(sh);
  }
 });
}
function guardState(R){
 var n=0,vis=0,texOk=0,realTex=0;
 if(R&&R.ZONE&&R.ZONE.group)R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__gateGuard&&o.isSprite&&o.userData.__gateGuardSign===undefined){n++;
   if(o.visible&&o.parent===R.ZONE.group)vis++;
   var im=o.material&&o.material.map&&o.material.map.image;
   if(im&&((im.naturalWidth>1)||(im.width>1&&!im.src)))texOk++;
   if(im&&im.src&&im.complete&&im.naturalWidth>1)realTex++;}});
 return {count:n,visible:vis,texOk:texOk,realTex:realTex};
}
function ensureExit(R){
 var def=R.ZONE.id==='prontera'?{x:0,z:28.8,text:'▼ 普隆德拉南門',sub:'往南走出城門'}
        :R.ZONE.id==='prt_fild08'?{x:0,z:-19.0,text:'▲ 普隆德拉中央',sub:'穿過城門進城'}:null;
 if(!def)return;
 var sign=null,ring=null;
 R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__exitSign761)sign=o;
  if(o.userData&&o.userData.__exitRing761)ring=o;});
 if(!sign){
  sign=new THREE.Sprite(new THREE.SpriteMaterial({map:signTex(def.text,def.sub),
   transparent:true,depthWrite:false,depthTest:true,opacity:0.96})); /* v70.145 出口牌真深度不穿牆 */
  sign.userData.__exitSign761=1;sign.frustumCulled=false;R.ZONE.group.add(sign);
 }
 sign.center.set(0.5,0);sign.renderOrder=100+def.z;sign.visible=true; /* v70.145 */
 sign.scale.set(3.6,0.9,1);sign.position.set(def.x,3.35,def.z); // v70.125 出口牌抬高,底部快捷欄不再遮南出口旗幟
 if(!ring){
  ring=new THREE.Mesh(new THREE.RingGeometry(0.95,1.25,40), // v70.98 出口圈縮小不放大橢圓
   new THREE.MeshBasicMaterial({color:0x35d0ff,transparent:true,opacity:0.55,depthWrite:false,side:THREE.DoubleSide}));
  ring.userData.__exitRing761=1;ring.frustumCulled=false;R.ZONE.group.add(ring);
 }
 ring.rotation.x=-Math.PI/2;ring.renderOrder=5;ring.visible=true;
 ring.position.set(def.x,0.07,def.z);
}
function ensureNpcs(R){
 if(R.ZONE.id==='prontera'){
  /* v70.141 舊牌舊本體源頭刪除、覆寫者歸零:z85 folk/plate、
     ro21/38舊牌、ro36舊folk、ro39舊老闆直接remove,不再
     visible/opacity輪流藏復活;ro19 app功能本體透明保留點擊。 */
  var dead141=[];
  R.ZONE.group.traverse(function(o){
   if(!o.isSprite||!NPC_KEEP[o.renderOrder])return;
   if(o.userData&&(o.userData.__z85==='folk'||o.userData.__z85==='plate')){dead141.push(o);return;}
   if(o.renderOrder===36||o.renderOrder===39||o.renderOrder===21||o.renderOrder===38){dead141.push(o);return;}
   if(o.renderOrder===19){if(o.material){o.material.opacity=0;o.material.depthWrite=false;}return;}
  });
  dead141.forEach(function(o){disposeObj(o);});
  try{
   var tp=window.__TOWNPLUS__,now=Date.now();
   if(tp&&tp.rebuild&&window.__QUEST__&&window.__SHOP__&&now-(ensureNpcs._t||0)>2000){
    var folk=tp.folkRaw?tp.folkRaw().length:0,npc=tp.npcsRaw?tp.npcsRaw().length:0;
    if(!folk||!npc){ensureNpcs._t=now;tp.rebuild();}
   }
  }catch(e){}
 }
 ensureGuards(R);
}
function guardPortals(R){
 var portals=R.ZONE.portals||[];
 portals.forEach(function(pt){
  [pt.sprite,pt.ring,pt.__artSprite].forEach(function(o){if(o)o.visible=false;});
 });
 var wide=R.ZONE.id==='prt_fild08'?{to:'prontera',x:0,z:-21}
        :R.ZONE.id==='prontera'?{to:'prt_fild08',x:0,z:32}:null;
 if(!wide)return;
 var base=null;
 portals.forEach(function(pt){if(pt.to===wide.to&&Math.abs(pt.x-wide.x)<0.1&&Math.abs(pt.z-wide.z)<0.1)base=pt;});
 if(!base)return;
 [-2.6,2.6].forEach(function(dx){
  if(!portals.some(function(pt){return pt.to===wide.to&&Math.abs(pt.x-dx)<0.1&&Math.abs(pt.z-wide.z)<0.1;}))
   portals.push({to:wide.to,label:base.label,x:dx,z:wide.z,sprite:base.sprite,ring:base.ring,__wide761:1});
 });
}
/* v70.93 中央攤位軟影改 routea.js 圓形假陰影,舊 ensureStallShadows 刪除 */
function guardBodies(R){
 if(!R||!R.ZONE||!R.ZONE.group)return;
 if(R.ZONE.id!=='prontera'&&R.ZONE.id!=='prt_fild08')return;
 try{ensurePlane(R);}catch(e){}
 try{if(R.ZONE.id==='prontera'&&window.__ROUTEA__)window.__ROUTEA__.ensure(R);}catch(e){} // v70.93 中央路線A
 try{legacyPurge(R);}catch(e){}
 try{ensureNpcs(R);}catch(e){}
 try{ensureExit(R);}catch(e){}
 try{guardPortals(R);}catch(e){}
 try{
  /* v70.86 footprint 全面補齊。舊版只有攤位小圓＋噴泉圓：整圖
     畫的房屋/攤位/屋頂完全沒有碰撞（可走區 ±28.6 蓋住整張圖），
     玩家直接走上整圖屋頂；噴泉圓 r6.9+0.5=7.4 < 整圖池緣
     （水面半寬6.75+池緣，橢圓 rx7.6/rz5.6），可站進池緣。
     改：噴泉橢圓、攤位依視覺寬矩形、整圖建築帶矩形（留南北
     大道與東西傳送路）、整圖攤位/樹圓；南門城牆帶＋池塘矩形
     （留城門洞 |x|<4.6）。key 去重、舊 __z85c 與舊噴泉圓清除。 */
  var cs=R.ZONE.colliders||(R.ZONE.colliders=[]);
  for(var di=cs.length-1;di>=0;di--){
   var dc=cs[di];
   if(dc.__z85c||(dc.x===0&&dc.z===0&&dc.r===6.9))cs.splice(di,1);
  }
  function addC(f){var ex=null;cs.forEach(function(x){if(x.__z86c&&x.key===f.key)ex=x;});
   if(!ex){cs.push(f);return;}
   // v70.94 根因修復:同key舊collider必須更新為新footprint。舊版只去重不更新,
   // 已在中央時擴大的房屋/攤位/城門柱碰撞永遠不生效=仍可站屋頂邊/穿物件。
   Object.keys(ex).forEach(function(k){delete ex[k];});Object.keys(f).forEach(function(k){ex[k]=f[k];});}
  function rect(key,x0,x1,z0,z1){addC({rect:1,x0:x0,x1:x1,z0:z0,z1:z1,x:(x0+x1)/2,z:(z0+z1)/2,__z86c:1,key:key});}
  function circ(key,x,z,r){addC({x:x,z:z,r:r,__z86c:1,key:key});}
  if(R.ZONE.id==='prontera'){
   // v70.93 路線A footprint:與 routea.js 視覺同源(噴泉圓/房屋矩形/攤位/城門柱),
   // 舊整圖 paint-*/stall*/fountain橢圓 footprint 全清,通道(十字大道/四向城門)保留
   var raCs=(window.__ROUTEA__&&window.__ROUTEA__.colliders)?window.__ROUTEA__.colliders():[];
   var raKeys={};raCs.forEach(function(c){raKeys[c.key]=1;});
   for(var ri=cs.length-1;ri>=0;ri--)if(cs[ri].__z86c&&!raKeys[cs[ri].key])cs.splice(ri,1);
   raCs.forEach(function(c){addC(c);});
  } else if(R.ZONE.id==='prt_fild08'){
   // 舊樹/柵欄碰撞隨舊區刪除，只留本檔 footprint
   for(var ci=cs.length-1;ci>=0;ci--)if(!cs[ci].__z86c)cs.splice(ci,1);
   [-4.2,4.2].forEach(function(gx,i){circ('guard'+i,gx,-18.4,0.55);});
   // v70.94 整圖城牆/塔樓帶擴到視覺基座:舊版南緣-21.6,塔樓/牆基視覺到約-19.6,
   // 玩家/寵物可走上塔樓屋頂視覺。城牆帶南緣-21.0、塔樓帶-19.2,門洞收窄|x|<3.0
   // (傳送觸發 z<-19.8 在門洞內不受影響,守衛±4.2在塔樓帶南緣外)
   rect('wall-w',-28.6,-3.0,-37.4,-21.0);
   rect('wall-e',3.0,28.6,-37.4,-21.0);
   rect('tower-w',-13.5,-3.0,-37.4,-19.2);
   rect('tower-e',3.0,13.5,-37.4,-19.2);
   // 西南池塘水面
   rect('pond',-28.6,-16.2,0.5,19.8);
  }
  // 落點/存檔在 footprint 內時推出外緣（出生點皆在通道/廣場，不受影響）
  if(R.player&&R.resolveColliders&&R.pointBlocked&&
     R.pointBlocked(R.player.pos.x,R.player.pos.z,0.5))
   R.resolveColliders(R.player.pos,0.5,null,R.player.pos.x,R.player.pos.z+1);
 }catch(e){}
 try{
  if(R.scene&&R.player){
   if(R.player.sprite&&!R.player.sprite.parent)R.scene.add(R.player.sprite);
   if(R.player.shadow&&!R.player.shadow.parent)R.scene.add(R.player.shadow);
   if(R.player.sprite)R.player.sprite.visible=!window.__SHEETPENDING332__; /* v70.334 sheet未就緒藏本體,不與332打架閃程序圖 */
  }
  (R.G&&R.G.monsters||[]).forEach(function(m){if(m.sprite&&!m.dead)m.sprite.visible=true;});
 }catch(e){}
 if(R.ZONE.id==='prontera'&&R.G&&R.G.monsters&&R.G.monsters.length){
  R.G.monsters.forEach(function(m){
   [m.sprite,m.flash,m.shadow].forEach(function(o){if(o)o.visible=false;});
   if(m.bar)m.bar.style.display='none';if(m.tag)m.tag.style.display='none';
   if(m.__nameTag)m.__nameTag.style.display='none';
   m.aggro=false;m.dead=true;});
  R.G.monsters.length=0;
  if(R.player&&R.player.target)R.player.target=null;
 }
}
function patch(){
 var R=window.__RO3__;
 if(!R||typeof R.buildZone!=='function'||R.__townrebuild761)return false;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){
  var r,err=null;
  try{r=orig.call(this,id,opts);}catch(e){err=e;window.__BUILDZONE_ERR761__=String(e&&e.message||e);}
  try{if(R.camera){R.camera.zoom=1;R.camera.updateProjectionMatrix();}}catch(e){}
  try{guardBodies(R);}catch(e){}
  [60,300,1000].forEach(function(ms){setTimeout(function(){try{guardBodies(R);}catch(e){}},ms);});
  if(err)setTimeout(function(){
   if(R.ZONE&&R.ZONE.id!==id){try{orig.call(R,id,opts);}catch(e2){window.__BUILDZONE_ERR761__=String(e2&&e2.message||e2);}}
   try{guardBodies(R);}catch(e){}
  },900);
  return r;
 };
 R.__townrebuild761=true;
 try{guardBodies(R);}catch(e){}
 return true;
}
if(!patch()){var iv=setInterval(function(){if(patch())clearInterval(iv);},250);}
setInterval(function(){var R=window.__RO3__;
 if(R&&R.ZONE&&(R.ZONE.id==='prontera'||R.ZONE.id==='prt_fild08'))try{guardBodies(R);}catch(e){}},800);
Object.keys(FULL).forEach(function(k){loadImg(FULL[k]);});
guardTexture();
window.__TOWNREBUILD__={version:'70.61',guardBodies:guardBodies,planeReady:planeReady,
 guardState:guardState,ensureNpcs:ensureNpcs,guardPortals:guardPortals,
 removeScenery:legacyPurge,hideOld:legacyPurge,hideScenery:legacyPurge,
 ensureExitMarker:ensureExit,FULL_GEO:GEO};
})();
