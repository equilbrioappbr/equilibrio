
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

import { firebaseConfig, ADMIN_UID } from './firebase-config.js';

const $ = id => document.getElementById(id);

const configured =
  !firebaseConfig.apiKey.startsWith('COLE_') &&
  !firebaseConfig.projectId.startsWith('SEU_');

let auth, db, user = null;
let mode = 'login';
let view = 'home';
let catalog = [];
let authReady = false;

$('year').textContent = new Date().getFullYear();

function msg(s, error = false) {
  $('authMessage').textContent = s;
  $('authMessage').classList.toggle('error', error);
}

function showPublic() {
  $('appShell').classList.add('hidden');

  document.querySelector('main').classList.remove('hidden');
  document.querySelector('.topbar').classList.remove('hidden');
  document.querySelector('footer').classList.remove('hidden');

  paintPublic();
}

function showApp() {
  if (!user) return;

  $('authModal').classList.add('hidden');
  $('appShell').classList.remove('hidden');

  $('userEmail').textContent =
    user.email || user.displayName || 'Conta';

  $('adminNav').classList.toggle(
    'hidden',
    user.uid !== ADMIN_UID
  );

  document.querySelector('main').classList.add('hidden');
  document.querySelector('.topbar').classList.add('hidden');
  document.querySelector('footer').classList.add('hidden');

  render();
}

function authOpen() {
  if (user) {
    history.replaceState(
      null,
      '',
      location.pathname + location.search
    );

    showApp();
    return;
  }

  $('authModal').classList.remove('hidden');
  $('authEmail').focus();
}

$('openAuth').onclick = authOpen;
$('openAuth2').onclick = authOpen;

$('closeAuth').onclick = () => {
  $('authModal').classList.add('hidden');
};

$('authModal').onclick = e => {
  if (e.target === $('authModal')) {
    $('authModal').classList.add('hidden');
  }
};

document.querySelectorAll('.tab').forEach(b => {
  b.onclick = () => {
    mode = b.dataset.mode;

    document.querySelectorAll('.tab').forEach(x => {
      x.classList.toggle('active', x === b);
    });

    $('nameWrap').classList.toggle(
      'hidden',
      mode === 'login'
    );

    $('authName').required = mode === 'signup';

    $('authSubmit').textContent =
      mode === 'login' ? 'Entrar' : 'Criar conta';

    $('resetPassword').classList.toggle(
      'hidden',
      mode !== 'login'
    );

    msg('');
  };
});

if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  onAuthStateChanged(auth, async u => {
    user = u;
    authReady = true;

    if (u && location.hash !== '#inicio') {
      await loadCatalog();
      showApp();
    } else {
      showPublic();
    }
  });
}

window.addEventListener('hashchange', () => {
  if (!authReady) return;

  if (location.hash === '#inicio') {
    showPublic();
  } else if (user) {
    showApp();
  }
});

$('authForm').onsubmit = async e => {
  e.preventDefault();

  if (!configured) {
    return msg(
      'Configure firebase-config.js antes de autenticar.',
      true
    );
  }

  const email = $('authEmail').value.trim();
  const pass = $('authPassword').value;

  try {
    history.replaceState(
      null,
      '',
      location.pathname + location.search
    );

    if (mode === 'signup') {
      const c = await createUserWithEmailAndPassword(
        auth,
        email,
        pass
      );

      const n = $('authName').value.trim();

      if (n) {
        await updateProfile(c.user, {
          displayName: n
        });
      }
    } else {
      await signInWithEmailAndPassword(
        auth,
        email,
        pass
      );
    }

    msg('');
  } catch (err) {
    msg(friendly(err), true);
  }
};

$('googleLogin').onclick = async () => {
  if (!configured) {
    return msg(
      'Configure firebase-config.js antes de autenticar.',
      true
    );
  }

  try {
    history.replaceState(
      null,
      '',
      location.pathname + location.search
    );

    await signInWithPopup(
      auth,
      new GoogleAuthProvider()
    );
  } catch (e) {
    msg(friendly(e), true);
  }
};

$('resetPassword').onclick = async () => {
  if (!configured) {
    return msg(
      'Configure firebase-config.js primeiro.',
      true
    );
  }

  const email = $('authEmail').value.trim();

  if (!email) {
    return msg('Informe seu e-mail acima.', true);
  }

  try {
    await sendPasswordResetEmail(auth, email);
    msg('Link de recuperação enviado.');
  } catch (e) {
    msg(friendly(e), true);
  }
};

$('logout').onclick = () => signOut(auth);

document.querySelectorAll('.side-link').forEach(b => {
  b.onclick = () => {
    view = b.dataset.view;

    document.querySelectorAll('.side-link').forEach(x => {
      x.classList.toggle('active', x === b);
    });

    render();
  };
});

function friendly(e) {
  return ({
    'auth/invalid-credential':
      'E-mail ou senha incorretos.',
    'auth/email-already-in-use':
      'Este e-mail já está cadastrado.',
    'auth/weak-password':
      'A senha deve ter pelo menos 6 caracteres.',
    'auth/invalid-email':
      'E-mail inválido.'
  })[e.code] || e.message || 'Não foi possível concluir.';
}

async function loadCatalog() {
  try {
    const s = await getDocs(collection(db, 'catalog'));

    catalog = s.docs
      .map(d => ({
        id: d.id,
        ...d.data()
      }))
      .filter(x => x.active !== false);

  } catch (e) {
    console.error('Erro ao carregar catálogo:', e);
    catalog = [];
  }
}

function money(v) {
  return Number(v || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function card(x) {
  return `
    <article class="product-card">
      <div class="tag">${esc(x.type || 'Solução digital')}</div>
      <h3>${esc(x.title || 'Solução')}</h3>
      <p class="muted">
        ${esc(x.description || 'Consulte os detalhes desta solução.')}
      </p>
      <div class="price">
        ${x.price_cents ? money(x.price_cents / 100) : 'Sob consulta'}
      </div>
      <button class="btn btn-primary" data-order="${x.id}">
        Solicitar
      </button>
    </article>
  `;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}

function paintPublic() {
  $('publicCatalog').innerHTML = catalog.length
    ? catalog.map(card).join('')
    : '<div class="loading">Nenhuma solução publicada ainda. O catálogo será atualizado em breve.</div>';

  document.querySelectorAll('#publicCatalog [data-order]')
    .forEach(b => {
      b.onclick = () => {
        if (user) {
          history.replaceState(
            null,
            '',
            location.pathname + location.search
          );

          view = 'catalog';
          showApp();
        } else {
          authOpen();
        }
      };
    });
}

async function render() {
  const el = $('appView');

  if (view === 'home') {
    el.innerHTML = `
      <div class="eyebrow">ÁREA DO CLIENTE</div>
      <h2>Olá, ${esc(user.displayName || 'bem-vindo')}.</h2>
      <p class="muted">
        Aqui você acompanha suas solicitações e encontra novas soluções.
      </p>
      <button class="btn btn-primary" id="goCatalog">
        Explorar soluções
      </button>
    `;

    $('goCatalog').onclick = () => {
      view = 'catalog';
      render();
    };

    return;
  }

  if (view === 'catalog') {
    el.innerHTML = `
      <div class="eyebrow">CATÁLOGO</div>
      <h2>Explorar soluções</h2>
      <div class="catalog">
        ${catalog.length
          ? catalog.map(card).join('')
          : '<p class="muted">Nenhuma solução publicada.</p>'}
      </div>
    `;

    el.querySelectorAll('[data-order]').forEach(b => {
      b.onclick = () => createOrder(b.dataset.order);
    });

    return;
  }

  if (view === 'orders') {
    el.innerHTML = `
      <h2>Meus pedidos</h2>
      <p class="muted">Carregando…</p>
    `;

    try {
      const s = await getDocs(
        query(
          collection(db, 'orders'),
          where('customerUid', '==', user.uid),
          orderBy('createdAt', 'desc')
        )
      );

      el.innerHTML =
        '<h2>Meus pedidos</h2>' +
        (
          s.empty
            ? '<p class="muted">Você ainda não possui pedidos.</p>'
            : s.docs.map(d => {
                const x = d.data();

                return `
                  <div class="order-row">
                    <b>${esc(x.itemTitle)}</b>
                    <p class="muted">
                      Pedido ${d.id.slice(0, 8)} ·
                      ${new Date(
                        x.createdAt?.toDate?.() || Date.now()
                      ).toLocaleDateString('pt-BR')}
                    </p>
                    <span class="status">
                      ${esc(x.status || 'Recebido')}
                    </span>
                  </div>
                `;
              }).join('')
        );

    } catch (e) {
      console.error('Erro ao carregar pedidos:', e);

      el.innerHTML = `
        <h2>Meus pedidos</h2>
        <p class="muted">
          Não foi possível carregar. Verifique índices e regras Firestore.
        </p>
      `;
    }

    return;
  }

  if (view === 'account') {
    el.innerHTML = `
      <h2>Minha conta</h2>
      <p class="muted">${esc(user.email)}</p>
      <p class="muted">UID: ${esc(user.uid)}</p>
    `;

    return;
  }

  if (view === 'admin') {
    if (user.uid !== ADMIN_UID) {
      el.innerHTML = '<h2>Acesso restrito</h2>';
      return;
    }

    el.innerHTML = `
      <div class="eyebrow">ADMINISTRAÇÃO</div>
      <h2>Publicar solução</h2>

      <form id="newItem">
        <label>
          Nome
          <input name="title" required>
        </label>

        <label>
          Descrição
          <textarea name="description" required></textarea>
        </label>

        <label>
          Preço em reais (ex.: 49,90)
          <input name="price" inputmode="decimal">
        </label>

        <label>
          Tipo
          <input name="type" value="Serviço digital">
        </label>

        <button class="btn btn-primary">
          Publicar no catálogo
        </button>
      </form>

      <p class="muted">
        A edição avançada de pedidos e pagamentos deve ser feita somente com regras administrativas validadas.
      </p>
    `;

    $('newItem').onsubmit = async e => {
      e.preventDefault();

      const f = new FormData(e.target);

      try {
        await addDoc(collection(db, 'catalog'), {
          title: f.get('title'),
          description: f.get('description'),
          type: f.get('type'),
          price_cents: Math.round(
            Number(
              String(f.get('price') || '0').replace(',', '.')
            ) * 100
          ),
          active: true,
          createdAt: serverTimestamp(),
          createdBy: user.uid
        });

        await loadCatalog();
        render();

      } catch (err) {
        alert('Falha ao publicar: ' + err.message);
      }
    };
  }
}

async function createOrder(id) {
  const item = catalog.find(x => x.id === id);

  if (!item) return;

  if (!confirm(`Solicitar “${item.title}”?`)) return;

  try {
    await addDoc(collection(db, 'orders'), {
      customerUid: user.uid,
      customerEmail: user.email || '',
      itemId: item.id,
      itemTitle: item.title,
      priceCents: Number(item.price_cents || 0),
      status: 'recebido',
      createdAt: serverTimestamp()
    });

    alert('Solicitação registrada. Consulte “Meus pedidos”.');

  } catch (e) {
    alert('Não foi possível registrar: ' + e.message);
  }
}

if (configured) {
  loadCatalog().then(() => {
    if (!user || location.hash === '#inicio') {
      paintPublic();
    }
  });
} else {
  $('publicCatalog').innerHTML =
    '<div class="loading">Catálogo demonstrativo será carregado após configurar a conexão Firebase.</div>';
}

if (
  'serviceWorker' in navigator &&
  location.protocol.startsWith('http')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() => {});
  });
}
