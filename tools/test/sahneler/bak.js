//# a mevlit
g.begin(1,false); await g.waitFor(g=>P.canMove&&!g.noPick,30); g.ui.clearSubs(); g.ui.goal('',0); g.lamps.press(999); P.set(-.75,Y(0),-1.35,Math.PI/2,0); g.world.slot=99; await g.run(.3); await use('Oku'); await g.run(1.5);
//# b geri
g.in.mx=1; g.in.keys.add('KeyS'); await g.run(1.2); g.in.keys.clear(); L('geri',P.canMove,pos(),g.fov.toFixed(0)); P.set(-.75,Y(0),-3.45,Math.PI/2,0); await g.run(.2); await use('Bak'); await g.run(1.6);
//# c kiralik
g.in.keys.add('KeyS'); await g.run(1.0); g.in.keys.clear(); P.set(-.87,Y(3),.9,0,0); await g.run(.3); g.ui.clearSubs(); await use('Oku'); await g.run(1.6);
//# d takvim
g.in.keys.add('KeyS'); await g.run(1.0); g.in.keys.clear(); P.set(.18,Y(-1),-1.1,Math.PI,0); await g.run(.3); g.ui.clearSubs(); { const s=g.spots.find(s=>s.label==='Oku'&&s.cond()&&Math.abs(s.x-.18)<.01); g.look(s.x,s.y,s.z); await g.run(.1); s.act(); } await g.run(1.6);
//# e gazete
g.in.keys.add('KeyS'); await g.run(1.0); g.in.keys.clear(); P.set(1.0,Y(-1),-1.75,Math.PI,0); await g.run(.3); g.ui.clearSubs(); { const s=g.spots.find(s=>s.label==='Oku'&&s.cond()&&Math.abs(s.x-1.6)<.01); g.look(s.x,s.y,s.z); await g.run(.1); L('seçili',g.cur===s); s.act(); } await g.run(1.6);
//# f dokuz
g.in.keys.add('KeyS'); await g.run(1.0); g.in.keys.clear(); P.set(.3,Y(5),-.8,0,0); g.world.slot=99; g.b.flat.bulb=1; await g.run(.3); g.ui.clearSubs(); L(g.spots.filter(s=>!s.off&&(!s.cond||s.cond())).map(s=>typeof s.label==='function'?s.label():s.label)); { const s=g.spots.find(s=>s.label==='Oku'&&s.cond()&&Math.abs(s.x-.83)<.01); g.look(s.x,s.y,s.z); await g.run(.1); L('seçili',g.cur===s); s.act(); } await g.run(1.6);
