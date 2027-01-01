//# -a dalgın oyuncu: hedefe kabaca yönelir, sapar, döner, olmadık yerde olmadık şeye basar. Hata, duvardan geçme, takılma ve kilitlenme aranır (tohum: __tohum)
const S0=+(globalThis.__tohum||7), dakika=+(globalThis.__dakika||9); let sd=S0; const R=()=>(sd=(sd*16807)%2147483647)/2147483647, K=g.in.keys, A=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)), lab=s=>typeof s.label==='function'?s.label():s.label, H=2.88;
const acik=()=>g.spots.filter(s=>!s.off&&(!s.cond||s.cond())&&Number.isFinite(s.x+s.y+s.z));
for(const ch of (globalThis.__bolum||[1,2,3,4,5])){ g.S.ch=ch; g.begin(ch,false); let n=0,t=0,kilit=0,enKilit=0,disari=0,ic=0,takili=0,yakalandi=0,bitti='',sonCh=ch,kul={},kat=new Set(),lx=0,lz=0,dur=0; const MAX=dakika*60*30;
 const dolu=()=>n>=MAX||bitti; const adim=async()=>{ g.step(1/30); n++; if(n%40===0) await new Promise(r=>setTimeout(r,0));
  if(g.story.ch!==sonCh){ L('  bölüm',sonCh,'→',g.story.ch,(n/30).toFixed(0)+' sn'); sonCh=g.story.ch; if(sonCh!==ch){ bitti='ilerledi'; } } if(g.state==='credits'||g.state==='title'){ bitti=g.state; }
  const serbest=P.canMove&&!P.tw; kilit=serbest?0:kilit+1; enKilit=Math.max(enKilit,kilit); kat.add(P.slot); if(!Number.isFinite(P.x+P.y+P.z+P.yaw+P.pitch)){ bitti='NaN'; }
  if(serbest&&!P.stand){ const c=W.colliders(P.x,P.y,P.z,[]); for(const [a,b,d,e] of c) if(P.x>a+.04&&P.x<d-.04&&P.z>b+.04&&P.z<e-.04) ic++; if(Math.abs(P.x)>2.6||P.z>5.35||P.z<-7.1) disari++; } };
 const git=async(x,z,sn=7)=>{ let k=0; for(let i=0;i<sn*30&&!dolu();i++){ if(Math.hypot(P.x-x,P.z-z)<.16) break; if(P.canLook&&!P.tw){ P.yaw+=A(P.yaw,Math.atan2(-(x-P.x),-(z-P.z)))*.3; P.pitch*=.95; } K.add('KeyW'); const a=P.x,b=P.z; await adim(); k=Math.hypot(P.x-a,P.z-b)<.002?k+1:0; if(k>25){ K.clear(); return false; } } K.clear(); return true; };
 const kullan=async(s,sn=.12)=>{ if(!P.canLook||P.tw) return; g.look(s.x,s.y,s.z); await adim(); await adim(); if(g.cur) kul[lab(g.cur)]=(kul[lab(g.cur)]||0)+1; g.in.keyUse=true; const m=Math.max(sn,(g.cur?.hold||0)*(R()<.75?1.1:.5)); for(let i=0;i<m*30&&!dolu();i++) await adim(); g.in.keyUse=false; await adim(); };
 const cik=async()=>{ const d=W.roomDoor; await git(.1,-1.6); await git(-.78,-1.05); if(d&&d.t<1){ const s=acik().find(s=>/Çık|Kapıyı aç/.test(lab(s))&&s.z<0&&s.z>-.6); if(s) await kullan(s); for(let i=0;i<50&&!dolu();i++) await adim(); } await git(-.88,-.3,3); await git(-.75,.75,3); await git(.1,.9,3); };
 const gir=async()=>{ await git(-.88,.62); if(W.roomDoor&&W.roomDoor.t<1){ const s=acik().find(s=>lab(s)==='Gir'); if(s) await kullan(s); for(let i=0;i<50&&!dolu();i++) await adim(); } await git(-.88,-.5,3); await git(-.5,-1.3,3); await git(.3,-2.2,3); };
 const yukari=async()=>{ for(const [x,z] of [[.9,1.3],[.9,4.4],[-.9,4.7],[-.9,1.35],[-.2,.95]]) if(!dolu()&&!(await git(x+(R()-.5)*.2,z))) break; }, asagi=async()=>{ for(const [x,z] of [[-.9,1.3],[-.9,4.5],[.9,4.7],[.9,1.35],[.2,.95]]) if(!dolu()&&!(await git(x+(R()-.5)*.2,z))) break; };
 const odada=()=>P.z<-.13&&W.K&&W.K.slot===P.slot&&W.inK;
 while(!dolu()){ if(!P.canMove||P.tw){ g.in.keyUse=R()<.5; for(let i=0;i<10&&!dolu();i++) await adim(); g.in.keyUse=false; continue; }
  lx=P.x; lz=P.z; const ly=P.y, n0=n, q=R(), yat=R()<.04, C=acik().filter(s=>yat||lab(s)!=='Yat');
  if(R()<.18&&!g.lamps.on){ const s=C.find(s=>lab(s)==='Işığı yak'); if(s) await kullan(s); }
  if(q<.52&&C.length){ // açık bir şeye git ve kullan
   const oyku=C.filter(s=>!s.any&&!/Işığı|Zil|Radyo|Oku|Bak$/.test(lab(s))&&s.r!==undefined), s=(oyku.length&&R()<.8?oyku:C)[Math.floor(R()*(oyku.length&&R()<.8?oyku:C).length)]||C[0]; const hedefKat=Math.floor((s.y-.02)/H), oda=s.z<-.3&&W.K&&W.K.slot===hedefKat;
   for(let i=0;i<8&&!dolu()&&P.canMove&&P.slot!==hedefKat;i++){ if(odada()) await cik(); const a=P.y; if(P.slot<hedefKat) await yukari(); else await asagi(); if(Math.abs(P.y-a)<.3&&R()<.5) break; if(R()<.12) break; }
   if(oda&&!odada()) await gir(); else if(!oda&&odada()) await cik(); const dx=P.x-s.x,dz=P.z-s.z,d=Math.hypot(dx,dz)||1,r=Math.min(s.r||1.6,1.6)*.62; if(d>r) await git(s.x+dx/d*r,s.z+dz/d*r,4); if(!dolu()&&P.canMove) await kullan(s,R()<.1?2:.12); }
  else if(q<.66){ if(odada()) await cik(); R()<.6?await yukari():await asagi(); }
  else if(q<.72){ odada()?await cik():P.slot===W.K?.slot&&await gir(); }
  else if(q<.90){ const m=15+R()*90; let ry=(R()-.5)*.1; K.add(['KeyW','KeyW','KeyS','KeyA','KeyD'][Math.floor(R()*5)]); if(R()<.3) K.add('ShiftLeft'); for(let i=0;i<m&&!dolu();i++){ if(P.canLook&&!P.tw){ P.yaw+=ry; P.pitch=Math.max(-1.2,Math.min(1.2,P.pitch+(R()-.5)*.1)); } if(i%23===0) g.in.keyUse=R()<.25; await adim(); } K.clear(); g.in.keyUse=false; }
  else { const m=20+R()*150; for(let i=0;i<m&&!dolu();i++) await adim(); }
  if(g.ui.el('card').textContent.includes('Çıkmadın')&&!dur){ yakalandi++; dur=1; } else if(!g.ui.el('card').textContent.includes('Çıkmadın')) dur=0;
  if(n===n0) await adim(); if(Math.hypot(P.x-lx,P.z-lz)+Math.abs(P.y-ly)<.02&&P.canMove) { takili++; if(takili>60){ bitti='takılı '+pos(); } } else takili=0; }
 K.clear(); g.in.keyUse=false; L('ch'+ch,bitti||'süre doldu',(n/30).toFixed(0)+' sn','kat',Math.min(...kat)+'..'+Math.max(...kat),'yakalandı',yakalandi,'duvarda',ic,'dışarıda',disari,'en uzun kilit',(enKilit/30).toFixed(0)+' sn','konum',pos(),'hedef',g.ui.goalText||'-',JSON.stringify(kul)); }
