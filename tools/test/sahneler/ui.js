//# a
g.S.ch=1; if(g.state==='pause')g.unpause(); g.title();
await g.run(1.5);
//# b
g.ui.on('opts',true); await new Promise(r=>setTimeout(r,500));
//# c
g.ui.on('opts',false); g.begin(2,false); await g.waitFor(g=>P.canMove&&!g.noPick,30); await g.walk([[.9,-1.5]]); { const s=g.spots.find(s=>s.label==='Ampul al'); g.look(s.x,s.y,s.z); } await g.run(.3); g.ui.say('Ampulsüz çıkılmaz.',{think:true}); await g.run(.5); await new Promise(r=>setTimeout(r,900));
//# d
g.ui.clearSubs(); g.pause(); await new Promise(r=>setTimeout(r,600));
//# e
g.unpause(); g.story.stop(); P.set(-.3,Y(2),1.0,-.3,0); g.ui.clearSubs(); g.lamps.press(99); await g.run(1); g.look(.88,Y(2)+1.1,0); g.ui.goal('Çöpü giriş katındaki bidona at.',9); g.ui.say('Bizim oğlan merdivende bir teyze görmüş. Selam vermiş, almamış.',{who:'Feride Hanım',dur:20}); await g.run(.6); await new Promise(r=>setTimeout(r,1000));
//# f
g.ui.clearSubs(); g.fx.fade=g.fx.fadeT=1; g.ui.goal('',0); g.ui.card('Saadet Apartmanı’nda dokuz daire, bir kapıcı var.'); await g.run(.2); await new Promise(r=>setTimeout(r,1300));
