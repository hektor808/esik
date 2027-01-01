//# a
g.begin(4,false); await g.waitFor(g=>subs().includes('Yirmi dört'),40); await g.run(1.0);
//# b
await g.waitFor(g=>!g.roomOn,40); await g.run(2.2);
//# c
await g.waitFor(g=>P.canMove,10); await g.walk([[-.5,-1.3]]); g.look(-.88,Y(-1)+.9,0); await g.waitFor(g=>g.lamps.on,60); await g.run(1.0); L('şerit',g.live.strips.map(s=>s.I.toFixed(2)).join(' '));
//# d
await g.waitFor(g=>g.live.strips.some(s=>s.u.uS.value.w>.9),15); g.look(-.88,Y(-1)+.1,-.1); await g.run(.5);
//# e
await g.waitFor(g=>g.live.nines.g.visible,20); await g.walk([[.4,-2.2]]); g.look(1.9,Y(-1)+1.66,-2.38); await g.run(1.9);
//# f
await g.waitFor(g=>g.ui.goalText==='Kapıyı aç.',20); await g.walk([[-.6,-1.1]]); await use('Aç'); await g.waitFor(g=>g.world.roomDoor.a>1.5,4); g.look(-.88,Y(-1)+.1,.3); await g.run(.6);
//# g
await g.waitFor(g=>g.spots.some(s=>s.label==='Yat'),15); await g.walk([[1.0,-1.5]]); await use('Son ampulü al'); await g.walk([[-.7,-.9]]); await use('Ayakkabıları al'); await g.run(1.5); L('hedef',g.ui.goalText,g.story.ch,g.S.ch); g.look(-.6,Y(-1)+1.3,-2);
