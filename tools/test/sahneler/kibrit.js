//# a raf
g.begin(3,false); await g.waitFor(g=>P.canMove&&!g.noPick,40); await g.walk([[.95,-1.35]]); g.ui.clearSubs(); g.ui.goal('',0); { const s=g.spots.find(s=>s.label==='Kibriti al'); g.look(s.x,s.y,s.z); } await g.run(.6);
//# b sikistir
await use('Kibriti al'); await out(); await light(); await g.run(.6); L('var',g.inv.match,g.spots.filter(s=>!s.off&&(!s.cond||s.cond())).map(s=>typeof s.label==='function'?s.label():s.label)); await use('Kibriti sıkıştır'); await g.run(.9); { const J=g.story.jam; L('jam',JSON.stringify(J),g.lamps.left); P.set(.12,Y(-1),.55,0,0); g.look(J.x,J.y,J.z); } await g.run(.5);
//# c dokunus
{ const s=g.spots.find(s=>s.label==='Kibriti sıkıştır'); L('koşul',s.cond()); } for(let i=0;i<2;i++) L(await g.up(),pos(),'ışık',g.lamps.on,'jam',!!g.story.jam); await g.run(1.9);
//# -d ikinci
await light(); await g.run(.2); { const s=g.spots.find(s=>s.label==='Kibriti sıkıştır'); g.look(s.x,s.y,s.z); await g.run(.1); g.in.keyUse=true; await g.run(.07); g.in.keyUse=false; await g.run(.1); L('dokunuş',g.lamps.on,g.lamps.left.toFixed(1),!!g.story.jam); } await use('Kibriti sıkıştır'); L('ikinci',!!g.story.jam); await g.run(2.6); L('sonra',g.lamps.on,!!g.story.jam);
