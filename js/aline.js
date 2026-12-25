/* A線14隻補洞怪 v70.15：app 建立 __MOBDB__ 時注入資料表（數值依同級校準、EXP=round(34+HP*0.05)、掉落 coin1/apple30%/card0.24% 稀有不變） */
(function(){'use strict';if(window.__ALINE__)return;
var M={
dewbug:{cn:'露芽蟲',lv:1,hp:120,atk:12,spd:2.0,rng:1.4,aggro:0,size:2.2,rate:2.3,onHit:true,el:'neutral',race:'insect',maps:['prt_fild08']},
mossling:{cn:'小苔靈',lv:4,hp:220,atk:20,spd:2.1,rng:1.5,aggro:0,size:2.3,rate:2.3,onHit:true,el:'earth',race:'plant',maps:['prt_fild08']},
bamboo_tanuki:{cn:'竹風狸',lv:7,hp:340,atk:30,spd:3.4,rng:1.6,aggro:6,size:2.5,rate:2.0,el:'wind',race:'animal',maps:['ama_fild01']},
mistfox:{cn:'霧尾狐',lv:13,hp:760,atk:52,spd:3.6,rng:1.7,aggro:7,size:2.6,rate:1.9,el:'neutral',race:'animal',maps:['pay_fild08']},
snowbell_rabbit:{cn:'雪鈴兔',lv:17,hp:850,atk:62,spd:3.2,rng:1.6,aggro:0,size:2.5,rate:2.0,onHit:true,el:'wind',race:'animal',maps:['xmas_fild01']},
salt_slime:{cn:'鹽晶史萊姆',lv:25,hp:1750,atk:115,spd:2.4,rng:1.8,aggro:7,size:2.7,rate:2.1,el:'water',race:'formless',maps:['iz_dun03']},
candle_wraith:{cn:'墓穴燭靈',lv:29,hp:2100,atk:135,spd:2.8,rng:1.9,aggro:8,size:2.6,rate:2.0,fly:0.35,el:'fire',race:'undead',maps:['gl_knt02']},
acolyte_soul:{cn:'修道院見習魂',lv:30,hp:2200,atk:138,spd:2.6,rng:1.9,aggro:7,size:2.7,rate:2.1,fly:0.3,el:'holy',race:'undead',maps:['abbey02']},
sulfur_lizard:{cn:'硫磺蜥',lv:37,hp:3400,atk:190,spd:3.2,rng:1.9,aggro:9,size:2.9,rate:2.0,el:'fire',race:'dragon',maps:['mag_dun02']},
lab_cub:{cn:'實驗體幼獸',lv:39,hp:3600,atk:200,spd:3.4,rng:1.9,aggro:8,size:2.8,rate:1.9,el:'neutral',race:'animal',maps:['lhz_dun03']},
swamp_vine:{cn:'沼澤藤妖',lv:41,hp:4800,atk:190,spd:2.0,rng:2.1,aggro:9,size:3.3,rate:2.4,el:'earth',race:'plant',maps:['gef_fild07']},
sand_hyena:{cn:'沙暴鬣狗',lv:42,hp:3800,atk:245,spd:4.8,rng:1.9,aggro:10,size:3.0,rate:1.6,el:'earth',race:'animal',maps:['moc_fild07']},
abyss_whelp:{cn:'深淵幼龍',lv:43,hp:4400,atk:235,spd:3.2,rng:2.0,aggro:10,size:3.2,rate:2.0,fly:0.3,el:'dark',race:'dragon',maps:['abbey02']},
ice_golemite:{cn:'冰晶幼魔像',lv:44,hp:5200,atk:210,spd:2.0,rng:2.1,aggro:9,size:3.4,rate:2.3,el:'water',race:'formless',maps:['lhz_dun03']}
};
function inject(db){if(!db||!db.table)return;Object.keys(M).forEach(function(k){if(db.table[k])return;var d=Object.assign({},M[k]);d.id=k;d.def=0;d.fly=d.fly||0;d.onHit=!!d.onHit;d.exp=Math.round(34+d.hp*0.05);d.jexp=7;d.rank='normal';d.drops={coin:1,apple:0.3,card:0.0024};d.art={kind:'sheet',ref:k,desc:d.cn+' AI生圖精靈表'};db.table[k]=d;});
 // keys()/count/all 是 app 閉包 IDS 快照，補上新怪供圖鑑/audit
 try{var ks=db.keys();Object.keys(M).forEach(function(k){if(ks.indexOf(k)<0)ks.push(k)});db.keys=function(){return ks.slice()};db.count=ks.length;db.all=function(){return ks.map(function(k){return db.table[k]})};}catch(e){}
}
var cur=window.__MOBDB__||null;
try{Object.defineProperty(window,'__MOBDB__',{configurable:true,enumerable:true,get:function(){return cur},set:function(v){cur=v;inject(v)}});}catch(e){}
if(cur)inject(cur);
setInterval(function(){if(window.__MOBDB__)inject(window.__MOBDB__);
 try{var R=window.__RO3__;if(R&&R.G&&R.G.monsters)R.G.monsters.forEach(function(m){var d=M[m.type];if(!d||(m.def&&m.def.cn===d.cn))return;var ratio=m.maxHp?m.hp/m.maxHp:1;var elite=m.def&&m.def.elite;m.def=Object.assign({},m.def,{id:m.type,cn:d.cn,lv:d.lv,hp:d.hp,atk:d.atk,speed:d.spd,range:d.rng,aggro:d.aggro,size:d.size,exp:Math.round(34+d.hp*0.05),el:d.el,race:d.race});m.maxHp=elite?Math.round(d.hp*2.4):d.hp;m.hp=Math.max(1,Math.round(m.maxHp*ratio));m.atk=elite?Math.round(d.atk*1.2):d.atk;m.speed=d.spd;m.range=d.rng;m.aggroR=d.aggro;m.size=elite?d.size*1.22:d.size;if(m.sprite)m.sprite.scale.set(m.size,m.size,1);});}catch(e){}
},500);
window.__ALINE__={mobs:M,version:'70.15'};
})();
