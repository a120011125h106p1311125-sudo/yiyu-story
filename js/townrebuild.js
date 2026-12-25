/* TOWNREBUILD 前版 普隆德拉中央+南門「只留整圖」修復
   前版 退回修復（楊城市：綠圖為什麼不直接整個刪掉）：
   - 綠色多邊形根因：本檔 420x420 草綠 underlay 平面（renderOrder1、
     y-0.04、64段）與整圖平面（96寬、24段、y+0.02）地形弦高差互相
     穿插，underlay 三角面從整圖下戳出=大片綠多邊形；整圖未載完時
     fallback 純綠平面同理。修法：underlay 整個刪除（不再建立、既有
     detach+dispose），改整圖同圖邊緣延伸平面（同貼圖 clamp 邊緣
     拉伸至260寬、y-0.01、96段）蓋滿出生/接近/邊界視野，整圖本體
     段數加密至96段（格1單位）不再與下層穿插；fallback 改暖石板/
     土色（南門0x9a8a6a、中央0x9a958a），取捨：載入瞬間短暫土色
     平面（整圖已 preload，通常不出現），換永不出現綠多邊形破圖。
   - 原始拼貼（含空白木路牌/「南門草原」牌/木拱門/舊地面/遠景）由
     visible=false 改整個 detach+dispose（geometry/material，不 dispose
     共用 texture）；守衛每600ms掃描，晚到物件（portal glow、裝飾）
     一律再移除。絕不 null 任何引用：傳送門 sprite/ring 與本體/NPC
     白名單不移除，MEADOW 每幀碰 detached 物件 material/scale 安全。
   - 南門整圖內畫死的兩支空白木路牌已修圖移除（clone stamp，母檔
     備份於 workspace/yiyu-code/backup-v756-pre/，不入包）。
   - NPC 本體：白名單 renderOrder 19/21/36/38/39 強制可見；
     townplus checkZone 在 __QUEST__/__SHOP__ 未就緒時先記 cur 永不
     重建=居民/攤位全缺，守衛偵測空缺時呼叫 rebuild 補建；南門城門
     兩側補守衛本體，路線沿途有 NPC。
   v70.54 退回根因（毛毛實看：南門木拱門+牌後世界消失變淡藍空白、
   怪/寵/玩家本體移動後消失只剩名牌血條、中央進不去驗證、波利無本體）：
   hideOld 把傳送門 pt.sprite/pt.ring 設為 null，app.js updateZone
   每幀在 renderer.render 之前讀 p.sprite.material.rotation 直接
   throw，tick 每幀死在渲染前：畫面停在舊南門（拱門/牌子）後變
   淡藍空白，DOM 名牌/血條（獨立 rAF）照跑，所以只剩名牌。
   v70.55 修法（保守精準）：
   1) 絕不 null 任何被其他模組持有引用的物件（傳送門 sprite/ring
      只隱藏不移除）；原始拼貼 detach+dispose，引用物件本身仍存在，
      updateZone/MEADOW 每幀讀取不 throw。
   2) 只移除可明確辨識的原始拼貼：sprite renderOrder<18
      （遠景/樹/建築/裝飾）、中央雕像22、非功能攤位40、居民黑影30；
      mesh renderOrder<24（舊地面/土路/木牌樓/路牌/柵欄/decal）
      或 >=50（黃圈）；points/line（粒子）。
      本體（玩家/怪/寵/掉落，依物件身分）與 NPC 白名單
      （19/21/36/38/39）一律不移除。
   3) 整圖邊緣延伸平面蓋滿視野（見 前版 說明），texture 未載完
      用土色 fallback，永不淡藍空白、永不綠多邊形；載入重試上限
      內自動重試，載好原地換上。
   4) 傳送觸發加寬：南門→中央 (0,-21) 與中央→南門 (0,32) 左右
      各加一個同目標觸發點（共用已隱藏的 sprite/ring 引用），
      走城門洞不需正中 x=0 也能進城；碰撞南門無、中央只噴泉圈。
   5) 中央野怪常駐清除、兩區同 zoom=1 與人物比例維持 v70.54。 */
(function(){
'use strict'; if(window.__TOWNREBUILD__)return;
var V='?v=760', fullCache={};
var FULL_FOR={prontera:'assets/map/prontera_center_full.webp',prt_fild08:'assets/map/south_full.webp'};
// v70.60 整圖幾何對位（實測圖面特徵）：舊南門 [0,9.7,96] 把門洞底
// (圖高約30.5%) 放在 z=9.7-48+0.305*96≈-8.5，進城觸發卻在 z<-19.8，
// 玩家穿過整片城門建築圖才傳送=浮貼門牆；且 96 寬使城門/塔樓相對
// 玩家(2.05) 巨圖蓋半視野。改南門邊長60、門洞底對 z=-20.5
// (cz=-20.5+60*(0.5-0.305)=-8.8)，觸發矩形不動；中央邊長60 使
// 噴泉外圈半徑≈0.105*60=6.3 對齊碰撞圈6.4，建築同步縮小。
var FULL_GEO={prontera:[0,0,60],prt_fild08:[0,-8.8,60]};
// 整圖未載完/失敗時的地面色（永不用綠色多邊形破圖，見檔頭取捨）
var FALLBACK={prontera:0x9a958a,prt_fild08:0x9a8a6a};
// 整圖邊緣延伸平面邊長（蓋滿 bound52+視野，邊緣像素拉伸）
var SKIRT_W=150; // v70.60 單一平面邊長（bound52+視野半徑，150已蓋滿；縮小使canvas貼圖密度提高、建築不再模糊巨圖）
function fullFileFor(R){ return (R&&R.ZONE&&FULL_FOR[R.ZONE.id])||null; }
function fullTex(file){
 if(fullCache[file]){ var c=fullCache[file];
  if(!c.__ready&&c.image&&c.image.complete&&c.image.naturalWidth>1){c.__ready=true;c.__loading=false;c.needsUpdate=true;}
  if(!c.__ready&&c.image&&c.image.complete&&!(c.image.naturalWidth>1)&&!c.__loading&&(c.__tries||0)<12){
   c.__loading=true; c.__tries=(c.__tries||0)+1;
   c.image.src=file+V+'&rt='+c.__tries;
  }
  return c; }
 var img=new Image(); img.decoding='async';
 var t=new THREE.Texture(img);
 t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; t.anisotropy=4; t.generateMipmaps=false;
 t.minFilter=THREE.LinearFilter; t.magFilter=THREE.LinearFilter;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 t.__ready=false; t.__loading=true; t.__tries=0;
 img.onload=function(){ t.__loading=false;
  if(img.naturalWidth>1){ t.__ready=true; t.needsUpdate=true;
   var R=window.__RO3__;
   if(R&&R.ZONE&&R.ZONE.group&&fullFileFor(R)===file)R.ZONE.group.traverse(function(o){
    if(o.userData&&o.userData.__fullFile===file&&o.material&&o.material.map!==t){
     o.material.map=t; o.material.color.setHex(0xffffff); o.material.needsUpdate=true; }});
  } };
 img.onerror=function(){ t.__loading=false;
  if(++t.__tries<12)setTimeout(function(){ t.__loading=true; img.src=file+V+'&rt='+t.__tries; },800*t.__tries); };
 fullCache[file]=t;
 img.src=file+V;
 if(img.complete&&img.naturalWidth>1){ t.__ready=true; t.__loading=false; }
 return t;
}
function planeMesh(R,cx,cz,w,yOff,mat,order){
 var seg=Math.max(1,Math.min(192,Math.round(w)));
 var geo=new THREE.PlaneGeometry(w,w,seg,seg);
 var pos=geo.attributes.position;
 for(var i=0;i<pos.count;i++){ var px=cx+pos.getX(i), pz=cz-pos.getY(i);
   pos.setZ(i,(R.terrainY?R.terrainY(px,pz):0)+yOff); }
 geo.computeVertexNormals();
 var m=new THREE.Mesh(geo,mat);
 m.rotation.x=-Math.PI/2; m.position.set(cx,0,cz); m.renderOrder=order;
 m.frustumCulled=false;
 return m;
}
// 前版 單一整圖平面：舊版整圖(96/76寬,y+0.02)+邊緣延伸(260寬,y-0.01)
// 兩平面高差在掠射角形成接縫線，延伸平面 clamp 拉伸邊緣像素使北拱門
// 建築圖成片條紋蓋視野。改一張 190 寬平面、canvas 貼圖：中央畫整圖
// 原圖（佔 w/190），外圍畫整圖邊緣像素拉伸（同色調延伸、無建築鬼影），
// 交界同像素連續。無第二平面=無接縫；未載完土色 fallback（不綠、不空白）。
var planeTexCache={};
function planeTex(R,file,w){
 var ft=fullTex(file);
 if(!ft.__ready)return null;
 if(planeTexCache[file])return planeTexCache[file];
 try{
  var S=2048,c=document.createElement('canvas');c.width=S;c.height=S; // v70.60 1024 canvas把1536整圖壓到約517px再放大=模糊根因，改2048
  var g=c.getContext('2d');
  g.fillStyle=R.ZONE.id==='prontera'?'#9a958a':'#9a8a6a';g.fillRect(0,0,S,S); // v70.60 南門底色與 FALLBACK 一致，不再綠底
  var iw=S*w/SKIRT_W,ix=(S-iw)/2,im=ft.image,iw0=im.naturalWidth||im.width,ih0=im.naturalHeight||im.height;
  // 外圍=整圖邊緣像素向外拉伸（clamp extension）：與中央邊界同像素
  // 連續無接縫，且不把建築/道路模糊複製到外圍成鬼影（舊模糊整圖版會）
  g.drawImage(im,0,0,2,ih0,0,ix,ix,iw);            // 左
  g.drawImage(im,iw0-2,0,2,ih0,ix+iw,ix,S-ix-iw,iw); // 右
  g.drawImage(im,0,0,iw0,2,ix,0,iw,ix);            // 上
  g.drawImage(im,0,ih0-2,iw0,2,ix,ix+iw,iw,S-ix-iw); // 下
  g.drawImage(im,0,0,2,2,0,0,ix,ix);
  g.drawImage(im,iw0-2,0,2,2,ix+iw,0,S-ix-iw,ix);
  g.drawImage(im,0,ih0-2,2,2,0,ix+iw,ix,S-ix-iw);
  g.drawImage(im,iw0-2,ih0-2,2,2,ix+iw,ix+iw,S-ix-iw,S-ix-iw);
  g.fillStyle='rgba(70,80,60,0.10)';g.fillRect(0,0,S,S);
  // v70.60 邊緣拉伸漸層淡出到地面色：舊版底邊2px像素垂直拉滿外圍=
  // 中央南緣整片垂直條紋。拉伸只保留貼近整圖的一段，向外漸層到
  // 地面色，條紋在視野內消失、交界仍同色連續。
  var fadeCol=R.ZONE.id==='prontera'?'154,149,138':'154,138,106';
  var fade=function(x0,y0,x1,y1){
   var gr=g.createLinearGradient(x0,y0,x1,y1);
   gr.addColorStop(0,'rgba('+fadeCol+',0)');
   gr.addColorStop(0.45,'rgba('+fadeCol+',0.82)');
   gr.addColorStop(1,'rgba('+fadeCol+',0.97)');
   g.fillStyle=gr;g.fillRect(0,0,S,S);};
  fade(ix+iw,0,S,0); fade(ix,0,0,0); fade(0,ix+iw,0,S); fade(0,ix,0,0);
  g.drawImage(im,ix,ix,iw,iw);
  var t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=8;t.generateMipmaps=false;
  t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  planeTexCache[file]=t;return t;
 }catch(e){return null;}
}
function ensurePlanes(R){
 var file=fullFileFor(R); if(!file)return;
 var geoDef=FULL_GEO[R.ZONE.id]; if(!geoDef)return;
 var cx=geoDef[0],cz=geoDef[1],w=geoDef[2];
 var has=null,dead=[];
 R.ZONE.group.traverse(function(o){
  if(!o.userData)return;
  if(o.userData.__fullUnder||o.userData.__fullFile||o.userData.__fullSkirt)dead.push(o);
  if(o.userData.__fullPlane757===file)has=o;
  else if(o.userData.__fullPlane757)dead.push(o);
 });
 dead.forEach(function(o){ detachDispose(o); });
 try{
  if(!has){
   var m=planeMesh(R,cx,cz,SKIRT_W,0.02,new THREE.MeshBasicMaterial({
    color:FALLBACK[R.ZONE.id],transparent:false,opacity:1,
    depthWrite:true,depthTest:true,side:THREE.DoubleSide}),3);
   m.userData.__fullPlane757=file; m.userData.__fullZone=R.ZONE.id;
   R.ZONE.group.add(m); has=m;
  }
  var pt=planeTex(R,file,w);
  if(pt&&has.material.map!==pt){
   has.material.map=pt;has.material.color.setHex(0xffffff);has.material.needsUpdate=true;
  }
  has.visible=true;
 }catch(e){}
}
function detachDispose(o){
 try{ if(o.parent)o.parent.remove(o); }catch(e){}
 try{ if(o.geometry)o.geometry.dispose(); }catch(e){}
 try{
  var mats=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);
  mats.forEach(function(m){ if(m&&m.dispose)m.dispose(); }); // 不 dispose 共用 texture
 }catch(e){}
}
// 本體身分保護：這些物件守衛一律不碰（visible/opacity 由各自模組管）
function protectedSet(R){
 var prot=new Set();
 try{
  (R.G&&R.G.monsters||[]).forEach(function(m){[m.sprite,m.flash,m.shadow].forEach(function(o){if(o)prot.add(o);});});
  if(R.player){[R.player.sprite,R.player.shadow].forEach(function(o){if(o)prot.add(o);});}
  var petSp=window.__PET__&&window.__PET__.sprite&&window.__PET__.sprite();
  if(petSp)prot.add(petSp);
  ((R.G&&(R.G.loot||R.G.loots))||[]).forEach(function(l){[l.sprite,l.shadow].forEach(function(o){if(o)prot.add(o);});});
 }catch(e){}
 return prot;
}
// 中央功能互動物（委託板/雜貨攤/旅館/每日商人/副本入口/委託人櫃台）保留
var STALL_KEEP=[[-5.4,12],[5.4,12],[-7.6,-2.2],[7.6,-2.2],[0,16.5],[-8.8,9.2]];
function isStallKeep(o){
 return STALL_KEEP.some(function(c){
  return Math.abs(o.position.x-c[0])<0.6&&Math.abs(o.position.z-c[1])<0.6; });
}
// NPC/功能本體白名單 renderOrder：19功能NPC 21名牌/功能 36居民
// 38名牌 39攤位老闆；40 功能攤位僅 STALL_KEEP 座標保留
var NPC_KEEP_RO={19:1,21:1,36:1,38:1,39:1};
// 原始拼貼整個移除（detach+dispose，不 null 引用）；回傳本次移除數。
// 傳送門 sprite/ring 被 app 每幀讀取，只隱藏不移除（guardPortals）。
function removeScenery(R){
 var prot=protectedSet(R), removed=0, zoneId=R.ZONE.id;
 (R.ZONE.portals||[]).forEach(function(pt){
  [pt.sprite,pt.ring,pt.__artSprite].forEach(function(o){ if(o)prot.add(o); });
 });
 var kill=[];
 function walk(children){
  for(var i=0;i<children.length;i++){
   var o=children[i];
   if(prot.has(o))continue;
   if(o.userData&&(o.userData.__fullFile||o.userData.__fullSkirt||o.userData.__fullPlane757||o.userData.__gateGuard||o.userData.__exitSign760||o.userData.__exitRing760))continue;
   var dead=false;
   if(o.isSprite){
    // 前版 中央副本入口兩側空白木箭牌：townart 家具 sign 在
    // (±3.0,15.4) 用 renderOrder36（與居民同）躲過白名單移除；
    // 以座標+尺寸（1.1x1.9，居民高2.05）精準移除，不誤殺居民。
    if(zoneId==='prontera'&&Math.abs(Math.abs(o.position.x)-3.0)<0.6&&
       Math.abs(o.position.z-15.4)<0.6&&Math.abs(o.scale.y)<2.0)dead=true;
    else if(NPC_KEEP_RO[o.renderOrder])dead=false;
    else if(o.renderOrder===40&&zoneId==='prontera'&&isStallKeep(o))dead=false; // 功能攤位保留
    // 31-35=townart 裝飾/花壇/矮柱/曬衣繩/居民描邊，舊版未移除
    // 疊在整圖上（北拱門建築圖蓋視野來源之一）；37=城門守衛保留
    else if(o.renderOrder!==37)dead=true;
   }else if(o.isMesh||o.isInstancedMesh){
    // 前版 非保護 mesh 全移除：南門深青綠多邊形=meadow stream
    // ribbon(0x2f6373)/wash/path decal 疊整圖，舊版只刪 RO<24 或
    // >=50，24-49 的 decal/光圈殘留。NPC/玩家/怪/寵/掉落已在
    // protectedSet，整圖平面 userData 已 continue。
    dead=true;
   }else if(o.isPoints||o.isLine){
    dead=true;
   }
   if(dead)kill.push(o);
   else if(o.children&&o.children.length)walk(o.children);
  }
 }
 walk(R.ZONE.group.children);
 kill.forEach(function(o){ detachDispose(o); removed++; });
 return removed;
}

// v70.60 城門守衛貼圖預載+保底本體：舊版每次重建才 new Image，
// 圖未到/失敗期間 sprite 全透明=實機不見守衛；且換圖 teardown
// dispose 材質後重建又要等圖。改模組載入即預載共用貼圖，
// 未就緒先掛 canvas 保底守衛圖（有本體），就緒自動換真圖。
var guardTex=null,guardFallback=null,guardShadowTex759=null;
function guardFallbackTex(){
 if(guardFallback)return guardFallback;
 try{
  var c=document.createElement('canvas');c.width=256;c.height=368;
  var g=c.getContext('2d');
  g.fillStyle='rgba(20,30,20,0.25)';g.beginPath();g.ellipse(128,348,62,14,0,0,6.29);g.fill();
  g.fillStyle='#7a4a2b';g.fillRect(88,238,28,104);g.fillRect(140,238,28,104); // 腿
  g.fillStyle='#3d5a8a';g.fillRect(72,128,112,122); // 甲冑
  g.fillStyle='#c8d4e4';g.fillRect(72,128,112,26);g.fillRect(118,128,20,122);
  g.fillStyle='#f2c9a0';g.beginPath();g.arc(128,92,40,0,6.29);g.fill(); // 臉
  g.fillStyle='#8a97a8';g.beginPath();g.arc(128,78,46,3.14,6.29);g.fill();g.fillRect(82,72,92,16); // 盔
  g.fillStyle='#c33';g.fillRect(120,18,16,34); // 盔纓
  g.fillStyle='#5a6b7d';g.fillRect(178,120,14,190); // 長槍
  g.fillStyle='#dfe8f2';g.beginPath();g.moveTo(178,120);g.lineTo(192,120);g.lineTo(185,84);g.closePath();g.fill();
  g.fillStyle='#a83232';g.fillRect(38,150,44,110); // 盾
  g.fillStyle='#e8c85a';g.fillRect(54,168,12,74);g.fillRect(42,196,36,12);
  guardFallback=new THREE.CanvasTexture(c);
  guardFallback.minFilter=THREE.LinearFilter;guardFallback.magFilter=THREE.LinearFilter;
  guardFallback.generateMipmaps=false;
  if(THREE.SRGBColorSpace)guardFallback.colorSpace=THREE.SRGBColorSpace;
 }catch(e){}
 return guardFallback;
}
function guardTexture(){
 if(guardTex){
  if(!guardTex.__ready&&guardTex.image&&guardTex.image.complete&&guardTex.image.naturalWidth>1){
   guardTex.__ready=true;guardTex.needsUpdate=true;}
  if(!guardTex.__ready&&guardTex.image&&guardTex.image.complete&&!(guardTex.image.naturalWidth>1)
     &&Date.now()-(guardTex.__lastTry||0)>4000){
   guardTex.__lastTry=Date.now();
   guardTex.image.src='assets/char/npc/guard2.webp'+V+'&rt='+(Date.now()%100000);}
  return guardTex;
 }
 var img=new Image();img.decoding='async';
 var t=new THREE.Texture(img);
 t.anisotropy=4;t.generateMipmaps=false;
 t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 t.__ready=false;t.__lastTry=Date.now();
 img.onload=function(){if(img.naturalWidth>1){t.__ready=true;t.needsUpdate=true;
   var R=window.__RO3__;
   if(R&&R.ZONE&&R.ZONE.group)R.ZONE.group.traverse(function(o){
    if(o.userData&&o.userData.__gateGuard&&o.isSprite&&o.material){o.material.map=t;o.material.needsUpdate=true;}});}};
 img.onerror=function(){t.__lastTry=Date.now();};
 guardTex=t;
 img.src='assets/char/npc/guard2.webp'+V;
 if(img.complete&&img.naturalWidth>1){t.__ready=true;t.needsUpdate=true;}
 return t;
}
function planeReady(R){
 // v70.60 遮罩就緒判定(嚴格)：整圖真圖已載完(complete+naturalWidth)
 // 且平面掛的正是 planeTex 快取 canvas 貼圖。舊版只看 map 存在，
 // 冷載入時 fallback 土色平面/未上傳貼圖也算就緒=進中央巨型米磚。
 if(!R||!R.ZONE||!R.ZONE.group)return false;
 var file=fullFileFor(R);if(!file)return true;
 var ft=fullTex(file);
 if(!ft.__ready||!ft.image||!ft.image.complete||!(ft.image.naturalWidth>1))return false;
 var pt=planeTexCache[file];if(!pt)return false;
 var ok=false;
 R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__fullPlane757===file&&o.material&&o.material.map===pt)ok=true;});
 return ok;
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
// v70.60 出口標示+守衛名牌：傳送門程序圖被 guardPortals 全隱藏後，
// 中央往南找不到南門出口(副本入口又在動線上)。補 canvas 路牌 sprite
// +地面光圈：中央(0,28.8)「▼ 普隆德拉南門」、南門(0,-19.0)「▲ 普隆德拉中央」；
// 守衛頭上小名牌，實看可確認守衛本體在場。removeScenery 以 userData 跳過。
var signTexCache760={};
function signTex760(text,sub){
 if(signTexCache760[text])return signTexCache760[text];
 try{
  var c=document.createElement('canvas');c.width=512;c.height=128;
  var g=c.getContext('2d');
  g.fillStyle='rgba(10,22,40,0.88)';
  g.beginPath();g.roundRect(6,14,500,100,22);g.fill();
  g.strokeStyle='rgba(125,220,255,0.95)';g.lineWidth=5;g.stroke();
  g.fillStyle='#eaf7ff';g.textAlign='center';
  g.font='900 52px "Noto Sans TC","Microsoft JhengHei",sans-serif';
  g.fillText(text,256,sub?66:80);
  if(sub){g.fillStyle='#9fd8ff';g.font='700 30px "Noto Sans TC",sans-serif';g.fillText(sub,256,104);}
  var t=new THREE.CanvasTexture(c);
  t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  t.needsUpdate=true;signTexCache760[text]=t;return t;
 }catch(e){return null;}
}
function ensureExitMarker(R){
 var def=R.ZONE.id==='prontera'?{x:0,z:28.8,text:'▼ 普隆德拉南門',sub:'往南走出城門'}
        :R.ZONE.id==='prt_fild08'?{x:0,z:-19.0,text:'▲ 普隆德拉中央',sub:'穿過城門進城'}:null;
 if(!def)return;
 var sign=null,ring=null;
 R.ZONE.group.traverse(function(o){
  if(o.userData&&o.userData.__exitSign760)sign=o;
  if(o.userData&&o.userData.__exitRing760)ring=o;});
 try{
  if(!sign){
   sign=new THREE.Sprite(new THREE.SpriteMaterial({map:signTex760(def.text,def.sub),
    transparent:true,depthWrite:false,depthTest:false,opacity:0.96}));
   sign.userData.__exitSign760=1;sign.frustumCulled=false;R.ZONE.group.add(sign);
  }
  sign.center.set(0.5,0);sign.renderOrder=42;sign.visible=true;
  sign.scale.set(3.6,0.9,1);
  sign.position.set(def.x,(R.terrainY?R.terrainY(def.x,def.z):0)+2.55,def.z);
  if(!ring){
   ring=new THREE.Mesh(new THREE.RingGeometry(1.25,1.65,40),
    new THREE.MeshBasicMaterial({color:0x35d0ff,transparent:true,opacity:0.55,
     depthWrite:false,side:THREE.DoubleSide}));
   ring.userData.__exitRing760=1;ring.frustumCulled=false;R.ZONE.group.add(ring);
  }
  ring.rotation.x=-Math.PI/2;ring.renderOrder=5;ring.visible=true;
  ring.position.set(def.x,(R.terrainY?R.terrainY(def.x,def.z):0)+0.07,def.z);
 }catch(e){}
}
// NPC 本體強制可見（守衛/白名單誤藏防堵）+ townplus 空缺補建
function ensureNpcs(R){
 if(R.ZONE.id==='prontera'){
  R.ZONE.group.traverse(function(o){
   if(o.isSprite&&NPC_KEEP_RO[o.renderOrder]){
    o.visible=true;
    if(o.material){
     o.material.depthTest=false;
     var im=o.material.map&&o.material.map.image;
     if(im&&((im.naturalWidth>1)||(im.width>1&&!im.src)))o.material.opacity=1;
    }
   }
  });
  // townplus checkZone：__QUEST__/__SHOP__ 未就緒時先記 cur 永不重建，
  // 居民/攤位全缺。偵測空缺且模組已就緒就 rebuild 補建（節流2s）。
  try{
   var tp=window.__TOWNPLUS__;
   var nowMs=Date.now();
   if(tp&&tp.rebuild&&window.__QUEST__&&window.__SHOP__&&
      nowMs-(ensureNpcs._t||0)>2000){
    var folkN=tp.folkRaw?tp.folkRaw().length:0;
    var npcN=tp.npcsRaw?tp.npcsRaw().length:0;
    if(!folkN||!npcN){ ensureNpcs._t=nowMs; tp.rebuild(); }
   }
  }catch(e){}
 }
 if(R.ZONE.id==='prt_fild08'){
  // 前版 城門守衛：舊版用 group.userData flag 只建一次，換圖
  // teardown 清掉子物件後 flag 仍在，回南門守衛消失（自檢未見）；
  // 且 center.y=0 未補 guard2.webp 底邊空隙(14/736≈0.019)浮空、
  // x=±3.6 疊門洞邊。改每次守衛檢查實際存在、缺了重建、位置
  // 每幀守正：門洞(0,-21)兩側 x=±4.4、z=-18.6 貼地不疊門，
  // renderOrder37 專屬（不與功能NPC 21 混、removeScenery 保留）。
  var guards=[];
  R.ZONE.group.traverse(function(o){ if(o.userData&&o.userData.__gateGuard&&o.isSprite&&o.userData.__gateGuardSign===undefined)guards.push(o); });
  var gtex=guardTexture();
  [-4.2,4.2].forEach(function(gx,gi){
   var sp=guards[gi];
   if(!sp){
    try{
     sp=new THREE.Sprite(new THREE.SpriteMaterial({
      map:gtex.__ready?gtex:guardFallbackTex(),transparent:true,depthWrite:false,depthTest:false,opacity:1}));
     sp.userData.__gateGuard=1;
     sp.frustumCulled=false;
     R.ZONE.group.add(sp);
    }catch(e){ return; }
   }
   // v70.60 守衛站門洞底(z=-20.5)南側石板 apron：x=±4.2(門洞開口
   // 約±2.4外)、z=-18.4 貼地；每幀守衛檢查都守正位置/可見/貼圖，
   // 換圖回南門、進中央再回來都重建（teardown 已清子物件）。
   sp.center.set(0.5,0.02); sp.renderOrder=41; sp.visible=true; sp.frustumCulled=false;
   sp.scale.set(2.2*0.696,2.2,1); // v70.60 守衛略放大+RO41高於攤位，穿門路徑確實可見
   sp.position.set(gx,R.terrainY?R.terrainY(gx,-18.4):0,-18.4);
   if(sp.material){
    sp.material.opacity=1;sp.material.depthTest=false;sp.material.depthWrite=false;
    var wantMap=gtex.__ready?gtex:guardFallbackTex();
    if(wantMap&&sp.material.map!==wantMap){sp.material.map=wantMap;sp.material.needsUpdate=true;}
   }
   // 腳下影子（userData.__gateGuard 使 removeScenery 不誤刪 mesh）
   var sh=null;
   R.ZONE.group.traverse(function(o){if(o.userData&&o.userData.__gateGuardShadow===gi)sh=o;});
   if(!sh){
    try{
     // v70.60 守衛腳下灰色矩形墊改自然橢圓軟影(徑向漸層貼圖)
     if(!guardShadowTex759){
      var sc=document.createElement('canvas');sc.width=sc.height=128;
      var sg=sc.getContext('2d');
      var grd=sg.createRadialGradient(64,64,4,64,64,62);
      grd.addColorStop(0,'rgba(10,18,8,0.62)');
      grd.addColorStop(0.6,'rgba(10,18,8,0.34)');
      grd.addColorStop(1,'rgba(10,18,8,0)');
      sg.fillStyle=grd;sg.fillRect(0,0,128,128);
      guardShadowTex759=new THREE.CanvasTexture(sc);
      guardShadowTex759.minFilter=THREE.LinearFilter;guardShadowTex759.magFilter=THREE.LinearFilter;
      guardShadowTex759.generateMipmaps=false;
     }
     sh=new THREE.Mesh(new THREE.PlaneGeometry(1.45,0.85),
      new THREE.MeshBasicMaterial({map:guardShadowTex759,transparent:true,opacity:0.85,depthWrite:false}));
     sh.rotation.x=-Math.PI/2;sh.renderOrder=4;
     sh.userData.__gateGuard=1;sh.userData.__gateGuardShadow=gi;
     R.ZONE.group.add(sh);
    }catch(e){}
   }
   if(sh){sh.visible=true;sh.position.set(gx,(R.terrainY?R.terrainY(gx,-18.4):0)+0.06,-18.4);}
   // v70.60 守衛名牌(確認本體在場、貼地軟影上方)
   var gsign=null;
   R.ZONE.group.traverse(function(o){if(o.userData&&o.userData.__gateGuardSign===gi)gsign=o;});
   if(!gsign){
    try{
     gsign=new THREE.Sprite(new THREE.SpriteMaterial({map:signTex760('普隆德拉守衛'),
      transparent:true,depthWrite:false,depthTest:false,opacity:0.94}));
     gsign.userData.__gateGuard=1;gsign.userData.__gateGuardSign=gi;
     gsign.frustumCulled=false;R.ZONE.group.add(gsign);
    }catch(e){}
   }
   if(gsign){gsign.center.set(0.5,0);gsign.renderOrder=42;gsign.visible=true;
    gsign.scale.set(1.9,0.475,1);
    gsign.position.set(gx,(R.terrainY?R.terrainY(gx,-18.4):0)+2.32,-18.4);}
  });
  for(var gi2=2;gi2<guards.length;gi2++)detachDispose(guards[gi2]);
 }
}
function guardPortals(R){
 var portals=R.ZONE.portals||[];
 // 傳送程序圖只隱藏、絕不 null/移除：app updateZone 每幀讀
 // pt.sprite.material/pt.ring.rotation，null 會 throw 殺掉渲染
 portals.forEach(function(pt){
  [pt.sprite,pt.ring,pt.__artSprite].forEach(function(o){ if(o)o.visible=false; });
 });
 if(R.ZONE.id==='prt_fild08'){
  portals.forEach(function(pt){
   if(pt.to==='prontera'&&pt.z<-30&&!pt.__wide755){ pt.z=-21; pt.x=0; }
  });
 }
 // 進城/出城觸發加寬（app 觸發半徑只有2.0，走門洞偏一點就漏）
 var wide=R.ZONE.id==='prt_fild08'?{to:'prontera',x:0,z:-21}
        :R.ZONE.id==='prontera'?{to:'prt_fild08',x:0,z:32}:null;
 if(!wide)return;
 var base=null;
 portals.forEach(function(pt){ if(pt.to===wide.to&&Math.abs(pt.x-wide.x)<0.1&&Math.abs(pt.z-wide.z)<0.1)base=pt; });
 if(!base)return;
 [-2.6,2.6].forEach(function(dx){
  var exists=portals.some(function(pt){
   return pt.to===wide.to&&Math.abs(pt.x-dx)<0.1&&Math.abs(pt.z-wide.z)<0.1; });
  if(!exists)portals.push({to:wide.to,label:base.label,x:dx,z:wide.z,
   sprite:base.sprite,ring:base.ring,__wide755:1});
 });
}
function guardBodies(R){
 if(!R.ZONE||!R.ZONE.group)return;
 if(R.ZONE.id!=='prontera'&&R.ZONE.id!=='prt_fild08')return;
 try{ensurePlanes(R);}catch(e){}
 try{removeScenery(R);}catch(e){}
 try{ensureNpcs(R);}catch(e){}
 try{ensureExitMarker(R);}catch(e){}
 try{guardPortals(R);}catch(e){}
 try{
  if(R.ZONE.id==='prontera'){
   var c=R.ZONE.colliders||[];
   if(!(c.length===1&&c[0].x===0&&c[0].z===0&&c[0].r===6.4)) R.ZONE.colliders=[{x:0,z:0,r:6.4}];
  } else {
   if(R.ZONE.colliders&&R.ZONE.colliders.length) R.ZONE.colliders=[];
  }
 }catch(e){}
 // 玩家本體在 scene（不在 ZONE.group）：被清掉父節點時補回
 try{
  if(R.scene&&R.player){
   if(R.player.sprite&&!R.player.sprite.parent)R.scene.add(R.player.sprite);
   if(R.player.shadow&&!R.player.shadow.parent)R.scene.add(R.player.shadow);
  }
 }catch(e){}
 if(R.ZONE.id==='prontera'){
  if(R.G&&R.G.monsters&&R.G.monsters.length){
   R.G.monsters.forEach(function(m){ [m.sprite,m.flash,m.shadow].forEach(function(o){if(o)o.visible=false;});
    if(m.bar)m.bar.style.display='none'; if(m.tag)m.tag.style.display='none';
    if(m.__nameTag)m.__nameTag.style.display='none'; m.aggro=false; m.dead=true; });
   R.G.monsters.length=0;
   if(R.player&&R.player.target)R.player.target=null;
  }
  document.querySelectorAll('.ubar.mon').forEach(function(e){e.style.display='none';});
  var nowMs=Date.now();
  if(nowMs-(guardBodies._swapT||0)>2000){ guardBodies._swapT=nowMs;
   try{ if(window.__NPCART__&&window.__NPCART__.swapAll)window.__NPCART__.swapAll(); }catch(e){} }
 }
}
function patch(){
 var R=window.__RO3__;
 if(!R||typeof R.buildZone!=='function'||R.__townrebuild)return false;
 var orig=R.buildZone;
 R.buildZone=function(id,opts){
   // v70.60 buildZone 中途 throw 時舊版 guardBodies/zoom 全跳過,
   // 留下米色地面無 NPC、怪殘留(A 中央)。改 try/finally 守衛必跑,
   // 例外記錄並延遲重建一次,不吞錯。
   var r,err=null;
   try{ r=orig.call(this,id,opts); }catch(e){ err=e; window.__BUILDZONE_ERR759__=String(e&&e.message||e); }
   try{ if(R.camera){ R.camera.zoom=1; R.camera.updateProjectionMatrix(); } }catch(e){}
   try{guardBodies(R);}catch(e){}
   [60,200,800,1800,3200].forEach(function(ms){setTimeout(function(){try{guardBodies(R);}catch(e){}},ms);});
   if(err){ setTimeout(function(){
     if(R.ZONE&&R.ZONE.id!==id){ try{orig.call(R,id,opts);}catch(e2){window.__BUILDZONE_ERR759__=String(e2&&e2.message||e2);} }
     try{guardBodies(R);}catch(e){}
   },900); }
   return r; };
 R.__townrebuild=true;
 try{guardBodies(R);}catch(e){}
 return true;
}
if(!patch()){ var iv=setInterval(function(){ if(patch())clearInterval(iv); },250); }
// 常駐守衛（600ms）：晚到拼貼/野怪/碰撞一律隱藏/清除（不移除物件）
setInterval(function(){ var R=window.__RO3__; if(!R||!R.ZONE)return;
 if(R.ZONE.id==='prontera'||R.ZONE.id==='prt_fild08')try{guardBodies(R);}catch(e){} },600);
['assets/map/prontera_center_full.webp','assets/map/south_full.webp'].forEach(function(f){try{fullTex(f);}catch(e){}});
try{guardTexture();}catch(e){} // v70.60 守衛圖開頁即預載，進南門不等待
window.__TOWNREBUILD__={version:'70.60',guardBodies:guardBodies,fullTex:fullTex,removeScenery:removeScenery,hideOld:removeScenery,hideScenery:removeScenery,ensureNpcs:ensureNpcs,guardPortals:guardPortals,planeReady:planeReady,guardState:guardState,guardTexture:guardTexture,ensureExitMarker:ensureExitMarker,signTex760:signTex760,FULL_GEO:FULL_GEO};
})();
