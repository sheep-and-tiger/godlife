{
// 휴대폰 화면과 시트 서버가 함께 쓰는 셈. S는 {why,big,rest,prize,people,chores,clean,later,days}
let S = null;
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) };
const add = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d) };
const wd = d => at(d).getDay();
const kind = d => wd(d) === S.rest ? 'rest' : wd(d) === S.big ? 'big' : 'week';
const make = d => {
  const k = kind(d), w = wd(d), it = (h, t) => ({ id: h.id, name: h.name, small: h.small || '', t });
  if (k === 'rest') return { k, own: [[], []], both: [] };
  return {
    k,
    own: [0, 1].map(p => S.people[p].habits.map(h => it(h, '매일')).concat(k === 'week' ? S.chores.filter(c => c.days[w] === p).map(c => it(c, '집안일')) : [])),
    both: k === 'big' ? S.clean.map(c => it(c, '같이')) : S.chores.filter(c => c.days[w] === 2).map(c => it(c, '같이'))
  };
};
const blank = () => ({ done: [[], [], []], cheer: [false, false], skip: [false, false] });
const day = d => S.days[d] || blank();
const edit = d => { if (!S.days[d]) S.days[d] = blank(); return S.days[d] };
const plan = d => d < now() && S.days[d] && S.days[d].plan || make(d);
const open = () => S.later.filter(c => !c.ok);
const free = () => open().filter(c => c.on !== now());
const took = (p, d) => S.later.filter(c => c.who === p && c.on === d);
const list = (p, d) => {
  const P = plan(d), D = day(d).done, f = (l, g) => l.map(h => Object.assign({}, h, { g, y: D[g].indexOf(h.id) >= 0 }));
  const L = took(p, d).map(c => ({ id: c.id, name: c.name, small: '', t: '미뤄 둔 일', g: 3, y: c.ok }));
  return P.k === 'rest' ? L.filter(x => x.y) : f(P.own[p], p).concat(f(P.both, 2), L);
};
const cnt = (p, d) => list(p, d).filter(x => x.y).length;
const slot = (p, d) => d === now() && kind(d) === 'week' && !took(p, d).length && !day(d).skip[p] && free().length > 0;
const sum = (p, d) => list(p, d).length + (slot(p, d) ? 1 : 0);
const fin = (p, d) => plan(d).k !== 'rest' && sum(p, d) > 0 && cnt(p, d) === sum(p, d);
// 채찍: 정해진 날에 세 번 이상 이어서 못 한 일 가운데 가장 오래 밀린 것 하나
const late = (p, h) => { let n = 0; for (let i = 1; i < 60; i++) { const d = add(now(), -i), x = S.days[d] && list(p, d).find(y => y.id === h.id); if (!x) continue; if (x.y) break; n++ } return n };
const whip = p => list(p, now()).filter(h => !h.y && h.g !== 3).map(h => ({ h, n: late(p, h) })).filter(x => x.n >= 3).sort((a, b) => b.n - a.n)[0];
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const bell = p => Object.assign({ am: '07:30', pm: '20:00', ch: true }, S.people[p].bell);

// 한 번의 누름. 같은 것이 두 번 와도 결과가 같다
const txt = (v, n) => String(v == null ? '' : v).slice(0, n);
const ID = /^[a-z0-9]{1,20}$/, DATE = /^20\d\d-\d\d-\d\d$/;
const habits = (v, days) => (Array.isArray(v) ? v : []).slice(0, 20).filter(h => h && ID.test(h.id) && txt(h.name, 30).trim()).map(h => {
  const x = { id: h.id, name: txt(h.name, 30), small: txt(h.small, 40) };
  if (days) x.days = [0, 1, 2, 3, 4, 5, 6].map(i => [0, 1, 2].indexOf((h.days || [])[i]) >= 0 ? h.days[i] : null);
  return x;
});
const apply = o => {
  const p = o.p === 1 ? 1 : 0, y = o.y === true;
  if (o.d != null && !DATE.test(o.d) || o.i != null && !ID.test(o.i)) return;
  const L = () => S.later.find(c => c.id === o.i);
  if (o.o === 'do' && o.d) {
    if (o.g === 3) { const c = L(); if (c) c.ok = y; return }
    if ([0, 1, 2].indexOf(o.g) < 0) return;
    const D = edit(o.d); if (!D.plan) D.plan = make(o.d);
    const l = D.done[o.g], i = l.indexOf(o.i);
    if (y && i < 0 && l.length < 60) l.push(o.i); if (!y && i >= 0) l.splice(i, 1);
  } else if (o.o === 'take' && o.d) { const c = L(); if (c && !c.ok) { c.who = y ? p : null; c.on = y ? o.d : '' } }
  else if (o.o === 'skip' && o.d) edit(o.d).skip[p] = y;
  else if (o.o === 'cheer' && o.d) edit(o.d).cheer[p] = y;
  else if (o.o === 'put') { const n = txt(o.v, 30).trim(), c = L(); if (!n) return; if (c) c.name = n; else if (S.later.length < 400) S.later.unshift({ id: o.i, name: n, who: o.w === 0 || o.w === 1 ? o.w : null, on: DATE.test(o.on) ? o.on : '', ok: o.ok === true }) }
  else if (o.o === 'del') S.later = S.later.filter(c => c.id !== o.i);
  else if (o.o === 'set') {
    const v = o.v, k = o.k;
    if (k === 'why') S.why = txt(v, 60);
    else if (k === 'name') { if (txt(v, 8).trim()) S.people[p].name = txt(v, 8).trim() }
    else if (k === 'bell') { if (v && typeof v === 'object') S.people[p].bell = { am: HM.test(v.am) ? v.am : '', pm: HM.test(v.pm) ? v.pm : '', ch: v.ch === true } }
    else if (k === 'habits') S.people[p].habits = habits(v);
    else if (k === 'chores') S.chores = habits(v, true);
    else if (k === 'clean') S.clean = habits(v);
    else if (k === 'week') { const b = v && v[0], r = v && v[1]; if (b >= 0 && b < 7 && r >= 0 && r < 7 && b % 1 === 0 && r % 1 === 0 && b !== r) { S.big = b; S.rest = r } }
    else if (k === 'prize') { const g = Math.round(v && v.goal); if (g >= 3 && g <= 30) S.prize.goal = g; if (txt(v && v.name, 24).trim()) S.prize.name = txt(v.name, 24) }
    else if (k === 'used' && v >= 0 && v % 1 === 0) S.prize.used = v;
  }
};
const $=i=>document.getElementById(i),WD='일월화수목금토';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const now=()=>iso(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let tab='today',peek=false,month='',pick='',undo=null,timer;
const all=()=>S.before+Object.keys(S.days).reduce((n,d)=>n+(d>=S.from&&d<=now()?fin(0,d)+fin(1,d):0),0);
const jar=()=>Math.max(0,all()-S.prize.used);
month=now().slice(0,7);pick=now();
const nm=p=>esc(S.people[p].name);
const toast=(m,back)=>{$('toast').firstChild.textContent=m;undo=back;$('undo').hidden=!back;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,6000)};
const sky=()=>{
  const t=now(),m=S.me,k=kind(t),n=sum(0,t)+sum(1,t),d=cnt(0,t)+cnt(1,t),left=sum(m,t)-cnt(m,t),x=at(t);
  $('date').textContent=`${x.getMonth()+1}월 ${x.getDate()}일 ${WD[x.getDay()]}요일`;
  $('say').textContent=k==='rest'?'오늘은 쉬는 날이에요':!sum(m,t)?'하나만 정해 봐요':!left?'오늘은 끝, 이제 쉬어요':cnt(m,t)?`${left}개만 더 하면 쉬어요`:k==='big'?'같이 싹 치우는 날':'하나만 해 볼까요?';
  $('why').innerHTML=`<b>우리의 갓생</b> ${esc(S.why||'한 줄로 적어 보기')}`;
  const G=[...$('mess').children],c=k==='rest'?G.length:n?Math.floor(d/n*G.length+1e-9):0;G.forEach((g,i)=>g.classList.toggle('gone',i<c));
  $('sky').classList.toggle('done',k==='rest'||n>0&&d===n)};
const tick='<i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg></i>';
const HARD=/설거지|화장실|침구/;
const row=(p,d,h)=>`<button class="do p${p}" id="do-${h.g}-${esc(h.id)}" data-do="${esc(h.id)}" data-g="${h.g}" data-d="${d}" aria-pressed="${h.y}">${tick}<span><b>${esc(h.name)}</b><em>${h.y&&HARD.test(h.name)?'제일 하기 싫은 걸 해냈어요!':esc(h.small||h.t)}</em></span></button>`;
const rows=(p,d,first)=>{const L=list(p,d),o=L.filter(h=>h.g!==2),b=L.filter(h=>h.g===2);if(first)o.sort((x,y)=>(y.id===first)-(x.id===first));
  return o.map(h=>row(p,d,h)).join('')+(b.length?`<h3>둘이 같이</h3><p class="tip">먼저 한 사람이 누르면 둘 다 한 걸로 돼요.</p>${b.map(h=>row(p,d,h)).join('')}`:'')};
const pal=(p,d)=>{const L=list(p,d).filter(h=>h.g!==2);return`<ul class="pal p${p}">${L.map(h=>`<li class="${h.y?'y':''}"><span>${esc(h.name)}</span><em>${h.y?'했어요':'아직'}</em></li>`).join('')||`<li><span>${plan(d).k==='rest'?'쉬는 날':'정해 둔 할 일이 없어요'}</span></li>`}</ul>`};
const pickBox=p=>slot(p,now())?`<div class="slot p${p}"><b>미뤄 둔 일 하나만 골라요</b><div class="chips">${free().slice(0,4).map(c=>`<button data-take="${esc(c.id)}" id="tk-${esc(c.id)}">${esc(c.name)}</button>`).join('')}${free().length>1?'<button id="any">아무거나 골라 줘</button>':''}<button class="q" id="skip">오늘은 넘어가기</button></div></div>`:'';
const carrot='<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 12C8 6 5 6 4 1c4 0 6 3 8 7 1-4 3-7 7-8 0 5-3 7-6 12z" fill="#3f9a5c"/><path d="M4 13c4-4 12-4 16 0 1 7-4 15-8 20C8 28 3 20 4 13z" fill="#f47b20"/><path d="M5 18h6M13 23h5" stroke="#c95c0c" stroke-width="1.8" stroke-linecap="round"/></svg>';
const prize=()=>{const g=S.prize.goal,n=jar(),f=n>=g;return`<h2>우리 당근<small>${f?'다 모았어요':g-n+'개 더 모으면 상'}</small></h2><div class="jar" role="img" aria-label="당근 ${g}개 중 ${Math.min(n,g)}개">${[...Array(g)].map((_,i)=>`<span class="${i<n?'':'no'}">${carrot}</span>`).join('')}</div><p class="tip">둘이 받을 상: <b>${esc(S.prize.name)}</b>. 한 사람이 하루 몫을 끝낼 때마다 하나씩 같이 모아요.</p>${f?'<button class="btn" id="won">상 받았어요</button>':''}`};
const DAYS=[1,2,3,4,5,6,0];
const V={
today(){const t=now(),m=S.me,o=1-m,c=day(t).cheer,k=kind(t),F=fin(m,t),W=k==='rest'?null:whip(m),lo=sum(o,t)-cnt(o,t);
  if(k==='rest')return `<div class="rest"><b>아무것도 안 해도 돼요</b>어제까지 한 것으로 충분해요. 둘이 푹 쉬어요.</div>`+bellCard()+prize();
  return (c[o]?`<div class="got">${nm(o)} 님이 응원을 보냈어요</div>`:'')+
  `<h2 class="p${m}">${nm(m)}의 오늘<small>${sum(m,t)}개 중 ${cnt(m,t)}개</small></h2>`+
  (W?`<div class="whip"><b>${esc(W.h.name)}, ${W.n}번이나 미뤘어요</b>오늘은 이것부터 끝내요.</div>`:'')+
  (F?`<div class="rest"><b>당근 하나 받았어요</b>${lo?`${nm(o)} 님도 마치면 거실에 불이 켜져요.`:'둘 다 끝냈어요. 깨끗한 거실에서 쉬어요.'}<button id="peek">${peek?'목록 접기':'오늘 한 일 보기'}</button></div>`:'')+
  (!F||peek?`<div style="padding-top:${F?10:0}px">${rows(m,t,W?.h.id)}${pickBox(m)}</div>`:'')+(sum(m,t)?'':`<button class="btn p${m}" data-tab="edit">매일 할 일 정하기</button>`)+bellCard()+
  `<h2 class="p${o}">${nm(o)}의 오늘<small>${fin(o,t)?'다 하고 쉬는 중':''}</small></h2>`+pal(o,t)+
  `<button class="btn p${o} ${c[m]?'':'line'}" id="cheer" aria-pressed="${!!c[m]}">${c[m]?'응원을 보냈어요':nm(o)+' 님에게 응원 보내기'}</button>`+prize()},
later(){const t=now(),m=S.me,L=open(),D=S.later.filter(c=>c.ok).sort((a,b)=>a.on<b.on?1:-1);
  return `<h2>미뤄 둔 일<small>${L.length}개 남음</small></h2><form id="f2" class="p${m}"><input id="new" placeholder="생각난 일 적어 두기" aria-label="미뤄 둔 일 더하기" maxlength="30" autocomplete="off"><button>더하기</button></form>
  <div style="padding-top:8px">${L.map(c=>{const w=c.on===t?c.who:null;return`<div class="lt p${w??m}"><input id="c-${esc(c.id)}" data-c="${esc(c.id)}" value="${esc(c.name)}" aria-label="일 이름" maxlength="30">${w===1-m?`<u>${nm(w)} 님이 오늘</u>`:`<button data-take="${esc(c.id)}" id="tk-${esc(c.id)}" aria-pressed="${w===m}">${w===m?'오늘 할래요':'오늘 하기'}</button>`}<button data-drop="${esc(c.id)}" aria-label="${esc(c.name)} 빼기">빼기</button></div>`}).join('')||'<p class="empty">아직 비어 있어요.<br>옷장 정리처럼 언젠가 해야 할 일이 떠오르면 적어 두세요.</p>'}</div>
  <p class="tip">둘이 같이 보는 목록이에요. 평일에 하나씩 골라요. 고른 날에 못 하면 여기에 그대로 남아요. 설거지, 청소, 운동, 책 읽기는 요일마다 이미 넣어 뒀어요.</p>
  ${D.length?`<h2>해낸 일<small>모두 ${D.length}개</small></h2><ul class="pal">${D.slice(0,20).map(c=>`<li><span>${esc(c.name)}</span><em class="p${c.who}" style="color:var(--c);font-weight:700">${+c.on.slice(5,7)}월 ${+c.on.slice(8)}일 ${nm(c.who)}</em></li>`).join('')}</ul>`:''}`},
log(){const t=now(),[y,mo]=month.split('-').map(Number),n=new Date(y,mo,0).getDate(),lead=new Date(y,mo-1,1).getDay(),ds=[...Array(n)].map((_,i)=>month+'-'+String(i+1).padStart(2,'0'));
  const good=d=>d<=t&&S.days[d]&&fin(0,d)&&fin(1,d),both=ds.filter(good).length,m=S.me,o=1-m,H={};
  ds.filter(d=>d<=t&&S.days[d]).forEach(d=>list(m,d).forEach(h=>{if(h.g===3)return;const x=H[h.name]??={n:0,y:0};x.n++;x.y+=h.y}));
  const x=at(pick),inm=pick.startsWith(month);
  return`<div class="mon"><h1>${y===new Date().getFullYear()?'':y+'년 '}${mo}월</h1><button id="prev" aria-label="지난달" ${month<=S.first.slice(0,7)?'disabled':''}>‹</button><button id="next" aria-label="다음 달" ${month>=t.slice(0,7)?'disabled':''}>›</button></div><p>둘 다 끝내고 쉰 날 <b>${both}일</b></p>
  <div class="cal">${[...WD].map(w=>`<span>${w}</span>`).join('')}${'<span></span>'.repeat(lead)}${ds.map(d=>{const f=d>t,r=!f&&!!S.days[d]&&plan(d).k==='rest',b=p=>{const l=S.days[d]?sum(p,d):0;return`<s class="p${p}"><i style="width:${l?cnt(p,d)/l*100:0}%"></i></s>`};return`<button id="d-${d}" data-pick="${d}" class="${good(d)?'rise ':''}${d===pick?'pick':''}" ${f?'disabled':''} aria-label="${+d.slice(8)}일${r?', 쉬는 날':`, ${nm(0)} ${cnt(0,d)}개, ${nm(1)} ${cnt(1,d)}개`}"><u>${+d.slice(8)}</u>${f?'':r?'<em>쉼</em>':'<div style="width:100%">'+b(0)+b(1)+'</div>'}</button>`}).join('')}</div>`+
  (inm&&!S.days[pick]?'<p class="tip">앱을 쓰기 전이에요.</p>':inm?plan(pick).k==='rest'?`<h2>${x.getMonth()+1}월 ${x.getDate()}일</h2><p class="tip">쉬는 날이었어요.</p>`:`<h2 class="p${m}">${x.getMonth()+1}월 ${x.getDate()}일 ${nm(m)}<small>깜빡한 것은 눌러서 고쳐요</small></h2>${rows(m,pick)||'<p class="tip">이날은 정해 둔 할 일이 없었어요.</p>'}<h2 class="p${o}">${nm(o)}</h2>${pal(o,pick)}`:'')+
  `<h2 class="p${m}">${nm(m)} 님이 이달에 한 횟수</h2>${Object.entries(H).map(([k,v])=>`<div class="bar p${m}"><div><span>${esc(k)}</span><b>${v.n}번 중 ${v.y}번</b></div><s><i style="width:${v.y/v.n*100}%"></i></s></div>`).join('')||'<p class="tip">아직 기록이 없어요.</p>'}`},
edit(){const m=S.me,E=(L,k,c)=>L.map((h,i)=>`<div class="ed ${c}"><input id="n-${esc(h.id)}" data-n="${esc(h.id)}" value="${esc(h.name)}" aria-label="할 일 이름" maxlength="30"><input id="s-${esc(h.id)}" data-s="${esc(h.id)}" value="${esc(h.small||'')}" placeholder="아주 작게 시작하는 방법" aria-label="작게 시작하는 방법" maxlength="40"><button data-up="${esc(h.id)}" id="u-${esc(h.id)}" ${i?'':'disabled'} aria-label="${esc(h.name)} 위로">↑</button><button data-rm="${esc(h.id)}" aria-label="${esc(h.name)} 빼기">빼기</button>${k==='chores'?`<div class="wk">${DAYS.filter(d=>d!==S.big&&d!==S.rest).map(d=>{const w=h.days[d];return`<button data-day="${d}" data-ch="${esc(h.id)}" id="w-${esc(h.id)}-${d}" class="${w===0||w===1?'p'+w+' on':w===2?'on2':''}" aria-label="${WD[d]}요일 ${esc(h.name)}: ${w==null?'없음':w===2?'같이':nm(w)}"><small>${WD[d]}</small>${w==null?'–':w===2?'같이':nm(w)}</button>`}).join('')}</div>`:''}</div>`).join('')+`<form data-add="${k}" class="${c}"><input id="new-${k}" placeholder="${{habits:'새 할 일',chores:'새 집안일',clean:'대청소 때 할 일'}[k]}" aria-label="더할 일" maxlength="30" autocomplete="off"><button>더하기</button></form>`;
  const sel=(id,l)=>`<label for="${id}">${l}<select id="${id}">${DAYS.map(d=>`<option value="${d}" ${S[id]===d?'selected':''}>${WD[d]}요일</option>`).join('')}</select></label>`;
  return `<h2>우리의 갓생은</h2><textarea class="def" id="def" maxlength="60" aria-label="우리의 갓생 한 줄">${esc(S.why)}</textarea>
  <h2 class="p${m}">${nm(m)} 님이 매일 할 일</h2>${E(S.people[m].habits,'habits','p'+m)}
  <h2>평일 집안일</h2><p class="tip">요일을 누르면 할 사람이 바뀌어요.</p>${E(S.chores,'chores','')}
  <h2>대청소 날과 쉬는 날</h2><div class="nm">${sel('big','대청소 날')}${sel('rest','쉬는 날')}</div><button class="btn line" id="swap">두 날을 서로 바꾸기</button>
  <h2>대청소 날에 같이 할 일</h2>${E(S.clean,'clean','')}
  <h2>당근을 모아 받을 상</h2><div class="nm"><label>상<input id="pz" value="${esc(S.prize.name)}" maxlength="24"></label><label class="n">당근 수<input id="pg" type="number" inputmode="numeric" min="3" max="30" value="${S.prize.goal}"></label></div>
  ${bellBox()}
  <h2>화면에 보이는 이름</h2><div class="nm">${[0,1].map(p=>`<label class="p${p}">${p?'분홍색':'파란색'}<input id="nm-${p}" data-nm="${p}" value="${nm(p)}" maxlength="8"></label>`).join('')}</div>`+(S.mate?`<h2>${nm(1-m)} 님 휴대폰</h2><p class="tip">링크를 복사해 보내면 ${nm(1-m)} 님 화면이 바로 열려요. 다른 사람에게는 보내지 마세요.</p><button class="btn line" id="mate">${nm(1-m)} 님 링크 복사</button><input id="mt" readonly hidden aria-label="링크">`:'')}};
// 열쇠와 서버 주소는 링크의 # 뒤에만 있다. 이 파일에는 없다
const store = { get(k) { try { return localStorage.getItem(k) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch { } } };
const cred = (() => { const f = h => { const m = /^#?([\w-]{20,120})\.([a-f0-9]{40})$/.exec(h || ''); return m && { id: m[1], k: m[2] } }; const a = f(location.hash); if (a) { store.set('gs-link', a.id + '.' + a.k); return a } return f(store.get('gs-link')) })();
const API = cred && (window.GS_TEST || 'https://script.google.com/macros/s/') + cred.id + '/exec';
const box = cred && 'gs-' + cred.k.slice(0, 8);
let queue = [], busy = false, stale = false, wait = 0, retry, lost = '';
const keep = () => store.set(box, JSON.stringify({ S, queue }));
const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') && $('main').contains(document.activeElement);
const act = (...ops) => { for (const o of ops) { apply(o); queue.push(o) } keep(); flush() };
async function flush(m) {
  if (!cred || busy || document.visibilityState === 'hidden' && !queue.length) return; busy = true; clearTimeout(retry);
  const n = queue.length, t = now();
  try {
    const c = new AbortController(), k = setTimeout(() => c.abort(), 30000);
    const r = await fetch(API, { method: 'POST', body: JSON.stringify({ k: cred.k, t, m, ops: queue }), signal: c.signal }); clearTimeout(k);
    const j = await r.json(); setTimeout(mend, 50); if (j.err === 'key') lost = 'key'; if (!j.ok) throw j.err;
    const old = S?.days || {}; S = j.s; for (const d in old) if (d < S.from && !S.days[d]) S.days[d] = old[d];
    queue.splice(0, n); queue.forEach(apply); lost = ''; wait = 0; keep();
    if (typing() || held) stale = true; else draw(true);
  } catch { if (!lost) lost = 'net'; wait = Math.min(60, wait * 2 || 3); if (lost !== 'key') retry = setTimeout(() => flush(m), wait * 1000); if (!S) draw(); else note() }
  finally { busy = false; if (queue.length && !lost) flush() }
}
const note = () => { $('net').hidden = !(lost && S); $('net').textContent = lost === 'key' ? '이 링크는 더 쓸 수 없어요. 새 링크로 열어 주세요.' : queue.length ? '인터넷이 안 돼요. 누른 것은 이 휴대폰에 두었다가 보낼게요.' : '인터넷이 안 돼서 마지막으로 본 내용이에요.' };
let last = '', held = false; // 누르고 있는 동안에는 화면을 바꾸지 않는다
addEventListener('pointerdown', () => { held = true }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => setTimeout(() => { held = false; if (stale && !typing()) { stale = false; draw(true) } }, 80), true);
const draw = quiet => {
  if (!S) { $('sky').style.display = $('nav').style.display = 'none'; $('main').innerHTML = `<div class="hello"><h1>${!cred ? '받은 링크로 열어 주세요' : lost === 'key' ? '이 링크는 쓸 수 없어요' : lost ? '아직 못 불러왔어요' : '불러오는 중이에요'}</h1><p>${!cred ? '두 사람에게 하나씩 있는 링크로 열면 바로 자기 화면이 나와요.' : lost === 'key' ? '새 링크를 받아 다시 열어 주세요.' : lost ? '인터넷이 되면 저절로 다시 불러와요.' : ''}</p>${cred ? '' : '<form id="f0"><input id="lk" placeholder="받은 링크 붙여 넣기" aria-label="받은 링크" autocomplete="off"><button>열기</button></form>'}</div>`; return }
  const f = document.activeElement?.id, keepNew = [...document.querySelectorAll('form input')].map(x => [x.id, x.value]);
  $('nav').style.display = ''; edit(now()).plan = make(now()); const html = V[tab](); if (quiet && html === last) { sky(); note(); return } last = html; $('main').innerHTML = html; $('sky').style.display = tab === 'today' ? '' : 'none';
  for (const [i, v] of keepNew) if (v && $(i)) $(i).value = v;
  for (const k of ['today', 'later', 'log', 'edit']) $('t-' + k).setAttribute('aria-current', k === tab ? 'page' : 'false');
  sky(); note(); if (f) $(f)?.focus({ preventScroll: true });
};
const go = k => { commit(); tab = k; peek = false; if (k === 'log') { month = now().slice(0, 7); pick = now() } draw(); scrollTo(0, 0) };
const up = () => scrollTo({ top: 0, behavior: 'smooth' });
const LK = { habits: () => S.people[S.me].habits, chores: () => S.chores, clean: () => S.clean };
const where = i => Object.keys(LK).find(k => LK[k]().some(h => h.id === i));
const setL = (k, v) => ({ o: 'set', k, v, p: S.me });
const copy = v => JSON.parse(JSON.stringify(v));
// 글은 다 쓴 다음에 한 번 보낸다
let draft = null, dt;
const commit = () => { clearTimeout(dt); const f = draft; draft = null; if (f) act(f()) };
const later = f => { draft = f; clearTimeout(dt); dt = setTimeout(commit, 1200) };
$('why').onclick = () => { go('edit'); $('def').focus() };
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) go(b.id.slice(2)) };
$('undo').onclick = () => { undo?.(); undo = null; $('toast').hidden = true; draw() };
$('main').onclick = async e => {
  const b = e.target.closest('button'); if (!b || b.closest('form')) return; commit();
  const D = b.dataset, m = S.me, t = now(), was = fin(m, t), F = i => S.later.find(c => c.id === i);
  if (D.do) { const g = +D.g, y = b.getAttribute('aria-pressed') !== 'true'; act({ o: 'do', d: D.d, g, i: D.do, y }) }
  else if (D.take) { const c = F(D.take); act({ o: 'take', i: c.id, d: t, p: m, y: !(c.on === t && c.who === m) }) }
  else if (b.id === 'any') { const f = free(), c = f[Math.random() * f.length | 0]; act({ o: 'take', i: c.id, d: t, p: m, y: true }) }
  else if (D.day) { const L = copy(S.chores), c = L.find(c => c.id === D.ch), w = c.days[D.day]; c.days[D.day] = w == null ? 0 : w < 2 ? w + 1 : null; act(setL('chores', L)) }
  else if (b.id === 'skip') act({ o: 'skip', d: t, p: m, y: true });
  else if (b.id === 'peek') peek = !peek;
  else if (b.id === 'won') { const u = S.prize.used; act(setL('used', u + S.prize.goal)); toast('상 받은 날! 당근을 다시 모아요', () => act(setL('used', u))) }
  else if (b.id === 'swap') act(setL('week', [S.rest, S.big]));
  else if (D.drop) { const c = copy(F(D.drop)); act({ o: 'del', i: c.id }); toast(`'${c.name}' 뺐어요`, () => act({ o: 'put', i: c.id, v: c.name, w: c.who, on: c.on, ok: c.ok })) }
  else if (b.id === 'bon' || b.id === 'btry') return ring(b);
  else if (b.id === 'boff') { store.set('gs-bell', 'no'); const u = sub; sub = null; draw(); if (u) { call({ off: u.endpoint }).catch(() => { }); u.unsubscribe().catch(() => { }) } toast('이 휴대폰에서는 알림이 안 와요'); return }
  else if (b.id === 'bno') store.set('gs-bell', 'no');
  else if (b.id === 'bch') act(setL('bell', Object.assign(bell(m), { ch: !bell(m).ch })));
  else if (D.tab) return go(D.tab);
  else if (D.pick) pick = D.pick;
  else if (b.id === 'prev' || b.id === 'next') { const [y, o] = month.split('-').map(Number); month = iso(new Date(y, o - 1 + (b.id === 'next' ? 1 : -1), 1)).slice(0, 7); pick = month === t.slice(0, 7) ? t : month + '-01'; if (month + '-01' < S.from) flush(month) }
  else if (b.id === 'cheer') act({ o: 'cheer', d: t, p: m, y: !day(t).cheer[m] });
  else if (D.up || D.rm) {
    const id = D.up || D.rm, k = where(id), old = copy(LK[k]()), L = copy(old), i = L.findIndex(h => h.id === id);
    if (D.up) { if (i > 0)[L[i - 1], L[i]] = [L[i], L[i - 1]] } else { L.splice(i, 1); toast(`'${old[i].name}' 뺐어요`, () => act(setL(k, old))) }
    act(setL(k, L));
  } else if (b.id === 'mate') {
    const u = location.origin + location.pathname + '#' + cred.id + '.' + S.mate;
    try { await navigator.clipboard.writeText(u); toast('복사했어요. 카카오톡에 붙여 넣어 보내세요') } catch { $('mt').hidden = false; $('mt').value = u; $('mt').select() } return;
  } else return;
  if (tab === 'today' && !was && fin(m, t)) { peek = false; up() } draw();
};
$('main').oninput = e => {
  const E = e.target, D = E.dataset, v = E.value;
  if (E.id === 'def') later(() => setL('why', E.value));
  else if (E.id === 'pz' || E.id === 'pg') later(() => setL('prize', { name: $('pz')?.value ?? S.prize.name, goal: +($('pg')?.value ?? S.prize.goal) }));
  else if (D.c && v.trim()) later(() => ({ o: 'put', i: D.c, v: E.value }));
  else if (D.nm && v.trim()) later(() => ({ o: 'set', k: 'name', p: +D.nm, v: E.value }));
  else if (D.n && v.trim() || D.s) { const id = D.n || D.s, k = where(id); later(() => { const L = copy(LK[k]()), h = L.find(h => h.id === id); if (h) h[D.n ? 'name' : 'small'] = E.value.trim(); return setL(k, L) }) }
};
$('main').onchange = e => {
  const E = e.target; commit();
  if (E.id === 'bam' || E.id === 'bpm') { act(setL('bell', Object.assign(bell(S.me), { [E.id.slice(1)]: E.value }))); draw() }
  if (E.id === 'big' || E.id === 'rest') { const v = +E.value, o = E.id === 'big' ? [v, S.rest === v ? S.big : S.rest] : [S.big === v ? S.rest : S.big, v]; act(setL('week', o)); draw() }
};
$('main').addEventListener('focusout', () => setTimeout(() => { if (stale && !typing()) { stale = false; draw(true) } }, 50));
$('main').onsubmit = e => {
  e.preventDefault(); if (e.target.id === 'f0') { const m = /#([\w-]{20,120}\.[a-f0-9]{40})/.exec($('lk').value); if (m) { store.set('gs-link', m[1]); location.reload() } else { $('lk').value = ''; $('lk').placeholder = '링크를 붙여 주세요' } return }
  commit(); const f = e.target.querySelector('input'), v = f.value.trim(), k = e.target.dataset.add, id = uid(); if (!v) return;
  if (!k) act({ o: 'put', i: id, v }); else act(setL(k, copy(LK[k]()).concat({ id, name: v, small: '', days: k === 'chores' ? Array(7).fill(null) : undefined })));
  f.value = ''; draw(); $(f.id)?.focus({ preventScroll: true });
};
// 알림. 켜기는 꼭 사람이 누른 때에만 묻는다(아이폰 규칙)
let reg = null, sub = null, mended = false, ringing = false;
const CAN = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const PHONE = /iPhone|iPad/.test(navigator.userAgent), APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const bellOn = () => CAN && !!sub && Notification.permission === 'granted' && store.get('gs-bell') === 'on';
const call = async push => { const c = new AbortController(), k = setTimeout(() => c.abort(), 30000); try { const j = await (await fetch(API, { method: 'POST', body: JSON.stringify({ k: cred.k, push }), signal: c.signal })).json(); if (!j.ok) throw Error(j.err); return j } finally { clearTimeout(k) } };
const pack = s => { const j = s.toJSON(); return { e: j.endpoint, p: j.keys.p256dh, a: j.keys.auth } };
const subscribe = async () => {
  const k = S.vk, dec = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const old = await reg.pushManager.getSubscription(), ok = old?.options?.applicationServerKey; if (old && ok) { const a = new Uint8Array(ok); if (a.length === dec.length && a.every((x, i) => x === dec[i])) return old; await old.unsubscribe() }
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: dec });
};
const ring = async b => {
  if (ringing) return; ringing = true; b.disabled = true; let why = '';
  try {
    const p = await Notification.requestPermission(); if (p !== 'granted') { why = 'no'; return }
    why = '휴대폰'; reg ||= await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; sub = await subscribe(); store.set('gs-bell', 'on');
    why = '서버'; const j = await call({ on: pack(sub) }); why = j.code >= 200 && j.code < 300 ? '' : '보내기 ' + j.code;
  } catch (x) { why += ' ' + (x?.name || '') + ' ' + (x?.message || '').slice(0, 40) }
  finally { ringing = false; draw(); toast(why === 'no' ? '알림을 허용해야 보낼 수 있어요' : why ? '알림이 안 됐어요. 화면을 캡처해 주세요: ' + why : '방금 알림을 하나 보냈어요'); flush() }
};
// 켜 둔 휴대폰인데 서버나 휴대폰이 잊었으면 조용히 다시 잇는다
const mend = async () => {
  if (mended || !S?.vk || !reg || !CAN || Notification.permission !== 'granted' || store.get('gs-bell') !== 'on') return; mended = true;
  try { sub = await subscribe(); if (!(S.ph || []).includes(sub.endpoint.slice(-16))) await call({ on: pack(sub), quiet: true }) } catch { }
};
const HOWTO = '사파리의 공유 버튼에서 <b>홈 화면에 추가</b>를 누르고, 새로 생긴 아이콘으로 열어 주세요.';
const bellCard = () => store.get('gs-bell') || !S.vk || !CAN && !(PHONE && !APP) ? '' : `<div class="bell"><b>앱을 안 열어도 알려 드릴까요?</b>${CAN ? `<p>아침에 첫 걸음 하나, 저녁에는 남은 일이 있을 때만 와요.</p><button class="btn p${S.me}" id="bon">알림 켜기</button><button class="q" id="bno">괜찮아요</button>` : `<p>${HOWTO}</p><button class="q" id="bno">나중에</button>`}</div>`;
const bellBox = () => {
  const m = S.me, B = bell(m), T = s => { const h = +s.slice(0, 2); return `${h < 12 ? '아침' : '저녁'} ${h % 12 || 12}시${s.slice(3) === '30' ? ' 30분' : ''}` };
  const sel = (id, l, v, a, z) => { const o = []; for (let i = a * 2; i <= z * 2; i++) o.push(String(i >> 1).padStart(2, '0') + (i % 2 ? ':30' : ':00')); if (v && !o.includes(v)) o.push(v); return `<label for="${id}">${l}<select id="${id}"><option value="">안 받기</option>${o.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${T(x)}</option>`).join('')}</select></label>` };
  return `<h2>${nm(m)} 님에게 오는 알림</h2>` + (!S.vk ? '<p class="tip">곧 쓸 수 있어요.</p>' : !CAN ? `<p class="tip">${PHONE && !APP ? HOWTO : '이 휴대폰에서는 알림을 켤 수 없어요. 아이콘을 지우고 링크로 다시 넣어 보세요.'}</p>` : Notification.permission === 'denied' ? '<p class="tip">휴대폰의 설정 → 알림 → 갓생살기에서 알림 허용을 켜 주세요.</p>' : !bellOn() ? `<p class="tip">앱을 안 열어도 알려 드려요. 하루 몫을 다 한 날과 쉬는 날에는 안 와요.</p><button class="btn p${m}" id="bon">알림 켜기</button>`
    : `<div class="nm">${sel('bam', '아침, 첫 걸음 하나', B.am, 5, 11)}${sel('bpm', '저녁, 남은 일이 있을 때', B.pm, 17, 22)}</div><button class="btn line" id="bch" aria-pressed="${B.ch}">${nm(1 - m)} 님의 응원 ${B.ch ? '받는 중' : '안 받는 중'}</button><p class="tip">하루 몫을 다 한 날과 쉬는 날에는 안 와요. 정한 시간보다 몇 분 늦게 올 수 있어요.</p><div class="two"><button class="q" id="btry">알림 하나 보내 보기</button><button class="q" id="boff">이 휴대폰에서 끄기</button></div>`);
};
let shown = now();
const fresh = async () => { // 새 화면이 올라왔으면 한 번만 새로 연다
  try { const h = await (await fetch(location.pathname, { cache: 'no-store' })).text(), a = /app\.js\?\w+/.exec(h)?.[0], b = [...document.scripts].map(s => /app\.js\?\w+/.exec(s.src)?.[0]).find(Boolean); if (a && b && a !== b && !queue.length && !typing() && sessionStorage.getItem('gs-v') !== a) { sessionStorage.setItem('gs-v', a); location.reload() } } catch { }
};
const wake = () => { if (document.visibilityState !== 'visible') { commit(); return } if (now() !== shown) { shown = pick = now(); month = shown.slice(0, 7); if (S) draw() } flush() };
document.addEventListener('visibilitychange', () => { wake(); if (document.visibilityState === 'visible') fresh() });
addEventListener('online', wake); addEventListener('hashchange', () => location.reload()); setInterval(wake, 45000);
if (cred) try { const c = JSON.parse(store.get(box)); if (c?.S?.people) { S = c.S; queue = c.queue || [] } } catch { }
draw(); flush(); fresh();
if (cred && CAN) navigator.serviceWorker.register('sw.js').then(async r => { reg = r; sub = await r.pushManager.getSubscription(); if (S && !typing()) draw(true); mend() }).catch(() => { });

}
