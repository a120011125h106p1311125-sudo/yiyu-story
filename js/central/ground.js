/* CENTRAL v70.269 全部重新生成(以首都中央樣張為標準),舊中央素材全部不用。
   地面:central269_ground 整圖一層。 */
(function(){'use strict';var C=window.__CENTRAL__;if(!C||C.part('ground'))return;
function build(g){
 var tex=C.tex('assets/map/routea/central269_ground.webp');
 tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
 var m=new THREE.Mesh(new THREE.PlaneGeometry(64,64),new THREE.MeshLambertMaterial({map:tex}));
 m.rotation.x=-Math.PI/2;m.position.set(0,0.03,1.5);m.renderOrder=2;m.frustumCulled=false;g.add(m);
 var base=new THREE.Mesh(new THREE.PlaneGeometry(190,190),new THREE.MeshLambertMaterial({color:0x8f8a7d}));
 base.rotation.x=-Math.PI/2;base.position.set(0,0.01,1.5);base.renderOrder=1;base.frustumCulled=false;g.add(base);
}
C.register('ground',{build:build});})();
