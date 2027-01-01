//# -a
g.begin(3,false); await g.waitFor(g=>g.fx.fade<.1,15); g.story.start(3,false,'stairs'); await g.waitFor(g=>g.fx.fade<.05,15);
//# b
await g.walk([[.9,1.3],[.9,3.2]]); L(await g.waitFor(g=>g.live.rubber.g.visible,60)); await g.run(.5); L('d',g.her.d,'exp',g.exp.toFixed(2),'pitch',P.pitch.toFixed(2)); 
//# c
await g.run(.9);
//# d
L(await g.waitFor(g=>document.getElementById('card').textContent.includes('Çıkmadın'),20)); await g.run(1);
//# e
L(await g.waitFor(g=>g.fx.fade<.1&&g.state==='play'&&g.ui.goalText.includes('duvara'),30)); await g.run(.5); L('yeniden',g.ui.goalText,'her',g.her.on,'lastik',g.live.rubber.g.visible);
//# f
// sahanlıkta yakalanma
await g.walk([[.9,1.3],[.9,4.45]]); L(await g.waitFor(g=>g.live.rubber.g.visible,60)); await g.run(.7);
