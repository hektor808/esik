//# a
g.begin(5,false); await g.waitFor(g=>g.fx.fade<.1,15); g.story.stop(); g.story.go(()=>g.story.good()); await g.waitFor(g=>g.live.tick.g.visible,15); await g.run(1.2);
//# b
await g.run(3.0);
//# c
await g.waitFor(g=>document.getElementById('card').textContent.includes('Çıktın'),20); await g.run(1.5);
//# d
await g.waitFor(g=>document.getElementById('credits').classList.contains('on'),20); await g.run(1.2); L(document.getElementById('roll').innerText);
//# e
await g.waitFor(g=>g.state==='title',60); await g.run(2);
