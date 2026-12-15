'use strict';
const $=id=>document.getElementById(id);
const KEY={meals:'fitpro_meals',sessions:'fitpro_sessions',measures:'fitpro_measures',recipes:'fitpro_recipes',favorites:'fitpro_favorites',profile:'fitpro_profile'};
const read=(k,fallback=[])=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const foods=[['Huevo',143,13,1,10],['Arroz cocido',130,2.7,28,0.3],['Pollo cocido',165,31,0,3.6],['Avena',389,16.9,66.3,6.9],['Banana',89,1.1,22.8,.3],['Leche entera',61,3.2,4.8,3.3],['Yogur natural',61,3.5,4.7,3.3],['Papa cocida',87,1.9,20.1,.1],['Lentejas cocidas',116,9,20,0.4],['Pan',265,9,49,3.2],['Majadito',170,7,23,5],['Cuñapé',330,7,43,14],['Sonso',250,5,30,12],['Masaco',210,3,32,8],['Silpancho',190,11,20,7],['Arroz con pollo',160,9,22,4],['Yuca cocida',112,1.4,27.8,.3],['Tomate',18,.9,3.9,.2],['Palta',160,2,8.5,14.7],['Queso fresco',264,18,3,20]];
let profile=read(KEY.profile,null),draft=[],timer=null,remaining=90,photoUrls=[];

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function setupProfile(){
  $('onboarding').classList.toggle('hidden',!!profile);
  $('dashboard').classList.toggle('hidden',!profile);
  if(profile){
    $('goal').value=profile.goal;$('age').value=profile.age;$('weight').value=profile.weight;
    $('height').value=profile.height;$('activity').value=profile.activity;$('days').value=profile.days;
    $('welcome').textContent=`Hola${profile.age?`, ${profile.age} años`:''}. Tu constancia es lo que cuenta.`;
    const names={muscle:'Ganar músculo',recomp:'Recomposición saludable',maintain:'Mantener hábitos y rendimiento',strength:'Mejorar fuerza',definition:'Definición sin dietas restrictivas'};
    $('goalText').textContent=`Enfoque: ${names[profile.goal]||names.muscle}. Entrena con buena técnica, alimentación suficiente y descanso.`;
  }
}

$('profileForm').addEventListener('submit',e=>{
  e.preventDefault();
  profile={goal:$('goal').value,age:+$('age').value,weight:+$('weight').value,height:+$('height').value,activity:$('activity').value,days:+$('days').value};
  write(KEY.profile,profile);setupProfile();render();
});

$('editProfile').onclick=()=>{
  $('onboarding').classList.remove('hidden');$('dashboard').classList.add('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
};

document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>showTab(b.dataset.go));
function showTab(name){
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===name));
}

function render(){
  renderMeals();renderWorkouts();renderMeasures();renderPhotos();renderRecipes();
  const meals=read(KEY.meals).filter(x=>x.date===today());
  $('mealCount').textContent=meals.length;
  $('workCount').textContent=read(KEY.sessions).length;
  const m=read(KEY.measures);
  $('lastWeight').textContent=m.length?`${m[m.length-1].weight} kg`:(profile?`${profile.weight} kg`:'—');
  $('todaySummary').textContent=meals.length?`${meals.length} registro(s) de comida hoy.`:'Todavía no hay registros de hoy.';
}

const dl=$('foodOptions');
foods.forEach(f=>{const o=document.createElement('option');o.value=f[0];dl.append(o)});
function foodInfo(name,grams){
  const f=foods.find(x=>x[0].toLowerCase()===name.toLowerCase());
  if(!f)return null;
  return {name:f[0],grams,kcal:Math.round(f[1]*grams/100),p:+(f[2]*grams/100).toFixed(1),c:+(f[3]*grams/100).toFixed(1),fat:+(f[4]*grams/100).toFixed(1)};
}
$('foodName').addEventListener('input',previewFood);
$('foodGrams').addEventListener('input',previewFood);
function previewFood(){
  const f=foodInfo($('foodName').value,+$('foodGrams').value);
  $('foodPreview').textContent=f?`Aprox. ${f.kcal} kcal informativas · ${f.p} g proteína · ${f.c} g carbohidratos · ${f.fat} g grasas`:'Alimento no encontrado en la lista. Puedes elegir uno de la base de datos.';
}
$('addFood').onclick=()=>{
  const f=foodInfo($('foodName').value,+$('foodGrams').value);
  if(!f||!Number.isFinite(f.grams)||f.grams<=0){alert('Elige un alimento de la lista e indica una cantidad válida.');return}
  const a=read(KEY.meals);
  a.push({...f,date:today(),id:crypto.randomUUID?.()||String(Date.now())});
  write(KEY.meals,a);$('foodName').value='';$('foodGrams').value=100;previewFood();render();
};

function renderMeals(){
  const all=read(KEY.meals),items=all.filter(x=>x.date===today());
  let p=0,c=0,f=0;
  items.forEach(x=>{p+=+x.p||0;c+=+x.c||0;f+=+x.fat||0});
  $('proteinTotal').textContent=p.toFixed(1)+' g';
  $('carbTotal').textContent=c.toFixed(1)+' g';
  $('fatTotal').textContent=f.toFixed(1)+' g';
  $('mealList').innerHTML=items.length?items.map(x=>`<div class="listitem"><div><b>${esc(x.name)}</b><small>${x.grams} g · ${x.kcal} kcal aprox. · P ${x.p} / C ${x.c} / G ${x.fat} g</small></div><button class="danger" data-delmeal="${esc(x.id)}">Quitar</button></div>`).join(''):'<p class="muted">Aún no registraste comidas hoy.</p>';
  document.querySelectorAll('[data-delmeal]').forEach(b=>b.onclick=()=>{write(KEY.meals,read(KEY.meals).filter(x=>x.id!==b.dataset.delmeal));render()});
}

$('addExercise').onclick=()=>{
  const name=$('exercise').value.trim(),sets=+$('sets').value,reps=+$('reps').value,load=+$('load').value;
  if(!name||sets<1||reps<1){alert('Completa el ejercicio, las series y las repeticiones.');return}
  draft.push({name,sets,reps,load});$('exercise').value='';renderDraft();
};
function renderDraft(){
  $('exerciseDraft').innerHTML=draft.map((x,i)=>`<div class="listitem"><div><b>${esc(x.name)}</b><small>${x.sets} series × ${x.reps} reps · ${x.load} kg</small></div><button class="danger" data-draft="${i}">Quitar</button></div>`).join('');
  document.querySelectorAll('[data-draft]').forEach(b=>b.onclick=()=>{draft.splice(+b.dataset.draft,1);renderDraft()});
}
$('saveWorkout').onclick=()=>{
  if(!draft.length){alert('Añade al menos un ejercicio.');return}
  const a=read(KEY.sessions);
  a.unshift({id:String(Date.now()),name:$('workName').value.trim()||'Entrenamiento',date:today(),exercises:draft});
  write(KEY.sessions,a);draft=[];$('workName').value='';renderDraft();render();
};
function renderWorkouts(){
  const a=read(KEY.sessions);
  $('workTotal').textContent=`${a.length} sesiones`;
  $('workList').innerHTML=a.length?a.map(x=>`<div class="listitem"><div><b>${esc(x.name)}</b><small>${esc(x.date)} · ${(x.exercises||[]).map(e=>esc(e.name)).join(', ')}</small></div><button class="danger" data-delwork="${esc(x.id)}">Borrar</button></div>`).join(''):'<p class="muted">Tus sesiones guardadas aparecerán aquí.</p>';
  document.querySelectorAll('[data-delwork]').forEach(b=>b.onclick=()=>{if(confirm('¿Borrar esta sesión?')){write(KEY.sessions,read(KEY.sessions).filter(x=>x.id!==b.dataset.delwork));render()}});
}

function updateTimer(){$('timerDisplay').textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`}
$('startTimer').onclick=()=>{
  if(timer){clearInterval(timer);timer=null;$('startTimer').textContent='Continuar';return}
  if(remaining<=0)remaining=90;
  $('startTimer').textContent='Pausar';
  timer=setInterval(()=>{remaining--;updateTimer();if(remaining<=0){clearInterval(timer);timer=null;$('startTimer').textContent='Iniciar 90 s';if(navigator.vibrate)navigator.vibrate([150,100,150])}},1000);
};
$('resetTimer').onclick=()=>{clearInterval(timer);timer=null;remaining=90;updateTimer();$('startTimer').textContent='Iniciar 90 s'};

$('saveMeasure').onclick=()=>{
  const weight=+$('measureWeight').value,waist=$('waist').value?+$('waist').value:null;
  if(!weight||weight<25||weight>300){alert('Ingresa un peso válido.');return}
  const a=read(KEY.measures);a.push({id:String(Date.now()),date:today(),weight,waist});
  write(KEY.measures,a);$('measureWeight').value='';$('waist').value='';render();
};
function renderMeasures(){
  const a=read(KEY.measures).slice().reverse();
  $('measureList').innerHTML=a.length?a.slice(0,12).map(x=>`<div class="listitem"><div><b>${x.weight} kg</b><small>${esc(x.date)}${x.waist?` · Cintura ${x.waist} cm`:''}</small></div></div>`).join(''):'<p class="muted">Aún no hay medidas guardadas.</p>';
}

function dbOpen(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('FitProLocal',1);
    req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('photos'))db.createObjectStore('photos',{keyPath:'id',autoIncrement:true})};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
async function renderPhotos(){
  if(!('indexedDB'in window))return;
  try{
    const db=await dbOpen();
    const tx=db.transaction('photos','readonly'),req=tx.objectStore('photos').getAll();
    req.onsuccess=()=>{
      photoUrls.forEach(URL.revokeObjectURL);photoUrls=[];$('photoGrid').innerHTML='';
      (req.result||[]).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).forEach(item=>{
        if(!item.blob)return;
        const url=URL.createObjectURL(item.blob);photoUrls.push(url);
        const img=document.createElement('img');img.src=url;img.alt='Foto de progreso';img.title=item.date||'';
        $('photoGrid').append(img);
      });
    };
    tx.oncomplete=()=>db.close();
  }catch(e){console.warn('No se pudieron cargar las fotos',e)}
}
$('photoInput').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')){alert('Selecciona una imagen.');return}
  try{
    const db=await dbOpen();
    const tx=db.transaction('photos','readwrite');
    tx.objectStore('photos').add({blob:file,date:today(),name:file.name});
    tx.oncomplete=()=>{db.close();renderPhotos()};
    tx.onerror=()=>{db.close();alert('No se pudo guardar la foto. Revisa el espacio disponible.')};
  }catch(err){alert('El almacenamiento de fotos no está disponible en este navegador.')}
  e.target.value='';
};

$('saveRecipe').onclick=()=>{
  const name=$('recipeName').value.trim();if(!name){alert('Escribe el nombre de la receta.');return}
  const recipes=read(KEY.recipes);
  recipes.unshift({id:String(Date.now()),name,ingredients:$('recipeIngredients').value.trim(),steps:$('recipeSteps').value.trim(),created:today()});
  write(KEY.recipes,recipes);$('recipeName').value=$('recipeIngredients').value=$('recipeSteps').value='';renderRecipes();
};
function renderRecipes(){
  const a=read(KEY.recipes);
  $('recipeList').innerHTML=a.length?a.map(x=>`<article class="listitem"><div><b>${esc(x.name)}</b><small>${esc(x.ingredients||'Sin ingredientes añadidos')}<br>${esc(x.steps||'Sin preparación añadida')}</small></div><button class="danger" data-delrecipe="${esc(x.id)}">Eliminar</button></article>`).join(''):'<p class="muted">Todavía no guardaste recetas.</p>';
  document.querySelectorAll('[data-delrecipe]').forEach(b=>b.onclick=()=>{if(confirm('¿Eliminar esta receta?')){write(KEY.recipes,read(KEY.recipes).filter(x=>x.id!==b.dataset.delrecipe));renderRecipes()}});
}

const backup=document.createElement('section');backup.className='panel';
backup.innerHTML='<h2>Respaldo de FitPro</h2><p class="muted small">Exporta tus registros para conservar una copia. Las fotos de IndexedDB se respaldan por separado desde el dispositivo.</p><div class="quick"><button id="exportFitPro">Exportar datos</button><label class="filebutton">Importar respaldo<input id="importFitPro" type="file" accept="application/json"></label></div>';
document.querySelector('main').appendChild(backup);
$('exportFitPro').onclick=()=>{
  const data={version:7,exportedAt:new Date().toISOString(),data:Object.fromEntries(Object.entries(KEY).map(([k,v])=>[v,localStorage.getItem(v)]))};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='fitpro-respaldo-'+today()+'.json';a.click();URL.revokeObjectURL(url);
};
$('importFitPro').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(!data.data||!confirm('La importación reemplazará los registros locales de FitPro por los del respaldo. ¿Continuar?'))return;
    for(const key of Object.values(KEY)){if(typeof data.data[key]==='string')localStorage.setItem(key,data.data[key])}
    location.reload();
  }catch(err){alert('El archivo no parece un respaldo válido de FitPro.')}
  e.target.value='';
};

function coachReply(q){
  const s=q.toLowerCase();
  if(/progres|peso|carga|repet/.test(s))return 'Para progresar, prioriza técnica y control. Cuando completes tus series con buena forma y sin dolor, puedes aumentar poco a poco las repeticiones o la carga. No hace falta llegar al fallo en cada serie.';
  if(/descans|sueño|dormir/.test(s))return 'El descanso forma parte del entrenamiento. Intenta mantener horarios regulares, dormir lo suficiente y dejar recuperación entre sesiones exigentes del mismo grupo muscular.';
  if(/comida|aliment|prote|nutri/.test(s))return 'Busca comidas variadas y suficientes: alguna fuente de proteína, carbohidratos, frutas o verduras y grasas saludables. No necesitas saltarte comidas ni perseguir números estrictos.';
  if(/dolor|lesion/.test(s))return 'Si aparece dolor agudo, mareo o una molestia que cambia tu movimiento, detén el ejercicio. Habla con un profesional de salud o entrenador cualificado antes de retomarlo.';
  return 'Puedo ayudarte con ideas generales de entrenamiento, recuperación y hábitos equilibrados. Cuéntame qué ejercicio o situación quieres revisar.';
}
function sendMessage(q){
  if(!q.trim())return;
  const chat=$('chat');
  const u=document.createElement('div');u.className='bubble user';u.textContent=q;chat.append(u);
  const b=document.createElement('div');b.className='bubble bot';b.textContent=coachReply(q);chat.append(b);
  chat.scrollTop=chat.scrollHeight;$('coachInput').value='';
}
$('sendCoach').onclick=()=>sendMessage($('coachInput').value);
$('coachInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendMessage($('coachInput').value)});
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));

function net(){
  const online=navigator.onLine;
  $('connection').textContent=online?'● Conectado':'● Sin conexión';
  $('connection').style.color=online?'var(--green)':'#ffbd6b';
  $('netStatus').textContent=online?'Conectado a internet':'Sin conexión';
}
window.addEventListener('online',net);window.addEventListener('offline',net);

setupProfile();net();render();previewFood();
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('SW',e)));

// Escáner de comidas V7: normaliza URL HTTPS y muestra la dirección completa sin recortes.
const SCAN_ENDPOINT_KEY='fitpro_scan_endpoint';
let scanFile=null,scanDetected=[];
const endpointInput=$('scannerEndpoint');
const endpointFullPreview=$('endpointFullPreview');

function normalizeEndpointUrl(raw){
  let clean=String(raw||'').trim().replace(/^["']+|["']+$/g,'').replace(/\s+/g,'');
  if(!clean)return '';
  if(!/^https?:\/\//i.test(clean))clean='https://'+clean;
  return clean;
}

function updateEndpointPreview(){
  const norm=normalizeEndpointUrl(endpointInput.value);
  endpointFullPreview.textContent=norm?`URL completa: ${norm}`:'Sin URL configurada';
  return norm;
}

endpointInput.value=localStorage.getItem(SCAN_ENDPOINT_KEY)||'';
updateEndpointPreview();
endpointInput.addEventListener('input',updateEndpointPreview);

$('saveScannerEndpoint').onclick=()=>{
  const raw=endpointInput.value.trim();
  if(!raw){
    localStorage.removeItem(SCAN_ENDPOINT_KEY);
    updateEndpointPreview();
    $('scannerStatus').textContent='No hay servicio conectado.';
    return;
  }
  const value=normalizeEndpointUrl(raw);
  if(!/^https:\/\//i.test(value)){
    alert('Por seguridad, utiliza una URL HTTPS.');
    return;
  }
  endpointInput.value=value;
  updateEndpointPreview();
  localStorage.setItem(SCAN_ENDPOINT_KEY,value);
  $('scannerStatus').textContent=`Servicio guardado: ${value}`;
};

$('testScannerEndpoint').onclick=async()=>{
  const value=normalizeEndpointUrl(endpointInput.value)||localStorage.getItem(SCAN_ENDPOINT_KEY)||'';
  if(!value||!/^https:\/\//i.test(value)){
    alert('Primero ingresa una URL HTTPS válida.');
    return;
  }
  $('scannerStatus').textContent=`Probando conexión con ${value}…`;
  try{
    const res=await fetch(value,{method:'GET'});
    $('scannerStatus').textContent=`Respuesta del servidor (${res.status}). Si ya tienes la ruta configurada, prueba analizar una foto.`;
  }catch(err){
    $('scannerStatus').textContent=`Error de conexión (${err.message}). Revisa que el Worker esté publicado y permita CORS.`;
  }
};

$('mealPhoto').onchange=e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')){alert('Selecciona una imagen válida.');return}
  scanFile=file;
  $('mealPhotoPreview').src=URL.createObjectURL(file);
  $('mealPhotoPreview').classList.remove('hidden');
  $('analyzeMeal').disabled=false;
  $('scannerStatus').textContent=`Imagen lista: ${file.name}.`;
};

$('clearMealPhoto').onclick=()=>{
  scanFile=null;$('mealPhoto').value='';$('mealPhotoPreview').removeAttribute('src');
  $('mealPhotoPreview').classList.add('hidden');$('analyzeMeal').disabled=true;
  $('scanResults').classList.add('hidden');scanDetected=[];
  $('scannerStatus').textContent='Selecciona una foto para comenzar.';
};

function normalizeScanItem(x){
  const n=String(x.name||x.food||'Alimento').slice(0,90);
  const g=Math.max(1,Number(x.grams??x.quantity_g??100)||100);
  return {name:n,grams:g,kcal:Math.max(0,Number(x.kcal??x.calories)||0),p:Math.max(0,Number(x.protein??x.p)||0),c:Math.max(0,Number(x.carbs??x.carbohydrates??x.c)||0),fat:Math.max(0,Number(x.fat??x.fats)||0)};
}

$('analyzeMeal').onclick=async()=>{
  const stored=localStorage.getItem(SCAN_ENDPOINT_KEY);
  const endpoint=normalizeEndpointUrl(stored||endpointInput.value);
  if(!scanFile){alert('Primero toma o selecciona una foto.');return}
  if(!endpoint){
    $('scannerStatus').textContent='Falta conectar un endpoint de IA en «Conectar servicio de IA».';
    document.querySelector('.endpoint-settings').open=true;
    return;
  }
  const btn=$('analyzeMeal');btn.disabled=true;btn.textContent='Analizando…';
  $('scannerStatus').textContent=`Enviando imagen a ${endpoint}…`;
  try{
    const body=new FormData();
    body.append('image',scanFile,scanFile.name);
    body.append('locale','es-419');
    const response=await fetch(endpoint,{method:'POST',body});
    const rawText=await response.text();
    if(!response.ok)throw new Error(`HTTP ${response.status}: ${rawText.slice(0,140)}`);
    let data;
    try{data=JSON.parse(rawText)}catch{throw new Error('La respuesta del servidor no es JSON válido.')}
    const rows=Array.isArray(data)?data:(data.foods||data.items||data.results||[]);
    if(!rows.length)throw new Error('No se detectaron alimentos en la respuesta.');
    scanDetected=rows.map(normalizeScanItem);
    renderScanItems();
    $('scanResults').classList.remove('hidden');
    $('scannerStatus').textContent='Análisis recibido. Corrige porciones y valores antes de guardar.';
  }catch(err){
    $('scannerStatus').textContent=`No se pudo analizar la imagen: ${err.message}`;
  }finally{
    btn.disabled=false;btn.textContent='Analizar con IA';
  }
};

function renderScanItems(){
  const host=$('scanItems');
  host.innerHTML=scanDetected.map((x,i)=>`<div class="scan-food-row"><label>Alimento<input data-scan-name="${i}" value="${esc(x.name)}"></label><label>Gramos<input data-scan-grams="${i}" type="number" min="1" step="1" value="${x.grams}"></label><small>${Math.round(x.kcal)} kcal · P ${x.p.toFixed(1)} g · C ${x.c.toFixed(1)} g · G ${x.fat.toFixed(1)} g</small></div>`).join('');
  host.querySelectorAll('[data-scan-name]').forEach(el=>el.oninput=()=>{scanDetected[+el.dataset.scanName].name=el.value});
  host.querySelectorAll('[data-scan-grams]').forEach(el=>el.oninput=()=>{
    const i=+el.dataset.scanGrams,old=scanDetected[i],g=Math.max(1,+el.value||1),ratio=g/old.grams;
    old.kcal=Math.round(old.kcal*ratio);old.p=+(old.p*ratio).toFixed(1);old.c=+(old.c*ratio).toFixed(1);old.fat=+(old.fat*ratio).toFixed(1);old.grams=g;
    renderScanTotals();
  });
  renderScanTotals();
}

function renderScanTotals(){
  const sum=k=>scanDetected.reduce((a,x)=>a+(+x[k]||0),0);
  $('scanKcal').textContent=Math.round(sum('kcal'));
  $('scanProtein').textContent=sum('p').toFixed(1)+' g';
  $('scanCarbs').textContent=sum('c').toFixed(1)+' g';
}

$('saveScan').onclick=()=>{
  if(!scanDetected.length)return;
  const meals=read(KEY.meals);
  scanDetected.forEach(x=>meals.push({...x,date:today(),id:crypto.randomUUID?.()||String(Date.now()+Math.random()),source:'photo-ai'}));
  write(KEY.meals,meals);$('clearMealPhoto').click();render();showTab('food');
  $('scannerStatus').textContent='Comida guardada en tu diario.';
};

const originalRenderMeals=renderMeals;
renderMeals=function(){
  originalRenderMeals();
  const total=read(KEY.meals).filter(x=>x.date===today()).reduce((a,x)=>a+(+x.kcal||0),0);
  $('calorieTotal').textContent=Math.round(total)+' kcal';
};
