/* CENTRAL GROUND v70.103 中央地圖（獨立模組：只管地面，壞了只修這檔）
   設計：世界座標連續貼圖（不逐格塞圖=不糊不棋盤）＋廣場圓環紋章＋
   十字大道磚路＋區域石緣收縫＋大尺度噪聲破重複。HQ 貼圖母檔保留。 */
(function () {
'use strict';
var C = window.__CENTRAL__; if (!C || C.part('ground')) return;
var BASE = 'assets/map/routea/';
function noise(x, z) {
  var ix = Math.floor(x), iz = Math.floor(z), fx = x-ix, fz = z-iz;
  fx = fx*fx*(3-2*fx); fz = fz*fz*(3-2*fz);
  var a=C.hash(ix,iz), b=C.hash(ix+1,iz), c=C.hash(ix,iz+1), d=C.hash(ix+1,iz+1);
  return a + (b-a)*fx + (c-a)*fz + (a-b-c+d)*fx*fz;
}
function build(g, ctx) {
  var L = ctx.layout;
  var mats = {
    tile:  { map: C.tex(BASE+'tile_s_seamless.webp'),  color: 0xe6d8be, span: 6.8 },
    brick: { map: C.tex(BASE+'brick_s_seamless.webp'), color: 0xb08e72, span: 6.2 },
    grass: { map: C.tex(BASE+'grass_s_seamless.webp'), color: 0xa4ba8c, span: 7.6 }
  };
  Object.keys(mats).forEach(function(k){mats[k].map.wrapS=mats[k].map.wrapT=THREE.RepeatWrapping;}); // v70.103 無縫衍生圖+Repeat,去鏡像接縫
  var lists = { tile:[], brick:[], grass:[] }, grid = {};
  for (var ix=-32; ix<32; ix++) for (var iz=-31; iz<34; iz++) {
    var cx=ix+0.5, cz=iz+0.5, r=Math.hypot(cx,cz-1), kind;
    var jx=(noise(cx/3.1,cz/3.1)-0.5)*2.6, jz=(noise(cx/2.7+9,cz/2.7)-0.5)*2.6; // v70.103 邊界抖動加大破硬邊
    if (Math.abs(cx)<3.4+jz || Math.abs(cz)<3.4+jx) kind='brick';       // 十字大道(邊緣抖動破直線接縫)
    else if (r>4.1 && r<6.3+jx*0.4) kind='brick';                       // 噴泉環道
    else if (Math.abs(cx)<=17.5+jz && cz>=-19.5+jx && cz<=23.5+jx) kind='tile'; // 中央廣場
    else if (Math.abs(cx)<=27.5 && cz>=-27.5 && cz<=30.5 &&
             L.houses.some(function(h){return Math.abs(cx-h[0])<4.6 && Math.abs(cz-h[1])<4.2;})) kind='tile';
    else kind='grass';
    lists[kind].push([cx,cz]); grid[ix+','+iz]=kind;
  }
  var base = new THREE.Mesh(new THREE.BoxGeometry(64.4,0.18,65.4),
    new THREE.MeshLambertMaterial({ color:0x6b5f4c }));
  base.position.set(0,-0.12,1.5); g.add(base);
  Object.keys(lists).forEach(function (kind) {
    var arr=lists[kind]; if (!arr.length) return;
    var pos=[],uv=[],col=[],idx=[],vi=0,span=mats[kind].span;
    arr.forEach(function (t) {
      var cx=t[0],cz=t[1],y=(kind==='brick'?0.05:0.02); // v70.103 抬離舊地面防半透明帶/z-fight
      [[cx-0.5,cz-0.5],[cx-0.5,cz+0.5],[cx+0.5,cz+0.5],[cx+0.5,cz-0.5]].forEach(function(c){
        pos.push(c[0],y,c[1]); uv.push(c[0]/span,c[1]/span);
        var nn=noise(c[0]/9,c[1]/9), vv=0.93+nn*0.12;
        col.push(vv, vv*(kind==='grass'?0.97+nn*0.05:1), vv*0.98);
      });
      idx.push(vi,vi+1,vi+2,vi,vi+2,vi+3); vi+=4;
    });
    var geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    geo.setIndex(idx); geo.computeVertexNormals();
    var mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({
      map:mats[kind].map, color:mats[kind].color, vertexColors:true }));
    mesh.renderOrder=1; mesh.frustumCulled=false; g.add(mesh);
  });
  /* v70.103 邊界融合帶:交界格撒鄰區材質碎片,硬直邊變自然過渡 */
  (function(){
    var fl={tile:[],brick:[],grass:[]};
    Object.keys(grid).forEach(function(k){
      var p=k.split(','),gx=+p[0],gz=+p[1],kind=grid[k];
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
        var nk=grid[(gx+d[0])+','+(gz+d[1])]; if(!nk||nk===kind) return;
        for(var i=0;i<3;i++){
          var h1=C.hash(gx*7.1+i*13.7+gz*3.3,gz*5.9+i*7.3), h2=C.hash(gx*3.7-i*9.1,gz*11.3+i*4.7);
          if(h1<0.25) continue;
          var fx=gx+0.5+d[0]*(0.18+h1*0.55)+(d[0]?0:(h2-0.5)*0.8);
          var fz=gz+0.5+d[1]*(0.18+h1*0.55)+(d[1]?0:(h2-0.5)*0.8);
          fl[nk].push([fx,fz,0.34+h2*0.5]);
        }
      });
    });
    Object.keys(fl).forEach(function(kind){
      var arr=fl[kind]; if(!arr.length) return;
      var pos=[],uv=[],idx=[],vi=0,span=mats[kind].span;
      arr.forEach(function(t){
        var r=t[2]/2;
        [[t[0]-r,t[1]-r],[t[0]-r,t[1]+r],[t[0]+r,t[1]+r],[t[0]+r,t[1]-r]].forEach(function(c){
          pos.push(c[0],0.045,c[1]); uv.push(c[0]/span,c[1]/span); });
        idx.push(vi,vi+1,vi+2,vi,vi+2,vi+3); vi+=4;
      });
      var geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(idx); geo.computeVertexNormals();
      var mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({
        map:mats[kind].map,color:mats[kind].color,transparent:true,opacity:0.55,depthWrite:false}));
      mesh.renderOrder=2; mesh.frustumCulled=false; g.add(mesh);
    });
  })();
  /* 區域交界石緣（接縫變設計邊線） */
  var stone=C.tex(BASE+'stone_hq.webp'), cp=[],cuv=[],cidx=[],cvi=0;
  function seg(x0,z0,x1,z1){
    if (C.hash(x0*3.7,z0*2.9)<0.78) return; // v70.103 石緣大幅斷續,不再整條直線接縫
    var mx=(x0+x1)/2,mz=(z0+z1)/2;
    x0=mx+(x0-mx)*0.72; z0=mz+(z0-mz)*0.72; x1=mx+(x1-mx)*0.72; z1=mz+(z1-mz)*0.72;
    var dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),nx=-dz/len*0.07,nz=dx/len*0.07;
    var cs=[[x0-nx,z0-nz],[x0+nx,z0+nz],[x1+nx,z1+nz],[x1-nx,z1-nz]];
    cs.forEach(function(c){cp.push(c[0],0.075,c[1]);cuv.push(c[0]/1.4,c[1]/1.4);});
    cidx.push(cvi,cvi+1,cvi+2,cvi,cvi+2,cvi+3); cvi+=4;
    cs.forEach(function(c){cp.push(c[0],0,c[1]);cuv.push(c[0]/1.4,c[1]/1.4);});
    cidx.push(cvi+3,cvi+2,cvi+6,cvi+3,cvi+6,cvi+7); cvi+=4;
  }
  Object.keys(grid).forEach(function(k){
    var p=k.split(','),gx=+p[0],gz=+p[1],kind=grid[k];
    var e=grid[(gx+1)+','+gz], s=grid[gx+','+(gz+1)];
    if (e&&e!==kind) seg(gx+1,gz,gx+1,gz+1);
    if (s&&s!==kind) seg(gx,gz+1,gx+1,gz+1);
  });
  if (cvi){
    var cg=new THREE.BufferGeometry();
    cg.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));
    cg.setAttribute('uv',new THREE.Float32BufferAttribute(cuv,2));
    cg.setIndex(cidx); cg.computeVertexNormals();
    var cm=new THREE.Mesh(cg,new THREE.MeshLambertMaterial({map:stone,color:0x8f867a,side:THREE.DoubleSide}));
    cm.renderOrder=2; cm.frustumCulled=false; g.add(cm);
  }
  /* 廣場紋章：噴泉外雙環＋四向放射石條（設計感、破貼圖重複） */
  function ring(r0,r1,color,op){
    var m=new THREE.Mesh(new THREE.RingGeometry(r0,r1,56),
      new THREE.MeshLambertMaterial({color:color})); // v70.103 紋章環不透明
    m.rotation.x=-Math.PI/2; m.position.set(0,0.065,1); m.renderOrder=3; g.add(m);
  }
  ring(6.35,6.62,0x8a7a5c,0.85); ring(7.6,7.78,0xa08a66,0.6);
  for (var a=0;a<8;a++){
    var ang=a*Math.PI/4+Math.PI/8;
    var bar=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.05,1.5),
      new THREE.MeshLambertMaterial({map:stone,color:0x9c8f78}));
    bar.position.set(Math.sin(ang)*7.05,0.06,1+Math.cos(ang)*7.05);
    bar.rotation.y=ang; bar.renderOrder=3; g.add(bar);
  }
}
C.register('ground', { build: build });
})();
