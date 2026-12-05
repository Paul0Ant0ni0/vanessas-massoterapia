/* Universo do Bem-Estar — módulos: Elementos, Linhas de energia, Sons,
   Mandalas, Geometria sagrada e Cimática. Usa a API exposta em window.UNI. */
(() => {
  const { $, Sound, Fairy, enter, leave, motionListeners, hex2rgb, lerp, clamp, TAU, isMotion } = window.UNI;
  const STOP = window.UNI_STOP = [];
  const PHI = (1 + Math.sqrt(5)) / 2;
  const fmt = (n, d) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

  /* ---------- utilidades de canvas ---------- */
  function fit(cv) {
    const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2), ctx = cv.getContext('2d');
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); return { ctx, W, H };
  }
  // laço de animação que respeita "pausar animações"
  function loop(draw) {
    let raf = 0, on = false, last = 0;
    const tick = now => { if (!on) return; const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; draw(dt); if (isMotion()) raf = requestAnimationFrame(tick); };
    const api = {
      start() { on = true; cancelAnimationFrame(raf); last = 0; if (isMotion()) raf = requestAnimationFrame(tick); else draw(0); },
      stop() { on = false; cancelAnimationFrame(raf); },
      redraw() { if (on && !isMotion()) draw(0); }, get on() { return on; }
    };
    motionListeners.push(() => { if (on) api.start(); });
    addEventListener('resize', () => api.redraw());
    return api;
  }
  const centerOf = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  /* ---------- áudio: tom de demonstração com medidor ---------- */
  function tone(f, type = 'sine', lvl = .05) {
    const ac = Sound.ctx(); if (!ac) return null;
    const o = ac.createOscillator(), g = ac.createGain(), an = ac.createAnalyser(); an.fftSize = 256;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(lvl, ac.currentTime + .12);
    o.connect(g); g.connect(an); an.connect(ac.destination); o.start();
    const buf = new Uint8Array(an.fftSize);
    return {
      set(nf) { o.frequency.setTargetAtTime(nf, ac.currentTime, .04); },
      level() { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); return m / 128; },
      stop() { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .08); o.stop(t + .1); }
    };
  }
  let noiseBuf = null;
  const noise = ac => {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const len = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, len, ac.sampleRate); const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return noiseBuf;
  };

  /* ---------- silhueta compartilhada (copiada do mapa dos chakras) ---------- */
  function silhouette(host, gid) {
    const svg = document.querySelector('#bodyMap svg').cloneNode(true);
    svg.querySelector('linearGradient').id = gid; svg.querySelector('g').setAttribute('fill', `url(#${gid})`);
    host.appendChild(svg); return svg;
  }
  const NS = 'http://www.w3.org/2000/svg';

  /* =====================================================================
     OS 5 ELEMENTOS
     ===================================================================== */
  const YANTRA = {
    terra: '<rect x="7" y="7" width="20" height="20" fill="#f2cf4a" fill-opacity=".85" stroke="#fff3c4" stroke-width="1.5"/>',
    agua: '<path d="M7 13a11 11 0 0 0 20 0a13 9 0 0 1-20 0z" fill="#dfe6f0" stroke="#fff" stroke-width="1.2"/>',
    fogo: '<path d="M6 9h22L17 28z" fill="#e0493f" fill-opacity=".9" stroke="#ffd1c2" stroke-width="1.5" stroke-linejoin="round"/>',
    ar: '<path d="M17 5l10 17H7z M17 29L7 12h20z" fill="#7fb6f0" fill-opacity=".55" stroke="#dcecff" stroke-width="1.3" stroke-linejoin="round"/>',
    eter: '<ellipse cx="17" cy="17" rx="9" ry="12" fill="#3a2f6e" stroke="#cfc4ff" stroke-width="1.5"/><circle cx="17" cy="17" r="3" fill="#cfc4ff"/>'
  };
  const ELEM = [
    { id: 'terra', nome: 'Terra', sk: 'Prithvi', hex: '#f2cf4a', chakra: 'Muladhara (raiz)', y: 204, f: 196,
      onde: 'Base da coluna, com o peso do corpo apoiado nas pernas e nos pés.',
      perceber: 'Sente-se, apoie os pés no chão e perceba o peso do corpo descendo para a cadeira e para o solo.',
      sig: 'estabilidade, sustento, estrutura e sensação de segurança. Na tradição, a terra é o elemento mais denso e está ligada ao olfato.',
      simb: 'um quadrado amarelo', deseq: 'sensação de dispersão, insegurança ou de estar “sem chão”',
      pratica: ['Caminhar com calma, de preferência descalço na grama ou na areia', 'Manter uma rotina de sono e refeições', 'Fazer uma massagem nos pés ou nas pernas', 'Respirar devagar, sentindo os pés firmes no chão'] },
    { id: 'agua', nome: 'Água', sk: 'Apas', hex: '#9cc4e8', chakra: 'Svadhisthana (sacral)', y: 180, f: 220,
      onde: 'Baixo ventre e quadris, a região da bacia.',
      perceber: 'Coloque as mãos abaixo do umbigo e faça movimentos lentos e circulares com o quadril.',
      sig: 'fluidez, adaptação, emoções e prazer de viver. Na tradição, a água está ligada ao paladar.',
      simb: 'uma lua crescente prateada', deseq: 'rigidez, dificuldade de lidar com as emoções ou de se permitir prazer',
      pratica: ['Beber água ao longo do dia', 'Tomar um banho morno com calma', 'Dançar ou mover o quadril livremente', 'Passar um tempo perto do mar, de um rio ou de uma cachoeira'] },
    { id: 'fogo', nome: 'Fogo', sk: 'Agni (Tejas)', hex: '#e0493f', chakra: 'Manipura (plexo solar)', y: 152, f: 261.63,
      onde: 'Abdômen superior, entre o umbigo e o osso do peito.',
      perceber: 'Coloque a mão acima do umbigo e sinta a barriga subir e descer com a respiração.',
      sig: 'transformação, energia, vontade e confiança. Na tradição, o fogo está ligado à visão.',
      simb: 'um triângulo vermelho apontado para baixo', deseq: 'falta de motivação, cansaço de agir ou, no outro extremo, irritação',
      pratica: ['Tomar sol da manhã por alguns minutos, com proteção', 'Praticar respiração abdominal', 'Cumprir uma pequena meta e celebrar', 'Fazer refeições com calma e atenção'] },
    { id: 'ar', nome: 'Ar', sk: 'Vayu', hex: '#7fb6f0', chakra: 'Anahata (cardíaco)', y: 120, f: 293.66,
      onde: 'Centro do peito, na região do coração e dos pulmões.',
      perceber: 'Abra os braços, alongue o peito e repare no ar entrando e saindo.',
      sig: 'movimento, leveza, respiração e afeto. Na tradição, o ar está ligado ao tato.',
      simb: 'uma estrela de seis pontas formada por dois triângulos', deseq: 'inquietação, dificuldade de desacelerar ou de se abrir aos outros',
      pratica: ['Fazer pausas para respirar fundo, com a expiração mais longa', 'Caminhar ao ar livre', 'Alongar o peito e os ombros', 'Dar e receber um abraço'] },
    { id: 'eter', nome: 'Éter', sk: 'Akasha', hex: '#b9a8ff', chakra: 'Vishuddha (laríngeo)', y: 88, f: 329.63,
      onde: 'Garganta e pescoço.',
      perceber: 'Solte o queixo e emita um som longo de “mmm”, sentindo a vibração na garganta.',
      sig: 'espaço, som, expressão e expansão. É o mais sutil dos cinco elementos e, na tradição, está ligado à audição.',
      simb: 'um círculo ou oval, como uma lua cheia', deseq: 'dificuldade de se expressar ou sensação de falta de espaço',
      pratica: ['Cantar ou entoar sons longos', 'Reservar momentos de silêncio', 'Relaxar o pescoço com movimentos lentos', 'Ouvir música calma ou sons da natureza'] }
  ];
  const elMap = $('elMap'), elList = $('elList'), elPanel = $('elPanel');
  silhouette(elMap, 'bgEl');
  ELEM.forEach(e => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'yantra'; b.style.top = (e.y / 300 * 100) + '%'; b.style.setProperty('--pc', e.hex);
    b.setAttribute('aria-label', `${e.nome}, ${e.chakra}`); b.innerHTML = `<svg viewBox="0 0 34 34" aria-hidden="true">${YANTRA[e.id]}</svg>`;
    b.addEventListener('click', () => pickEl(e, true)); elMap.appendChild(b); e.el = b;
    const l = document.createElement('button'); l.type = 'button'; l.style.setProperty('--pc', e.hex); l.setAttribute('aria-pressed', 'false');
    l.innerHTML = `<i aria-hidden="true"></i>${e.nome}`; l.addEventListener('click', () => pickEl(e, true)); elList.appendChild(l); e.li = l;
  });
  [[50, '6'], [24, '7']].forEach(([y, n]) => { const g = document.createElement('span'); g.className = 'yantra ghost'; g.style.top = (y / 300 * 100) + '%'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = `<svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="8" fill="none" stroke="#cfc4ff" stroke-dasharray="2 3"/><text x="17" y="21" text-anchor="middle" font-size="10" fill="#cfc4ff">${n}</text></svg>`; elMap.appendChild(g); });
  const elIntro = `<h3>Elementos e chakras</h3><p>Na tradição, cada um dos cinco primeiros chakras é a morada de um elemento. Os dois chakras acima da garganta, terceiro olho e coroa, são descritos como além dos elementos, ligados à mente e à consciência.</p>
    <ul><li>Terra · Muladhara · base da coluna</li><li>Água · Svadhisthana · baixo ventre</li><li>Fogo · Manipura · abdômen superior</li><li>Ar · Anahata · peito</li><li>Éter · Vishuddha · garganta</li></ul>
    <p class="note">Outras tradições contam os elementos de outro jeito. Na medicina tradicional chinesa, os cinco elementos são madeira, fogo, terra, metal e água. Na Grécia antiga, eram quatro: terra, água, ar e fogo.</p>`;
  function pickEl(e, byUser) {
    if (byUser && eJ) stopEJ();
    elMap.classList.remove('all'); $('elFinal').hidden = true;
    ELEM.forEach(x => { x.el.classList.toggle('on', x === e); x.li.setAttribute('aria-pressed', String(x === e)); });
    elPanel.style.setProperty('--accent', e.hex);
    elPanel.innerHTML = `<h3>${e.nome} <span style="font-size:1.1rem;color:var(--muted);font-style:italic">· ${e.sk}</span></h3><p class="sub">Elemento do chakra ${e.chakra}</p>
      <p>Na tradição, o elemento ${e.nome.toLowerCase()} representa ${e.sig}</p>
      <span class="lbl">Onde fica no corpo</span><p>${e.onde}</p>
      <span class="lbl">Como perceber</span><p>${e.perceber}</p>
      <span class="lbl">Símbolo tradicional</span><p>No yoga, é representado por ${e.simb}.</p>
      <span class="lbl">Como equilibrar · práticas de autocuidado</span><ul>${e.pratica.map(p => `<li>${p}</li>`).join('')}</ul>
      <span class="lbl">Quando a tradição fala em desequilíbrio</span><p>É comum descrever ${e.deseq}.</p>
      <p class="note">Essas são leituras simbólicas e práticas de bem-estar. Sintomas físicos ou emocionais persistentes merecem avaliação de um profissional de saúde.</p>`;
    Fairy.color(hex2rgb(e.hex)); Fairy.go(e.el, innerWidth < 700 ? 2.6 : 3.4, -.5);
    setTimeout(() => { const c = centerOf(e.el); Fairy.burst(c[0], c[1], 28); }, isMotion() ? 650 : 0);
    Sound.chime(e.f, .45);
  }
  // jornada: uma respiração por elemento, da terra ao éter
  let eJ = null;
  const eStart = $('eStart'), ePause = $('ePause'), eStop = $('eStop'), eBreath = $('eBreath'), eOrb = $('eOrb'), eTxt = $('eBreathTxt');
  const showEJ = on => { eStart.hidden = on; ePause.hidden = eStop.hidden = !on; eBreath.hidden = !on; };
  function eStep() {
    if (!eJ || eJ.paused) return;
    const e = ELEM[eJ.i];
    if (eJ.phase === 0) { pickEl(e, false); eOrb.style.setProperty('--bc', e.hex); eOrb.classList.add('in'); eTxt.textContent = `${e.nome}: inspire devagar, levando a atenção para ${e.onde.split(',')[0].toLowerCase()}`; eJ.phase = 1; eJ.t = setTimeout(eStep, 4500); }
    else { eOrb.classList.remove('in'); eTxt.textContent = 'Expire com calma, soltando o corpo'; eJ.phase = 0; eJ.i++; eJ.t = setTimeout(() => { if (!eJ) return; if (eJ.i >= ELEM.length) finishEJ(); else eStep(); }, 5500); }
  }
  function startEJ() { eJ = { i: 0, phase: 0, paused: false, t: 0 }; showEJ(true); ePause.textContent = 'Pausar'; eStep(); ePause.focus(); }
  function stopEJ() { if (!eJ) return; clearTimeout(eJ.t); eJ = null; showEJ(false); eOrb.classList.remove('in'); eStart.focus(); }
  function finishEJ() {
    clearTimeout(eJ.t); eJ = null; showEJ(false);
    ELEM.forEach(x => { x.el.classList.remove('on'); x.li.setAttribute('aria-pressed', 'false'); });
    elMap.classList.add('all'); $('elFinal').hidden = false; Fairy.color([255, 214, 130]); Fairy.go(elMap, .5, .4); Fairy.circle();
    ELEM.forEach((x, i) => Sound.chime(x.f, .3, i * .2)); eStart.focus();
  }
  eStart.addEventListener('click', startEJ); eStop.addEventListener('click', stopEJ);
  ePause.addEventListener('click', () => { if (!eJ) return; eJ.paused = !eJ.paused; ePause.textContent = eJ.paused ? 'Continuar' : 'Pausar'; clearTimeout(eJ.t); if (!eJ.paused) { eJ.phase = 0; eStep(); } });
  enter.elementos = () => { Fairy.pulse(0, 0); elPanel.style.setProperty('--accent', '#f2c46d'); elPanel.innerHTML = elIntro; Fairy.color([255, 214, 130]); Fairy.go(elMap, 1.05, .1); };
  leave.elementos = () => stopEJ();

  /* =====================================================================
     LINHAS DE ENERGIA
     ===================================================================== */
  const tabT = $('tabTerra'), tabC = $('tabCorpo');
  function selTab(t) {
    [tabT, tabC].forEach(b => { const on = b === t; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = !on; });
    if (t === tabT) { leyDraw(); Fairy.color([143, 211, 195]); Fairy.go($('leyCanvas'), .9, .1); stopNB(); }
    else { Fairy.color([255, 214, 130]); Fairy.go(ndMap, 1.05, .1); }
  }
  [tabT, tabC].forEach(b => { b.addEventListener('click', () => selTab(b)); b.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const o = b === tabT ? tabC : tabT; selTab(o); o.focus(); } }); });
  // mapa ilustrativo com pontos sorteados e alinhamentos encontrados
  let leyPts = [];
  const leyNew = () => { leyPts = Array.from({ length: 24 }, () => [.06 + Math.random() * .88, .06 + Math.random() * .88, Math.random() * 3 | 0]); leyDraw(); };
  function leyDraw() {
    const cv = $('leyCanvas'); if (!cv.clientWidth) return; const { ctx, W, H } = fit(cv);
    const g = ctx.createRadialGradient(W * .5, H * .5, 0, W * .5, H * .5, W * .75); g.addColorStop(0, '#1d2a2a'); g.addColorStop(1, '#0c1214');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(143,211,195,.08)'; for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(W * i / 8, 0); ctx.lineTo(W * i / 8, H); ctx.moveTo(0, H * i / 8); ctx.lineTo(W, H * i / 8); ctx.stroke(); }
    // procura trios quase colineares (tolerância de 0,8% do mapa)
    const P = leyPts, lines = [], tol = .0035;
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
      const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], L = Math.hypot(dx, dy); if (L < .25) continue;
      const on = [a, b];
      for (let c = 0; c < P.length; c++) { if (c === a || c === b) continue; const d = Math.abs(dx * (P[c][1] - P[a][1]) - dy * (P[c][0] - P[a][0])) / L; const tproj = ((P[c][0] - P[a][0]) * dx + (P[c][1] - P[a][1]) * dy) / (L * L); if (d < tol && tproj > -.4 && tproj < 1.4) on.push(c); }
      if (on.length >= 3 && !lines.some(l => on.filter(q => l.on.includes(q)).length >= 2)) lines.push({ a, b, on });
    }
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(242,196,109,.75)';
    lines.forEach(l => { const A = P[l.a], dx = P[l.b][0] - A[0], dy = P[l.b][1] - A[1]; const ts = l.on.map(q => (P[q][0] - A[0]) * dx + (P[q][1] - A[1]) * dy), t0 = Math.min(...ts) / (dx * dx + dy * dy), t1 = Math.max(...ts) / (dx * dx + dy * dy);
      ctx.beginPath(); ctx.moveTo((A[0] + dx * (t0 - .08)) * W, (A[1] + dy * (t0 - .08)) * H); ctx.lineTo((A[0] + dx * (t1 + .08)) * W, (A[1] + dy * (t1 + .08)) * H); ctx.stroke(); });
    P.forEach(p => {
      const x = p[0] * W, y = p[1] * H; ctx.fillStyle = ['#cfe8df', '#f2c46d', '#b9a8ff'][p[2]];
      ctx.beginPath(); if (p[2] === 0) ctx.arc(x, y, 4.5, 0, TAU); else if (p[2] === 1) { ctx.moveTo(x, y - 6); ctx.lineTo(x + 5, y + 4); ctx.lineTo(x - 5, y + 4); } else ctx.rect(x - 4, y - 4, 8, 8); ctx.fill();
    });
    ctx.fillStyle = 'rgba(207,232,223,.75)'; ctx.font = '12px Inter, sans-serif'; ctx.fillText('Ilustração com pontos sorteados (não é um mapa real)', 10, H - 10);
    $('leyCount').textContent = lines.length ? `${lines.length} alinhamento${lines.length > 1 ? 's' : ''} de 3 ou mais pontos surgiram por acaso.` : 'Nenhum alinhamento desta vez. Tente de novo.';
  }
  $('leyNew').addEventListener('click', () => { leyNew(); const c = centerOf($('leyCanvas')); Fairy.burst(c[0], c[1], 20); });
  addEventListener('resize', () => { if (!$('pTerra').hidden && $('v-linhas').hidden === false) leyDraw(); });
  // nadis no corpo
  const ndMap = $('ndMap'), ndSvg = silhouette(ndMap, 'bgNd');
  const Y = [204, 180, 152, 120, 88, 50];
  const nadiPath = side => { let d = `M100 ${Y[0]}`; for (let i = 0; i < Y.length - 1; i++) { const cx = 100 + side * (i % 2 ? -1 : 1) * 26; d += ` Q${cx} ${(Y[i] + Y[i + 1]) / 2} 100 ${Y[i + 1]}`; } return d; };
  const NADI = [
    { id: 'ida', nome: 'Ida', hex: '#9cc4e8', d: nadiPath(-1), txt: 'Canal lunar, do lado esquerdo. Na tradição, é associada à calma, à receptividade e ao resfriamento, e termina na narina esquerda.' },
    { id: 'pingala', nome: 'Pingala', hex: '#f0a35c', d: nadiPath(1), txt: 'Canal solar, do lado direito. É associada à atividade, ao calor e à energia de ação, e termina na narina direita.' },
    { id: 'sushumna', nome: 'Sushumna', hex: '#f2c46d', d: 'M100 206 L100 26', txt: 'Canal central, ao longo da coluna, da base até o topo da cabeça. Ida e Pingala se cruzam em volta dele, nos pontos dos chakras.' }
  ];
  NADI.forEach(n => {
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', n.d); p.setAttribute('class', 'nadi'); p.setAttribute('stroke', n.hex); ndSvg.appendChild(p); n.p = p;
    const l = document.createElement('button'); l.type = 'button'; l.style.setProperty('--pc', n.hex); l.setAttribute('aria-pressed', 'false');
    l.innerHTML = `<i aria-hidden="true"></i>${n.nome}`; l.addEventListener('click', () => pickNadi(n)); $('ndList').appendChild(l); n.li = l;
  });
  const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '5'); dot.setAttribute('fill', '#fff6e0'); dot.style.filter = 'drop-shadow(0 0 6px #f2c46d)'; dot.style.display = 'none'; ndSvg.appendChild(dot);
  const ndIntro = `<h3>Nadis e meridianos</h3>
    <span class="lbl">Na tradição do yoga</span><p>As <b>nadis</b> são descritas como canais por onde circula o prana, a energia vital. Textos tradicionais falam em cerca de 72 mil nadis, das quais três são as principais: Ida, Pingala e Sushumna. Toque nelas para ver o caminho de cada uma.</p>
    <span class="lbl">Na medicina tradicional chinesa</span><p>Os <b>meridianos</b> são 12 canais principais por onde circularia o qi. Eles orientam a acupuntura e o do-in. Na reflexologia podal, que a Vanessa oferece, os pés são vistos como um mapa simbólico do corpo.</p>
    <span class="lbl">O que a ciência diz</span><p>Não foram identificadas estruturas anatômicas que correspondam às nadis ou aos meridianos. Práticas como a respiração consciente e a massagem, porém, podem ajudar no relaxamento e no bem-estar.</p>`;
  function pickNadi(n) {
    NADI.forEach(x => { const on = x === n; x.p.classList.toggle('on', on); x.li.setAttribute('aria-pressed', String(on)); });
    $('ndPanel').style.setProperty('--accent', n.hex);
    $('ndPanel').innerHTML = `<h3>${n.nome}</h3><p>${n.txt}</p><p class="note">Representação simbólica da tradição do yoga, não uma estrutura anatômica.</p><button class="btn line" type="button" id="ndBack">Ver introdução</button>`;
    $('ndBack').addEventListener('click', () => { NADI.forEach(x => { x.p.classList.remove('on'); x.li.setAttribute('aria-pressed', 'false'); }); $('ndPanel').innerHTML = ndIntro; });
    Fairy.color(hex2rgb(n.hex)); Sound.chime(n.id === 'ida' ? 293.66 : n.id === 'pingala' ? 392 : 329.63, .35);
  }
  // respiração alternada (Nadi Shodhana), 4 tempos por fase
  let nb = null;
  const nStart = $('nStart'), nStop = $('nStop'), nBreath = $('nBreath'), nTxt = $('nBreathTxt');
  const PH = [['ida', 1, 'Tampe a narina direita e inspire pela esquerda'], ['pingala', -1, 'Tampe a esquerda e expire pela direita'], ['pingala', 1, 'Inspire pela direita'], ['ida', -1, 'Tampe a direita e expire pela esquerda']];
  function nbFrame(now) {
    if (!nb) return;
    const el = (now - nb.t0) / 1000, total = 4;
    if (el >= total) { nb.k++; if (nb.k >= PH.length * 5) return stopNB(true); nb.t0 = now; nbPhase(); }
    const ph = PH[nb.k % PH.length], n = NADI.find(x => x.id === ph[0]), L = n.p.getTotalLength(), u = Math.min(1, el / total);
    const pt = n.p.getPointAtLength((ph[1] > 0 ? u : 1 - u) * L); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
    nb.raf = requestAnimationFrame(nbFrame);
  }
  function nbPhase() {
    const ph = PH[nb.k % PH.length]; nTxt.textContent = `${ph[2]} (ciclo ${Math.floor(nb.k / PH.length) + 1} de 5)`;
    NADI.forEach(x => x.p.classList.toggle('on', x.id === ph[0] || x.id === 'sushumna'));
    if (!isMotion()) { const n = NADI.find(x => x.id === ph[0]), pt = n.p.getPointAtLength(ph[1] > 0 ? n.p.getTotalLength() : 0); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); clearTimeout(nb.to); nb.to = setTimeout(() => { if (!nb) return; nb.k++; if (nb.k >= PH.length * 5) stopNB(true); else nbPhase(); }, 4000); }
  }
  function startNB() {
    nb = { k: 0, t0: performance.now(), raf: 0, to: 0 }; nStart.hidden = true; nStop.hidden = false; nBreath.hidden = false; dot.style.display = '';
    $('ndPanel').innerHTML = `<h3>Respiração alternada</h3><p>Conhecida no yoga como Nadi Shodhana. Use o polegar e o anelar da mão direita para tampar uma narina de cada vez e acompanhe o ponto de luz: quatro tempos para inspirar, quatro para expirar.</p><p class="note">Respire sem forçar. Se sentir tontura, pare e volte a respirar normalmente. Evite a prática com o nariz entupido.</p>`;
    nbPhase(); if (isMotion()) nb.raf = requestAnimationFrame(nbFrame); nStop.focus();
  }
  function stopNB(done) {
    if (!nb) return; cancelAnimationFrame(nb.raf); clearTimeout(nb.to); nb = null; dot.style.display = 'none';
    nStart.hidden = false; nStop.hidden = true; nTxt.textContent = ''; nBreath.hidden = true; NADI.forEach(x => x.p.classList.remove('on'));
    if (done === true) { $('ndPanel').innerHTML = '<h3>Muito bem</h3><p>Cinco ciclos completos. Volte a respirar naturalmente e repare como o corpo está agora.</p>'; Fairy.circle(); }
    nStart.focus();
  }
  nStart.addEventListener('click', startNB); nStop.addEventListener('click', () => stopNB());
  enter.linhas = () => { Fairy.pulse(0, 0); $('ndPanel').innerHTML = ndIntro; if (!leyPts.length) leyNew(); selTab(tabT.getAttribute('aria-selected') === 'true' ? tabT : tabC); };
  leave.linhas = () => stopNB();

  /* =====================================================================
     SONS
     ===================================================================== */
  const ILL = {
    bowl: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 18h30a15 13 0 0 1-30 0z"/><ellipse cx="20" cy="18" rx="15" ry="3"/><path d="M14 9c1-2 3-2 4 0M22 6c1-2 3-2 4 0" stroke-linecap="round"/></svg>',
    bell: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 4h20"/><path d="M13 4v20M20 4v26M27 4v16"/><circle cx="13" cy="26" r="2.5"/><circle cx="20" cy="32" r="2.5"/><circle cx="27" cy="22" r="2.5"/></svg>',
    water: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 16c4-4 8 4 12 0s8 4 12 0 6 2 8 0M4 24c4-4 8 4 12 0s8 4 12 0 6 2 8 0M4 32c4-4 8 4 12 0s8 4 12 0 6 2 8 0"/></svg>',
    rain: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M11 18a7 7 0 0 1 2-13.6A9 9 0 0 1 30 8a6 6 0 0 1-1 12H12"/><path d="M13 25l-2 5M20 25l-2 5M27 25l-2 5M16 32l-1 3M23 32l-1 3"/></svg>',
    wind: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 14h20a5 5 0 1 0-5-5M4 22h28a5 5 0 1 1-5 5M4 30h14"/></svg>',
    bird: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 24c6 0 10-4 12-10 2 4 6 6 10 6l6-4-4 8c-2 6-8 10-16 10-4 0-8-2-8-10z"/><circle cx="28" cy="18" r=".8" fill="currentColor"/></svg>',
    tree: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M20 36V20M14 12a6 6 0 0 1 12 0 6 6 0 0 1 2 11H12a6 6 0 0 1 2-11zM8 36h24"/></svg>'
  };
  const pick = a => a[(Math.random() * a.length) | 0];
  function chimeOn(ac, out, f, v, t0) {
    for (const [m, k] of [[1, 1], [2.76, .28], [5.4, .08]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * k, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + 2.4); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 2.5); }
  }
  const SNDS = [
    { id: 'cristal', cat: 'Tigelas de cristal', nome: 'Tigela de cristal', c: '#cfe3ff', ill: 'bowl', desc: 'Som puro, ressonante e muito sustentado, com um leve “batimento” causado por vibrações quase iguais.',
      start(ac, out) { const f = 523.25, g = ac.createGain(); g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.5, ac.currentTime + 1.6); g.connect(out);
        const os = [[f, .6], [f * 1.004, .5], [f * 2.0, .12], [f * 3.01, .04]].map(([fr, a]) => { const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.value = fr; gg.gain.value = a; o.connect(gg); gg.connect(g); o.start(); return o; });
        return () => { g.gain.setTargetAtTime(0, ac.currentTime, .9); os.forEach(o => o.stop(ac.currentTime + 4)); }; } },
    { id: 'tibetana', cat: 'Tigelas tibetanas', nome: 'Tigela tibetana · fricção', c: '#f2c46d', ill: 'bowl', desc: 'Ao passar o bastão pela borda, a tigela “canta”: um som metálico, cheio de harmônicos que ondulam devagar.',
      extra: { label: 'Bater uma vez', fn(ac, out) { const t0 = ac.currentTime, f = 196; [[1, .7, 7], [2.71, .35, 5], [5.12, .15, 3], [8.0, .06, 2]].forEach(([m, a, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0 + .005); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + .1); }); } },
      start(ac, out) { const f = 196, g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.4, ac.currentTime + 2.5);
        lfo.frequency.value = .35; lg.gain.value = .15; lfo.connect(lg); lg.connect(g.gain); lfo.start(); g.connect(out);
        const os = [[f, .5], [f * 2.71, .3], [f * 2.715, .25], [f * 5.12, .08]].map(([fr, a]) => { const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.value = fr; gg.gain.value = a; o.connect(gg); gg.connect(g); o.start(); return o; });
        return () => { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, 1); [...os, lfo].forEach(o => o.stop(ac.currentTime + 5)); }; } },
    { id: 'sinos', cat: 'Sinos e chimes', nome: 'Sinos de vento', c: '#ffdf9e', ill: 'bell', desc: 'Sons delicados e curtos, em notas que combinam entre si. São os mesmos que acompanham a fada.',
      start(ac, out) { let on = true, t; const go = () => { if (!on) return; chimeOn(ac, out, pick([784, 880, 1046.5, 1174.66, 1318.5, 1568]), .35, ac.currentTime); t = setTimeout(go, 400 + Math.random() * 1100); }; go(); return () => { on = false; clearTimeout(t); }; } },
    { id: 'agua', cat: 'Natureza', nome: 'Riacho', c: '#7fb6f0', ill: 'water', desc: 'Água corrente sobre pedras: um chiado suave que muda o tempo todo.',
      start(ac, out) { const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = .9; const g = ac.createGain(); g.gain.value = .3;
        s.connect(bp); bp.connect(g); g.connect(out); s.start(); const iv = setInterval(() => { g.gain.setTargetAtTime(.18 + Math.random() * .3, ac.currentTime, .08); bp.frequency.setTargetAtTime(900 + Math.random() * 1500, ac.currentTime, .1); }, 140);
        return () => { clearInterval(iv); g.gain.setTargetAtTime(0, ac.currentTime, .3); s.stop(ac.currentTime + 1.5); }; } },
    { id: 'chuva', cat: 'Natureza', nome: 'Chuva', c: '#9fb8d8', ill: 'rain', desc: 'Chuva constante com gotas aparecendo aqui e ali.',
      start(ac, out) { const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; const g = ac.createGain(); g.gain.value = .22;
        s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); s.start(); let on = true, t;
        const drop = () => { if (!on) return; const d = ac.createBufferSource(); d.buffer = noise(ac); const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2000 + Math.random() * 3000; bp.Q.value = 6; const dg = ac.createGain(), t0 = ac.currentTime;
          dg.gain.setValueAtTime(.5, t0); dg.gain.exponentialRampToValueAtTime(.001, t0 + .05); d.connect(bp); bp.connect(dg); dg.connect(out); d.start(t0, Math.random()); d.stop(t0 + .06); t = setTimeout(drop, 30 + Math.random() * 140); }; drop();
        return () => { on = false; clearTimeout(t); g.gain.setTargetAtTime(0, ac.currentTime, .3); s.stop(ac.currentTime + 1.5); }; } },
    { id: 'vento', cat: 'Natureza', nome: 'Vento', c: '#c8d6d0', ill: 'wind', desc: 'Rajadas suaves que sobem e descem, como numa tarde no campo.',
      start(ac, out) { const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 1.4;
        const l1 = ac.createOscillator(), l1g = ac.createGain(); l1.frequency.value = .07; l1g.gain.value = 280; l1.connect(l1g); l1g.connect(bp.frequency);
        const g = ac.createGain(); g.gain.value = .35; const l2 = ac.createOscillator(), l2g = ac.createGain(); l2.frequency.value = .11; l2g.gain.value = .2; l2.connect(l2g); l2g.connect(g.gain);
        s.connect(bp); bp.connect(g); g.connect(out); s.start(); l1.start(); l2.start();
        return () => { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .4); [s, l1, l2].forEach(o => o.stop(ac.currentTime + 2)); }; } },
    { id: 'passaros', cat: 'Natureza', nome: 'Pássaros', c: '#9fd0a8', ill: 'bird', desc: 'Cantos curtos e espaçados, como numa manhã tranquila.',
      start(ac, out) { let on = true, t; const chirp = (t0, f) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 1.5, t0 + .06); o.frequency.exponentialRampToValueAtTime(f * 1.15, t0 + .12);
          g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.12, t0 + .015); g.gain.exponentialRampToValueAtTime(.001, t0 + .14); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + .15); };
        const sing = () => { if (!on) return; const t0 = ac.currentTime, f = 2400 + Math.random() * 1600, n = 1 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) chirp(t0 + i * .16, f * (1 + (Math.random() - .5) * .1)); t = setTimeout(sing, 500 + Math.random() * 2200); }; sing();
        return () => { on = false; clearTimeout(t); }; } },
    { id: 'floresta', cat: 'Natureza', nome: 'Floresta', c: '#6fb88a', ill: 'tree', desc: 'Vento leve nas folhas com pássaros ao fundo.',
      start(ac, out) { const g1 = ac.createGain(); g1.gain.value = .5; g1.connect(out); const g2 = ac.createGain(); g2.gain.value = .6; g2.connect(out);
        const a = SNDS.find(x => x.id === 'vento').start(ac, g1), b = SNDS.find(x => x.id === 'passaros').start(ac, g2); return () => { a(); b(); }; } }
  ];
  const sGrid = $('sGrid');
  SNDS.forEach(sd => {
    const card = document.createElement('article'); card.className = 'snd'; card.style.setProperty('--sc', sd.c);
    card.innerHTML = `<div class="snd-top"><div class="snd-ill" aria-hidden="true">${ILL[sd.ill]}</div><div><span class="cat">${sd.cat}</span><h3>${sd.nome}</h3></div></div><p>${sd.desc}</p>
      <div class="row"><button class="btn gold" type="button" aria-pressed="false">▶ Tocar</button>${sd.extra ? `<button class="btn line" type="button">${sd.extra.label}</button>` : ''}</div>
      <div class="ctl"><label>Volume <output>50%</output></label><input type="range" min="0" max="100" step="5" value="50" aria-label="Volume de ${sd.nome}"></div>`;
    const [play, ex] = card.querySelectorAll('button'), vol = card.querySelector('input'), out = card.querySelector('output');
    let stopFn = null, gain = null;
    const level = () => vol.value / 100 * .3;
    const ensureGain = ac => { if (!gain) { gain = ac.createGain(); gain.gain.value = level(); gain.connect(ac.destination); } return gain; };
    const stop = () => { if (stopFn) { stopFn(); stopFn = null; } play.textContent = '▶ Tocar'; play.setAttribute('aria-pressed', 'false'); card.classList.remove('on'); };
    sd.stop = stop;
    play.addEventListener('click', () => {
      if (stopFn) return stop();
      const ac = Sound.ctx(); if (!ac) return;
      stopFn = sd.start(ac, ensureGain(ac)); play.textContent = '■ Pausar'; play.setAttribute('aria-pressed', 'true'); card.classList.add('on');
      Fairy.color(hex2rgb(sd.c)); Fairy.go(card, .92, .15); const c = centerOf(card.querySelector('.snd-ill')); Fairy.burst(c[0], c[1], 16);
    });
    if (ex) ex.addEventListener('click', () => { const ac = Sound.ctx(); if (!ac) return; sd.extra.fn(ac, ensureGain(ac)); Fairy.go(card, .92, .15); const c = centerOf(card.querySelector('.snd-ill')); Fairy.burst(c[0], c[1], 16); });
    vol.addEventListener('input', () => { out.textContent = vol.value + '%'; if (gain) gain.gain.setTargetAtTime(level(), gain.context.currentTime, .05); });
    sGrid.appendChild(card);
  });
  const stopAllSounds = () => SNDS.forEach(s => s.stop && s.stop());
  $('sStopAll').addEventListener('click', stopAllSounds); STOP.push(stopAllSounds);
  enter.sons = () => { Fairy.pulse(0, 0); Fairy.color([159, 208, 168]); Fairy.go($('sStopAll'), 3.2, .2); };
  leave.sons = stopAllSounds;

  /* =====================================================================
     MANDALAS
     ===================================================================== */
  const PAL = { dourado: ['#f2c46d', '#ffe3a3', '#d9963a', '#fff4d6', '#e8a95c'], azul: ['#7fb6f0', '#bfe0ff', '#4f8fe0', '#e6f3ff', '#8fd3c3'], violeta: ['#b48be6', '#e5d1ff', '#8a5cc7', '#f6ecff', '#e79ac0'], chakras: ['#e0493f', '#f08a3c', '#f2cf4a', '#5fb57a', '#4f8fe0', '#5b5fc7', '#a46fd6'] };
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const md = { div: 12, lay: 6, hz: 432, spd: .3, seed: 1618, pal: 'dourado', gold: true, layers: [], build: 0, t: 0, hover: -1, tone: null, amp: 0 };
  const mdCv = $('mdCanvas');
  function mdGen() {
    const r = mulberry(md.seed), L = md.lay, types = ['petal', 'ring', 'dots', 'arcs', 'tri', 'lotus'], harm = 1 + Math.floor(md.hz / 250), pal = PAL[md.pal];
    md.layers = Array.from({ length: L }, (_, i) => ({
      type: i === 0 ? 'ring' : types[(r() * types.length) | 0], n: md.div * (r() < .3 ? 2 : 1) * (i === L - 1 ? 1 : 1), w: .5 + r() * .5,
      col: md.pal === 'chakras' ? pal[i % pal.length] : pal[(r() * pal.length) | 0], dir: r() < .5 ? -1 : 1, ph: r() * TAU, harm, fill: r() < .45
    }));
    md.build = isMotion() ? 0 : L; $('mdSeedOut').textContent = md.seed; $('mdSeed').value = md.seed;
    mdCv.setAttribute('aria-label', `Mandala com ${md.div} divisões, ${L} camadas, paleta ${md.pal}${md.gold ? ', raios na proporção áurea' : ''}`);
  }
  function radii() { const L = md.lay; return Array.from({ length: L + 1 }, (_, i) => i === 0 ? 0 : md.gold ? Math.pow(1 / PHI, L - i) : i / L); }
  function mdDraw(dt) {
    const { ctx, W, H } = fit(mdCv), R = Math.min(W, H) * .46, cx = W / 2, cy = H / 2;
    md.t += dt * (.2 + md.spd * 1.6); if (md.build < md.lay) md.build = Math.min(md.lay, md.build + dt * 2.4);
    if (md.tone) md.amp = lerp(md.amp, md.tone.level(), .2); else md.amp *= .9;
    const pulse = 1 + (isMotion() ? .025 * Math.sin(md.t * TAU * md.hz / 432 * .5) + md.amp * .06 : 0);
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.3); bg.addColorStop(0, '#1b1433'); bg.addColorStop(1, '#0b0a18'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const rs = radii();
    ctx.save(); ctx.translate(cx, cy); ctx.scale(pulse, pulse); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    md.layers.forEach((Ly, i) => {
      if (i >= Math.ceil(md.build)) return;
      const frac = i < Math.floor(md.build) ? 1 : md.build - i, r0 = rs[i] * R, r1 = rs[i + 1] * R, n = Ly.n, k = Math.max(1, Math.ceil(frac * n));
      const hl = md.hover === i ? 1.7 : 1, rot = Ly.ph + (isMotion() ? md.t * .15 * Ly.dir * (1 - i / (md.lay + 1)) : 0);
      ctx.strokeStyle = Ly.col; ctx.fillStyle = Ly.col; ctx.lineWidth = 1.3;
      if (Ly.type === 'ring') { ctx.globalAlpha = .7 * hl; ctx.beginPath(); ctx.arc(0, 0, r1, 0, TAU * frac); ctx.stroke(); }
      for (let j = 0; j < k; j++) {
        ctx.save(); ctx.rotate(rot + j * TAU / n);
        const mid = (r0 + r1) / 2, span = Math.min((r1 - r0) * .45 * Ly.w, mid * Math.sin(Math.PI / n) * 1.1);
        ctx.globalAlpha = .55 * hl; ctx.beginPath();
        if (Ly.type === 'petal' || Ly.type === 'lotus') {
          ctx.moveTo(r0, 0); ctx.quadraticCurveTo(mid, span, r1, 0); ctx.quadraticCurveTo(mid, -span, r0, 0);
          if (Ly.type === 'lotus') { ctx.moveTo(r0 + (r1 - r0) * .2, 0); ctx.lineTo(r1 * .96, 0); }
          for (let h = 1; h < Ly.harm; h++) { const rr = r0 + (r1 - r0) * h / Ly.harm; ctx.moveTo(rr + 2, 0); ctx.arc(rr, 0, 2, 0, TAU); }
        } else if (Ly.type === 'dots') { ctx.arc(mid, 0, Math.max(1.5, (r1 - r0) * .16), 0, TAU); for (let h = 1; h < Ly.harm; h++) { ctx.moveTo(mid + (r1 - r0) * .3 + 1.2, (h - Ly.harm / 2) * 4); ctx.arc(mid + (r1 - r0) * .3, (h - Ly.harm / 2) * 4, 1.2, 0, TAU); } }
        else if (Ly.type === 'arcs') { ctx.arc(r0, 0, r1 - r0, -Math.PI / n * 1.2, Math.PI / n * 1.2); }
        else if (Ly.type === 'tri') { ctx.moveTo(r1, 0); ctx.lineTo(r0, span); ctx.lineTo(r0, -span); ctx.closePath(); }
        else { ctx.arc(r1, 0, Math.max(1.5, (r1 - r0) * .12), 0, TAU); }
        if (Ly.fill) { ctx.globalAlpha = .12 * hl; ctx.fill(); ctx.globalAlpha = .55 * hl; }
        ctx.stroke(); ctx.restore();
      }
    });
    ctx.globalAlpha = .9; const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, R * .08); cg.addColorStop(0, '#fff6e0'); cg.addColorStop(1, 'rgba(255,246,224,0)'); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, R * .08, 0, TAU); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const mdLoop = loop(mdDraw);
  const mdRedraw = (regen, burst) => { if (regen) mdGen(); mdLoop.redraw(); if (burst) { const c = centerOf(mdCv); Fairy.burst(c[0], c[1], 30); } };
  const bindRange = (id, key, f, regen = true, fmtOut = v => v) => $(id).addEventListener('input', e => { md[key] = f(+e.target.value); $(id + 'Out').textContent = fmtOut(e.target.value); if (key === 'hz' && md.tone) md.tone.set(md.hz); mdRedraw(regen); });
  bindRange('mdDiv', 'div', v => v); bindRange('mdLay', 'lay', v => v); bindRange('mdHz', 'hz', v => v, true, v => v + ' Hz'); bindRange('mdSpd', 'spd', v => v / 100, false, v => v + '%'); bindRange('mdSeed', 'seed', v => v);
  document.querySelectorAll('#mdPal button').forEach(b => b.addEventListener('click', () => { md.pal = b.dataset.p; document.querySelectorAll('#mdPal button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); mdRedraw(true, true); }));
  $('mdGold').addEventListener('click', () => { md.gold = !md.gold; $('mdGold').setAttribute('aria-pressed', String(md.gold)); mdRedraw(true); });
  $('mdNew').addEventListener('click', () => { md.seed = 1 + (Math.random() * 9998 | 0); mdRedraw(true, true); });
  const mdToneStop = () => { if (md.tone) { md.tone.stop(); md.tone = null; } $('mdSound').setAttribute('aria-pressed', 'false'); $('mdSound').textContent = 'Ouvir com a frequência'; };
  $('mdSound').addEventListener('click', () => { if (md.tone) return mdToneStop(); md.tone = tone(md.hz, 'sine', .05); if (md.tone) { $('mdSound').setAttribute('aria-pressed', 'true'); $('mdSound').textContent = '■ Parar som'; } });
  $('mdSave').addEventListener('click', () => {
    const was = md.build; md.build = md.lay; mdDraw(0); md.build = was;
    mdCv.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `mandala-${md.seed}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  });
  mdCv.addEventListener('pointermove', e => { const r = mdCv.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (Math.min(r.width, r.height) * .46 * (1 + 0)); const rs = radii(); md.hover = rs.findIndex((v, i) => i > 0 && d <= v) - 1; mdLoop.redraw(); });
  mdCv.addEventListener('pointerleave', () => { md.hover = -1; mdLoop.redraw(); });
  STOP.push(mdToneStop);
  enter.mandalas = () => { Fairy.pulse(0, 0); Fairy.color(hex2rgb(PAL[md.pal][0])); Fairy.go(mdCv, .88, .12); mdGen(); mdLoop.start(); setTimeout(() => { const c = centerOf(mdCv); Fairy.burst(c[0], c[1], 30); }, 600); };
  leave.mandalas = () => { mdLoop.stop(); mdToneStop(); };

  /* =====================================================================
     GEOMETRIA SAGRADA
     ===================================================================== */
  const fib = n => { const a = [1, 1]; while (a.length < n) a.push(a[a.length - 1] + a[a.length - 2]); return a; };
  const GEO = [
    { id: 'flor', nome: 'Flor da Vida', aria: 'Dezenove círculos sobrepostos formando a Flor da Vida',
      m: 'São 19 círculos de mesmo tamanho, cada um com o centro na borda dos vizinhos. Os centros formam uma rede de triângulos e hexágonos, um padrão de simetria de ordem 6.',
      n: 'O mesmo arranjo hexagonal aparece nos favos de mel e em bolhas de sabão encostadas, porque é um jeito eficiente de preencher espaço.',
      e: 'Em tradições esotéricas, a Flor da Vida é vista como símbolo da criação e da conexão entre todas as coisas. Ela aparece em arte decorativa de várias culturas antigas.' },
    { id: 'aurea', nome: 'Proporção áurea', aria: 'Retângulo áureo dividido em quadrados e retângulos cada vez menores',
      m: 'A proporção áurea (φ) vale aproximadamente 1,618. Um segmento está na proporção áurea quando a parte maior está para a menor assim como o todo está para a parte maior. Ao tirar um quadrado de um retângulo áureo, sobra outro retângulo áureo, infinitamente.',
      n: 'Aproximações de φ aparecem no arranjo de algumas sementes e folhas. Mas cuidado: muitas afirmações de que φ está “em tudo”, no corpo humano ou em obras famosas, são exageradas ou não se confirmam ao medir.',
      e: 'Para muitas tradições e artistas, φ simboliza harmonia e beleza. É usada em composição, design e arquitetura como uma referência estética, entre outras.' },
    { id: 'fib', nome: 'Fibonacci', aria: 'Quadrados com lados da sequência de Fibonacci e uma espiral passando por eles',
      m: 'Na sequência de Fibonacci, cada termo, a partir dos dois primeiros, é a soma dos dois anteriores. Quadrados com esses lados formam retângulos cada vez mais próximos do retângulo áureo, e arcos dentro deles desenham a espiral de Fibonacci, uma aproximação da espiral áurea.',
      n: 'Números de Fibonacci aparecem na contagem de espirais de girassóis, pinhas e abacaxis, em muitos (não em todos) os casos.',
      e: 'A espiral é lida em várias tradições como símbolo de crescimento, evolução e movimento da vida.' },
    { id: 'metatron', nome: 'Cubo de Metatron', aria: 'Treze círculos com todos os centros ligados por linhas retas',
      m: 'É formado por 13 círculos (o chamado Fruto da Vida) com todos os centros ligados por 78 linhas retas. Nessas linhas é possível enxergar projeções planas de sólidos geométricos, como o cubo e o octaedro.',
      n: 'Não é uma forma encontrada diretamente na natureza; é uma construção geométrica feita com régua e compasso.',
      e: 'Em determinadas tradições esotéricas, leva o nome do arcanjo Metatron e é visto como um símbolo de proteção e equilíbrio, que conteria todas as formas da criação.' },
    { id: 'fractal', nome: 'Fractais', aria: 'Árvore fractal em que cada galho se divide em dois galhos menores',
      m: 'Fractais são formas autossimilares: um pedaço, ampliado, se parece com o todo. Esta árvore repete uma regra simples, cada galho se divide em dois menores, várias vezes.',
      n: 'Padrões parecidos aparecem em árvores, samambaias, rios, raios, brócolis-romanesco e nos vasos sanguíneos, sempre até um certo limite de tamanho.',
      e: 'Para muitas pessoas, os fractais simbolizam a ideia de que o todo se reflete em cada parte, o pequeno espelhando o grande.' }
  ];
  const geo = { cur: GEO[0], t: 0, depth: 9, ang: 25 };
  const geoCv = $('geoCanvas'), geoTabs = $('geoTabs');
  GEO.forEach((g, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = g.nome; b.setAttribute('aria-selected', String(i === 0)); b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener('click', () => geoSel(g)); b.addEventListener('keydown', e => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { const n = GEO[(i + k + GEO.length) % GEO.length]; geoSel(n); n.btn.focus(); } }); geoTabs.appendChild(b); g.btn = b; });
  function geoSel(g) {
    geo.cur = g; geo.t = isMotion() ? 0 : 1; GEO.forEach(x => { x.btn.setAttribute('aria-selected', String(x === g)); x.btn.tabIndex = x === g ? 0 : -1; });
    geoCv.setAttribute('aria-label', g.aria);
    let extra = '';
    if (g.id === 'aurea') { const f = fib(14); extra = `<span class="lbl">Razões entre termos seguidos de Fibonacci se aproximam de φ</span><div class="chips">${[3, 5, 8, 12].map(i => `<span>${f[i + 1]}/${f[i]} = ${fmt(f[i + 1] / f[i], 4)}</span>`).join('')}<span>φ ≈ 1,6180</span></div>`; }
    if (g.id === 'fib') extra = `<div class="chips">${fib(14).map(v => `<span>${v}</span>`).join('')}<span>…</span></div>`;
    $('geoPanel').innerHTML = `<h3>${g.nome}</h3>${extra}<div class="geo-blocks"><div class="m"><strong>Matemática</strong><p>${g.m}</p></div><div class="n"><strong>Na natureza</strong><p>${g.n}</p></div><div class="e"><strong>Interpretação espiritual</strong><p>${g.e}</p></div></div>`;
    $('geoCtl').innerHTML = g.id === 'fractal' ? `<div class="ctl"><label for="frD">Níveis de repetição <output id="frDOut">${geo.depth}</output></label><input id="frD" type="range" min="1" max="11" value="${geo.depth}"></div><div class="ctl"><label for="frA">Ângulo dos galhos <output id="frAOut">${geo.ang}°</output></label><input id="frA" type="range" min="10" max="60" value="${geo.ang}"></div>` : '';
    if (g.id === 'fractal') { $('frD').addEventListener('input', e => { geo.depth = +e.target.value; $('frDOut').textContent = geo.depth; geo.t = 1; geoLoop.redraw(); }); $('frA').addEventListener('input', e => { geo.ang = +e.target.value; $('frAOut').textContent = geo.ang + '°'; geo.t = 1; geoLoop.redraw(); }); }
    Fairy.color([214, 179, 255]); const c = centerOf(geoCv); Fairy.burst(c[0], c[1], 18); geoLoop.redraw();
  }
  function geoDraw(dt) {
    const { ctx, W, H } = fit(geoCv), S = Math.min(W, H), cx = W / 2, cy = H / 2;
    geo.t = Math.min(1, geo.t + dt / 3.2); const t = geo.t, g = geo.cur.id;
    ctx.fillStyle = '#0d0b1c'; ctx.fillRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const glowStroke = (w, col) => { ctx.strokeStyle = col; ctx.globalAlpha = .25; ctx.lineWidth = w * 3.5; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = w; ctx.stroke(); };
    if (g === 'flor' || g === 'metatron') {
      const pts = [];
      if (g === 'flor') { const r = S * .13; pts.push([0, 0]); for (let k = 0; k < 6; k++) pts.push([Math.cos(k * TAU / 6) * r, Math.sin(k * TAU / 6) * r]); for (let k = 0; k < 6; k++) { pts.push([Math.cos(k * TAU / 6 + TAU / 12) * r * Math.sqrt(3), Math.sin(k * TAU / 6 + TAU / 12) * r * Math.sqrt(3)]); pts.push([Math.cos(k * TAU / 6) * r * 2, Math.sin(k * TAU / 6) * r * 2]); }
        const n = pts.length, per = 1 / (n + 2);
        pts.forEach((p, i) => { const u = clamp((t - i * per) / per * 1.5, 0, 1); if (u <= 0) return; ctx.beginPath(); ctx.arc(cx + p[0], cy + p[1], r, -Math.PI / 2, -Math.PI / 2 + TAU * u); glowStroke(1.4, '#f2c46d'); });
        const u = clamp((t - n * per) / (per * 2), 0, 1); if (u > 0) { ctx.beginPath(); ctx.arc(cx, cy, r * 3, -Math.PI / 2, -Math.PI / 2 + TAU * u); glowStroke(2, '#ffdf9e'); }
      } else {
        const r = S * .065, d = r * 2; pts.push([0, 0]); for (let k = 0; k < 6; k++) pts.push([Math.cos(k * TAU / 6 - Math.PI / 2) * d, Math.sin(k * TAU / 6 - Math.PI / 2) * d]); for (let k = 0; k < 6; k++) pts.push([Math.cos(k * TAU / 6 - Math.PI / 2) * d * 2, Math.sin(k * TAU / 6 - Math.PI / 2) * d * 2]);
        const u1 = clamp(t / .35, 0, 1); pts.forEach((p, i) => { const u = clamp(u1 * 13 - i, 0, 1); if (u <= 0) return; ctx.beginPath(); ctx.arc(cx + p[0], cy + p[1], r, 0, TAU * u); glowStroke(1.3, '#d6b3ff'); });
        const lines = []; for (let a = 0; a < 13; a++) for (let b = a + 1; b < 13; b++) lines.push([a, b]);
        const nL = Math.floor(clamp((t - .35) / .6, 0, 1) * lines.length);
        ctx.beginPath(); for (let i = 0; i < nL; i++) { const A = pts[lines[i][0]], B = pts[lines[i][1]]; ctx.moveTo(cx + A[0], cy + A[1]); ctx.lineTo(cx + B[0], cy + B[1]); } ctx.strokeStyle = 'rgba(242,196,109,.55)'; ctx.lineWidth = 1; ctx.stroke();
      }
    } else if (g === 'aurea') {
      let w = S * .86, h = w / PHI, x = cx - w / 2, y = cy - h / 2; const steps = 9, shown = t * steps;
      ctx.strokeStyle = '#f2c46d'; ctx.lineWidth = 1.6; ctx.strokeRect(x, y, w, h);
      for (let i = 0; i < steps && i < shown; i++) {
        const a = clamp(shown - i, 0, 1); ctx.globalAlpha = a; let sq;
        switch (i % 4) {
          case 0: sq = [x, y, h, h]; x += h; w -= h; break;
          case 1: sq = [x, y, w, w]; y += w; h -= w; break;
          case 2: sq = [x + w - h, y, h, h]; w -= h; break;
          default: sq = [x, y + h - w, w, w]; h -= w;
        }
        ctx.fillStyle = `rgba(242,196,109,${.05 + .04 * (i % 2)})`; ctx.fillRect(...sq); ctx.strokeRect(...sq);
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#ffdf9e'; ctx.font = `600 ${Math.round(S * .045)}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('φ ≈ 1,618', cx, cy + S * .38); ctx.textAlign = 'start';
    } else if (g === 'fib') {
      const F = fib(9), sqs = [{ x: 0, y: 0, s: 1, d: 'start' }]; let box = { x0: 0, y0: 0, x1: 1, y1: 1 };
      const dirs = ['right', 'up', 'left', 'down'];
      for (let k = 1; k < F.length; k++) { const s = F[k], d = dirs[(k - 1) % 4]; let q;
        if (d === 'right') q = { x: box.x1, y: box.y0, s }; else if (d === 'up') q = { x: box.x0, y: box.y0 - s, s }; else if (d === 'left') q = { x: box.x0 - s, y: box.y0, s }; else q = { x: box.x0, y: box.y1, s };
        q.d = d; sqs.push(q); box = { x0: Math.min(box.x0, q.x), y0: Math.min(box.y0, q.y), x1: Math.max(box.x1, q.x + s), y1: Math.max(box.y1, q.y + s) }; }
      const sc = S * .88 / Math.max(box.x1 - box.x0, box.y1 - box.y0), ox = cx - (box.x0 + box.x1) / 2 * sc, oy = cy - (box.y0 + box.y1) / 2 * sc, shown = t * sqs.length;
      sqs.forEach((q, i) => {
        const a = clamp(shown - i, 0, 1); if (a <= 0) return; ctx.globalAlpha = a;
        const X = ox + q.x * sc, Yy = oy + q.y * sc, s = q.s * sc; ctx.strokeStyle = 'rgba(127,182,240,.7)'; ctx.lineWidth = 1.2; ctx.strokeRect(X, Yy, s, s);
        if (s > 18) { ctx.fillStyle = 'rgba(191,224,255,.85)'; ctx.font = `600 ${Math.round(Math.min(26, s * .25))}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.s, X + s / 2, Yy + s / 2); }
        const C = { start: [X + s, Yy, Math.PI / 2, Math.PI], right: [X, Yy, 0, Math.PI / 2], up: [X, Yy + s, -Math.PI / 2, 0], left: [X + s, Yy + s, Math.PI, Math.PI * 1.5], down: [X + s, Yy, Math.PI / 2, Math.PI] }[q.d];
        ctx.beginPath(); ctx.arc(C[0], C[1], s, C[2], C[2] + (C[3] - C[2]) * a);
        glowStroke(2, '#f2c46d');
      });
      ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    } else {
      const maxD = geo.depth, depthNow = t * maxD, a = geo.ang * Math.PI / 180;
      const branch = (x, y, len, ang, d) => {
        if (d > depthNow || d > maxD) return; const k = clamp(depthNow - d + 1, 0, 1), x2 = x + Math.cos(ang) * len * k, y2 = y + Math.sin(ang) * len * k;
        ctx.strokeStyle = `hsl(${40 + d * 22},70%,${62 + d * 2}%)`; ctx.lineWidth = Math.max(.6, (maxD - d + 1) * .9); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        if (k >= 1) { branch(x2, y2, len * .72, ang - a, d + 1); branch(x2, y2, len * .72, ang + a, d + 1); }
      };
      branch(cx, H * .94, S * .24, -Math.PI / 2, 1);
    }
  }
  const geoLoop = loop(geoDraw);
  $('geoReplay').addEventListener('click', () => { geo.t = isMotion() ? 0 : 1; geoLoop.redraw(); const c = centerOf(geoCv); Fairy.burst(c[0], c[1], 18); });
  enter.geometria = () => { Fairy.pulse(0, 0); Fairy.go(geoCv, .9, .1); geoSel(geo.cur); geoLoop.start(); };
  leave.geometria = () => geoLoop.stop();

  /* =====================================================================
     CIMÁTICA (placas de Chladni, modelo simplificado)
     ===================================================================== */
  const MODES = []; for (let n = 1; n <= 9; n++) for (let m = n + 1; m <= 10; m++) if ((n + m) % 2 === 1 || n % 2 === 1) MODES.push([n, m]);
  MODES.sort((A, B) => (A[0] ** 2 + A[1] ** 2) - (B[0] ** 2 + B[1] ** 2));
  const CM = MODES.slice(0, 16).map(([n, m]) => ({ n, m, hz: Math.round(22 * (n * n + m * m)) }));
  $('cmHz').max = CM.length - 1;
  const cmCv = $('cmCanvas');
  let cmMode = CM[4], cmP = null, cmTone = null;
  const cmN = () => (innerWidth < 700 ? 2600 : 5200);
  const cmReset = () => { const N = cmN(); cmP = new Float32Array(N * 2); for (let i = 0; i < N * 2; i++) cmP[i] = Math.random(); };
  const u = (x, y) => { const { n, m } = cmMode; return Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y); };
  function cmSet(i) {
    cmMode = CM[i]; $('cmHzOut').textContent = cmMode.hz + ' Hz'; $('cmHz').setAttribute('aria-valuetext', cmMode.hz + ' hertz');
    $('cmMode').textContent = `Modo (${cmMode.n}, ${cmMode.m}) em ${cmMode.hz} Hz ilustrativos. A areia vai se juntar nas linhas nodais deste modo.`;
    if (cmTone) cmTone.set(cmMode.hz);
    if (!isMotion()) cmSettle();
  }
  function cmSettle() { for (let k = 0; k < 160; k++) cmStep(1); cmLoop.redraw(); }
  function cmStep(power) {
    const N = cmP.length / 2;
    for (let i = 0; i < N; i++) { let x = cmP[2 * i], y = cmP[2 * i + 1]; const a = Math.abs(u(x, y)) * .035 * power; x += (Math.random() - .5) * a; y += (Math.random() - .5) * a; cmP[2 * i] = x < 0 ? -x : x > 1 ? 2 - x : x; cmP[2 * i + 1] = y < 0 ? -y : y > 1 ? 2 - y : y; }
  }
  function cmDraw(dt) {
    const { ctx, W, H } = fit(cmCv), S = Math.min(W, H) * .92, ox = (W - S) / 2, oy = (H - S) / 2;
    if (dt) for (let k = 0; k < 4; k++) cmStep(1);
    ctx.fillStyle = '#0d0b1c'; ctx.fillRect(0, 0, W, H);
    const pg = ctx.createLinearGradient(ox, oy, ox + S, oy + S); pg.addColorStop(0, '#2a2236'); pg.addColorStop(1, '#1a1426'); ctx.fillStyle = pg; ctx.fillRect(ox, oy, S, S);
    ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.strokeRect(ox + .5, oy + .5, S - 1, S - 1);
    ctx.fillStyle = '#f3dcae'; const N = cmP.length / 2;
    for (let i = 0; i < N; i++) ctx.fillRect(ox + cmP[2 * i] * S - .8, oy + cmP[2 * i + 1] * S - .8, 1.6, 1.6);
    if (cmTone) { const l = cmTone.level(); ctx.strokeStyle = `rgba(231,154,192,${.2 + l})`; ctx.lineWidth = 2; ctx.strokeRect(ox - 3, oy - 3, S + 6, S + 6); }
  }
  const cmLoop = loop(cmDraw);
  $('cmHz').addEventListener('input', e => { cmSet(+e.target.value); const c = centerOf(cmCv); Fairy.burst(c[0], c[1], 14); });
  $('cmShake').addEventListener('click', () => { cmReset(); if (!isMotion()) cmSettle(); else cmLoop.redraw(); const c = centerOf(cmCv); Fairy.burst(c[0], c[1], 24); });
  const cmToneStop = () => { if (cmTone) { cmTone.stop(); cmTone = null; } $('cmSound').setAttribute('aria-pressed', 'false'); $('cmSound').textContent = 'Ouvir a frequência'; };
  $('cmSound').addEventListener('click', () => { if (cmTone) return cmToneStop(); cmTone = tone(cmMode.hz, 'sine', .045); if (cmTone) { $('cmSound').setAttribute('aria-pressed', 'true'); $('cmSound').textContent = '■ Parar som'; } });
  STOP.push(cmToneStop);
  enter.cimatica = () => { Fairy.pulse(0, 0); Fairy.color([231, 154, 192]); Fairy.go(cmCv, .9, .08); if (!cmP) cmReset(); cmSet(+$('cmHz').value); cmLoop.start(); if (!isMotion()) cmSettle(); };
  leave.cimatica = () => { cmLoop.stop(); cmToneStop(); };
})();
