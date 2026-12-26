function createRules({button,open,close,sfx}){
  const steps=[
    ['shop','Выбери «Заслон» в лавке.','Кость с перчаткой стоит 3 монеты.','Две единицы на столе. В лавке слева стоит кость с красной перчаткой.'],
    ['synergy','Поставь его между единицами.','Тройка даст щит средней кости.','Три кости с единицами соединены золотыми линиями. В центре стоит «Заслон».'],
    ['shield','Нажми «В бой».','Щит поглотит первый удар по «Заслону».','Враг атакует «Заслон». Щит вспыхивает, у кости остаются все 6 очков здоровья.']
  ];
  const book=document.createElement('dialog');
  book.id='arena-rules';
  book.setAttribute('aria-labelledby','arena-rules-title');
  book.innerHTML=`
    <div class="rules-top">
      <h2 id="arena-rules-title">Как играть <em>на Арене</em></h2>
      <button type="button" class="rules-close" aria-label="Закрыть правила" autofocus>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
      </button>
    </div>
    <div class="rules-film">
      <button type="button" class="rules-back" aria-label="Предыдущий кадр"><svg aria-hidden="true"><use href="#next"/></svg></button>
      <img alt="">
      <button type="button" class="rules-forward" aria-label="Следующий кадр"><svg aria-hidden="true"><use href="#next"/></svg></button>
    </div>
    <div class="rules-bottom">
      <p class="rules-caption" aria-live="polite" aria-atomic="true"><strong></strong><span></span></p>
      <div class="rules-play">
        <a href="./game/index.html" class="action" aria-describedby="arena-play-note"><svg aria-hidden="true"><use href="#play"/></svg>Играть</a>
        <p id="arena-play-note">В меню выбери «Арена»</p>
      </div>
    </div>`;
  document.body.append(book);
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-controls',book.id);
  const photo=book.querySelector('img'), film=book.querySelector('.rules-film');
  const portrait=matchMedia('(max-aspect-ratio: 4/5)');
  let index=0,swipe=null;
  function show(i){
    index=(i+steps.length)%steps.length;
    const [file,title,description,alt]=steps[index];
    photo.alt=alt;
    photo.src='art/arena/'+(portrait.matches?'m':'d')+'-'+file+'.webp';
    book.querySelector('.rules-caption strong').textContent=title;
    book.querySelector('.rules-caption span').textContent=description;
  }
  function turn(direction){
    show(index+direction);
    sfx('flip');
  }
  button.addEventListener('click',()=>{
    if(book.open)return;
    show(0);
    book.showModal();
    open();
    sfx('take');
  });
  portrait.addEventListener('change',()=>{if(book.open)show(index)});
  book.querySelector('.rules-close').onclick=()=>book.close();
  book.querySelector('.rules-back').onclick=()=>turn(-1);
  book.querySelector('.rules-forward').onclick=()=>turn(1);
  book.addEventListener('close',()=>{
    swipe=null;
    close();
    sfx('back');
  });
  book.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      turn(e.key==='ArrowRight'?1:-1);
    }
  });
  film.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.pointerType==='touch'&&!e.target.closest('button'))swipe=e;
  });
  film.addEventListener('pointercancel',()=>{swipe=null});
  film.addEventListener('pointerup',e=>{
    if(!swipe||e.pointerId!==swipe.pointerId)return;
    const dx=e.clientX-swipe.clientX,dy=e.clientY-swipe.clientY;
    swipe=null;
    if(Math.abs(dx)>Math.max(42,Math.abs(dy)*1.3))turn(dx<0?1:-1);
  });
  return book;
}
