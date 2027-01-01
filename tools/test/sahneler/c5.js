//# a
g.begin(5,false); await g.waitFor(g=>g.fx.fade<.1&&g.spots.some(s=>s.label==='Yat'),15); await g.run(.5); g.look(-.88,Y(-1)+.1,.3);
//# -b
await g.walk([[1.0,-1.5]]); await use('Son ampulü al'); await g.walk([[-.7,-.9]]); await use('Ayakkabıları al'); await g.run(1.5); L('hedef',g.ui.goalText,g.story.ch,g.S.ch);
//# c
await g.walk([[-.85,-.3],[-.75,.7],[0,.95]]); await g.run(2.2); L('ampul',g.bulbT,g.bulbPow.toFixed(2)); g.look(.5,Y(-1)+1.5,3);
//# d
L(await g.up(),pos()); await g.run(.6); L('ampul',g.bulbT.toFixed(2),'iz',g.live.prints.length); g.look(0.1,Y(0)+1.2,-3);
//# e
g.look(-.9,P.y-.6,3.2); await g.run(1.2);
//# f
L(await g.up(),pos()); await g.run(1.2); g.look(.9,P.y+1.2,0); await g.run(.4); L('alt',subs());
//# g
await g.run(2.5); L(await g.up(),pos()); await g.run(1.2); g.look(1.2,P.y+1.0,.2);
//# h
L(await g.up(),pos()); await g.run(4); L(await g.walk([[.8,1.4],[.85,3.0]]),pos()); g.look(-.6,P.y+2.2,1.5); await g.run(.3);
