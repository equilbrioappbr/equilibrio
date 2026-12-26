import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup, signOut, updateProfile } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, addDoc, getDocs, getDoc, doc, query, where, orderBy, serverTimestamp, updateDoc, deleteDoc, deleteField, limit } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig, ADMIN_UID } from './firebase-config.js';

const $ = id => document.getElementById(id);
const configured = Boolean(firebaseConfig?.apiKey && firebaseConfig?.projectId && !firebaseConfig.apiKey.startsWith('COLE_') && !firebaseConfig.projectId.startsWith('SEU_'));
let auth, db, user = null, mode = 'login', view = 'home', catalog = [], authReady = false, busy = false;
const isAdmin = () => Boolean(user && ADMIN_UID && user.uid === ADMIN_UID);
$('year').textContent = new Date().getFullYear();

function setMessage(text, error = false) { $('authMessage').textContent = text; $('authMessage').classList.toggle('error', error); }
function setBusy(value) { busy = value; $('authSubmit').disabled = value; $('googleLogin').disabled = value; $('authSubmit').textContent = value ? 'Aguarde…' : (mode === 'login' ? 'Entrar' : 'Criar conta'); }
function friendly(e) {
  const map = {
    'auth/invalid-credential':'E-mail ou senha incorretos.','auth/user-not-found':'Conta não encontrada.','auth/wrong-password':'E-mail ou senha incorretos.',
    'auth/email-already-in-use':'Este e-mail já está cadastrado.','auth/weak-password':'A senha deve ter pelo menos 6 caracteres.',
    'auth/invalid-email':'E-mail inválido.','auth/popup-closed-by-user':'A janela de autenticação foi fechada.','auth/unauthorized-domain':'Este domínio ainda não está autorizado no Firebase Authentication.',
    'permission-denied':'A operação não foi autorizada pelas regras de segurança do Firestore.','failed-precondition':'O Firestore informou uma configuração ou índice pendente.'
  };
  return map[e?.code] || e?.message || 'Não foi possível concluir. Tente novamente.';
}
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function money(cents) { return Number(cents || 0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function date(value) { const d = value?.toDate ? value.toDate() : (value ? new Date(value) : null); return d && !Number.isNaN(d.getTime()) ? d.toLocaleString('pt-BR') : 'Data não informada'; }
function notify(text, error=false) { const box = $('appNotice'); if (!box) { alert(text); return; } box.textContent = text; box.classList.toggle('error',error); box.classList.remove('hidden'); window.setTimeout(()=>box.classList.add('hidden'),5000); }
function showPublic() {
  $('appShell').classList.add('hidden'); $('publicSite').classList.remove('hidden'); $('publicFooter').classList.remove('hidden');
  document.querySelector('.topbar').classList.remove('hidden'); paintPublic();
}
function showApp() {
  if (!user) return;
  $('authModal').classList.add('hidden'); $('appShell').classList.remove('hidden'); $('publicSite').classList.add('hidden'); $('publicFooter').classList.add('hidden'); document.querySelector('.topbar').classList.add('hidden');
  $('userEmail').textContent = user.displayName || user.email || 'Minha conta'; $('adminNav').classList.toggle('hidden',!isAdmin()); render();
}
function openAuth() { if (user) { view='home'; showApp(); return; } $('authModal').classList.remove('hidden'); $('authEmail').focus(); }
$('openAuth').onclick = openAuth; $('openAuth2').onclick = openAuth;
$('closeAuth').onclick = () => $('authModal').classList.add('hidden');
$('authModal').onclick = e => { if (e.target === $('authModal')) $('authModal').classList.add('hidden'); };
document.addEventListener('keydown',e=>{ if(e.key==='Escape') $('authModal').classList.add('hidden'); });
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{ mode=b.dataset.mode; document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b)); $('nameWrap').classList.toggle('hidden',mode==='login'); $('authName').required=mode==='signup'; $('resetPassword').classList.toggle('hidden',mode!=='login'); setMessage(''); setBusy(false); });

if (configured) {
  const app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app);
  onAuthStateChanged(auth, async current => { user=current; authReady=true; await loadCatalog(); if(current && location.hash!=='#inicio') showApp(); else showPublic(); });
} else {
  authReady=true; $('publicCatalog').innerHTML='<p class="muted">A conexão com o Firebase precisa ser configurada para carregar o catálogo.</p>';
}
window.addEventListener('hashchange',()=>{ if(!authReady)return; if(location.hash==='#inicio')showPublic(); else if(user)showApp(); });

$('authForm').onsubmit=async e=>{
  e.preventDefault(); if(busy)return; if(!configured)return setMessage('A conexão com o Firebase não está configurada.',true);
  const email=$('authEmail').value.trim(), password=$('authPassword').value; setBusy(true);
  try {
    if(mode==='signup') { const credential=await createUserWithEmailAndPassword(auth,email,password); const name=$('authName').value.trim(); if(name)await updateProfile(credential.user,{displayName:name}); }
    else await signInWithEmailAndPassword(auth,email,password);
    $('authModal').classList.add('hidden'); setMessage('');
  } catch(err) { setMessage(friendly(err),true); } finally { setBusy(false); }
};
$('googleLogin').onclick=async()=>{ if(busy)return; if(!configured)return setMessage('A conexão com o Firebase não está configurada.',true); setBusy(true); try { await signInWithPopup(auth,new GoogleAuthProvider()); $('authModal').classList.add('hidden'); } catch(e){setMessage(friendly(e),true);} finally{setBusy(false);} };
$('resetPassword').onclick=async()=>{ if(!configured)return setMessage('A conexão com o Firebase não está configurada.',true); const email=$('authEmail').value.trim(); if(!email)return setMessage('Informe seu e-mail acima.',true); try{await sendPasswordResetEmail(auth,email);setMessage('Se o endereço estiver cadastrado, você receberá um link de recuperação.');}catch(e){setMessage(friendly(e),true);} };
$('logout').onclick=async()=>{ try{await signOut(auth);view='home';location.hash='inicio';}catch(e){notify(friendly(e),true);} };
document.querySelectorAll('.side-link').forEach(b=>b.onclick=()=>{view=b.dataset.view;document.querySelectorAll('.side-link').forEach(x=>x.classList.toggle('active',x===b));render();});

async function loadCatalog() {
  if(!db)return;
  try { const snap=await getDocs(query(collection(db,'catalog'),where('active','==',true))); catalog=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.title||'').localeCompare(b.title||'','pt-BR')); }
  catch(e){ console.error('Catálogo:',e); catalog=[]; }
}
function itemCard(x,admin=false) {
  return `<article class="product-card"><div class="tag">${esc(x.type||'Solução digital')}</div><h3>${esc(x.title||'Solução')}</h3><p class="muted">${esc(x.description||'Consulte os detalhes desta solução.')}</p><div class="price">${Number(x.price_cents)>0?money(x.price_cents):'Sob consulta'}</div>${admin?`<div class="button-row"><button class="btn btn-outline btn-small" data-edit-item="${esc(x.id)}">Editar</button><button class="btn btn-outline btn-small" data-toggle-item="${esc(x.id)}">Desativar</button></div>`:`<button class="btn btn-primary" data-order="${esc(x.id)}">Solicitar solução</button>`}</article>`;
}
function paintPublic(){ $('publicCatalog').innerHTML=catalog.length?catalog.map(x=>itemCard(x)).join(''):'<div class="loading">Nenhuma solução publicada no momento. Volte em breve.</div>'; $('publicCatalog').querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{if(user){view='catalog';showApp();}else openAuth();}); }
function shell(content){ $('appView').innerHTML=`<div id="appNotice" class="notice hidden" role="status"></div>${content}`; }
function activate(viewName){view=viewName;document.querySelectorAll('.side-link').forEach(x=>x.classList.toggle('active',x.dataset.view===viewName));render();}

async function render(){
  if(!user)return;
  if(view==='home'){
    shell(`<div class="eyebrow">ÁREA DO CLIENTE</div><h2>Olá, ${esc(user.displayName||'bem-vindo')}.</h2><p class="muted">Aqui você encontra soluções e acompanha suas solicitações.</p><div class="dashboard-grid"><article class="dashboard-card"><span class="tag">CATÁLOGO</span><h3>Encontre uma solução</h3><p class="muted">Veja os serviços e produtos digitais disponíveis.</p><button class="btn btn-primary" id="homeCatalog">Explorar soluções</button></article><article class="dashboard-card"><span class="tag">PEDIDOS</span><h3>Acompanhe suas solicitações</h3><p class="muted">Consulte status, orientações e entregas.</p><button class="btn btn-outline" id="homeOrders">Meus pedidos</button></article></div>${isAdmin()?'<div class="admin-callout"><b>Modo administrador</b><p class="muted">Gerencie catálogo, pedidos e entregas pela área de Administração.</p><button class="btn btn-outline" id="homeAdmin">Abrir administração</button></div>':''}`);
    $('homeCatalog').onclick=()=>activate('catalog');$('homeOrders').onclick=()=>activate('orders');if(isAdmin())$('homeAdmin').onclick=()=>activate('admin');return;
  }
  if(view==='catalog'){
    shell(`<div class="eyebrow">CATÁLOGO</div><h2>Explorar soluções</h2><p class="muted">Escolha uma solução para registrar sua solicitação.</p><div class="catalog">${catalog.length?catalog.map(x=>itemCard(x)).join(''):'<p class="muted">Nenhuma solução disponível no momento.</p>'}</div>`);
    $('appView').querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>createOrder(b.dataset.order));return;
  }
  if(view==='orders'){
    shell('<div class="eyebrow">ACOMPANHAMENTO</div><h2>Meus pedidos</h2><p class="muted">Carregando suas solicitações…</p>');
    try{const snap=await getDocs(query(collection(db,'orders'),where('customerUid','==',user.uid)));const rows=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));
      $('appView').innerHTML=`<div class="eyebrow">ACOMPANHAMENTO</div><h2>Meus pedidos</h2><div id="appNotice" class="notice hidden" role="status"></div>${rows.length?rows.map(orderCard).join(''):'<p class="muted">Você ainda não possui pedidos.</p>'}`;
      $('appView').querySelectorAll('[data-confirm-delete]').forEach(b=>b.onclick=()=>confirmDataRemoval(b.dataset.confirmDelete));
    }catch(e){shell(`<h2>Meus pedidos</h2><p class="error-text">${esc(friendly(e))}</p><p class="muted">Se o erro mencionar índice, consulte a mensagem no console do navegador e crie o índice solicitado no Firebase.</p>`);}return;
  }
  if(view==='account'){
    shell(`<div class="eyebrow">PERFIL</div><h2>Minha conta</h2><div class="form-card"><p><b>Nome:</b> ${esc(user.displayName||'Não informado')}</p><p><b>E-mail:</b> ${esc(user.email||'Não informado')}</p><p class="muted">Sua conta é protegida pelo Firebase Authentication. O identificador interno não é exibido.</p><button class="btn btn-outline" id="accountReset">Enviar link para redefinir senha</button></div>`);
    $('accountReset').onclick=async()=>{if(!user.email)return notify('Esta conta não possui e-mail disponível.',true);try{await sendPasswordResetEmail(auth,user.email);notify('Link de redefinição enviado para seu e-mail.');}catch(e){notify(friendly(e),true);}};return;
  }
  if(view==='admin'){
    if(!isAdmin()){shell('<h2>Acesso restrito</h2><p class="muted">Esta área está disponível somente para a conta administradora.</p>');return;}
    await renderAdmin();return;
  }
}
function statusLabel(s){return ({received:'Recebido',awaiting_payment:'Aguardando pagamento',in_progress:'Em andamento',delivered:'Entregue',completed:'Concluído',cancelled:'Cancelado'})[s]||s||'Recebido';}
function orderCard(o){
  const delivered=o.status==='delivered';const canErase=delivered&&!o.workDataDeleted;
  return `<article class="order-row"><div class="order-head"><div><span class="tag">PEDIDO ${esc(o.id.slice(0,8).toUpperCase())}</span><h3>${esc(o.itemTitle||'Solicitação')}</h3></div><span class="status status-${esc(o.status||'received')}">${esc(statusLabel(o.status))}</span></div><p class="muted">Criado em ${esc(date(o.createdAt))} · ${esc(o.priceCents?money(o.priceCents):'Valor sob consulta')}</p>${o.paymentInfo?`<div class="delivery-box"><b>Pagamento</b><p>${esc(o.paymentInfo)}</p></div>`:''}${o.deliveryText?`<div class="delivery-box"><b>Entrega / orientações</b><p class="preserve">${esc(o.deliveryText)}</p></div>`:''}${o.workDataDeleted?'<p class="privacy-note">Dados de trabalho removidos conforme sua solicitação. O registro básico do pedido foi mantido.</p>':''}${canErase?`<button class="btn btn-outline btn-small" data-confirm-delete="${esc(o.id)}">Confirmar recebimento e apagar dados de trabalho</button>`:''}</article>`;
}
async function createOrder(id){
  const item=catalog.find(x=>x.id===id);if(!item||!user)return;
  const brief=prompt(`Você selecionou: ${item.title}\n\nDescreva brevemente o que precisa (não inclua senhas ou dados bancários):`);
  if(brief===null)return;if(!brief.trim())return notify('Descreva brevemente sua necessidade para registrar o pedido.',true);
  try{await addDoc(collection(db,'orders'),{customerUid:user.uid,customerEmail:user.email||'',itemId:item.id,itemTitle:item.title,priceCents:Number(item.price_cents||0),status:'received',workData:brief.trim(),workDataDeleted:false,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});notify('Solicitação registrada. Você pode acompanhar em Meus pedidos.');activate('orders');}
  catch(e){notify(friendly(e),true);}
}
async function confirmDataRemoval(id){
  if(!confirm('Confirma que recebeu a entrega? O texto da solicitação e o conteúdo da entrega serão apagados. O registro básico do pedido e seu status serão mantidos. Esta ação não pode ser desfeita.'))return;
  try{await updateDoc(doc(db,'orders',id),{customerEmail:deleteField(),workData:deleteField(),deliveryText:deleteField(),paymentInfo:deleteField(),workDataDeleted:true,updatedAt:serverTimestamp()});notify('Dados de trabalho removidos. O registro básico do pedido foi preservado.');render();}
  catch(e){notify(friendly(e),true);}
}

async function renderAdmin(){
  shell(`<div class="eyebrow">PAINEL DO PROPRIETÁRIO</div><h2>Administração</h2><div class="admin-tabs"><button class="btn btn-outline btn-small" id="adminCatalogTab">Catálogo</button><button class="btn btn-outline btn-small" id="adminOrdersTab">Pedidos</button></div><div id="adminContent"><p class="muted">Carregando…</p></div>`);
  $('adminCatalogTab').onclick=renderAdminCatalog;$('adminOrdersTab').onclick=renderAdminOrders;await renderAdminCatalog();
}
async function renderAdminCatalog(){
  const host=$('adminContent');host.innerHTML='<h3>Publicar solução</h3><form id="itemForm" class="form-card"><input type="hidden" name="id"><label>Nome<input name="title" maxlength="100" required></label><label>Descrição<textarea name="description" maxlength="1200" required></textarea></label><label>Preço em reais (ex.: 49,90)<input name="price" inputmode="decimal" placeholder="Deixe vazio para sob consulta"></label><label>Categoria / tipo<input name="type" maxlength="50" value="Serviço digital" required></label><div class="button-row"><button class="btn btn-primary" type="submit">Publicar solução</button><button class="btn btn-outline hidden" id="cancelEdit" type="button">Cancelar edição</button></div></form><h3 class="subheading">Soluções cadastradas</h3><div id="adminItems" class="catalog"><p class="muted">Carregando…</p></div>';
  const form=$('itemForm');form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);const raw=String(f.get('price')||'').trim().replace(/\./g,'').replace(',','.');const amount=raw===''?0:Number(raw);if(!Number.isFinite(amount)||amount<0)return notify('Informe um preço válido.',true);const data={title:String(f.get('title')).trim(),description:String(f.get('description')).trim(),type:String(f.get('type')).trim(),price_cents:Math.round(amount*100),active:true,updatedAt:serverTimestamp()};try{const id=String(f.get('id')||'');if(id)await updateDoc(doc(db,'catalog',id),data);else await addDoc(collection(db,'catalog'),{...data,createdAt:serverTimestamp(),createdBy:user.uid});await loadCatalog();notify(id?'Solução atualizada.':'Solução publicada.');await renderAdminCatalog();}catch(e2){notify(friendly(e2),true);}};
  $('cancelEdit').onclick=()=>renderAdminCatalog();await loadAdminCatalog();
}
async function loadAdminCatalog(){
  const host=$('adminItems');try{const snap=await getDocs(collection(db,'catalog'));const items=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.title||'').localeCompare(b.title||'','pt-BR'));host.innerHTML=items.length?items.map(x=>`<article class="product-card"><div class="tag">${esc(x.type||'Solução')} · ${x.active===false?'INATIVA':'ATIVA'}</div><h3>${esc(x.title)}</h3><p class="muted">${esc(x.description)}</p><div class="price">${x.price_cents?money(x.price_cents):'Sob consulta'}</div><div class="button-row"><button class="btn btn-outline btn-small" data-edit-item="${esc(x.id)}">Editar</button><button class="btn btn-outline btn-small" data-toggle-item="${esc(x.id)}">${x.active===false?'Reativar':'Desativar'}</button><button class="btn btn-danger btn-small" data-delete-item="${esc(x.id)}">Excluir</button></div></article>`).join(''):'<p class="muted">Nenhuma solução cadastrada.</p>';
    host.querySelectorAll('[data-edit-item]').forEach(b=>b.onclick=()=>{const x=items.find(i=>i.id===b.dataset.editItem);const f=$('itemForm');f.elements.id.value=x.id;f.elements.title.value=x.title||'';f.elements.description.value=x.description||'';f.elements.price.value=x.price_cents?String((x.price_cents/100).toFixed(2)).replace('.',','):'';f.elements.type.value=x.type||'Serviço digital';$('cancelEdit').classList.remove('hidden');f.scrollIntoView({behavior:'smooth',block:'start'});});
    host.querySelectorAll('[data-toggle-item]').forEach(b=>b.onclick=async()=>{const x=items.find(i=>i.id===b.dataset.toggleItem);try{await updateDoc(doc(db,'catalog',x.id),{active:x.active===false,updatedAt:serverTimestamp()});await loadCatalog();await loadAdminCatalog();notify('Status da solução atualizado.');}catch(e){notify(friendly(e),true);}});
    host.querySelectorAll('[data-delete-item]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir definitivamente esta solução do catálogo? Pedidos já registrados não serão apagados.'))return;try{await deleteDoc(doc(db,'catalog',b.dataset.deleteItem));await loadCatalog();await loadAdminCatalog();notify('Solução excluída.');}catch(e){notify(friendly(e),true);}});
  }catch(e){host.innerHTML=`<p class="error-text">${esc(friendly(e))}</p>`;}
}
async function renderAdminOrders(){
  const host=$('adminContent');host.innerHTML='<p class="muted">Carregando todos os pedidos…</p>';
  try{const snap=await getDocs(query(collection(db,'orders'),orderBy('createdAt','desc'),limit(100)));const orders=snap.docs.map(d=>({id:d.id,...d.data()}));host.innerHTML=orders.length?orders.map(o=>`<article class="order-row admin-order"><div class="order-head"><div><span class="tag">${esc(o.id.slice(0,8).toUpperCase())} · ${esc(date(o.createdAt))}</span><h3>${esc(o.itemTitle||'Solicitação')}</h3><p class="muted">${esc(o.customerEmail||o.customerUid)}</p></div><span class="status">${esc(statusLabel(o.status))}</span></div><p class="muted">Valor: ${esc(o.priceCents?money(o.priceCents):'Sob consulta')}</p>${o.workData?`<div class="delivery-box"><b>Descrição do cliente</b><p class="preserve">${esc(o.workData)}</p></div>`:'<p class="privacy-note">Dados de trabalho removidos pelo cliente ou indisponíveis.</p>'}<form class="order-edit" data-order-form="${esc(o.id)}"><label>Status<select name="status"><option value="received">Recebido</option><option value="awaiting_payment">Aguardando pagamento</option><option value="in_progress">Em andamento</option><option value="delivered">Entregue</option><option value="completed">Concluído</option><option value="cancelled">Cancelado</option></select></label><label>Informações de pagamento<textarea name="paymentInfo" maxlength="1200" placeholder="Ex.: instruções de pagamento via Pix. Não inclua dados sensíveis do cliente.">${esc(o.paymentInfo||'')}</textarea></label><label>Entrega / orientações<textarea name="deliveryText" maxlength="5000" placeholder="Descreva a entrega ou informe um link privado e protegido.">${esc(o.deliveryText||'')}</textarea></label><button class="btn btn-primary" type="submit">Salvar atualização</button></form></article>`).join(''):'<p class="muted">Ainda não há pedidos registrados.</p>';
    host.querySelectorAll('[data-order-form]').forEach(form=>{const o=orders.find(x=>x.id===form.dataset.orderForm);form.elements.status.value=o.status||'received';form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);try{await updateDoc(doc(db,'orders',o.id),{status:String(f.get('status')),paymentInfo:String(f.get('paymentInfo')||'').trim(),deliveryText:String(f.get('deliveryText')||'').trim(),updatedAt:serverTimestamp(),...(String(f.get('status'))==='delivered'?{deliveredAt:serverTimestamp()}:{})});notify('Pedido atualizado.');await renderAdminOrders();}catch(err){notify(friendly(err),true);}};});
  }catch(e){host.innerHTML=`<p class="error-text">Não foi possível carregar os pedidos: ${esc(friendly(e))}</p><p class="muted">Confira as regras do Firestore e, se solicitado, crie o índice composto indicado pelo Firebase.</p>`;}
}

if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Service worker:',e)));
