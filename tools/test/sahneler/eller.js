//# -a
g.begin(2,false); await g.waitFor(g=>P.canMove&&!g.noPick,30); await g.walk([[.9,-1.5]]); await use('Ampul al'); await out(); await light(); for(let i=0;i<3;i++){L(await g.up()); await light();} L(await g.up(),pos()); await g.run(1.5); await g.waitFor(g=>!g.story.talking,40); await light(); await g.walk([[-.5,.5],[-.45,.9]]); await use('Tabureye çık'); await g.waitFor(g=>g.view.handN===1,5); await g.run(.9);
//# b
g.lamps.press(20); L('r',g.hands.r);
//# c
g.in.autoUse=true; await g.run(.32); L('r',g.hands.r.toFixed(2));
//# d
await g.run(.45); L('r',g.hands.r.toFixed(2));
//# e
await g.run(.7); L('r',g.hands.r.toFixed(2),'hold',g.hold.toFixed(2));
//# f
await g.waitFor(g=>g.hands.empty,12); await g.run(.12); g.lamps.dead=false; g.lamps.press(20); await g.run(.05); L('r',g.hands.r.toFixed(2));
