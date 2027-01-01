//# -a
g.begin(5,false); await g.waitFor(g=>g.fx.fade<.1&&g.spots.some(s=>s.label==='Yat'),15); await g.walk([[-.6,-2.0],[-.7,-2.6]]); await g.run(.2); L(g.spots.map(s=>typeof s.label==='function'?s.label():s.label));
//# b
g.look(-1.5,Y(-1)+.45,-2.9); await g.run(.3);
//# c
await use('Yat'); await g.run(3.2);
//# d
await g.waitFor(g=>g.live.rubber.g.visible&&g.fx.fade<.05,40); await g.run(1);
//# e
await g.run(5.5);
//# f
await g.waitFor(g=>document.getElementById('card').textContent.includes('Çıkmadın'),30); await g.run(1);
//# g
await g.waitFor(g=>document.getElementById('credits').classList.contains('on'),20); await g.run(1.5); L(document.getElementById('roll').textContent);
