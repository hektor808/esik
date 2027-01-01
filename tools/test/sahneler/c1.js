//# a
g.begin(1,false); await g.waitFor(g=>P.canMove&&!g.noPick,30); await out(); await light(); L(await g.up()); L(await g.up()); await light(); L(await g.up(),pos()); await g.run(2.4); g.look(1.15,Y(2)+.9,0.1);
//# b
await g.walk([[0.35,0.95]]); await g.run(3); g.look(1.2,Y(2)+.25,.27); await g.run(.5);
//# c
await use('Çöpü al'); await g.run(1.2); g.look(-.2,Y(2)+1.1,2.5); await light(); await g.run(.4);
//# d
L(await g.down()); await light(); L(await g.down(),pos()); await light(); await g.walk([[0.2,0.2],[0.4,-2.6]]); g.look(1.16,.6,-3.72); await g.run(.4);
//# e
await use('Çöpü at'); await g.run(.55);
//# f
await g.run(1.2); g.look(-.6,1.9,.3);
//# g
await g.waitFor(g=>g.ui.goalText==='Odana dön.',15); L('karanlık',g.lamps.on); g.look(-.3,2.2,2.6); await g.run(.6);
//# h
await g.walk([[0.2,-1.0],[-.3,0.9]]); await light(); L(await g.down(),pos()); g.look(-.88,Y(-1)+1.1,0); await g.run(.3);
//# i
await g.walk([[-.88,.62]]); await use('Gir'); await g.waitFor(g=>g.world.roomDoor.a>1.5,4); g.look(-.2,Y(-1)+1.0,-2.5); await g.run(.3);
//# j
await g.walk([[-.88,-.5],[-.5,-1.3],[.3,-2.2]]); g.look(-.88,Y(-1)+1.1,-.1); L('kapı',W.roomDoor.a.toFixed(2)); await use('Kapat'); await g.waitFor(g=>g.world.roomDoor.a<.01,4); g.look(1.2,Y(-1)+.6,-3.2); await g.run(.5);
//# k
await use('Sobanın başına otur'); await g.run(3.2);
//# l
await g.waitFor(g=>g.story.ch===2&&g.fx.fade<.1,20); await g.run(1.0);
