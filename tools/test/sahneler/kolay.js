//# yakalanma kapalıyken karşılaşma: yolunda durana da üstüne yürüyene de çarpmaz, içinden geçmez; bekler, iter, geçer
const H=g.her,eski=g.S.easy; g.S.easy=true;
for(const [ad,x,z,kat,yürü] of [['sahanlıkta ortada duran',.35,1.0,3,0],['kolda ortada duran',.55,3.0,2,0],['ara sahanlıkta duran',.1,4.5,2,0],['üstüne yürüyen',.62,2.2,2,1],['duvara çekilen',1.2,3.0,2,0]]){
  g.begin(3,false); await g.waitFor(g=>g.fx.fade<.1,15); g.story.start(3,false,'stairs'); await g.waitFor(g=>g.fx.fade<.05,15); await g.run(.5);
  let yak=0; const C=H.onCatch; P.set(.9,Y(2),1.3,Math.PI,0); P.set(.9,Y(2)+.9,3.1,Math.PI,0); await g.waitFor(g=>H.on,5); H.onCatch=()=>{yak++;}; const gf=(await import('/src/engine/world.js')).groundY; P.y=Y(kat)+(z>4.3?1.44:z>1.6?.8:0); P.set(x,P.y,z,0,0); await g.run(.1); P.yaw=0;
  let mn=9,blk=0,bekle=0,lin=0,geç=0,t=0,itildi=0; const x0=P.x,z0=P.z; for(let i=0;i<60*55&&H.on;i++){ if(yürü){ const q=H.pos,d=Math.hypot(P.x-q.x,P.z-q.z); if(Math.abs(P.y-q.y)<1.2&&d<2){ P.yaw=Math.atan2(-(q.x-P.x),-(q.z-P.z)); g.in.keys.add('KeyW'); } } g.step(1/60); t+=1/60; if(i%30===0) await 0; const q=H.pos; if(Math.abs(P.y-q.y)<1) mn=Math.min(mn,Math.hypot(P.x-q.x,P.z-q.z)); if(H.block>0){blk=Math.max(blk,H.block); bekle+=1/60;} if(H.linger>0) lin=1; if(H.passed) geç=1; if(H.pos.y<P.y-1.2) break; }
  g.in.keys.clear(); L(ad.padEnd(26),'yakalanma',yak,'en yakın',mn.toFixed(2),'bekledi',bekle.toFixed(1)+' sn','kayma',Math.hypot(P.x-x0,P.z-z0).toFixed(2),'yanında durdu',lin,'geçti',geç,t.toFixed(0)+' sn'); if(yak||mn<.44) throw new Error('kolay: '+ad); }
g.S.easy=eski;
