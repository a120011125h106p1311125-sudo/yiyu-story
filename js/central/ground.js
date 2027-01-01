/* CENTRAL v70.269 全部重新生成(以首都中央樣張為標準),舊中央素材全部不用。
   地面:central269_ground 整圖一層。 */
(function(){'use strict';var C=window.__CENTRAL__;if(!C||C.part('ground'))return;
var groundMesh=null,groundTex=null;
function build(g){
 groundTex=C.tex('assets/map/routea/central269_ground.webp');
 groundTex.wrapS=groundTex.wrapT=THREE.ClampToEdgeWrapping;
 /* v70.334 貼圖未就緒不掛map(舊版掛未載完貼圖=整片黑蓋住保底平面),
    先保底色,就緒後update自動換上真圖 */
 groundMesh=new THREE.Mesh(new THREE.PlaneGeometry(64,64),
  new THREE.MeshLambertMaterial({color:0x9a958a}));
 groundMesh.rotation.x=-Math.PI/2;groundMesh.position.set(0,0.03,1.5);
 groundMesh.renderOrder=2;groundMesh.frustumCulled=false;g.add(groundMesh);
 var base=new THREE.Mesh(new THREE.PlaneGeometry(190,190),new THREE.MeshLambertMaterial({color:0x8f8a7d}));
 base.rotation.x=-Math.PI/2;base.position.set(0,0.01,1.5);base.renderOrder=1;base.frustumCulled=false;g.add(base);
 swap();
}
function swap(){
 if(!groundMesh||!groundTex)return;
 if(groundTex.__ok){
  if(groundMesh.material.map!==groundTex){
   groundMesh.material.map=groundTex;
   groundMesh.material.color.setHex(0xffffff);
   groundMesh.material.needsUpdate=true;
  }
 }
}
function update(){swap();}
C.register('ground',{build:build,update:update});})();
