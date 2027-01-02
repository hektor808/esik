//# -hazir bütün yakından bakışlar: her birinin kadrajı ve sözü (bölüm: __ch, yoksa 1)
globalThis.__git=async(i)=>{ const {BAK}=await import('./src/story/bak.js'),o=BAK[i],g=__esik,P=g.player,Y=k=>k*2.88; if(g.story.reading){ g.in.keys.add('KeyS'); await g.run(1.2); g.in.keys.clear(); } const d=o.stay?1.3:.75, n=o.n[1]>.5?[Math.sin(o.yaw||0),0,Math.cos(o.yaw||0)]:o.n; g.world.slot=99; if(o.in){ const f=g.world.flatDoor; f.a=f.t=1.5; f.node.rotation.y=-f.hinge*1.5; f.node.updateMatrixWorld(true); g.b.flat.bulb=1; } P.set(o.p[0]+n[0]*d,Y(o.s),o.p[2]+n[2]*d,0,0); g.ui.clearSubs(); await g.run(.3); const s=g.spots.find(s=>Math.abs(s.x-o.p[0])<1e-6&&Math.abs(s.z-o.p[2])<1e-6&&Math.abs(s.y-Y(o.s)-o.p[1])<1e-6); g.look(s.x,s.y,s.z); await g.run(.15); const ok=g.cur===s; s.act(); await g.run(1.5); for(let k=0;k<5;k++){g.step(1/30);g.draw();} return [i,o.label,ok?'seçili':'SEÇİLMEDİ',o.t(g.story.ch).join(' / ')].join(' | '); };
{ const c=globalThis.__ch||1; g.S.ch=c; g.begin(c,false); await g.waitFor(g=>P.canMove&&!g.noPick,60); g.story.radioLight(0); g.ui.goal('',0); g.ui.clearSubs(); g.lamps.press(9999); await g.run(.5); }
//# 00mevlit
L(await __git(0));
//# 01yonetmelik
L(await __git(1));
//# 02liste
L(await __git(2));
//# 03posta
L(await __git(3));
//# 04yonetmelik1
L(await __git(4));
//# 05kiralik
L(await __git(5));
//# 06levha
L(await __git(6));
//# 07takvim
L(await __git(7));
//# 08gazete
L(await __git(8));
//# 09palto
L(await __git(9));
//# 10anahtar
L(await __git(10));
//# 11fis
L(await __git(11));
//# 12ayna
L(await __git(12));
//# 13saat
L(await __git(13));
//# 14kirik
L(await __git(14));
