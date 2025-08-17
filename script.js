(function(){
  'use strict';

  // Utilidades
  const byId = (id) => document.getElementById(id);
  const gridM = byId('gridM');
  const gridR = byId('gridR');
  const p1 = byId('p1').querySelector('strong');
  const p2 = byId('p2').querySelector('strong');
  const turnoEl = byId('turno');
  const restartBtn = byId('restart');
  const levelBtns = Array.from(document.querySelectorAll('[data-level]'));

  let state = {
    level: 9,
    mCards: [],
    rCards: [],
    selectedM: null, // guarda objeto carta M selecionada
    selectedR: null, // guarda objeto carta R selecionada
    lock: false,
    scores: [0,0],
    player: 0 // 0 -> J1, 1 -> J2
  };

  function fisherYates(arr){
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildPairs(limit){
    const pairs = [];
    for(let a=2; a<=limit; a++){
      for(let b=a; b<=limit; b++){
        const value = a*b;
        pairs.push({a,b,value,expr:`${a} x ${b}`});
      }
    }
    return pairs;
  }

  function newGame(limit){
    state.level = limit;
    state.scores = [0,0];
    state.player = 0;
    state.selectedM = null;
    state.selectedR = null;
    state.lock = false;

    const pairs = buildPairs(limit);
    // Criar uma carta M e uma R para cada par (permitindo resultados repetidos)
    let m = pairs.map((p, idx)=> ({
      id: `M${idx}`,
      type: 'M',
      value: p.value,
      text: `${p.expr} = ${p.value}`,
      matched: false,
      revealed: false
    }));
    let r = pairs.map((p, idx)=> ({
      id: `R${idx}`,
      type: 'R',
      value: p.value,
      text: String(p.value),
      matched: false,
      revealed: false
    }));

    state.mCards = fisherYates(m);
    state.rCards = fisherYates(r);

    renderAll();
    updateScore();
  }

  function updateScore(){
    p1.textContent = state.scores[0];
    p2.textContent = state.scores[1];
    turnoEl.textContent = `Vez do Jogador ${state.player+1}`;
  }

  function renderAll(){
    renderGrid(gridM, state.mCards, 'm');
    renderGrid(gridR, state.rCards, 'r');
  }

  function renderGrid(container, cards, kind){
    container.innerHTML = '';
    cards.forEach(card => {
      if(card.matched) return; // removida do tabuleiro
      const div = document.createElement('div');
      div.className = `card ${kind} ${card.revealed ? 'revealed' : ''}`;
      div.setAttribute('data-id', card.id);
      const face = document.createElement('div');
      face.className = 'face';
      // Face: se revelada mostra conteúdo, se não mostra letra M/R (verso)
      face.textContent = card.revealed ? card.text : (card.type === 'M' ? 'M' : 'R');
      div.appendChild(face);
      div.addEventListener('click', () => onCardClick(card));
      container.appendChild(div);
    });
  }

  function onCardClick(card){
    if(state.lock || card.matched) return;

    if(card.type === 'M'){
      // Deve escolher M primeiro
      // Se já tem M selecionada, trocar pela nova
      revealCard(card, true);
      if(state.selectedM && state.selectedM.id !== card.id){
        // desrevela a anterior
        revealCard(state.selectedM, false);
      }
      state.selectedM = card;
      renderAll();
      return;
    }

    // card.type === 'R'
    if(!state.selectedM){
      // orientação: escolha M primeiro
      pulseColumnTitle('Multiplicações');
      return;
    }

    // Seleciona resultado e checa
    revealCard(card, true);
    state.selectedR = card;
    renderAll();

    checkMatch();
  }

  function pulseColumnTitle(which){
    // Efeito simples: muda título rapidamente para chamar atenção
    // (funciona sem dependências)
    const titles = document.querySelectorAll('.column h2');
    titles.forEach(t => {
      if(t.textContent.includes(which)){
        t.style.transition = 'transform .15s ease';
        t.style.transform = 'scale(1.03)';
        setTimeout(()=>{ t.style.transform = 'scale(1)'; }, 180);
      }
    });
  }

  function revealCard(card, show){
    card.revealed = !!show;
  }

  function checkMatch(){
    if(!state.selectedM || !state.selectedR) return;
    state.lock = true;

    const isMatch = state.selectedM.value === state.selectedR.value;
    setTimeout(() => {
      if(isMatch){
        // marcar como matched somente as selecionadas
        state.selectedM.matched = true;
        state.selectedR.matched = true;
        state.scores[state.player] += 1;
        // mantém a vez
      }else{
        // Fecha as duas
        revealCard(state.selectedM, false);
        revealCard(state.selectedR, false);
        // passa a vez
        state.player = state.player === 0 ? 1 : 0;
      }
      // limpar seleção
      state.selectedM = null;
      state.selectedR = null;
      state.lock = false;
      renderAll();
      updateScore();
      if(gameEnded()){
        announceWinner();
      }
    }, 650);
  }

  function gameEnded(){
    const remainingM = state.mCards.some(c => !c.matched);
    const remainingR = state.rCards.some(c => !c.matched);
    return !(remainingM || remainingR);
  }

  function announceWinner(){
    const [s1, s2] = state.scores;
    let msg = '';
    if(s1 > s2) msg = 'Fim de jogo! Vitória do Jogador 1.';
    else if(s2 > s1) msg = 'Fim de jogo! Vitória do Jogador 2.';
    else msg = 'Fim de jogo! Empate.';
    setTimeout(()=>{
      alert(msg);
    }, 100);
  }

  // Eventos UI
  restartBtn.addEventListener('click', () => newGame(state.level));
  levelBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const limit = parseInt(btn.dataset.level, 10);
      levelBtns.forEach(b => b.classList.remove('primary'));
      btn.classList.add('primary');
      newGame(limit);
    });
  });

  // Inicia no difícil (até 9) por padrão.
  newGame(9);

})();