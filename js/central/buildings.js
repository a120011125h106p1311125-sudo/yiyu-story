/* CENTRAL BUILDINGS v70.104 中央房子/建築（獨立模組：只管建築視覺）
   房子真實不假：素牆貼圖＋真3D木構樑柱/斜撐/窗櫺/門框＋屋脊瓦＋
   簷托＋老虎窗＋門廊雨棚＋招牌花箱；逐屋牆色/屋頂色/樣式變化。
   碰撞不在這檔（collision.js），NPC 不在這檔（npc.js）。 */
(function () {
'use strict';
var C = window.__CENTRAL__; if (!C || C.part('buildings')) return;
var BASE = 'assets/map/routea/';
var occluders = [], anim = [];
var STYLES = [ // 牆tint, 屋頂tint, 門色
  [0xe9ddc9,0xd8c8bc,0xcbb59a],[0xdfe4d2,0xb9c4b2,0x9ab08a],
  [0xf0dfc8,0xcfae94,0xb08968],[0xe2d8ea,0xbdb2cc,0x8f86a8]
];
function lam(map,color){return new THREE.MeshLambertMaterial({map:map||null,color:color||0xffffff});}
var signCache={};
function signTex(txt,bg,fg){
  if(signCache[txt])return signCache[txt];
  var c=document.createElement('canvas');c.width=256;c.height=176;
  var g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,256,176);
  g.strokeStyle=fg;g.lineWidth=10;g.strokeRect(10,10,236,156);
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  g.font='900 '+(txt.length>2?52:84)+'px "Noto Sans TC","Microsoft JhengHei",sans-serif';
  g.fillText(txt,128,92);
  var t=new THREE.CanvasTexture(c);
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=8;signCache[txt]=t;return t;
}
var SIGN_WORDS=[['宿','#5a4632','#ffe2a8'],['茶','#3f5a3a','#e8f5d8'],
  ['店','#6a3a2e','#ffe8c8'],['家','#44506a','#dfe8ff']];
var M=null;
function mats(){
  if(M)return M;
  M={
    wall:lam(C.tex(BASE+'wall_plaster_hq.webp'),0xe9ddc9),
    wallSide:lam(C.tex(BASE+'wall_plaster_hq.webp'),0xb3a284),
    wallSideW:lam(C.tex(BASE+'wall_plaster_hq.webp'),0xd6c8aa),
    wallBack:lam(C.tex(BASE+'wall_plaster_hq.webp'),0xd8c8ac),
    roof:lam(C.tex(BASE+'roof_hq.webp'),0xd8c8bc),
    wood:lam(C.tex(BASE+'wood_hq.webp'),0xcbb59a),
    woodDark:lam(C.tex(BASE+'wood_hq.webp'),0x8a6f52),
    found:lam(C.tex(BASE+'stone_hq.webp'),0x9c948a),
    stone:lam(C.tex(BASE+'stone_hq.webp'),0xffffff),
    awning:lam(C.tex(BASE+'awning_hq.webp')),
    brick:lam(C.tex(BASE+'brick_s_hq.webp'),0xa88a70),
    water:new THREE.MeshLambertMaterial({map:C.tex(BASE+'water_hq.webp'),color:0xa8cede,transparent:true,opacity:0.94}),
    trunk:lam(C.tex(BASE+'wood_hq.webp'),0x9a7a5c),
    leaf:lam(C.tex(BASE+'leaf_hq.webp'),0xa9bc92),
    leaf2:lam(C.tex(BASE+'leaf_hq.webp'),0xc0cda6),
    leaf3:lam(C.tex(BASE+'leaf_hq.webp'),0x8fa37c),
    lamp:new THREE.MeshBasicMaterial({color:0xffe6a8})
  };
  return M;
}
var geoCache={};
function boxGeo(w,h,d){var k=w.toFixed(2)+','+h.toFixed(2)+','+d.toFixed(2);
  if(!geoCache[k])geoCache[k]=new THREE.BoxGeometry(w,h,d);return geoCache[k];}
function box(g,w,h,d,m,x,y,z,ry){var o=new THREE.Mesh(boxGeo(w,h,d),m);
  o.position.set(x,y,z);if(ry)o.rotation.y=ry;g.add(o);return o;}
function cyl(g,rt,rb,h,m,x,y,z,seg){var o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||18),m);
  o.position.set(x,y,z);g.add(o);return o;}
function blob(g,x,z,rx,rz,op){
  var b=new THREE.Mesh(new THREE.CircleGeometry(1,24),
    new THREE.MeshBasicMaterial({color:0x2e3a2a,transparent:true,opacity:op||0.26,depthWrite:false}));
  b.rotation.x=-Math.PI/2;b.scale.set(rx,rz,1);b.position.set(x,0.07,z);b.renderOrder=4;g.add(b);
}
function gableRoof(w,h,d,roofTint){
  var hw=w/2,hd=d/2,m=mats();
  var v=new Float32Array([-hw,0,-hd,hw,0,-hd,0,h,-hd, hw,0,hd,-hw,0,hd,0,h,hd,
    -hw,0,hd,-hw,0,-hd,0,h,-hd, -hw,0,hd,0,h,-hd,0,h,hd,
     hw,0,-hd,hw,0,hd,0,h,hd,    hw,0,-hd,0,h,hd,0,h,-hd]);
  var uv=new Float32Array([0,0,1,0,.5,1, 0,0,1,0,.5,1, 0,0,1,0,1,1, 0,0,1,1,0,1,
                           0,0,1,0,1,1, 0,0,1,1,0,1]);
  var geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(v,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.computeVertexNormals();
  geo.addGroup(0,6,0);geo.addGroup(6,6,1);geo.addGroup(12,6,2);
  var base=new THREE.Color(roofTint||0xd8c8bc);
  function shade(f){var c=base.clone();c.multiplyScalar(f);
    return new THREE.MeshLambertMaterial({map:m.roof.map,color:c,side:THREE.DoubleSide});}
  return new THREE.Mesh(geo,[shade(0.92),shade(1.05),shade(0.62)]); // 山牆/亮坡/暗坡
}
function house(g,x,z,ry,w,d,wh,rh,style){
  var m=mats(),hg=new THREE.Group(),st=STYLES[(style||0)%STYLES.length];
  wh+=0.55; rh=Math.max(1.35,rh-0.3);
  var seed=C.hash(x*1.7,z*2.3);
  function tinted(mat,hex,f){var c=mat.clone();
    c.color=new THREE.Color(hex).multiplyScalar(f||1);return c;}
  var walls=new THREE.Mesh(new THREE.BoxGeometry(w,wh,d),[
    tinted(m.wallSide,st[0],0.78),tinted(m.wallSideW,st[0],0.94),
    m.woodDark,m.found,tinted(m.wall,st[0],1),tinted(m.wallBack,st[0],0.88)]);
  walls.position.y=wh/2;hg.add(walls);
  box(hg,w+0.36,0.42,d+0.36,m.found,0,0.21,0);                    // 石基座
  box(hg,w+0.85,0.22,d+0.85,m.woodDark,0,wh+0.05,0);              // 簷口樑框
  var roof=gableRoof(w+0.7,rh,d+0.7,st[1]);roof.position.y=wh+0.16;hg.add(roof);
  box(hg,0.34,0.26,d+0.95,m.woodDark,0,wh+0.21+rh,0);             // 屋脊樑
  [-1,1].forEach(function(sgn){
    box(hg,w+0.95,0.46,0.2,m.woodDark,0,wh-0.02,sgn*(d/2+0.42));  // 簷 fascia
    var gv=new Float32Array([-w/2,0,0,w/2,0,0,0,rh*0.92,0]);      // 山牆牆面
    var gg=new THREE.BufferGeometry();
    gg.setAttribute('position',new THREE.BufferAttribute(gv,3));
    gg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,.5,1]),2));
    gg.computeVertexNormals();
    var gm=new THREE.Mesh(gg,new THREE.MeshLambertMaterial({map:m.wall.map,
      color:new THREE.Color(st[0]).multiplyScalar(sgn>0?1:0.88),side:THREE.DoubleSide}));
    gm.position.set(0,wh+0.16,sgn*(d/2+0.02));hg.add(gm);
  });
  // 轉角扶壁＋側翼牆（側面體積）
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){
    var but=box(hg,0.62,wh*0.92,0.62,sx>0?m.wallSide:m.wallBack,sx*(w/2+0.16),wh*0.46,sz*(d/2+0.16));
    but.rotation.y=Math.PI/4;
    var cap=box(hg,0.85,0.2,0.85,m.found,sx*(w/2+0.16),wh*0.92+0.1,sz*(d/2+0.16));
    cap.rotation.y=Math.PI/4;
  });});
  [-1,1].forEach(function(sx){
    box(hg,0.34,wh*0.78,1.5,sx>0?m.wallSide:m.wallBack,sx*(w/2+0.17),wh*0.39,d/2+0.55);
    box(hg,0.55,0.18,1.75,m.woodDark,sx*(w/2+0.17),wh*0.78+0.09,d/2+0.55);
  });
  // 煙囪
  box(hg,0.55,1.15,0.55,m.found,w*0.27,wh+rh*0.72,0);
  box(hg,0.75,0.16,0.75,m.woodDark,w*0.27,wh+rh*0.72+0.62,0);
  // 真木構：四面樑柱＋橫樑＋斜撐
  [-1,1].forEach(function(fz){
    [-w/2+0.18,-w/4,w/4,w/2-0.18].forEach(function(bx){
      box(hg,0.22,wh,0.1,m.woodDark,bx,wh/2,fz*(d/2+0.05));});
    [0.32,wh-0.28,wh*0.52].forEach(function(by){
      box(hg,w,0.24,0.1,m.woodDark,0,by,fz*(d/2+0.05));});
    [-1,1].forEach(function(sx){
      var diag=box(hg,0.18,1.5,0.09,m.woodDark,sx*(w/2-0.75),wh-0.95,fz*(d/2+0.05));
      diag.rotation.z=sx*0.7;});
  });
  [-1,1].forEach(function(fx){
    [-d/2+0.18,0,d/2-0.18].forEach(function(bz){
      box(hg,0.1,wh,0.22,m.woodDark,fx*(w/2+0.05),wh/2,bz);});
    [0.32,wh-0.28].forEach(function(by){
      box(hg,0.1,0.24,d,m.woodDark,fx*(w/2+0.05),by,0);});
    // 側窗
    box(hg,0.07,1.0,0.95,m.woodDark,fx*(w/2+0.01),wh*0.58,0);
    box(hg,0.12,0.85,0.8,m.lamp,fx*(w/2+0.04),wh*0.58,0);
  });
  // 門＋門框門楣＋台階＋門廊雨棚
  var doorMat=tinted(m.wood,st[2],1);
  box(hg,0.95,1.8,0.14,doorMat,0,0.9,d/2+0.06);
  [-0.58,0.58].forEach(function(dx){box(hg,0.18,2.0,0.16,m.woodDark,dx,1.0,d/2+0.08);});
  box(hg,1.45,0.24,0.18,m.woodDark,0,2.02,d/2+0.08);
  var knob=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),m.lamp);
  knob.position.set(0.32,0.95,d/2+0.18);hg.add(knob);
  box(hg,1.4,0.18,0.6,m.found,0,0.09,d/2+0.42);
  var porch=box(hg,1.7,0.09,0.95,m.awning,0,2.02,d/2+0.5);porch.rotation.x=0.28;
  [-0.78,0.78].forEach(function(px){cyl(hg,0.05,0.06,1.95,m.trunk,px,0.98,d/2+0.88,8);});
  // 正面窗＋窗櫺＋窗台花箱＋百葉
  [-w/4,w/4].forEach(function(wx){
    box(hg,0.95,1.05,0.07,m.woodDark,wx,wh*0.58,d/2+0.02);
    box(hg,0.8,0.9,0.12,m.lamp,wx,wh*0.58,d/2+0.05);
    box(hg,0.07,0.9,0.05,m.woodDark,wx,wh*0.58,d/2+0.13);
    box(hg,0.8,0.07,0.05,m.woodDark,wx,wh*0.58,d/2+0.13);
    box(hg,1.05,0.12,0.3,m.found,wx,wh*0.58-0.52,d/2+0.14);
    box(hg,0.95,0.22,0.3,m.woodDark,wx,wh*0.58-0.62,d/2+0.18);
    var fl=new THREE.Mesh(new THREE.SphereGeometry(0.3,9,7),seed>0.5?m.leaf2:m.leaf);
    fl.scale.set(1.5,0.55,0.7);fl.position.set(wx,wh*0.58-0.42,d/2+0.2);hg.add(fl);
    [-0.58,0.58].forEach(function(sx){box(hg,0.3,0.92,0.06,m.woodDark,wx+sx,wh*0.58,d/2+0.07);});
  });
  // 招牌＋老虎窗＋屋脊瓦＋簷托
  var sw=SIGN_WORDS[Math.floor(seed*4)%4];
  var signM=new THREE.MeshLambertMaterial({map:signTex(sw[0],sw[1],sw[2])});
  var sign=new THREE.Mesh(boxGeo(0.78,0.54,0.07),
    [m.woodDark,m.woodDark,m.woodDark,m.woodDark,signM,signM]); // v70.104 招牌雙面有字
  sign.position.set(w/2-0.55,2.25,d/2+0.22);hg.add(sign);
  sign.rotation.z=(seed-0.5)*0.1;
  box(hg,0.08,0.34,0.08,m.woodDark,w/2-0.55,2.68,d/2+0.16); // 招牌吊桿
  if(seed>0.35){
    var dx=(seed-0.5)*w*0.7;
    box(hg,0.95,0.95,0.8,tinted(m.wall,st[0],1),dx,wh+rh*0.42,d*0.22);
    box(hg,0.55,0.6,0.08,m.lamp,dx,wh+rh*0.42,d*0.22+0.42);
    var dr=gableRoof(1.25,0.45,1.05,st[1]);dr.position.set(dx,wh+rh*0.42+0.48,d*0.22);hg.add(dr);
  }
  for(var rz=-d/2;rz<=d/2;rz+=0.62){
    var rt=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,0.5,8,1,false,0,Math.PI),
      tinted(m.roof,st[1],0.95));
    rt.rotation.x=Math.PI/2;rt.rotation.y=Math.PI/2;
    rt.position.set(0,wh+0.28+rh,rz);hg.add(rt);
  }
  for(var ex=-w/2+0.4;ex<=w/2-0.3;ex+=0.85)
    box(hg,0.14,0.34,0.5,m.woodDark,ex,wh-0.18,d/2+0.3);
  hg.position.set(x,0,z);hg.rotation.y=ry;g.add(hg);
  var rot=Math.abs(Math.sin(ry))>0.5;
  blob(g,x+0.35,z+0.35,(rot?d:w)*0.68,(rot?w:d)*0.68,0.34);
  return hg;
}
function stall(g,x,z,word){
  var m=mats(),sg=new THREE.Group();
  box(sg,3.0,1.05,1.5,m.wood,0,0.55,0);
  box(sg,3.1,0.14,1.65,m.woodDark,0,1.12,0);
  [[-1.4,-0.65],[1.4,-0.65],[-1.4,0.65],[1.4,0.65]].forEach(function(p){
    cyl(sg,0.07,0.07,2.5,m.trunk,p[0],1.25,p[1],8);});
  var awn=box(sg,3.5,0.1,2.1,m.awning,0,2.55,0);awn.rotation.x=0.22;
  box(sg,2.5,0.32,1.0,m.brick,0,1.24,0);
  // 貨物：小箱/瓶罐（體積感，不擋老闆站位）
  box(sg,0.5,0.4,0.5,m.wood,-0.9,1.4,-0.2,0.3);
  cyl(sg,0.14,0.17,0.45,m.lamp,0.2,1.42,-0.25,10);
  cyl(sg,0.12,0.15,0.38,m.leaf2,0.65,1.38,-0.2,10);
  var sM=new THREE.MeshLambertMaterial({map:signTex(word||'雜貨','#5a4632','#ffe2a8')});var sSign=new THREE.Mesh(boxGeo(1.5,0.5,0.08),[m.woodDark,m.woodDark,m.woodDark,m.woodDark,sM,sM]);sSign.position.set(0,2.05,0.86);sg.add(sSign); // v70.104 攤位招牌有字雙面
  sg.position.set(x,0,z-0.35);g.add(sg);
  blob(g,x,z-0.35,2.1,1.5,0.3);
}
function tree(g,x,z,s){
  var m=mats();
  cyl(g,0.24*s,0.42*s,2.1*s,m.trunk,x,1.05*s,z,10);
  cyl(g,0.34*s,0.52*s,0.5*s,m.trunk,x,0.25*s,z,10);
  [[-0.55,2.35,0.15,0.62],[0.6,2.45,-0.1,-0.58],[0.05,2.6,0.5,0.3]].forEach(function(b){
    var br=cyl(g,0.09*s,0.17*s,1.35*s,m.trunk,x+b[0]*s*0.55,b[1]*s,z+b[2]*s,8);
    br.rotation.z=b[3];br.rotation.x=b[2]*0.5;});
  var blobs=[[0,3.35,0,1.12],[-0.95,2.85,0.3,0.82],[0.9,2.95,-0.35,0.88],[-0.45,3.85,-0.4,0.74],
    [0.55,3.8,0.45,0.7],[0.15,2.6,0.75,0.68],[-0.7,2.55,-0.65,0.64],[1.05,3.4,0.35,0.58],[-1.1,3.3,-0.15,0.6]];
  blobs.forEach(function(p,i){
    var jx=(C.hash(x+i*3.1,z)-0.5)*0.36,jz=(C.hash(x,z+i*2.7)-0.5)*0.36;
    var o=new THREE.Mesh(new THREE.SphereGeometry(p[3]*s,11,9),[m.leaf,m.leaf2,m.leaf3][i%3]);
    o.position.set(x+(p[0]+jx)*s,p[1]*s,z+(p[2]+jz)*s);
    o.scale.set(1+(C.hash(i,x)-0.5)*0.45,0.72+C.hash(i,z)*0.3,1+(C.hash(z,i)-0.5)*0.45);
    o.rotation.set(C.hash(i,x)*0.7,C.hash(i,z)*3.1,C.hash(x,i)*0.7);
    g.add(o);
  });
  blob(g,x+0.3,z+0.3,1.7*s,1.55*s,0.34);
}
function lamp(g,x,z){
  var m=mats();
  cyl(g,0.06,0.09,2.9,m.trunk,x,1.45,z,8);
  cyl(g,0.16,0.22,0.3,m.found,x,0.15,z,10);
  var s=new THREE.Mesh(new THREE.SphereGeometry(0.28,12,10),m.lamp);
  s.position.set(x,3.05,z);g.add(s);
  var cap=new THREE.Mesh(new THREE.ConeGeometry(0.42,0.3,10),m.woodDark);
  cap.position.set(x,3.38,z);g.add(cap);
  blob(g,x,z,0.5,0.5,0.28);
}
function arch(g,x,z,ry){
  var m=mats(),ag=new THREE.Group();
  [-3.7,3.7].forEach(function(px){
    box(ag,1.1,4.6,1.1,m.stone,px,2.3,0);
    box(ag,1.35,0.4,1.35,m.found,px,0.2,0);
    box(ag,1.35,0.35,1.35,m.found,px,4.45,0);
    var cap=gableRoof(1.7,0.8,1.7,0xd8c8bc);cap.position.set(px,4.62,0);ag.add(cap);
  });
  box(ag,9.2,0.9,1.3,m.wood,0,4.35,0);
  var top=gableRoof(9.8,1.3,2.0,0xd8c8bc);top.position.y=4.8;ag.add(top);
  ag.position.set(x,0,z);ag.rotation.y=ry||0;g.add(ag);
  blob(g,x,z,4.6,1.4,0.22);
}
function build(g,ctx){
  var L=ctx.layout,m=mats();occluders=[];anim=[];
  /* 噴泉 */
  blob(g,0,1,4.3,4.3,0.22);
  cyl(g,3.5,3.8,0.85,m.stone,0,0.42,1,28);
  var water=cyl(g,3.15,3.15,0.14,m.water,0,0.82,1,28);anim.push({o:water,k:'water'});
  var rim=new THREE.Mesh(new THREE.TorusGeometry(3.55,0.24,10,36),m.found);
  rim.rotation.x=Math.PI/2;rim.position.set(0,0.88,1);g.add(rim);
  cyl(g,0.42,0.62,1.7,m.stone,0,1.5,1,16);
  cyl(g,1.35,0.85,0.42,m.stone,0,2.45,1,22);
  cyl(g,1.12,1.12,0.1,m.water,0,2.66,1,22);
  cyl(g,0.16,0.3,0.85,m.stone,0,3.05,1,12);
  var spray=new THREE.Mesh(new THREE.ConeGeometry(0.85,1.5,20,1,true),
    new THREE.MeshBasicMaterial({map:C.tex(BASE+'water_hq.webp'),transparent:true,opacity:0.4,
      side:THREE.DoubleSide,depthWrite:false}));
  spray.position.set(0,3.1,1);g.add(spray);anim.push({o:spray,k:'spray'});
  /* 房屋/功能建築 */
  L.houses.forEach(function(h){house(g,h[0],h[1],h[2],h[3],h[4],h[5],h[6],h[7]);});
  house(g,L.inn[0],L.inn[1],Math.PI/2,4.6,3.8,2.9,1.8,1);
  house(g,L.shop[0],L.shop[1],Math.PI/2,4.2,3.6,2.8,1.7,2);
  L.stalls.forEach(function(s,i){stall(g,s[0],s[1],i===0?'雜貨':'每日');});
  /* 委託板 */
  cyl(g,0.09,0.11,2.2,m.trunk,L.board[0]-0.8,1.1,L.board[1],8);
  cyl(g,0.09,0.11,2.2,m.trunk,L.board[0]+0.8,1.1,L.board[1],8);
  var boardM=new THREE.MeshLambertMaterial({map:signTex('委託','#5a4632','#ffe2a8')});var boardMesh=new THREE.Mesh(boxGeo(2.2,1.5,0.14),[m.wood,m.wood,m.wood,m.wood,boardM,boardM]);boardMesh.position.set(L.board[0],1.55,L.board[1]);g.add(boardMesh); // v70.104 委託板有字雙面
  var bRoof=gableRoof(2.7,0.6,0.9,0xd8c8bc);bRoof.position.set(L.board[0],2.3,L.board[1]);g.add(bRoof);
  blob(g,L.board[0],L.board[1],1.5,0.9,0.3);
  /* 副本入口石拱 */
  [-1.5,1.5].forEach(function(px){
    box(g,1.05,0.5,1.05,m.found,L.portal[0]+px,0.25,L.portal[1]);
    box(g,0.78,3.1,0.78,m.stone,L.portal[0]+px,2.0,L.portal[1]);
    box(g,0.5,3.1,0.5,m.found,L.portal[0]+px*1.32,2.0,L.portal[1]-0.55);
    box(g,1.0,0.42,1.0,m.found,L.portal[0]+px,3.72,L.portal[1]);
    var orb=new THREE.Mesh(new THREE.SphereGeometry(0.3,12,10),m.lamp);
    orb.position.set(L.portal[0]+px,4.2,L.portal[1]);g.add(orb);
  });
  box(g,4.3,0.62,1.15,m.stone,L.portal[0],4.05,L.portal[1]);
  box(g,4.7,0.28,1.45,m.woodDark,L.portal[0],4.48,L.portal[1]);
  var pRoof=gableRoof(5.0,0.85,1.9,0xd8c8bc);pRoof.position.set(L.portal[0],4.62,L.portal[1]);g.add(pRoof);
  box(g,5.6,0.24,4.6,m.found,L.portal[0],0.12,L.portal[1]);       // 石平台落地,不浮路中
  box(g,4.8,0.2,3.8,m.stone,L.portal[0],0.3,L.portal[1]);
  [-1,1].forEach(function(sx){                                    // 側牆回牆(實體體積)
    box(g,0.5,3.3,2.6,m.stone,L.portal[0]+sx*2.05,1.95,L.portal[1]-0.4);
    box(g,0.66,0.3,2.8,m.found,L.portal[0]+sx*2.05,3.72,L.portal[1]-0.4);
    cyl(g,0.09,0.11,2.3,m.trunk,L.portal[0]+sx*2.9,1.15,L.portal[1]+1.9,8);
    var lo=new THREE.Mesh(new THREE.SphereGeometry(0.26,12,10),m.lamp);
    lo.position.set(L.portal[0]+sx*2.9,2.5,L.portal[1]+1.9);g.add(lo);
  });
  var back=new THREE.Mesh(new THREE.PlaneGeometry(2.3,3.4),      // 深色實體背板
    new THREE.MeshBasicMaterial({color:0x1d3a5c,side:THREE.DoubleSide}));
  back.position.set(L.portal[0],2.0,L.portal[1]-0.55);g.add(back);
  var pSign=new THREE.Mesh(boxGeo(2.2,0.62,0.1),
    [m.woodDark,m.woodDark,m.woodDark,m.woodDark,
     new THREE.MeshLambertMaterial({map:signTex('副本入口','#2e405c','#cfe8ff')}),new THREE.MeshLambertMaterial({map:signTex('副本入口','#2e405c','#cfe8ff')})]);
  pSign.position.set(L.portal[0],3.62,L.portal[1]+0.62);g.add(pSign);
  [-0.16,0.14].forEach(function(vz,vi){
    var veil=new THREE.Mesh(new THREE.PlaneGeometry(2.25-vi*0.18,3.35),
      new THREE.MeshBasicMaterial({map:C.tex(BASE+'water_hq.webp'),transparent:true,
        opacity:vi===1?0.72:0.45,side:THREE.DoubleSide,depthWrite:false,
        color:vi===1?0xbfe4ff:0x7fb8e8}));
    veil.position.set(L.portal[0],1.95,L.portal[1]+vz);g.add(veil);
    anim.push({o:veil,k:'veil',vi:vi});
  });
  blob(g,L.portal[0]+0.3,L.portal[1]+0.3,2.6,1.5,0.3);
  /* 城門/燈/樹/箱/長椅 */
  arch(g,0,29.5,0);arch(g,0,-28,0);arch(g,-28.6,0,Math.PI/2);arch(g,28.6,0,Math.PI/2);
  L.lamps.forEach(function(l){lamp(g,l[0],l[1]);});
  L.trees.forEach(function(t){tree(g,t[0],t[1],t[2]);});
  L.crates.forEach(function(c){
    box(g,0.95,0.95,0.95,m.wood,c[0],0.48,c[1],C.hash(c[0],c[1]));
    cyl(g,0.42,0.46,0.95,m.wood,c[0]+0.85,0.48,c[1]+0.3,12);
    blob(g,c[0]+0.4,c[1],1.1,0.9,0.28);
  });
  L.benches.forEach(function(b){
    box(g,2.0,0.14,0.6,m.wood,b[0],0.5,b[1]);
    box(g,2.0,0.55,0.12,m.wood,b[0],0.85,b[1]+0.28);
    blob(g,b[0],b[1],1.3,0.7,0.26);
  });
  /* 遮擋淡化登記（collision 模組讀取）：高物件上部 mesh 克隆材質 */
  var col=C.part('collision');
  var tall=col&&col.tallRects?col.tallRects(L):[];
  g.updateMatrixWorld(true);
  var wp=new THREE.Vector3();
  g.traverse(function(o){
    if(!o.isMesh)return;
    o.getWorldPosition(wp);
    if(wp.y<1.0)return;
    for(var i=0;i<tall.length;i++){
      var c=tall[i];
      if(c.key&&/ra-(portal|stall|board)/.test(c.key))continue; // v70.104 入口/攤位/委託板不淡化=不幽靈不遮老闆
      if(wp.x>c.x0-0.7&&wp.x<c.x1+0.7&&wp.z>c.z0-0.7&&wp.z<c.z1+0.7){
        var ms=Array.isArray(o.material)?o.material:[o.material];
        if(ms.some(function(mm){return mm.transparent;}))break;
        o.material=Array.isArray(o.material)?o.material.map(function(mm){return mm.clone();}):o.material.clone();
        occluders.push({mesh:o,rect:c});
        break;
      }
    }
  });
}
var t0=Date.now();
function update(){
  var t=(Date.now()-t0)/1000;
  anim.forEach(function(a){
    if(!a.o.parent)return;
    if(a.k==='water')a.o.rotation.y=t*0.12;
    else if(a.k==='spray')a.o.rotation.y=-t*0.5;
    else if(a.k==='veil')a.o.material.opacity=(a.vi===1?0.72:0.45)+Math.sin(t*2.2+a.vi)*0.07;
  });
}
C.register('buildings',{build:build,update:update,
  occluders:function(){return occluders;}});
})();
