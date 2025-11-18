// Script for static collaborative puzzles (3x3)
const IMAGES = {
  A: 'images/simsom.jpg',
  B: 'images/dragonball.jpg',
  C: 'images/pecados.jpg'
};
const PUZZLE_SIZE = 3; // 3x3
const PIECE_PIXELS = 360; // background-size

let state = {
  currentGroup: null,
  piecesPool: [] // objects {uid, srcId, pos, bg}
};

function uid(prefix='u'){ return prefix + Math.random().toString(36).slice(2,9); }

// create pieces for a processed image url
function createPiecesFor(srcId, url){
  const pieces = [];
  const step = PIECE_PIXELS / PUZZLE_SIZE;
  for(let r=0;r<PUZZLE_SIZE;r++){
    for(let c=0;c<PUZZLE_SIZE;c++){
      const pos = r*PUZZLE_SIZE + c;
      pieces.push({
        uid: uid('p_'),
        srcId,
        pos,
        bg: {url, posX: -c*step, posY: -r*step, size: `${PIECE_PIXELS}px ${PIECE_PIXELS}px`}
      });
    }
  }
  return pieces;
}

// prepare full pool from images (A,B,C)
function preparePool(){
  const pool = [];
  pool.push(...createPiecesFor('A', IMAGES.A));
  pool.push(...createPiecesFor('B', IMAGES.B));
  pool.push(...createPiecesFor('C', IMAGES.C));
  return pool;
}

// distribution: for each group take 6 own, 2 from next, 1 from other
function distribute(pool){
  const groups = ['A','B','C'];
  const trays = {A:[],B:[],C:[]};
  const poolCopy = pool.slice();
  function pickN(srcId,n){
    const picked=[];
    for(let i=poolCopy.length-1;i>=0 && picked.length<n;i--){
      if(poolCopy[i].srcId===srcId){ picked.push(poolCopy.splice(i,1)[0]); }
    }
    return picked;
  }
  groups.forEach((g,idx)=>{
    const own=g;
    const next=groups[(idx+1)%3];
    const other=groups[(idx+2)%3];
    let a = pickN(own,6);
    const b = pickN(next,2);
    const c = pickN(other,1);
    while(a.length<6 && poolCopy.length) a.push(poolCopy.pop());
    while(b.length<2 && poolCopy.length) b.push(poolCopy.pop());
    while(c.length<1 && poolCopy.length) c.push(poolCopy.pop());
    trays[g]=shuffle(a.concat(b,c));
  });
  // if leftovers, distribute
  while(poolCopy.length){
    const g = ['A','B','C'][Math.floor(Math.random()*3)];
    trays[g].push(poolCopy.pop());
  }
  return trays;
}

function shuffle(arr){ return arr.sort(()=>Math.random()-0.5); }

// render UI
function renderSelector(){
  document.querySelectorAll('.group-btn').forEach(b=>{
    b.addEventListener('click',()=>{
      const g=b.dataset.group;
      startGameFor(g);
    });
  });
  document.getElementById('btnBack').addEventListener('click',()=>{
    document.getElementById('game').classList.add('hidden');
    document.querySelector('.selector').classList.remove('hidden');
  });
  document.getElementById('btnReset').addEventListener('click',()=>{ if(state.currentGroup) startGameFor(state.currentGroup); });
  document.getElementById('btnCheck').addEventListener('click', checkBoards);
}

function startGameFor(group){
  state.currentGroup=group;
  document.getElementById('currentGroup').textContent = `Grupo ${group}`;
  document.getElementById('game').classList.remove('hidden');
  document.querySelector('.selector').classList.add('hidden');
  // prepare pieces
  const pool = preparePool();
  const trays = distribute(pool);
  state.trays = trays;
  renderBoards(trays);
}

function renderBoards(trays){
  // main board (for current group)
  const board = document.getElementById('board');
  board.innerHTML='';
  for(let i=0;i<PUZZLE_SIZE*PUZZLE_SIZE;i++){
    const slot = document.createElement('div');
    slot.className='slot';
    slot.dataset.slotIndex = i;
    slot.addEventListener('dragover',e=>e.preventDefault());
    slot.addEventListener('drop', onDropToSlot);
    board.appendChild(slot);
  }
  // tray for current group
  const tray = document.getElementById('tray'); tray.innerHTML='';
  trays[state.currentGroup].forEach(p=>{
    const div=document.createElement('div');
    div.className='piece'; div.draggable=true;
    div.dataset.uid=p.uid; div.dataset.srcId=p.srcId; div.dataset.pos=p.pos;
    div.style.backgroundImage = `url('${p.bg.url}')`;
    div.style.backgroundPosition = `${p.bg.posX}px ${p.bg.posY}px`;
    div.style.backgroundSize = p.bg.size;
    div.addEventListener('dragstart', onDragStart);
    div.addEventListener('dblclick', ()=>{ /* optional: return logic */ });
    tray.appendChild(div);
  });
  // mini boards for quick view
  ['A','B','C'].forEach(id=>{
    const mini = document.getElementById('mini'+id);
    mini.innerHTML='';
    const miniPieces = createPiecesForView(trays[id]);
    miniPieces.forEach(mp=> mini.appendChild(mp));
  });
}

function createPiecesForView(arr){
  // create 3x3 mini placeholders showing which src each slot belongs to if placed correctly
  const frag = document.createDocumentFragment();
  for(let i=0;i<9;i++){
    const s=document.createElement('div'); s.className='mini-slot';
    frag.appendChild(s);
  }
  return frag;
}

let draggedUID = null;
function onDragStart(e){
  draggedUID = e.target.dataset.uid;
  e.dataTransfer.setData('text/plain', draggedUID);
}
function onDropToSlot(e){
  e.preventDefault();
  const uid = e.dataTransfer.getData('text/plain');
  const pieceEl = document.querySelector(`[data-uid='${uid}']`);
  if(!pieceEl) return;
  // prevent placing if slot already has a child
  if(e.currentTarget.children.length>0) return;
  e.currentTarget.appendChild(pieceEl);
}

function checkBoards(){
  // check current board correctness (each slot must have piece with matching srcId==group and pos==index)
  const group = state.currentGroup;
  const board = document.getElementById('board');
  let ok = true;
  for(let i=0;i<board.children.length;i++){
    const slot = board.children[i];
    const child = slot.firstElementChild;
    if(!child){ ok=false; break; }
    if(child.dataset.srcId !== group || Number(child.dataset.pos)!==Number(slot.dataset.slotIndex)){
      ok=false; break;
    }
  }
  if(ok){
    alert('¡Tablero correcto para el grupo ' + group + '!');
  } else {
    alert('Faltan piezas o hay piezas incorrectas.');
  }
}

document.addEventListener('DOMContentLoaded', ()=>{
  renderSelector();
});