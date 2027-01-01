//# -a
g.begin(2,false); await g.waitFor(g=>P.canMove&&!g.noPick,30); await g.walk([[.9,-1.5]]); await use('Ampul al'); await out(); await light(); for(let i=0;i<3;i++){L(await g.up()); await light();} L(await g.up(),pos()); await g.run(1.5); await g.waitFor(g=>!g.story.talking,40); await light(); await g.walk([[-.5,.5],[-.45,.9]]); await use('Tabureye çık'); await g.waitFor(g=>g.view.handN===1,5); await g.run(.9);
//# b
g.in.autoUse=true; await g.run(.9); L('reach',(g.reach||0).toFixed(2),'hold',g.hold.toFixed(2));
//# c
await g.run(1.6); L('hold',g.hold.toFixed(2),'her',g.her.on,'ışık',g.lamps.on);
//# d
await g.run(3); L('hold',g.hold.toFixed(2),'her',g.her.on,JSON.stringify(g.her.pos),(g.her.d||0).toFixed(1));
//# e
await g.waitFor(g=>P.canMove,12); g.in.autoUse=false; L('kim',JSON.stringify(g.her.pos)); g.look(-.6,Y(3)+1,2.5); await g.run(.2);
//# f
await light(); await g.run(1.0); g.look(g.her.pos.x,g.her.pos.y+.06,g.her.pos.z); await g.run(.4);
//# g
await g.walk([[-.55,1.35]]); g.look(g.her.pos.x,g.her.pos.y+.06,g.her.pos.z); await g.run(.3); L('kim',JSON.stringify(g.her.pos),(g.her.d||0).toFixed(1)); await use('Bak');
//# h
await g.waitFor(g=>!g.lamps.on,20); await g.run(2.2); g.look(g.her.pos.x,g.her.pos.y+.06,g.her.pos.z); L('kim',JSON.stringify(g.her.pos),g.her.on);
//# i
await g.waitFor(g=>!g.her.on,25); await light(); for(let i=0;i<4;i++){L(await g.down()); await light();} L(pos()); await g.walk([[-.88,.62]]); await use('Gir'); await g.waitFor(g=>g.world.roomDoor.a>1.5,4); await g.walk([[-.88,-.5],[-.5,-1.3],[.3,-2.4]]); await g.waitFor(g=>g.world.roomDoor.a<.01,5); await g.run(.2); await use('Deftere yaz'); await g.waitFor(g=>g.story.ch===3&&g.fx.fade<.1,30); await g.run(1.0);
//# j
await g.waitFor(g=>subs().includes('kırk gün'),30); g.look(1.9,Y(-1)+1.66,-2.38); await g.run(.1);
