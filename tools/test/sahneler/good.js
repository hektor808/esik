//# a
g.begin(5,false); await g.waitFor(g=>g.fx.fade<.1,15); g.story.stop(); g.story.go(()=>g.story.good()); await g.waitFor(g=>g.live.ink.parts[5].visible,15); await g.run(.35); for(let i=0;i<8;i++){g.step(1/30);g.draw();}
//# b
await g.waitFor(g=>g.live.ink.parts[6].visible,20); await g.run(.25); for(let i=0;i<8;i++){g.step(1/30);g.draw();}
//# c
await g.run(2.6);
//# d
L(await g.waitFor(g=>document.getElementById('card').textContent.includes('Cuma'),20)); await g.run(1.2);
//# e
L(await g.waitFor(g=>P.canMove&&g.fx.fade<.05,15)); await g.run(.6); L('mod',W.mode);
//# f
L(await g.walk([[-.9,3.2],[-.9,2.0]]),pos()); g.look(-.3,Y(5)+.5,.3); await g.run(.5);
//# g
L(await g.walk([[-.9,1.3],[0,1.1]]),pos()); g.look(0,Y(5)+1.0,-2); await g.run(1.2);
//# h
await use('Ayakkabılarını çıkar'); await g.run(.6);
//# i
L(await g.waitFor(g=>P.canMove,10)); await g.run(.4); L(pos());
//# j
L(await g.walk([[0,.3],[0,-.1]],{stop:g=>!g.player.canMove}),pos()); await g.run(1.1); L('beyaz',g.fx.white.toFixed(2));
//# k
L(await g.waitFor(g=>document.getElementById('card').textContent.includes('Çıktın'),20)); await g.run(1.5);
//# l
await g.waitFor(g=>document.getElementById('credits').classList.contains('on'),20); await g.run(1.2); L(document.getElementById('roll').innerText);
//# m
await g.waitFor(g=>g.state==='title',60); await g.run(2);
