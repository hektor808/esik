//# -a
g.begin(3,false); await g.waitFor(g=>P.canMove&&!g.noPick,40); await out(); await light(); for(let i=0;i<3;i++){L(await g.up(),pos()); await light();} await g.walk([[.8,1.3],[.8,3.4]]); await g.run(.2); L('o',g.her.on,(g.her.d||0).toFixed(1),pos(),'ışık',g.lamps.left.toFixed(1));
//# b
g.lamps.off(); await g.waitFor(g=>g.her.on&&g.her.d<4.6,40); L('d',g.her.d.toFixed(2),JSON.stringify(g.her.pos),'gölge',g.her.alpha.toFixed(2)); g.look(g.her.pos.x,g.her.pos.y+.5,g.her.pos.z);
//# c
await light(); g.lamps.press(20); await g.run(.5); g.look(g.her.pos.x,g.her.pos.y+.4,g.her.pos.z); L('ışıkta',g.her.held,g.lamps.on);
//# d
g.lamps.off(); await g.walk([[1.33,3.4]]); await g.waitFor(g=>g.her.d<1.6,30); L('d',g.her.d.toFixed(2),pos(),JSON.stringify(g.her.pos)); g.look(g.her.pos.x,g.her.pos.y+.1,g.her.pos.z); await g.run(.1);
//# e
await g.waitFor(g=>g.her.d<.95,10); g.look(g.her.pos.x,g.her.pos.y+.1,g.her.pos.z); await g.run(.05); L('d',g.her.d.toFixed(2),'linger',g.her.linger.toFixed(2));
//# f
await g.waitFor(g=>g.her.d>2.2||g.story.stopd,30); L('geçti',g.her.on,(g.her.d||0).toFixed(2),pos(),JSON.stringify(g.her.pos)); g.look(g.her.pos.x,g.her.pos.y+.1,g.her.pos.z); await g.run(.05);
//# g
g.lamps.press(20); await g.run(.5);
//# h
g.lamps.off(); await g.waitFor(g=>!g.her.on||g.her.d>6,30); L(await g.walk([[.8,4.3],[0,4.75],[-.8,4.3],[-.8,1.4]]),pos()); await light(); for(let i=0;i<2;i++){L(await g.up(),pos()); await light();} g.look(0,Y(5)+.2,.1); await g.run(.5);
//# i
L(g.spots.filter(s=>!s.off&&(!s.cond||s.cond())).map(s=>typeof s.label==='function'?s.label():s.label)); g.look(0,Y(5)+1.3,0); await g.run(.5);
