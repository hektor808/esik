//# a birinci kat, 21.10
g.begin(1,false); await g.waitFor(g=>P.canMove&&!g.noPick,30); P.set(0.1,Y(1),1.25,0,0); g.world.slot=99; await g.run(3); g.ui.clearSubs(); g.ui.goal('',0); g.look(0,Y(1)+.9,0); await g.run(.5); for(let i=0;i<6;i++){g.step(1/30);g.draw();} L('şerit',g.live.strips.map(s=>s.I.toFixed(2)).join(' '));
//# b gece yarisi zil
g.begin(3,false); await g.waitFor(g=>g.fx.fade<.1,15); g.story.start(3,false,'stairs'); await g.waitFor(g=>g.fx.fade<.05,15); g.safe=true; g.ui.goal('',0); P.set(.3,Y(2),.9,0,0); await g.run(.3); { const s=g.spots.filter(s=>s.label==='Zili çal'&&s.cond())[1]; g.look(s.x,s.y,s.z); await g.run(.1); s.act(); } await g.run(7.2); g.look(.88,Y(2)+.5,0); await g.run(.4); L(subs(),g.live.strips.map(s=>s.I.toFixed(2)+'/'+s.u.uS.value.toArray().map(v=>v.toFixed(2))).join(' '));
//# c
await g.run(4.5); L(g.live.strips.length,subs());
