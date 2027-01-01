//# -a cuma: mevlit günü, dokuz numaranın önü
g.S.ch=5; g.begin(5,false); await g.waitFor(g=>g.fx.fade<.1,15); g.story.stop(); g.story.go(()=>g.story.friday()); await g.waitFor(g=>P.canMove&&!g.noPick&&g.fx.fade<.05,30); await g.run(.6);
//# b
g.look(-.5,Y(5)+.4,2.2); for(let i=0;i<8;i++){g.step(1/30);g.draw();}
//# c
await g.walk([[-.9,3.1]]); g.look(.1,Y(5)+.7,0); for(let i=0;i<8;i++){g.step(1/30);g.draw();}
//# d
await g.walk([[-.9,1.6],[-.5,1.25]]); g.look(.25,Y(5)+.55,-.3); for(let i=0;i<8;i++){g.step(1/30);g.draw();}
//# e
g.look(.1,Y(5)+.1,.45); for(let i=0;i<8;i++){g.step(1/30);g.draw();}
//# f
await use('Ayakkabılarını çıkar'); await g.run(1.9); for(let i=0;i<4;i++){g.step(1/30);g.draw();}
//# g
await g.waitFor(g=>P.canMove,8); await g.run(.3); P.yaw=0;P.pitch=-.05; for(let i=0;i<6;i++){g.step(1/30);g.draw();}
//# h
await g.walk([[0,.35]]); P.yaw=0;P.pitch=0; for(let i=0;i<6;i++){g.step(1/30);g.draw();}
//# i
g.in.keys.add('KeyW'); await g.run(.5); g.in.keys.clear(); await g.run(1.5); for(let i=0;i<3;i++){g.step(1/30);g.draw();}
//# j
await g.waitFor(g=>document.getElementById('card').textContent.includes('Çıktın'),30); await g.run(1); await new Promise(r=>setTimeout(r,1500));
//# k
await g.waitFor(g=>g.state==='credits'||g.ui.el('credits')?.classList.contains('on'),30); await g.run(3); await new Promise(r=>setTimeout(r,1500)); L(g.state);
//# l
L(await g.waitFor(g=>g.state==='title',90)); await g.run(1); await new Promise(r=>setTimeout(r,2500));
