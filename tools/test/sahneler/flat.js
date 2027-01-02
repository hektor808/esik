//# -a
g.begin(5,false); await g.waitFor(g=>g.fx.fade<.1&&g.spots.some(s=>s.label==='Yat'),15); await g.walk([[1.0,-1.5]]); await use('Son ampulü al'); await g.walk([[-.7,-.9]]); await use('Ayakkabıları al'); await g.run(1); await g.walk([[-.85,-.3],[-.75,.7],[0,.95]]); await g.run(1.5); P.set(-.8,Y(4)+1.6,4.1,0,0); await g.run(.5); L(await g.walk([[-.8,1.9]]),pos()); g.look(0,Y(5)+1.2,0);
//# b
await g.run(1.4); L(W.flatDoor.a.toFixed(2));
//# c
await g.waitFor(g=>g.world.flatDoor.a>1.45,6); L(await g.walk([[-.3,1.2],[0,.4]]),pos()); g.look(0,Y(5)+1.1,-5); await g.run(.4);
//# d
L(await g.walk([[0,-1.2],[0,-2.6]]),pos()); g.look(.2,Y(5)+.8,-5.5); await g.run(.5); L('hedef',g.ui.goalText);
//# e
L(await g.walk([[0,-3.5]]),pos()); g.look(1.22,Y(5)+.7,-5.45); await g.run(.4);
//# f
await use('Sandalyeyi kaldır'); await g.run(2.2); g.look(0,Y(5)+1.2,-4.6); await g.run(.2);
//# g
await use('Sandalyeye çık'); await g.waitFor(g=>g.player.canLook===false,6); g.in.autoUse=true; await g.run(1.2); L('hold',g.hold.toFixed(2));
//# h
await g.run(5); L('hold',g.hold.toFixed(2),'pow',g.bulbPow.toFixed(3));
//# i
await g.waitFor(g=>g.story.seated&&g.b.flat.bulb>.9,30); g.in.autoUse=false; await g.waitFor(g=>P.canMove,10); await g.run(.3); L('poz',pos());
//# j
g.look(1.22,Y(5)+.75,-5.45); await g.run(1.9);
//# k
await use('Ayakkabılarını ver'); await g.waitFor(g=>subs().includes('Hakkını'),12); await g.run(.6);
//# l
await g.waitFor(g=>subs().includes('Helal'),20); await g.run(.5);
//# m
await g.waitFor(g=>g.sheetU>.96,20); await g.run(.5);
//# n
await g.run(9);
//# o
await g.waitFor(g=>g.fx.fadeT===1,20); L('güneş',g.b.flat.sun.toFixed(2));
//# p
await g.waitFor(g=>g.live.ink.parts[6].visible,40); await g.run(1.2);
