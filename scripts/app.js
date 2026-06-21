/* =========================================================================
   CENTRE D'APPELS - GESTION TÉLÉVENDEURS & PRIMES (VANILLA JS ULTRA-PRO)
   ========================================================================= */

// ============================================================
// 1. BASE DE DONNÉES LOCALE (localStorage)
// ============================================================
const DB = {
  KEY: 'callcenter_db_v2',

  init() {
    if (localStorage.getItem(this.KEY)) return;
    const seed = {
      users: [
        { id:1, nom:'Dupont',   prenom:'Marie',  email:'admin@centre.com',  password:'1234', role:'ADMIN',   fixeJournalier:0,  commissionPct:0  },
        { id:2, nom:'Martin',   prenom:'Paul',   email:'paul@centre.com',   password:'1234', role:'VENDEUR', fixeJournalier:25, commissionPct:10 },
        { id:3, nom:'Bernard',  prenom:'Sophie', email:'sophie@centre.com', password:'1234', role:'VENDEUR', fixeJournalier:30, commissionPct:12 },
        { id:4, nom:'Lefebvre', prenom:'Julien', email:'julien@centre.com', password:'1234', role:'VENDEUR', fixeJournalier:20, commissionPct:8  }
      ],
      ventes: [
        { id:1, vendeurId:2, montantVente:120.50, clientNom:'Client Alpha',  dateVente: todayStr() },
        { id:2, vendeurId:2, montantVente:85.00,  clientNom:'Client Bravo',  dateVente: todayStr() },
        { id:3, vendeurId:2, montantVente:210.75, clientNom:'Client Charlie',dateVente: todayStr() },
        { id:4, vendeurId:2, montantVente:55.20,  clientNom:'Client Delta',  dateVente: todayStr() },
        { id:5, vendeurId:2, montantVente:140.00, clientNom:'Client Echo',   dateVente: todayStr() },
        { id:6, vendeurId:2, montantVente:99.90,  clientNom:'Client Foxtrot',dateVente: todayStr() },
        { id:7, vendeurId:3, montantVente:300.00, clientNom:'Client Golf',   dateVente: todayStr() },
        { id:8, vendeurId:3, montantVente:75.50,  clientNom:'Client Hotel',  dateVente: todayStr() },
        { id:9, vendeurId:4, montantVente:45.00,  clientNom:'Client India',  dateVente: todayStr() }
      ],
      nextUserId: 5,
      nextVenteId: 10
    };
    // Génération de fausses données d'historique pour les 13 derniers jours
    for (let i = 1; i <= 13; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0,10);
      seed.ventes.push(
        { id: seed.nextVenteId++, vendeurId: 2, montantVente: 100 + Math.floor(Math.random()*150), clientNom: 'Hist Client '+i, dateVente: dateStr },
        { id: seed.nextVenteId++, vendeurId: 2, montantVente: 80 + Math.floor(Math.random()*100),  clientNom: 'Hist Client B'+i, dateVente: dateStr },
        { id: seed.nextVenteId++, vendeurId: 3, montantVente: 150 + Math.floor(Math.random()*200), clientNom: 'Hist Client C'+i, dateVente: dateStr },
        { id: seed.nextVenteId++, vendeurId: 3, montantVente: 90 + Math.floor(Math.random()*120),  clientNom: 'Hist Client D'+i, dateVente: dateStr },
        { id: seed.nextVenteId++, vendeurId: 4, montantVente: 60 + Math.floor(Math.random()*80),   clientNom: 'Hist Client E'+i, dateVente: dateStr }
      );
      if (i % 2 === 0) {
        seed.ventes.push({ id: seed.nextVenteId++, vendeurId: 2, montantVente: 120, clientNom: 'Hist Bonus '+i, dateVente: dateStr });
      }
    }
    localStorage.setItem(this.KEY, JSON.stringify(seed));
  },

  load() { return JSON.parse(localStorage.getItem(this.KEY)); },
  save(db) { localStorage.setItem(this.KEY, JSON.stringify(db)); },

  findUser(email, password) {
    const db = this.load();
    return db.users.find(u => u.email === email && u.password === password) || null;
  },
  getUser(id) { return this.load().users.find(u => u.id === id); },
  getVendeurs() { return this.load().users.filter(u => u.role === 'VENDEUR'); },
  addVendeur(data) {
    const db = this.load();
    const u = { id: db.nextUserId++, ...data, role:'VENDEUR' };
    db.users.push(u); this.save(db); return u;
  },
  updateVendeur(id, data) {
    const db = this.load();
    const idx = db.users.findIndex(u => u.id === id);
    if (idx >= 0) { db.users[idx] = { ...db.users[idx], ...data }; this.save(db); }
  },
  deleteVendeur(id) {
    const db = this.load();
    db.users = db.users.filter(u => u.id !== id);
    db.ventes = db.ventes.filter(v => v.vendeurId !== id);
    this.save(db);
  },
  getVentes(vendeurId, date) {
    return this.load().ventes.filter(v => v.vendeurId === vendeurId && v.dateVente === date);
  },
  addVente(data) {
    const db = this.load();
    const v = { id: db.nextVenteId++, ...data };
    db.ventes.push(v); this.save(db); return v;
  },
  deleteVente(id) {
    const db = this.load();
    db.ventes = db.ventes.filter(v => v.id !== id);
    this.save(db);
  }
};

function todayStr() {
  return new Date().toISOString().slice(0,10);
}

// ============================================================
// 2. RÈGLE MÉTIER - CALCUL DU SALAIRE (Focus Math)
// ============================================================
function calculerSalaire(vendeur, ventes, date) {
  const nbVentes       = ventes.length;
  const fixeJournalier = Number(vendeur.fixeJournalier) || 0;
  const tauxComm       = (Number(vendeur.commissionPct) || 0) / 100;

  // Total ventes
  const totalVentes = round2(ventes.reduce((s,v) => s + Number(v.montantVente), 0));
  const prixMoyen   = nbVentes > 0 ? round2(totalVentes / nbVentes) : 0;

  // Commissions (calcul individuel arrondi par vente)
  const totalCommissions = round2(
    ventes.reduce((s,v) => s + round2(Number(v.montantVente) * tauxComm), 0)
  );

  // Prime fixe : perdue si < 3 ventes
  const primeFixeEffective = nbVentes >= 3 ? fixeJournalier : 0;
  const primeFixePerdue    = nbVentes <  3 ? fixeJournalier : 0;

  // Super Prime : si > 5 ventes -> ((nbVentes - 5) * prixMoyen) / 10
  let superPrime = 0;
  if (nbVentes > 5) {
    const ventesSupp = nbVentes - 5;
    superPrime = round2((ventesSupp * prixMoyen) / 10);
  }

  const salaire = round2(totalCommissions + primeFixeEffective + superPrime);

  return {
    date,
    vendeur: `${vendeur.prenom} ${vendeur.nom}`,
    vendeurObj: vendeur,
    nbVentes,
    totalVentes,
    prixMoyen,
    tauxCommission: Number(vendeur.commissionPct),
    totalCommissions,
    fixeJournalier,
    primeFixeEffective,
    primeFixePerdue,
    superPrime,
    salaire,
    seuilPrimeAtteint: nbVentes >= 3,
    seuilSuperAtteint: nbVentes > 5
  };
}

function round2(x) {
  return Math.round((Number(x) + Number.EPSILON) * 100) / 100;
}

function formatEUR(n) {
  return round2(n).toLocaleString('fr-FR', { style:'currency', currency:'EUR' });
}

// ============================================================
// 3. ÉTAT GLOBAL & RECHERCHE
// ============================================================
let currentUser = null;
let currentPage = 'dashboard';
let currentSearch = '';
let callTimer = null;
let callSeconds = 0;

// ============================================================
// 4. AUTHENTIFICATION
// ============================================================
document.getElementById('loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const pwd   = document.getElementById('loginPassword').value;
  const user  = DB.findUser(email, pwd);
  if (!user) {
    const err = document.getElementById('loginError');
    document.getElementById('loginErrorText').textContent = 'Identifiants invalides';
    err.classList.remove('hidden');
    return;
  }
  currentUser = user;
  localStorage.setItem('callcenter_session', JSON.stringify(user));
  showApp();
});

function logout() {
  if (callTimer) stopCall();
  currentUser = null;
  localStorage.removeItem('callcenter_session');
  document.getElementById('appScreen').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('loginPassword').value = '';
}

function showApp() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appScreen').classList.remove('hidden');
  document.getElementById('userName').textContent = `${currentUser.prenom} ${currentUser.nom}`;
  
  const badge = document.getElementById('userRoleBadge');
  if (currentUser.role === 'ADMIN') {
    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30';
    badge.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Administrateur';
  } else {
    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
    badge.innerHTML = '<i class="fa-solid fa-headset"></i> Télévendeur';
  }
  
  document.getElementById('userAvatar').textContent = currentUser.prenom[0] + currentUser.nom[0];
  document.getElementById('dateFilter').value = todayStr();
  buildNav();
  navigate(currentUser.role === 'ADMIN' ? 'dashboard' : 'ventes');
}

// ============================================================
// 5. NAVIGATION & RECHERCHE
// ============================================================
function buildNav() {
  const menu = document.getElementById('navMenu');
  const items = currentUser.role === 'ADMIN'
    ? [
        { id:'dashboard',  icon:'fa-chart-pie',   label:'Tableau de bord' },
        { id:'vendeurs',   icon:'fa-users-gear',  label:'Gestion Vendeurs' },
        { id:'rapports',   icon:'fa-file-invoice-dollar', label:'Rapports & Calculs' },
        { id:'simulateur', icon:'fa-calculator',  label:'Simulateur Primes' }
      ]
    : [
        { id:'ventes',     icon:'fa-store',       label:'Mes Ventes du jour' },
        { id:'dialer',     icon:'fa-phone-volume',label:'Simulateur d\'Appels' },
        { id:'salaire',    icon:'fa-wallet',      label:'Mon Salaire détaillé' },
        { id:'simulateur', icon:'fa-calculator',  label:'Simulateur Primes' },
        { id:'historique', icon:'fa-calendar-days', label:'Mon Historique (14j)' }
      ];
  menu.innerHTML = items.map(i => `
    <button onclick="navigate('${i.id}')" data-nav="${i.id}"
      class="nav-btn w-full text-left px-4 py-3 rounded-2xl flex items-center gap-3.5 hover:bg-slate-800/80 transition font-medium text-slate-300 hover:text-white group">
      <span class="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 group-hover:bg-indigo-500/20 group-hover:text-indigo-400 transition shadow-sm nav-icon">
        <i class="fa-solid ${i.icon} text-sm"></i>
      </span>
      <span class="text-sm tracking-wide">${i.label}</span>
    </button>`).join('');
  updateNav();
}

function updateNav() {
  document.querySelectorAll('.nav-btn').forEach(b => {
    const active = b.dataset.nav === currentPage;
    b.classList.toggle('bg-gradient-to-r', active);
    b.classList.toggle('from-indigo-600', active);
    b.classList.toggle('to-purple-600', active);
    b.classList.toggle('text-white', active);
    b.classList.toggle('font-bold', active);
    b.classList.toggle('shadow-lg', active);
    b.classList.toggle('shadow-indigo-500/25', active);
    
    const icon = b.querySelector('.nav-icon');
    icon.classList.toggle('bg-white/20', active);
    icon.classList.toggle('text-white', active);
  });
}

function handleSearch() {
  currentSearch = document.getElementById('searchInput').value.trim().toLowerCase();
  navigate(currentPage, false);
}

function navigate(page, resetSearch = true) {
  currentPage = page;
  if (resetSearch) {
    currentSearch = '';
    const sInput = document.getElementById('searchInput');
    if (sInput) sInput.value = '';
  }
  updateNav();
  
  const searchBox = document.getElementById('searchContainer');
  searchBox.style.display = (page === 'dashboard' || page === 'vendeurs' || page === 'ventes' || page === 'rapports') ? 'block' : 'none';

  const render = {
    dashboard: renderDashboard,
    vendeurs:  renderVendeurs,
    rapports:  renderRapports,
    simulateur:renderSimulateur,
    ventes:    renderMesVentes,
    dialer:    renderDialer,
    salaire:   renderMonSalaire,
    historique:renderHistorique
  }[page];
  if (render) render();
}

document.getElementById('dateFilter').addEventListener('change', () => navigate(currentPage, false));

// ============================================================
// 6. COMPOSANTS VISUELS (Jauges & Cartes)
// ============================================================
function statCard(icon, label, value, colorClass, bgClass, subtext = '') {
  return `
    <div class="custom-card rounded-2xl p-6 custom-card-hover flex flex-col justify-between">
      <div class="flex items-center justify-between mb-4">
        <span class="w-12 h-12 rounded-2xl ${bgClass} flex items-center justify-center text-xl shadow-inner">
          <i class="fa-solid ${icon} ${colorClass}"></i>
        </span>
        <span class="${colorClass} text-3xl font-black tracking-tight">${value}</span>
      </div>
      <div>
        <p class="text-sm font-bold text-slate-300">${label}</p>
        ${subtext ? `<p class="text-xs text-slate-500 mt-1">${subtext}</p>` : ''}
      </div>
    </div>`;
}

function progressBar(current, target, label, isSuper = false) {
  const pct = Math.min(100, Math.round((current / target) * 100));
  const color = isSuper ? (current >= target ? 'bg-pink-500' : 'bg-indigo-500') : (current >= target ? 'bg-emerald-500' : 'bg-amber-500');
  return `
    <div class="space-y-1.5 flex-1 min-w-[200px]">
      <div class="flex justify-between text-xs font-bold">
        <span class="text-slate-300">${label}</span>
        <span class="${current >= target ? 'text-emerald-400 font-extrabold' : 'text-slate-400'}">${current} / ${target} ventes (${pct}%)</span>
      </div>
      <div class="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700/60">
        <div class="h-full ${color} rounded-full transition-all duration-500 ease-out shadow-sm" style="width: ${pct}%"></div>
      </div>
    </div>`;
}

// ============================================================
// 7. VUES ADMIN
// ============================================================
function renderDashboard() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-chart-pie text-indigo-500 mr-2"></i> Tableau de bord';
  document.getElementById('pageSubtitle').textContent = `Performances globales des télévendeurs — ${fmtDate(document.getElementById('dateFilter').value)}`;
  const date = document.getElementById('dateFilter').value;
  let vendeurs = DB.getVendeurs();

  // Filtrage de recherche
  if (currentSearch) {
    vendeurs = vendeurs.filter(v => `${v.prenom} ${v.nom} ${v.email}`.toLowerCase().includes(currentSearch));
  }

  let totalVentes = 0, totalCA = 0, totalSalaires = 0, superPrimes = 0;
  vendeurs.forEach(v => {
    const ventes = DB.getVentes(v.id, date);
    const calc = calculerSalaire(v, ventes, date);
    totalVentes += calc.nbVentes;
    totalCA += calc.totalVentes;
    totalSalaires += calc.salaire;
    superPrimes += calc.superPrime;
  });

  const html = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      ${statCard('fa-phone-volume','Total Ventes du jour', totalVentes, 'text-indigo-400', 'bg-indigo-500/10 border border-indigo-500/30', 'Appels conclus avec succès')}
      ${statCard('fa-hand-holding-dollar','Chiffre d\'Affaires', formatEUR(totalCA), 'text-emerald-400', 'bg-emerald-500/10 border border-emerald-500/30', `Prix moyen : ${totalVentes > 0 ? formatEUR(totalCA/totalVentes) : '0,00 €'}`)}
      ${statCard('fa-wallet','Masse Salariale', formatEUR(totalSalaires), 'text-purple-400', 'bg-purple-500/10 border border-purple-500/30', 'Commissions + Fixe + Super Primes')}
      ${statCard('fa-trophy','Super Primes Distribuées', formatEUR(superPrimes), 'text-pink-400', 'bg-pink-500/10 border border-pink-500/30', 'Bonus versés aux &gt; 5 ventes')}
    </div>

    <div class="custom-card rounded-3xl p-7 shadow-xl border border-slate-700/80">
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h3 class="text-xl font-extrabold text-white flex items-center gap-3">
          <i class="fa-solid fa-ranking-star text-amber-400 text-2xl"></i>
          <span>Classement & Performances des Vendeurs</span>
        </h3>
        <span class="text-xs bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl font-bold text-slate-300">
          ${vendeurs.length} vendeur(s) affiché(s)
        </span>
      </div>

      <div class="overflow-x-auto scrollbar">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs font-extrabold text-slate-400 border-b border-slate-700 uppercase tracking-wider bg-slate-800/40">
              <th class="py-3 px-4 rounded-l-xl">Vendeur</th>
              <th class="py-3 px-4 text-center">Objectifs (Fixe / Super)</th>
              <th class="py-3 px-4 text-center">Ventes</th>
              <th class="py-3 px-4 text-right">CA</th>
              <th class="py-3 px-4 text-right">Commissions</th>
              <th class="py-3 px-4 text-center">Prime Fixe</th>
              <th class="py-3 px-4 text-right">Super Prime</th>
              <th class="py-3 px-4 text-right rounded-r-xl font-black">Salaire Final</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/80">
            ${vendeurs.map(v => {
              const ventes = DB.getVentes(v.id, date);
              const c = calculerSalaire(v, ventes, date);
              return `
              <tr class="hover:bg-slate-800/50 transition duration-150">
                <td class="py-4 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md">
                      ${v.prenom[0]}${v.nom[0]}
                    </div>
                    <div>
                      <p class="font-bold text-white text-base">${v.prenom} ${v.nom}</p>
                      <p class="text-xs text-slate-400">${v.email}</p>
                    </div>
                  </div>
                </td>
                <td class="py-4 px-4">
                  <div class="flex flex-col gap-2 max-w-xs mx-auto">
                    ${progressBar(c.nbVentes, 3, 'Seuil Fixe')}
                    ${progressBar(c.nbVentes, 5, 'Super Prime', true)}
                  </div>
                </td>
                <td class="py-4 px-4 text-center">
                  <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${c.nbVentes > 5 ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40' : c.nbVentes >= 3 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'}">
                    ${c.nbVentes} ${c.nbVentes > 5 ? '<i class="fa-solid fa-star text-pink-400"></i>' : c.nbVentes >= 3 ? '<i class="fa-solid fa-check text-emerald-400"></i>' : '<i class="fa-solid fa-triangle-exclamation text-rose-400"></i>'}
                  </span>
                </td>
                <td class="py-4 px-4 text-right font-bold text-white">${formatEUR(c.totalVentes)}</td>
                <td class="py-4 px-4 text-right font-bold text-indigo-300">${formatEUR(c.totalCommissions)} <span class="text-[10px] text-slate-500">(${c.tauxCommission}%)</span></td>
                <td class="py-4 px-4 text-center">
                  ${c.seuilPrimeAtteint
                    ? `<span class="inline-flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2.5 py-1 rounded-lg text-xs font-bold"><i class="fa-solid fa-circle-check"></i> +${formatEUR(c.primeFixeEffective)}</span>`
                    : `<span class="inline-flex items-center gap-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 px-2.5 py-1 rounded-lg text-xs font-bold line-through"><i class="fa-solid fa-circle-xmark"></i> ${formatEUR(c.primeFixePerdue)}</span>`}
                </td>
                <td class="py-4 px-4 text-right ${c.superPrime > 0 ? 'text-pink-400 font-extrabold text-base' : 'text-slate-600 font-medium'}">
                  ${c.superPrime > 0 ? `<i class="fa-solid fa-trophy mr-1 text-xs text-pink-500"></i> `+formatEUR(c.superPrime) : '—'}
                </td>
                <td class="py-4 px-4 text-right font-black text-emerald-400 text-lg bg-emerald-950/10 rounded-r-xl">${formatEUR(c.salaire)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  document.getElementById('pageContent').innerHTML = html;
}

function renderVendeurs() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-users-gear text-indigo-500 mr-2"></i> Gestion des vendeurs';
  document.getElementById('pageSubtitle').textContent = 'Créer, configurer et piloter l\'équipe de télévendeurs';
  let vendeurs = DB.getVendeurs();

  if (currentSearch) {
    vendeurs = vendeurs.filter(v => `${v.prenom} ${v.nom} ${v.email}`.toLowerCase().includes(currentSearch));
  }

  const html = `
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
      <p class="text-slate-400 font-medium text-sm">Gestion des paramètres salariaux (Fixe & % Commission)</p>
      <button onclick="openVendeurForm()" class="px-5 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition transform active:scale-95 flex items-center gap-2 text-white">
        <i class="fa-solid fa-user-plus"></i> Nouveau Vendeur
      </button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${vendeurs.map(v => {
        const ventesAuj = DB.getVentes(v.id, todayStr());
        const calc = calculerSalaire(v, ventesAuj, todayStr());
        return `
        <div class="custom-card rounded-3xl p-6 custom-card-hover flex flex-col justify-between border border-slate-700/80">
          <div>
            <div class="flex items-center justify-between mb-4 border-b border-slate-800 pb-4">
              <div class="flex items-center gap-3.5">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-indigo-600 flex items-center justify-center font-bold text-white text-lg shadow-lg">
                  ${v.prenom[0]}${v.nom[0]}
                </div>
                <div>
                  <p class="font-bold text-white text-base">${v.prenom} ${v.nom}</p>
                  <p class="text-xs text-indigo-400 font-medium">${v.email}</p>
                </div>
              </div>
              <span class="w-2.5 h-2.5 bg-emerald-500 rounded-full shadow-sm shadow-emerald-500"></span>
            </div>

            <div class="grid grid-cols-2 gap-3 mb-6">
              <div class="bg-slate-900/80 border border-slate-800 p-3 rounded-2xl shadow-inner">
                <p class="text-xs text-slate-400 font-medium mb-1">Fixe / jour</p>
                <p class="text-lg font-black text-indigo-400">${formatEUR(v.fixeJournalier)}</p>
              </div>
              <div class="bg-slate-900/80 border border-slate-800 p-3 rounded-2xl shadow-inner">
                <p class="text-xs text-slate-400 font-medium mb-1">Taux Commission</p>
                <p class="text-lg font-black text-emerald-400">${v.commissionPct}%</p>
              </div>
              <div class="bg-slate-900/80 border border-slate-800 p-3 rounded-2xl shadow-inner">
                <p class="text-xs text-slate-400 font-medium mb-1">Ventes (aujourd'hui)</p>
                <p class="text-lg font-black text-white">${calc.nbVentes} 📞</p>
              </div>
              <div class="bg-slate-900/80 border border-slate-800 p-3 rounded-2xl shadow-inner">
                <p class="text-xs text-slate-400 font-medium mb-1">Salaire (estimé)</p>
                <p class="text-lg font-black text-pink-400">${formatEUR(calc.salaire)}</p>
              </div>
            </div>
          </div>

          <div class="flex gap-3 border-t border-slate-800 pt-4">
            <button onclick="openVendeurForm(${v.id})" class="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-xs font-bold text-slate-200 transition flex items-center justify-center gap-1.5">
              <i class="fa-solid fa-pen-to-square text-indigo-400"></i> Modifier
            </button>
            <button onclick="deleteVendeur(${v.id})" class="flex-1 py-2.5 bg-rose-950/30 hover:bg-rose-900/50 border border-rose-800 rounded-xl text-xs font-bold text-rose-200 transition flex items-center justify-center gap-1.5">
              <i class="fa-solid fa-trash-can text-rose-400"></i> Supprimer
            </button>
          </div>
        </div>`;
      }).join('')}
    </div>
  `;
  document.getElementById('pageContent').innerHTML = html;
}

function openVendeurForm(id = null) {
  const v = id ? DB.getUser(id) : { nom:'', prenom:'', email:'', password:'1234', fixeJournalier:25, commissionPct:10 };
  document.getElementById('modalTitle').innerHTML = id ? '<i class="fa-solid fa-user-pen text-indigo-500 mr-2"></i> Modifier le vendeur' : '<i class="fa-solid fa-user-plus text-indigo-500 mr-2"></i> Nouveau vendeur';
  document.getElementById('modalBody').innerHTML = `
    <form id="vendeurForm" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1.5">Prénom</label>
          <input name="prenom" value="${v.prenom}" required placeholder="Paul" class="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition"/>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1.5">Nom</label>
          <input name="nom" value="${v.nom}" required placeholder="Martin" class="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition"/>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">Adresse Email</label>
        <input type="email" name="email" value="${v.email}" required placeholder="paul@centre.com" class="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition"/>
      </div>
      ${!id ? `<div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">Mot de passe initial</label>
        <input type="text" name="password" value="${v.password}" required class="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition"/>
      </div>` : ''}
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1.5">Fixe journalier (€)</label>
          <input type="number" step="0.01" name="fixeJournalier" value="${v.fixeJournalier}" required class="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition"/>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1.5">Commission (%)</label>
          <input type="number" step="0.01" name="commissionPct" value="${v.commissionPct}" required class="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition"/>
        </div>
      </div>
      <div class="flex gap-3 pt-4 border-t border-slate-700">
        <button type="button" onclick="closeModal()" class="flex-1 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-sm font-bold text-slate-300 transition">Annuler</button>
        <button type="submit" class="flex-1 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition transform active:scale-95">${id ? 'Enregistrer les modifications' : 'Créer le vendeur'}</button>
      </div>
    </form>
  `;
  openModal();
  document.getElementById('vendeurForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = {
      prenom: f.get('prenom').trim(), nom: f.get('nom').trim(), email: f.get('email').trim(),
      fixeJournalier: parseFloat(f.get('fixeJournalier')),
      commissionPct: parseFloat(f.get('commissionPct'))
    };
    if (!id) data.password = f.get('password');
    if (id) DB.updateVendeur(id, data);
    else DB.addVendeur(data);
    closeModal();
    toast(id ? 'Vendeur mis à jour avec succès' : 'Nouveau vendeur créé', 'success');
    renderVendeurs();
  });
}

function deleteVendeur(id) {
  if (!confirm('Attention ! Êtes-vous sûr de vouloir supprimer ce vendeur et tout son historique de ventes ?')) return;
  DB.deleteVendeur(id);
  toast('Vendeur et historique supprimés', 'success');
  renderVendeurs();
}

function renderRapports() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-file-invoice-dollar text-indigo-500 mr-2"></i> Rapports Salariaux & Calculs';
  document.getElementById('pageSubtitle').textContent = `Justification comptable détaillée par vendeur — ${fmtDate(document.getElementById('dateFilter').value)}`;
  const date = document.getElementById('dateFilter').value;
  let vendeurs = DB.getVendeurs();

  if (currentSearch) {
    vendeurs = vendeurs.filter(v => `${v.prenom} ${v.nom} ${v.email}`.toLowerCase().includes(currentSearch));
  }

  const html = vendeurs.map(v => {
    const ventes = DB.getVentes(v.id, date);
    const c = calculerSalaire(v, ventes, date);
    return `
    <div class="custom-card rounded-3xl p-7 mb-6 border border-slate-700/80 shadow-xl">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 border-b border-slate-800 pb-5">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-pink-500 flex items-center justify-center font-bold text-white text-xl shadow-lg">
            ${v.prenom[0]}${v.nom[0]}
          </div>
          <div>
            <h3 class="font-black text-white text-xl tracking-tight">${c.vendeur}</h3>
            <p class="text-xs text-indigo-400 font-medium">Fiche de calcul du ${fmtDate(c.date)}</p>
          </div>
        </div>
        <div class="text-right flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto bg-slate-900/80 sm:bg-transparent p-4 sm:p-0 rounded-2xl border sm:border-none border-slate-800">
          <p class="text-xs text-slate-400 font-bold uppercase tracking-wider">Salaire Journalier Brut</p>
          <p class="text-3xl font-black text-emerald-400 tracking-tight">${formatEUR(c.salaire)}</p>
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-6">
        ${rapportBox('fa-phone', 'Ventes Validées', c.nbVentes, 'text-white')}
        ${rapportBox('fa-coins', 'Chiffre d\'Affaires', formatEUR(c.totalVentes), 'text-emerald-400')}
        ${rapportBox('fa-chart-simple', 'Prix Moyen / Vente', formatEUR(c.prixMoyen), 'text-indigo-400')}
        ${rapportBox('fa-percent', 'Taux de Commission', c.tauxCommission + '%', 'text-amber-400')}
      </div>

      <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
        <i class="fa-solid fa-calculator text-indigo-400"></i> Détail comptable des règles métier
      </h4>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-inner">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-bold text-indigo-400 uppercase tracking-wider">1. Commissions Ventes</span>
            <i class="fa-solid fa-hand-holding-dollar text-indigo-500 text-lg"></i>
          </div>
          <p class="text-2xl font-black text-white">${formatEUR(c.totalCommissions)}</p>
          <p class="text-xs text-slate-500 mt-2">Calculé individuellement sur chaque vente (${c.tauxCommission}%) et arrondi au centime.</p>
        </div>

        <div class="${c.seuilPrimeAtteint ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-rose-950/20 border-rose-500/30'} border rounded-2xl p-5 shadow-inner">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-bold ${c.seuilPrimeAtteint ? 'text-emerald-400' : 'text-rose-400'} uppercase tracking-wider">
              2. Fixe Journalier
            </span>
            <i class="fa-solid ${c.seuilPrimeAtteint ? 'fa-check text-emerald-400' : 'fa-triangle-exclamation text-rose-400'} text-lg"></i>
          </div>
          <p class="text-2xl font-black ${c.seuilPrimeAtteint ? 'text-emerald-400' : 'text-rose-400 line-through'}">
            ${formatEUR(c.primeFixeEffective || c.primeFixePerdue)}
          </p>
          <p class="text-xs ${c.seuilPrimeAtteint ? 'text-emerald-300/80' : 'text-rose-300/80'} mt-2">
            ${c.seuilPrimeAtteint ? '✅ Accordé : Le vendeur a atteint ou dépassé le seuil des 3 ventes.' : '❌ Perdu : Le vendeur a réalisé moins de 3 ventes aujourd\'hui.'}
          </p>
        </div>

        <div class="${c.superPrime > 0 ? 'bg-pink-950/20 border-pink-500/30' : 'bg-slate-900/90 border-slate-800'} border rounded-2xl p-5 shadow-inner">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-bold ${c.superPrime > 0 ? 'text-pink-400' : 'text-slate-500'} uppercase tracking-wider">
              3. Super Prime
            </span>
            <i class="fa-solid fa-trophy ${c.superPrime > 0 ? 'text-pink-500' : 'text-slate-600'} text-lg"></i>
          </div>
          <p class="text-2xl font-black ${c.superPrime > 0 ? 'text-pink-400' : 'text-slate-600'}">
            ${c.superPrime > 0 ? formatEUR(c.superPrime) : '—'}
          </p>
          <p class="text-xs ${c.superPrime > 0 ? 'text-pink-300/80' : 'text-slate-500'} mt-2">
            ${c.superPrime > 0 ? `⭐ Bonus débloqué pour ${c.nbVentes - 5} vente(s) sup. Formule : ((${c.nbVentes}-5) × ${formatEUR(c.prixMoyen)}) / 10.` : '🔒 Requis : Plus de 5 ventes dans la journée pour débloquer.'}
          </p>
        </div>
      </div>
    </div>`;
  }).join('');
  document.getElementById('pageContent').innerHTML = html || '<p class="text-slate-500 text-center py-16 font-bold text-lg">Aucun rapport disponible pour cette sélection</p>';
}

function rapportBox(icon, label, val, color) {
  return `<div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-inner flex items-center gap-4">
    <div class="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 shadow">
      <i class="fa-solid ${icon} text-base"></i>
    </div>
    <div>
      <p class="text-xs text-slate-400 font-medium">${label}</p>
      <p class="text-lg font-black ${color}">val</p>
    </div>
  </div>`;
}

// ============================================================
// 8. VUES VENDEUR & MODULES AVANCÉS
// ============================================================
function renderMesVentes() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-store text-indigo-500 mr-2"></i> Mes Ventes du jour';
  document.getElementById('pageSubtitle').textContent = `Suivi en temps réel de vos objectifs et commissions — ${fmtDate(todayStr())}`;
  let ventes = DB.getVentes(currentUser.id, todayStr());
  
  if (currentSearch) {
    ventes = ventes.filter(v => `${v.clientNom} ${v.montantVente}`.toLowerCase().includes(currentSearch));
  }

  const calc = calculerSalaire(currentUser, ventes, todayStr());

  const alert = calc.seuilSuperAtteint
    ? `<div class="bg-gradient-to-r from-pink-950/50 to-purple-950/50 border border-pink-500/50 rounded-3xl p-6 mb-8 flex items-center gap-5 shadow-xl shadow-pink-500/10">
         <span class="w-14 h-14 rounded-2xl bg-pink-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-pink-500/30 flex-shrink-0">🏆</span>
         <div>
           <p class="font-extrabold text-pink-200 text-lg">Fantastique ! Super Prime débloquée !</p>
           <p class="text-sm text-pink-300/90 mt-1">Vous touchez un bonus exceptionnel de <strong>${formatEUR(calc.superPrime)}</strong> grâce à vos ${calc.nbVentes - 5} vente(s) supplémentaire(s). Continuez d'appeler pour faire grimper la prime !</p>
         </div>
       </div>`
    : calc.seuilPrimeAtteint
      ? `<div class="bg-gradient-to-r from-emerald-950/50 to-teal-950/50 border border-emerald-500/50 rounded-3xl p-6 mb-8 flex items-center gap-5 shadow-xl shadow-emerald-500/10">
         <span class="w-14 h-14 rounded-2xl bg-emerald-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-emerald-500/30 flex-shrink-0">✅</span>
         <div>
           <p class="font-extrabold text-emerald-200 text-lg">Objectif Prime Fixe Sécurisé !</p>
           <p class="text-sm text-emerald-300/90 mt-1">Votre fixe journalier de <strong>${formatEUR(currentUser.fixeJournalier)}</strong> est garanti. Il ne vous manque plus que <strong>${6 - calc.nbVentes} vente(s)</strong> pour débloquer la Super Prime 🚀</p>
         </div>
       </div>`
      : `<div class="bg-gradient-to-r from-rose-950/50 to-amber-950/50 border border-rose-500/50 rounded-3xl p-6 mb-8 flex items-center gap-5 shadow-xl shadow-rose-500/10">
         <span class="w-14 h-14 rounded-2xl bg-rose-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-rose-500/30 flex-shrink-0 animate-bounce">⚠️</span>
         <div>
           <p class="font-extrabold text-rose-200 text-lg">Attention ! Prime Fixe en danger</p>
           <p class="text-sm text-rose-300/90 mt-1">Vous avez actuellement moins de 3 ventes. Il vous faut encore <strong>${3 - calc.nbVentes} vente(s)</strong> aujourd'hui pour éviter de perdre votre prime fixe de <strong>${formatEUR(currentUser.fixeJournalier)}</strong>.</p>
         </div>
       </div>`;

  const html = `
    ${alert}
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      ${statCard('fa-phone-volume','Ventes validées', calc.nbVentes, 'text-indigo-400', 'bg-indigo-500/10 border border-indigo-500/30')}
      ${statCard('fa-hand-holding-dollar','Chiffre d\'affaires', formatEUR(calc.totalVentes), 'text-emerald-400', 'bg-emerald-500/10 border border-emerald-500/30')}
      ${statCard('fa-coins','Commissions acquises', formatEUR(calc.totalCommissions), 'text-purple-400', 'bg-purple-500/10 border border-purple-500/30')}
      ${statCard('fa-wallet','Salaire estimé', formatEUR(calc.salaire), 'text-pink-400', 'bg-pink-500/10 border border-pink-500/30')}
    </div>

    <div class="custom-card rounded-3xl p-7 border border-slate-700/80 shadow-xl">
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-slate-800 pb-5">
        <h3 class="font-extrabold text-xl text-white flex items-center gap-3">
          <i class="fa-solid fa-list-check text-indigo-500"></i>
          <span>Registre des ventes du jour</span>
        </h3>
        <div class="flex items-center gap-3 w-full sm:w-auto">
          <button onclick="navigate('dialer')" class="flex-1 sm:flex-none px-5 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-xs font-bold text-slate-200 transition flex items-center justify-center gap-2">
            <i class="fa-solid fa-phone-volume text-emerald-400"></i> Simuler un appel
          </button>
          <button onclick="openVenteForm()" class="flex-1 sm:flex-none px-5 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-500/25 transition transform active:scale-95 flex items-center justify-center gap-2">
            <i class="fa-solid fa-plus"></i> Nouvelle Vente directe
          </button>
        </div>
      </div>

      ${ventes.length === 0
        ? '<div class="text-center py-16"><div class="w-16 h-16 mx-auto bg-slate-800/80 rounded-2xl flex items-center justify-center text-slate-500 text-2xl mb-4"><i class="fa-solid fa-store-slash"></i></div><p class="text-slate-400 font-bold text-base">Aucune vente enregistrée pour l\'instant.</p><p class="text-slate-500 text-xs mt-1">Démarrez le simulateur d\'appels ou ajoutez une vente manuellement ! 📞</p></div>'
        : `<div class="overflow-x-auto scrollbar">
            <table class="w-full text-sm">
              <thead>
                <tr class="text-left text-xs font-extrabold text-slate-400 border-b border-slate-700 uppercase tracking-wider bg-slate-800/40">
                  <th class="py-3 px-4 rounded-l-xl">Client</th>
                  <th class="py-3 px-4 text-right">Montant de la Vente</th>
                  <th class="py-3 px-4 text-right">Commission nette (${calc.tauxCommission}%)</th>
                  <th class="py-3 px-4 text-center rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/80">
                ${ventes.map(v => `
                  <tr class="hover:bg-slate-800/50 transition duration-150">
                    <td class="py-4 px-4 font-bold text-white flex items-center gap-3">
                      <span class="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center text-xs">
                        <i class="fa-solid fa-user"></i>
                      </span>
                      ${v.clientNom || '—'}
                    </td>
                    <td class="py-4 px-4 text-right font-black text-white text-base">${formatEUR(v.montantVente)}</td>
                    <td class="py-4 px-4 text-right font-black text-emerald-400 text-base">${formatEUR(round2(v.montantVente * calc.tauxCommission / 100))}</td>
                    <td class="py-4 px-4 text-center">
                      <button onclick="deleteVente(${v.id})" class="p-2 bg-rose-950/30 hover:bg-rose-900/50 border border-rose-800 rounded-xl text-rose-400 hover:text-rose-200 transition text-xs">
                        <i class="fa-solid fa-trash-can"></i> Supprimer
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
           </div>`}
    </div>
  `;
  document.getElementById('pageContent').innerHTML = html;
}

// ============================================================
// 9. MODULE DIALER (SIMULATEUR D'APPELS)
// ============================================================
function renderDialer() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-phone-volume text-emerald-500 mr-2"></i> Simulateur d\'Appels (Dialer Pro)';
  document.getElementById('pageSubtitle').textContent = 'Passez des appels virtuels et concluez des ventes en direct';
  
  const html = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div class="lg:col-span-2 custom-card rounded-3xl p-8 border border-slate-700/80 shadow-2xl relative overflow-hidden">
        <div id="dialerIdle" class="text-center py-12">
          <div class="w-24 h-24 mx-auto bg-gradient-to-tr from-emerald-500 to-teal-600 rounded-3xl flex items-center justify-center text-white text-4xl mb-6 shadow-xl shadow-emerald-500/20 pulse-glow">
            <i class="fa-solid fa-headset"></i>
          </div>
          <h3 class="text-2xl font-black text-white">Prêt à appeler ?</h3>
          <p class="text-slate-400 text-sm mt-2 max-w-md mx-auto">Lancez le composeur automatique pour entrer en communication avec un prospect virtuel et tenter de conclure une vente.</p>
          <button onclick="startCall()" class="mt-8 px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl font-extrabold text-base shadow-xl shadow-emerald-500/30 transition transform active:scale-95 flex items-center justify-center gap-3 mx-auto">
            <i class="fa-solid fa-phone"></i> Lancer un appel
          </button>
        </div>

        <div id="dialerActive" class="hidden flex flex-col items-center py-6">
          <div class="w-32 h-32 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mb-6 pulse-glow">
            <div class="w-24 h-24 rounded-full bg-emerald-500 flex items-center justify-center text-white text-4xl shadow-lg shadow-emerald-500/50 animate-bounce">
              <i class="fa-solid fa-phone-volume"></i>
            </div>
          </div>
          <span class="px-4 py-1 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 rounded-full text-xs font-bold uppercase tracking-wider mb-4 flex items-center gap-2">
            <span class="w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span> En communication
          </span>
          <h3 id="prospectName" class="text-3xl font-black text-white">M. Jean Dupont</h3>
          <p id="prospectPhone" class="text-indigo-400 font-mono text-base mt-1">06 45 78 92 14</p>
          <div class="text-5xl font-mono font-black text-white my-6 bg-slate-900 border border-slate-800 px-8 py-4 rounded-2xl shadow-inner" id="callDuration">00:00</div>
          
          <div class="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-6 mb-8 shadow-inner space-y-4">
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1.5">Montant négocié (€)</label>
              <input type="number" step="0.01" id="dialerMontant" placeholder="Ex: 150.00" class="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-xl text-white text-lg font-black focus:ring-2 focus:ring-emerald-500 outline-none transition text-center"/>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1.5">Notes d'appel</label>
              <textarea placeholder="Client intéressé par l'offre premium..." class="w-full px-4 py-2 bg-slate-800 border border-slate-600 rounded-xl text-white text-xs focus:ring-2 focus:ring-emerald-500 outline-none transition resize-none h-16"></textarea>
            </div>
          </div>

          <div class="flex gap-4 w-full max-w-md">
            <button onclick="stopCall(false)" class="flex-1 py-4 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl font-extrabold shadow-lg shadow-rose-500/30 transition transform active:scale-95 flex items-center justify-center gap-2 text-sm">
              <i class="fa-solid fa-phone-slash"></i> Raccrocher (Échec)
            </button>
            <button onclick="stopCall(true)" class="flex-1 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl font-extrabold shadow-lg shadow-emerald-500/30 transition transform active:scale-95 flex items-center justify-center gap-2 text-sm">
              <i class="fa-solid fa-handshake"></i> Conclure la vente !
            </button>
          </div>
        </div>
      </div>

      <div class="custom-card rounded-3xl p-7 border border-slate-700/80 shadow-xl flex flex-col justify-between">
        <div>
          <h3 class="font-extrabold text-lg text-white mb-4 flex items-center gap-2.5 border-b border-slate-800 pb-4">
            <i class="fa-solid fa-file-lines text-indigo-500"></i>
            <span>Script d'Appel Professionnel</span>
          </h3>
          <div class="space-y-4 text-xs text-slate-300 leading-relaxed">
            <div class="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-inner">
              <p class="font-bold text-indigo-400 mb-1">1. Accroche</p>
              <p>"Bonjour M./Mme, je suis ${currentUser.prenom} de CallCenter Pro. Je vous appelle aujourd'hui pour vous faire découvrir notre nouvelle offre exclusive..."</p>
            </div>
            <div class="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-inner">
              <p class="font-bold text-indigo-400 mb-1">2. Découverte & Proposition</p>
              <p>"D'après votre historique, vous utilisez nos services depuis 1 an. Je peux vous faire bénéficier d'une remise immédiate sur le pack Premium à un tarif exceptionnel."</p>
            </div>
            <div class="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-inner">
              <p class="font-bold text-indigo-400 mb-1">3. Closing (Conclusion)</p>
              <p>"Puis-je valider cette commande immédiatement sur votre dossier pour sécuriser ce tarif ? Cela ne prendra que quelques instants."</p>
            </div>
          </div>
        </div>
        <div class="mt-6 p-4 bg-indigo-950/40 border border-indigo-800/40 rounded-2xl text-xs text-indigo-200">
          💡 <strong>Astuce Vendeur :</strong> Tentez d'augmenter le montant moyen de la vente. Une vente plus élevée fait exploser le calcul de votre Super Prime si vous dépassez les 5 ventes !
        </div>
      </div>
    </div>
  `;
  document.getElementById('pageContent').innerHTML = html;
}

const faussesPersonnes = ['M. Bernard Blanc', 'Mme Corinne Moreau', 'M. Jacques Chirac', 'Mme Élodie Fontan', 'M. Lucas Hernandez', 'Mme Sarah Connor'];
let prospectActuel = '';

function startCall() {
  document.getElementById('dialerIdle').classList.add('hidden');
  document.getElementById('dialerActive').classList.remove('hidden');
  prospectActuel = faussesPersonnes[Math.floor(Math.random() * faussesPersonnes.length)];
  document.getElementById('prospectName').textContent = prospectActuel;
  document.getElementById('prospectPhone').textContent = '06 ' + Math.floor(10 + Math.random()*89) + ' ' + Math.floor(10 + Math.random()*89) + ' ' + Math.floor(10 + Math.random()*89) + ' ' + Math.floor(10 + Math.random()*89);
  document.getElementById('dialerMontant').value = (80 + Math.floor(Math.random() * 250)).toString();
  
  callSeconds = 0;
  document.getElementById('callDuration').textContent = '00:00';
  callTimer = setInterval(() => {
    callSeconds++;
    const m = Math.floor(callSeconds / 60).toString().padStart(2, '0');
    const s = (callSeconds % 60).toString().padStart(2, '0');
    const display = document.getElementById('callDuration');
    if (display) display.textContent = `${m}:${s}`;
  }, 1000);
}

function stopCall(succes) {
  clearInterval(callTimer);
  callTimer = null;
  document.getElementById('dialerActive').classList.add('hidden');
  document.getElementById('dialerIdle').classList.remove('hidden');

  if (succes) {
    const montant = parseFloat(document.getElementById('dialerMontant').value) || 0;
    if (montant <= 0) return toast('Montant invalide', 'error');
    DB.addVente({
      vendeurId: currentUser.id,
      montantVente: round2(montant),
      clientNom: prospectActuel,
      dateVente: todayStr()
    });
    toast('📞 Appel réussi ! Vente enregistrée avec succès.', 'success');
    setTimeout(() => navigate('ventes'), 800);
  } else {
    toast('📞 Appel terminé sans vente.', 'info');
  }
}

// ============================================================
// 10. MODULE SIMULATEUR DE PRIMES (What-If Calculator)
// ============================================================
function renderSimulateur() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-calculator text-indigo-500 mr-2"></i> Simulateur de Primes & Salaires';
  document.getElementById('pageSubtitle').textContent = 'Estimez l\'impact de vos futures ventes sur votre salaire final en temps réel';

  const vendeurs = DB.getVendeurs();
  const targetUser = currentUser.role === 'ADMIN' ? vendeurs[0] : currentUser;

  const html = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div class="custom-card rounded-3xl p-7 border border-slate-700/80 shadow-2xl space-y-6">
        <h3 class="font-extrabold text-lg text-white flex items-center gap-2.5 border-b border-slate-800 pb-4">
          <i class="fa-solid fa-sliders text-indigo-500"></i>
          <span>Paramètres de Simulation</span>
        </h3>
        
        ${currentUser.role === 'ADMIN' ? `
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-2">Sélectionner le Vendeur à simuler</label>
          <select id="simVendeurSelect" onchange="updateSimulation()" class="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer">
            ${vendeurs.map(v => `<option value="${v.id}">${v.prenom} ${v.nom} (Fixe ${v.fixeJournalier}€ | Comm ${v.commissionPct}%)</option>`).join('')}
          </select>
        </div>` : `<input type="hidden" id="simVendeurSelect" value="${currentUser.id}"/>`}

        <div>
          <div class="flex justify-between text-xs font-bold mb-2">
            <span class="text-slate-300">Nombre de Ventes Simulées</span>
            <span class="text-indigo-400 font-extrabold text-sm" id="simNbDisplay">6 ventes</span>
          </div>
          <input type="range" id="simNbVentes" min="0" max="20" value="6" oninput="updateSimulation()" class="w-full accent-indigo-500 cursor-pointer"/>
        </div>

        <div>
          <div class="flex justify-between text-xs font-bold mb-2">
            <span class="text-slate-300">Montant Moyen par Vente (€)</span>
            <span class="text-emerald-400 font-extrabold text-sm" id="simMontantDisplay">150.00 €</span>
          </div>
          <input type="range" id="simMontantVente" min="10" max="1000" step="5" value="150" oninput="updateSimulation()" class="w-full accent-emerald-500 cursor-pointer"/>
        </div>

        <div class="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-inner space-y-3">
          <p class="text-xs font-bold text-slate-400 uppercase tracking-wider">Rappel de la configuration</p>
          <div class="flex justify-between text-xs font-semibold">
            <span class="text-slate-400">Prime Fixe Journalière</span>
            <span class="text-white font-bold" id="simConfFixe">${formatEUR(targetUser.fixeJournalier)}</span>
          </div>
          <div class="flex justify-between text-xs font-semibold">
            <span class="text-slate-400">Pourcentage de Commission</span>
            <span class="text-white font-bold" id="simConfComm">${targetUser.commissionPct}%</span>
          </div>
        </div>
      </div>

      <div class="lg:col-span-2 custom-card rounded-3xl p-8 border border-slate-700/80 shadow-2xl flex flex-col justify-between" id="simResultContainer">
        <!-- Rendu dynamique via updateSimulation() -->
      </div>
    </div>
  `;
  document.getElementById('pageContent').innerHTML = html;
  updateSimulation();
}

function updateSimulation() {
  const vid = parseInt(document.getElementById('simVendeurSelect').value);
  const vendeur = DB.getUser(vid);
  const nbVentes = parseInt(document.getElementById('simNbVentes').value);
  const montantMoyen = parseFloat(document.getElementById('simMontantVente').value);

  document.getElementById('simNbDisplay').textContent = nbVentes + ' vente(s)';
  document.getElementById('simMontantDisplay').textContent = formatEUR(montantMoyen);
  if (document.getElementById('simConfFixe')) document.getElementById('simConfFixe').textContent = formatEUR(vendeur.fixeJournalier);
  if (document.getElementById('simConfComm')) document.getElementById('simConfComm').textContent = vendeur.commissionPct + '%';

  // Construction de fausses ventes pour le calcul
  const faussesVentes = [];
  for (let i=0; i<nbVentes; i++) {
    faussesVentes.push({ montantVente: montantMoyen });
  }

  const c = calculerSalaire(vendeur, faussesVentes, todayStr());

  const html = `
    <div>
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
        <div>
          <h3 class="text-2xl font-black text-white">Résultat de la Simulation</h3>
          <p class="text-xs text-slate-400 mt-1">Impact direct sur la rémunération de ${vendeur.prenom} ${vendeur.nom}</p>
        </div>
        <div class="bg-emerald-950/20 border border-emerald-500/30 px-6 py-4 rounded-2xl text-right w-full sm:w-auto shadow-lg shadow-emerald-500/10">
          <p class="text-xs font-bold text-emerald-400 uppercase tracking-wider">Salaire Total Estimé</p>
          <p class="text-4xl font-black text-emerald-400 tracking-tight mt-1">${formatEUR(c.salaire)}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div class="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-inner">
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-bold text-indigo-400 uppercase tracking-wider">Commissions</span>
            <i class="fa-solid fa-coins text-indigo-500 text-xl"></i>
          </div>
          <p class="text-3xl font-black text-white">${formatEUR(c.totalCommissions)}</p>
          <p class="text-xs text-slate-500 mt-2">${c.nbVentes} vente(s) × ${c.tauxCommission}% de commission.</p>
        </div>

        <div class="${c.seuilPrimeAtteint ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-rose-950/20 border-rose-500/30'} border p-6 rounded-2xl shadow-inner">
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-bold ${c.seuilPrimeAtteint ? 'text-emerald-400' : 'text-rose-400'} uppercase tracking-wider">Fixe Journalier</span>
            <i class="fa-solid ${c.seuilPrimeAtteint ? 'fa-check text-emerald-400' : 'fa-triangle-exclamation text-rose-400'} text-xl"></i>
          </div>
          <p class="text-3xl font-black ${c.seuilPrimeAtteint ? 'text-emerald-400' : 'text-rose-400 line-through'}">${formatEUR(c.primeFixeEffective || c.primeFixePerdue)}</p>
          <p class="text-xs ${c.seuilPrimeAtteint ? 'text-emerald-300/80' : 'text-rose-300/80'} mt-2">${c.seuilPrimeAtteint ? 'Objectif des 3 ventes atteint.' : 'Perdu : Moins de 3 ventes.'}</p>
        </div>

        <div class="${c.superPrime > 0 ? 'bg-pink-950/20 border-pink-500/30' : 'bg-slate-900/80 border-slate-800'} border p-6 rounded-2xl shadow-inner">
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-bold ${c.superPrime > 0 ? 'text-pink-400' : 'text-slate-500'} uppercase tracking-wider">Super Prime</span>
            <i class="fa-solid fa-trophy ${c.superPrime > 0 ? 'text-pink-500' : 'text-slate-600'} text-xl"></i>
          </div>
          <p class="text-3xl font-black ${c.superPrime > 0 ? 'text-pink-400' : 'text-slate-600'}">${c.superPrime > 0 ? formatEUR(c.superPrime) : '—'}</p>
          <p class="text-xs ${c.superPrime > 0 ? 'text-pink-300/80' : 'text-slate-500'} mt-2">${c.superPrime > 0 ? `Bonus activé sur ${c.nbVentes - 5} vente(s) supplémentaire(s).` : 'Requis : Plus de 5 ventes.'}</p>
        </div>
      </div>
    </div>
    
    <div class="p-6 bg-gradient-to-r from-indigo-950/40 to-purple-950/40 border border-indigo-800/40 rounded-2xl text-xs text-indigo-200 flex items-center gap-4">
      <i class="fa-solid fa-lightbulb text-amber-400 text-2xl flex-shrink-0"></i>
      <p class="leading-relaxed">
        <strong>Constat Mathématique :</strong> La 6ème vente est la plus rentable ! Non seulement elle apporte sa propre commission, mais elle déclenche le déverrouillage immédiat de la Super Prime indexée sur le prix moyen global.
      </p>
    </div>
  `;
  document.getElementById('simResultContainer').innerHTML = html;
}

// ============================================================
// 11. AUTRES VUES VENDEUR (Salaire & Historique)
// ============================================================
function renderMonSalaire() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-wallet text-indigo-500 mr-2"></i> Mon Salaire du jour';
  document.getElementById('pageSubtitle').textContent = `Détail comptable transparent de vos revenus du jour — ${fmtDate(todayStr())}`;
  const ventes = DB.getVentes(currentUser.id, todayStr());
  const c = calculerSalaire(currentUser, ventes, todayStr());

  const html = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div class="lg:col-span-2 custom-card rounded-3xl p-8 border border-slate-700/80 shadow-2xl flex flex-col justify-between">
        <div>
          <h3 class="text-xl font-extrabold text-white mb-6 flex items-center gap-3 border-b border-slate-800 pb-4">
            <i class="fa-solid fa-file-invoice-dollar text-indigo-500"></i>
            <span>Détail et Justification du Calcul</span>
          </h3>
          <div class="space-y-4 text-sm mb-8">
            ${ligneSalaire('Commissions sur ventes acquises', formatEUR(c.totalCommissions), `${c.nbVentes} vente(s) × ${c.tauxCommission}% (arrondi au centime par vente)`, 'text-white')}
            ${ligneSalaire('Prime fixe journalière', c.seuilPrimeAtteint ? `+${formatEUR(c.primeFixeEffective)}` : `-${formatEUR(c.primeFixePerdue)} (perdue)`, c.seuilPrimeAtteint ? '✅ Accordée (Seuil ≥ 3 ventes atteint)' : '❌ Perdue (Moins de 3 ventes réalisées)', c.seuilPrimeAtteint ? 'text-emerald-400' : 'text-rose-400')}
            ${ligneSalaire('Super Prime de Performance', c.superPrime > 0 ? `+${formatEUR(c.superPrime)}` : '—', c.superPrime > 0 ? `⭐ Bonus débloqué pour ${c.nbVentes - 5} vente(s) sup. Formule : ((${c.nbVentes}-5) × ${formatEUR(c.prixMoyen)}) / 10` : '🔒 Requis : Dépasser 5 ventes dans la journée', c.superPrime > 0 ? 'text-pink-400 font-extrabold' : 'text-slate-600')}
          </div>
        </div>
        <div class="border-t border-slate-800 pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <p class="text-xs font-bold text-slate-400 uppercase tracking-wider">Montant Final Brut</p>
            <p class="text-xs text-slate-500 mt-0.5">Rémunération calculée pour la journée du ${fmtDate(c.date)}</p>
          </div>
          <span class="text-4xl font-black text-emerald-400 tracking-tight bg-emerald-950/20 border border-emerald-500/30 px-6 py-3 rounded-2xl shadow-lg shadow-emerald-500/10">${formatEUR(c.salaire)}</span>
        </div>
      </div>

      <div class="custom-card rounded-3xl p-7 border border-slate-700/80 shadow-2xl flex flex-col justify-between bg-slate-900/50">
        <div>
          <h3 class="text-lg font-extrabold text-white mb-6 flex items-center gap-2.5 border-b border-slate-800 pb-4">
            <i class="fa-solid fa-chart-bar text-indigo-500"></i>
            <span>Synthèse de la journée</span>
          </h3>
          <div class="space-y-5">
            <div class="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-inner">
              <p class="text-xs text-slate-400 font-medium mb-1">Nombre d'appels conclus</p>
              <p class="text-2xl font-black text-white">${c.nbVentes} <span class="text-sm font-normal text-slate-500">ventes</span></p>
            </div>
            <div class="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-inner">
              <p class="text-xs text-slate-400 font-medium mb-1">Chiffre d'affaires généré</p>
              <p class="text-2xl font-black text-emerald-400">${formatEUR(c.totalVentes)}</p>
            </div>
            <div class="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-inner">
              <p class="text-xs text-slate-400 font-medium mb-1">Prix moyen par vente</p>
              <p class="text-2xl font-black text-indigo-400">${formatEUR(c.prixMoyen)}</p>
            </div>
            <div class="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-inner">
              <p class="text-xs text-slate-400 font-medium mb-1">Taux de commission applicable</p>
              <p class="text-2xl font-black text-amber-400">${c.tauxCommission}%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.getElementById('pageContent').innerHTML = html;
}

function ligneSalaire(label, value, detail, colorClass) {
  return `<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 border-b border-slate-800/80 gap-2 sm:gap-0">
    <div>
      <p class="font-bold text-white text-base">${label}</p>
      <p class="text-xs text-slate-400 mt-1">${detail}</p>
    </div>
    <p class="font-black text-xl ${colorClass}">${value}</p>
  </div>`;
}

function renderHistorique() {
  document.getElementById('pageTitle').innerHTML = '<i class="fa-solid fa-calendar-days text-indigo-500 mr-2"></i> Historique des Salaires & Ventes';
  document.getElementById('pageSubtitle').textContent = 'Analyse de vos performances sur les 14 derniers jours';
  
  const jours = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    jours.push(d.toISOString().slice(0,10));
  }

  const rows = jours.map(j => {
    const ventes = DB.getVentes(currentUser.id, j);
    const c = calculerSalaire(currentUser, ventes, j);
    return { date: j, ...c };
  });

  const totalSalaire = rows.reduce((s,r) => s + r.salaire, 0);
  const totalVentes  = rows.reduce((s,r) => s + r.nbVentes, 0);
  const maxSalaire   = Math.max(...rows.map(r => r.salaire), 1);

  const html = `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
      ${statCard('fa-calendar-day','Période analysée', '14 jours', 'text-indigo-400', 'bg-indigo-500/10 border border-indigo-500/30')}
      ${statCard('fa-phone-volume','Total des Ventes (14j)', totalVentes, 'text-purple-400', 'bg-purple-500/10 border border-purple-500/30')}
      ${statCard('fa-wallet','Rémunération cumulée (14j)', formatEUR(totalSalaire), 'text-emerald-400', 'bg-emerald-500/10 border border-emerald-500/30')}
    </div>

    <!-- Graphique en barres HTML/CSS/JS Pure -->
    <div class="custom-card rounded-3xl p-7 mb-8 border border-slate-700/80 shadow-xl">
      <h3 class="font-extrabold text-xl text-white mb-6 flex items-center gap-3 border-b border-slate-800 pb-4">
        <i class="fa-solid fa-chart-column text-indigo-500"></i>
        <span>Courbe d'évolution salariale</span>
      </h3>
      <div class="h-52 flex items-end gap-2 sm:gap-4 pt-6 px-2 border-b border-slate-800">
        ${rows.map(r => {
          const heightPct = Math.max(12, Math.round((r.salaire / maxSalaire) * 100));
          return `
            <div class="flex-1 flex flex-col items-center gap-2 h-full justify-end group relative">
              <div class="absolute -top-10 bg-slate-800 border border-slate-700 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition shadow-xl pointer-events-none z-20 whitespace-nowrap">
                ${formatEUR(r.salaire)} (${r.nbVentes} v.)
              </div>
              <div class="w-full bg-gradient-to-t ${r.salaire > 100 ? 'from-indigo-600 to-pink-500' : 'from-indigo-900 to-indigo-500'} rounded-t-xl transition-all duration-300 group-hover:opacity-80 shadow-lg" style="height: ${heightPct}%"></div>
              <span class="text-[10px] text-slate-400 font-bold truncate w-full text-center mt-1">${r.date.slice(5,10).replace('-','/')}</span>
            </div>
          `;
        }).join('')}
      </div>
      <p class="text-xs text-slate-500 text-center mt-4">Survolez les barres pour afficher le détail du salaire journalier.</p>
    </div>

    <div class="custom-card rounded-3xl p-7 border border-slate-700/80 shadow-xl">
      <h3 class="font-extrabold text-xl text-white mb-6 flex items-center gap-3 border-b border-slate-800 pb-4">
        <i class="fa-solid fa-table text-indigo-500"></i>
        <span>Tableau récapitulatif des 14 derniers jours</span>
      </h3>
      <div class="overflow-x-auto scrollbar">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs font-extrabold text-slate-400 border-b border-slate-700 uppercase tracking-wider bg-slate-800/40">
              <th class="py-3 px-4 rounded-l-xl">Date</th>
              <th class="py-3 px-4 text-center">Ventes</th>
              <th class="py-3 px-4 text-right">Chiffre d'Affaires</th>
              <th class="py-3 px-4 text-right">Commissions</th>
              <th class="py-3 px-4 text-center">Prime Fixe</th>
              <th class="py-3 px-4 text-right">Super Prime</th>
              <th class="py-3 px-4 text-right rounded-r-xl font-black">Salaire Brut</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/80">
            ${rows.slice().reverse().map(r => `
              <tr class="hover:bg-slate-800/50 transition duration-150">
                <td class="py-4 px-4 font-bold text-white flex items-center gap-2">
                  <i class="fa-solid fa-calendar-day text-slate-500 text-xs"></i> ${fmtDate(r.date)}
                </td>
                <td class="py-4 px-4 text-center">
                  <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black ${r.nbVentes > 5 ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40' : r.nbVentes >= 3 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'}">
                    ${r.nbVentes}
                  </span>
                </td>
                <td class="py-4 px-4 text-right font-bold text-white">${formatEUR(r.totalVentes)}</td>
                <td class="py-4 px-4 text-right font-bold text-indigo-300">${formatEUR(r.totalCommissions)}</td>
                <td class="py-4 px-4 text-center">
                  ${r.primeFixeEffective > 0 
                    ? `<span class="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2.5 py-1 rounded-lg text-xs font-bold">+${formatEUR(r.primeFixeEffective)}</span>`
                    : `<span class="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-2.5 py-1 rounded-lg text-xs font-bold line-through">${formatEUR(r.primeFixePerdue)}</span>`}
                </td>
                <td class="py-4 px-4 text-right ${r.superPrime > 0 ? 'text-pink-400 font-extrabold text-base' : 'text-slate-600 font-medium'}">
                  ${r.superPrime > 0 ? `<i class="fa-solid fa-trophy mr-1 text-xs text-pink-500"></i> `+formatEUR(r.superPrime) : '—'}
                </td>
                <td class="py-4 px-4 text-right font-black text-emerald-400 text-lg bg-emerald-950/10 rounded-r-xl">${formatEUR(r.salaire)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  document.getElementById('pageContent').innerHTML = html;
}

// ============================================================
// 12. EXPORT CSV & HELPERS UI
// ============================================================
function exportCSV() {
  const date = document.getElementById('dateFilter').value;
  const vendeurs = currentUser.role === 'ADMIN' ? DB.getVendeurs() : [currentUser];
  
  let csv = "Vendeur,Email,Date,Nb Ventes,CA,Commissions,Prime Fixe,Super Prime,Salaire Final\n";
  
  vendeurs.forEach(v => {
    const ventes = DB.getVentes(v.id, date);
    const c = calculerSalaire(v, ventes, date);
    csv += `"${c.vendeur}","${v.email}","${c.date}",${c.nbVentes},${c.totalVentes},${c.totalCommissions},${c.primeFixeEffective || 0},${c.superPrime},${c.salaire}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Export_Salaire_${date}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  toast('📥 Fichier CSV exporté avec succès !', 'success');
}

function fmtDate(s) {
  if (!s) return '';
  const d = new Date(s);
  return d.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
}

function openModal() { document.getElementById('modal').classList.remove('hidden'); }
function closeModal() { document.getElementById('modal').classList.add('hidden'); }

function openVenteForm() {
  document.getElementById('modalTitle').innerHTML = '<i class="fa-solid fa-cart-plus text-emerald-500 mr-2"></i> Nouvelle Vente Directe';
  document.getElementById('modalBody').innerHTML = `
    <form id="venteForm" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">Nom complet du client / Prospect</label>
        <div class="relative">
          <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <i class="fa-solid fa-user"></i>
          </div>
          <input name="clientNom" placeholder="Ex: M. Jean Dupont" required class="w-full pl-11 pr-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition"/>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">Montant de la Vente (€)</label>
        <div class="relative">
          <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <i class="fa-solid fa-euro-sign"></i>
          </div>
          <input type="number" step="0.01" min="0.01" name="montant" placeholder="150.00" required class="w-full pl-11 pr-4 py-2.5 bg-slate-900 border border-slate-600 rounded-xl text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition"/>
        </div>
      </div>
      <div class="flex gap-3 pt-4 border-t border-slate-700">
        <button type="button" onclick="closeModal()" class="flex-1 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-sm font-bold text-slate-300 transition">Annuler</button>
        <button type="submit" class="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-500/25 transition transform active:scale-95 flex items-center justify-center gap-2">
          <i class="fa-solid fa-check"></i> Valider la vente
        </button>
      </div>
    </form>
  `;
  openModal();
  document.getElementById('venteForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const montant = round2(parseFloat(f.get('montant')));
    if (montant <= 0) return toast('Montant invalide', 'error');
    DB.addVente({
      vendeurId: currentUser.id,
      montantVente: montant,
      clientNom: f.get('clientNom').trim(),
      dateVente: todayStr()
    });
    closeModal();
    toast('✅ Vente enregistrée avec succès', 'success');
    renderMesVentes();
  });
}

function deleteVente(id) {
  if (!confirm('Êtes-vous sûr de vouloir supprimer cette vente ? Cela recalculera immédiatement vos primes.')) return;
  DB.deleteVente(id);
  toast('🗑️ Vente supprimée', 'success');
  renderMesVentes();
}

function toast(msg, type = 'info') {
  const configs = { 
    success: { border: 'border-emerald-500', text: 'text-emerald-300', icon: 'fa-circle-check text-emerald-400' }, 
    error:   { border: 'border-rose-500',    text: 'text-rose-300',    icon: 'fa-triangle-exclamation text-rose-400' }, 
    info:    { border: 'border-indigo-500',  text: 'text-indigo-300',  icon: 'fa-circle-info text-indigo-400' } 
  };
  const cfg = configs[type] || configs.info;
  const t = document.getElementById('toast');
  t.className = `fixed bottom-6 right-6 custom-card border-2 ${cfg.border} rounded-2xl shadow-2xl px-5 py-4 z-50 flex items-center gap-3.5 fade-in max-w-sm`;
  t.innerHTML = `<i class="fa-solid ${cfg.icon} text-xl"></i><span class="text-sm font-bold ${cfg.text}">${msg}</span>`;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3200);
}

// ============================================================
// 13. DÉMARRAGE AUTOMATIQUE
// ============================================================
DB.init();
const saved = localStorage.getItem('callcenter_session');
if (saved) {
  currentUser = JSON.parse(saved);
  if (DB.getUser(currentUser.id)) showApp();
  else logout();
}
