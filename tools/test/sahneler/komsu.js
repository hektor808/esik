//# -hazir komşular duyar, açmaz: dört küçük olay (22.45 çıkış ve dönüş, 00.20 çıkış, kapı deliğinden sonra)
g.safe=true; globalThis.__D=[]; if(!g.__kp){ g.__kp=1; const p0=g.audio.play.bind(g.audio); g.audio.play=(id,o)=>{ if(/^(kilit|tv_off|steps_in|kbell|switch)$/.test(id)) __D.push(id+'@'+(P.y/2.88).toFixed(1)); return p0(id,o); }; }
//# a22 dört numara, kapı altında iki ayak
g.begin(2,false); await g.waitFor(g=>P.canMove&&!g.noPick,40); g.inv.bulb=1; g.story.doorTry=null; P.set(-.9,Y(1)+1.44,4.6,0,0); await g.run(.3); P.set(.75,Y(2)-.5,2.6,0,0); g.lamps.press(20); await g.run(.6); P.set(.45,Y(2),1.35,0,0); g.look(.8,Y(2)+.25,-.1); await g.run(.3);
//# b22 kilitlerken
await g.run(1.2); L(__D.join(' '));
//# c22 ayaklar çekildi
await g.run(1.6); L('şerit',g.live.strips.length);
//# d22 dönüş: televizyonun ışığı
P.set(.9,Y(2)+.8,4.4,0,0); await g.run(.4); P.set(-.9,Y(1)+.6,2.9,0,0); g.look(-.88,Y(1)+.1,0); g.lamps.off(true); await g.run(1.2);
//# e22 televizyon kapandı
P.set(-.45,Y(1),1.7,0,0); g.look(-.88,Y(1)+.1,0); await g.run(1.6); L(__D.join(' '));
//# f00 zil aşağıda bir daha
__D.length=0; g.begin(3,false); await g.waitFor(g=>P.canMove&&!g.noPick,60); __D.length=0; P.set(-.9,Y(0)+1.2,4.4,0,0); await g.run(.5); L('zil',__D.join(' ')); P.set(0,Y(1),1,Math.PI,0); await g.run(2); L('bir kez',__D.filter(q=>q.startsWith('kbell')).length);
//# g00 delikten sonra üçüncü kat: karanlıkta ışık yanar
g.lamps.off(true); g.her.off(); g.story.go(()=>g.story.heard()); P.set(-.9,Y(3)+1.44,4.7,0,0); P.set(-.95,Y(3)+1.3,4.2,0,0); g.look(.88,Y(3),0); await g.run(2.2);
//# h00 yaklaşınca söner
P.set(-.3,Y(3),1.9,0,0); g.look(.88,Y(3)+.1,0); await g.run(.7); L(__D.join(' '),'ışık',g.live.strips.map(s=>s.I.toFixed(2)).join());
//# i00 söndü
await g.run(.9); L(__D.slice(-1)[0],'ışık',g.live.strips.map(s=>s.I.toFixed(2)).join());
