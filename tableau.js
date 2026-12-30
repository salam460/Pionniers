// ==========================================
// TABLEAU.JS - Les Pionniers - PROPRE + FINAL
// - Moyenne dans le tableau
// - Modifier / Passer / Retour réparés (séries L2/S2)
// - Bouton 🏆 Classement
// ==========================================

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('load', () => window.scrollTo(0, 0));

// ===== 1. CHARGEMENT DES ÉLÈVES =====
let elevesSauvegardes = localStorage.getItem("eleves_pionniers");
let eleves;

if (elevesSauvegardes) {
  try { eleves = JSON.parse(elevesSauvegardes); }
  catch(e){ eleves = []; }
} else {
  eleves = [];
  fetch('eleves.json?v=' + Date.now())
    .then(r => r.json())
    .then(data => {
      if (Array.isArray(data) && data.length > 0) {
        eleves = data;
        convertirClasses(eleves);
        eleves.forEach(e => { if(!e.code) e.code = genererCode(); });
        localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
        afficherEleves();
        let m = document.getElementById("matricule");
        if(m) m.value = genererMatricule();
      }
    }).catch(()=>{});
}
function convertirClasses(liste) {
  const m = {'2nde A':'2nde LA','2nde B':'2nde LB','1ère A':'1ère L2A','1ère B':'1ère L2B','Terminale A':'Tle L2A','Terminale B':'Tle L2B'};
  let change = false;
  liste.forEach(e => { if (m[e.classe]) { e.classe = m[e.classe]; change = true; } });
  return change;
}
if (eleves && convertirClasses(eleves)) localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));

if (eleves) eleves.forEach(e => { if(!e.code) e.code = genererCode(); });

let classeOuverte = null;
let triClassement = false;

function basculerTri(){
  triClassement = !triClassement;
  afficherEleves();
}

let afficherStats = false;

function basculerStats(){
  afficherStats = !afficherStats;
  afficherEleves();
}

function sauvegarderElevesLocal(){
  localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
}

// ===== 2. GITHUB AUTO-PUSH (eleves.json + eleves.js) =====
let tokenGithub = localStorage.getItem("token_github") || "";

function demanderToken(){
  let t = prompt("Colle ton token GitHub (une seule fois, il restera sur ce PC) :");
  if(t){
    tokenGithub = t.trim();
    localStorage.setItem("token_github", tokenGithub);
    alert("✅ Token enregistré, maintenant tout est automatique !");
    pousserElevesAuto();
  }
}

async function getSha(nomFichier){
  try{
    let res = await fetch("https://api.github.com/repos/salam460/Pionniers/contents/" + nomFichier, {
      headers: { "Authorization": "Bearer " + tokenGithub, "Accept": "application/vnd.github+json" }
    });
    if(res.ok){ let d = await res.json(); return d.sha; }
  }catch(e){}
  return null;
}

async function pousserFichier(nomFichier, contenuTexte, sha){
  let res = await fetch("https://api.github.com/repos/salam460/Pionniers/contents/" + nomFichier, {
    method: "PUT",
    headers: { "Authorization": "Bearer " + tokenGithub, "Accept": "application/vnd.github+json" },
    body: JSON.stringify({
      message: "auto: eleves a jour",
      content: btoa(unescape(encodeURIComponent(contenuTexte))),
      sha: sha || undefined
    })
  });
  return res.ok;
}

async function pousserElevesAuto(){
  if(!tokenGithub){
    console.log("Pas de token, pas d'auto-push");
    return;
  }
  try{
    let shaJson = await getSha("eleves.json");
    await pousserFichier("eleves.json", JSON.stringify(eleves, null, 2), shaJson);
    let obj = {};
    eleves.forEach(e => { obj[e.matricule] = e; });
    let js = "const ELEVES = " + JSON.stringify(obj, null, 2) + ";\n";
    let shaJs = await getSha("eleves.js");
    await pousserFichier("eleves.js", js, shaJs);
    console.log("✅ Auto-push OK : eleves.json + eleves.js (" + eleves.length + " élèves)");
  }catch(e){ console.log("Erreur auto-push", e); }
}

function sauvegarderEleves(){
  sauvegarderElevesLocal();
  clearTimeout(window._timerPush);
  window._timerPush = setTimeout(pousserElevesAuto, 1000);
}

// ===== 3. UTILS =====
const CLASSES = ["2nde LA","2nde LB","2nde SA","2nde SB","1ère L2A","1ère L2B","1ère S2A","1ère S2B","Tle L2A","Tle L2B","Tle S2A","Tle S2B","Diplômé"];

function normaliserClasse(classe) {
  if (!classe) return "Tle L2A";
  let c = classe.trim().replace(/\s+/g, " ");
  c = c.replace(/1ere/gi, "1ère").replace(/1er/gi, "1ère");
  c = c.replace(/2nde/gi, "2nde").replace(/terminale/gi, "Tle").replace(/tle/gi, "Tle");
  c = c.replace(/^(2nde|1ère|Tle)([LS])/i, "$1 $2");
  return c;
}

function classeToCss(classe) {
  const c = normaliserClasse(classe);
  if (c === "Diplômé") return "c-diplome";
  if (c.startsWith("2nde")) return "c-2ndeA";
  if (c.startsWith("1ère")) return "c-1ereA";
  if (c.startsWith("Tle")) return "c-termA";
  return "";
}

function defilerVersTableau() {
  let cible = document.getElementById("detail-classe");
  if (cible) cible.scrollIntoView({ behavior: "smooth", block: "start" });
}

function genererMatricule() {
  let max = 0;
  for (let e of eleves) {
    let num = parseInt(String(e.matricule).split("-")[1]);
    if (!isNaN(num) && num > max) max = num;
  }
  return "2026-" + String(max + 1).padStart(3, "0");
}

function genererCode(){
  let code;
  do { code = String(Math.floor(1000 + Math.random() * 9000)); }
  while (eleves.some(e => String(e.code) === code));
  return code;
}

// ===== 4. AFFICHAGE =====
function afficherCartesClasses() {
  let conteneur = document.getElementById("cartes-classes");
  if (!conteneur) return;
  let html = "";
  CLASSES.forEach(nom => {
    let nb = eleves.filter(e => e.classe === nom).length;
    let active = (classeOuverte === nom) ? " active" : "";
    html += `
      <div class="carte ${classeToCss(nom)}${active}" onclick="cliquerCarte('${nom}')">
        <div class="nom-classe">${nom}</div>
        <div class="nombre">${nb}</div>
        <div class="label">${nb > 1 ? 'élèves' : 'élève'}</div>
        <div class="voir">${classeOuverte === nom ? '▼ Fermer' : '👁 Voir la liste'}</div>
      </div>
    `;
  });
  html += `
    <div class="carte carte-total">
      <div class="nom-classe">Total</div>
      <div class="nombre">${eleves.length}</div>
      <div class="label">élèves</div>
      <div class="voir">📋 Pionniers</div>
    </div>
  `;
  conteneur.innerHTML = html;
}

function cliquerCarte(classe) {
  if (classeOuverte === classe) {
    classeOuverte = null;
    document.getElementById("filtreClasse").value = "Toutes";
  } else {
    classeOuverte = classe;
    document.getElementById("filtreClasse").value = classe;
  }
  afficherEleves();
  if (classeOuverte) defilerVersTableau();
}

function afficherEleves() {
  afficherCartesClasses();
  let rechercheInput = document.getElementById("recherche");
  let recherche = rechercheInput ? rechercheInput.value.toLowerCase().trim() : "";
  let filtre = document.getElementById("filtreClasse").value;
  let detail = document.getElementById("detail-classe");
  let tbody = document.getElementById("listeEleves");
  if (tbody) tbody.innerHTML = "";

  if (recherche !== "") {
    let liste = eleves.filter(e =>
      e.nom.toLowerCase().includes(recherche) || e.matricule.toLowerCase().includes(recherche)
    );
    afficherResultats(liste, "🔍 Résultat pour « " + rechercheInput.value + " » (" + liste.length + ")", detail);
    return;
  }

  if (!classeOuverte && filtre === "Toutes") {
    if (detail) detail.innerHTML = `<p style="text-align:center; color:#64748b; margin:10px 0;">👆 Clique sur une carte pour voir ses élèves</p>`;
    let total = document.getElementById("total");
    if (total) total.textContent = "Total : " + eleves.length + " élèves";
    return;
  }

  let classeAffichee = classeOuverte || (filtre !== "Toutes" ? filtre : null);
  if (!classeAffichee) {
    if (detail) detail.innerHTML = "";
    return;
  }
  let listeClasse = eleves.filter(e => e.classe === classeAffichee);
  afficherResultats(listeClasse, "📋 " + classeAffichee + " (" + listeClasse.length + ")", detail);
}

function afficherResultats(liste, titre, detail) {
  if (triClassement) {
    liste = [...liste].sort((a, b) => (Number(b.moyenne) || 0) - (Number(a.moyenne) || 0));
  }
  let lignes = liste.map((ele, rang) => {
    let medaille = "";
    if (triClassement && Number(ele.moyenne) > 0) {
      if (rang === 0) medaille = "🥇 ";
      else if (rang === 1) medaille = "🥈 ";
      else if (rang === 2) medaille = "🥉 ";
      else medaille = (rang + 1) + ". ";
    }
    let i = eleves.indexOf(ele);
    let moy = Number(ele.moyenne) || 0;
    let badgeMoy = moy > 0
      ? `<span class="badge-moy ${moy >= 10 ? 'moy-ok' : 'moy-ko'}">${moy.toFixed(2)}</span>`
      : `<span class="badge-moy moy-vide">—</span>`;
    let boutons = "";
    if (ele.classe === "Diplômé") {
      boutons = `<button onclick="modifierEleve(${i})" style="background:#7c3aed;color:white;">✏️ Modifier</button>`;
    } else {
      boutons = `
      <button onclick="passerClasseSuperieure(${i})">⬆ Passer</button>
      <button onclick="retournerEleve(${i})">↩ Retour</button>
      <button onclick="supprimerEleve(${i})">Supprimer</button>
      <button onclick="voirCarte(${i})">💳 Carte</button>
      <button onclick="voirNotes(${i})">📚 Notes</button>
      <button onclick="modifierEleve(${i})" style="background:#7c3aed;color:white;">✏️ Modifier</button>
      <button onclick="changerCode(${i})" style="background:#f59e0b;color:white;">🔄 Changer code</button>
      `;
    }
    return `
      <tr>
        <td>${ele.matricule}</td>
        <td>${medaille}<b>${ele.nom}</b></td>
        <td>${ele.classe}</td>
        <td>${badgeMoy}</td>
        <td><span onclick="voirCode(this)" data-code="${ele.code || ''}" style="cursor:pointer; font-weight:bold;">****</span> 👁️</td>
        <td>${boutons}</td>
      </tr>
    `;
  }).join("");
       let statsHtml = "";
  if (afficherStats) {
    let avecNotes = liste.filter(e => Number(e.moyenne) > 0);
    let nb = avecNotes.length;
    let moyClasse = nb ? avecNotes.reduce((s, e) => s + Number(e.moyenne), 0) / nb : 0;
    let reussis = avecNotes.filter(e => Number(e.moyenne) >= 10).length;
    let taux = nb ? Math.round(reussis / nb * 100) : 0;
    let meilleur = nb ? avecNotes.reduce((a, b) => Number(b.moyenne) > Number(a.moyenne) ? b : a) : null;
    let dernier = nb ? avecNotes.reduce((a, b) => Number(b.moyenne) < Number(a.moyenne) ? b : a) : null;
    let tb = avecNotes.filter(e => Number(e.moyenne) >= 16).length;
    let bien = avecNotes.filter(e => Number(e.moyenne) >= 14 && Number(e.moyenne) < 16).length;
    let ab = avecNotes.filter(e => Number(e.moyenne) >= 12 && Number(e.moyenne) < 14).length;
    let pass = avecNotes.filter(e => Number(e.moyenne) >= 10 && Number(e.moyenne) < 12).length;
    let echec = avecNotes.filter(e => Number(e.moyenne) < 10).length;
    let carte = (titre2, valeur, couleur) => `
      <div style="flex:1; min-width:130px; background:${couleur}; border-radius:12px; padding:12px; text-align:center;">
        <div style="font-size:12px; color:#475569; font-weight:bold;">${titre2}</div>
        <div style="font-size:20px; font-weight:bold; color:#1e3a8a;">${valeur}</div>
      </div>`;
    statsHtml = `
      <div style="padding:14px; background:#f8fafc;">
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          ${carte("👥 EFFECTIF", liste.length, "#e0e7ff")}
          ${carte("📝 NOTÉS", nb + " / " + liste.length, "#e0e7ff")}
          ${carte("📊 MOY. CLASSE", nb ? moyClasse.toFixed(2) : "—", "#fef3c7")}
          ${carte("✅ RÉUSSITE", nb ? taux + "%" : "—", taux >= 50 ? "#dcfce7" : "#fee2e2")}
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px;">
          ${carte("🥇 MEILLEUR", meilleur ? meilleur.nom + " (" + Number(meilleur.moyenne).toFixed(2) + ")" : "—", "#fef9c3")}
          ${carte("📉 PLUS FAIBLE", dernier ? dernier.nom + " (" + Number(dernier.moyenne).toFixed(2) + ")" : "—", "#fee2e2")}
        </div>
        <p style="text-align:center; margin:12px 0 0; font-size:14px;">
          🌟 Très Bien (≥16) : <b>${tb}</b> &nbsp;•&nbsp; 👍 Bien (14-16) : <b>${bien}</b> &nbsp;•&nbsp; 🙂 Assez Bien (12-14) : <b>${ab}</b> &nbsp;•&nbsp; 😐 Passable (10-12) : <b>${pass}</b> &nbsp;•&nbsp; ❌ En dessous de 10 : <b>${echec}</b>
        </p>
      </div>`;
  }



  if (detail) {
    detail.innerHTML = `
      <div style="background:white; border-radius:16px; overflow:hidden; box-shadow:0 10px 25px rgba(0,0,0,0.08); max-width:980px; margin:0 auto;">
        <h3 style="text-align:center; margin:0; padding:14px; background:#1e3a8a; color:white;">${titre}
          <button onclick="basculerTri()" style="margin-left:12px; background:${triClassement ? '#f59e0b' : 'white'}; color:#1e3a8a; border:none; padding:6px 14px; border-radius:20px; font-weight:bold; cursor:pointer;">${triClassement ? '↩ Ordre normal' : '🏆 Classement'}</button>
                    <button onclick="basculerStats()" style="margin-left:8px; background:${afficherStats ? '#f59e0b' : 'white'}; color:#1e3a8a; border:none; padding:6px 14px; border-radius:20px; font-weight:bold; cursor:pointer;">${afficherStats ? '✖ Stats' : '📊 Stats'}</button>
        </h3>
         ${statsHtml}
        <table style="margin:0; box-shadow:none; border-radius:0; display:table !important;">
          <thead><tr><th>Matricule</th><th>Nom</th><th>Classe</th><th>Moyenne</th><th>Code Parent</th><th>Action</th></tr></thead>
          <tbody>
            ${lignes || '<tr><td colspan="6" style="text-align:center;">Aucun élève</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  }
  let total = document.getElementById("total");
  if (total) total.textContent = "Total : " + eleves.length + " élèves";
}

// ===== 5. ACTIONS ÉLÈVES =====
function ajouterEleve() {
  let nom = document.getElementById("nom").value.trim();
  let classe = normaliserClasse(document.getElementById("classeAjout").value);
  if (nom === "") { alert("Remplis le nom !"); return; }
  eleves.push({ matricule: genererMatricule(), nom: nom, classe: classe, code: genererCode(), moyenne: 0, paye: false, notes: {} });
  sauvegarderEleves();
  document.getElementById("filtreClasse").value = "Toutes";
  document.getElementById("recherche").value = "";
  document.getElementById("nom").value = "";
  classeOuverte = classe;
  afficherEleves();
  document.getElementById("matricule").value = genererMatricule();
}

function ajouterPlusieursEleves() {
  let zone = document.getElementById("liste-eleves");
  if (!zone) { alert("❌ Zone introuvable"); return; }
  let texte = zone.value.trim();
  if (!texte) { alert("⚠️ Colle d'abord ta liste !"); return; }
  let lignes = texte.split("\n");
  let ajoutes = 0;
  let ignores = 0;
  let maxNum = 0;
  for (let e of eleves) {
    let num = parseInt(String(e.matricule).split("-")[1]);
    if (!isNaN(num) && num > maxNum) maxNum = num;
  }
  for (let ligne of lignes) {
    ligne = ligne.trim();
    if (!ligne) continue;
    let parties = ligne.split(/[,;\t\|]/).map(p => p.trim()).filter(p => p !== "");
    if (parties.length === 1 && ligne.includes(" - ")) parties = ligne.split(" - ").map(p => p.trim());
    let nom = parties[0];
    let classe = normaliserClasse(parties[1] || "");
    if (!nom) continue;
    if (!CLASSES.includes(classe)) { ignores++; continue; }
    maxNum++;
    eleves.push({ matricule: "2026-" + String(maxNum).padStart(3, '0'), nom: nom, classe: classe, code: genererCode(), moyenne: 0, paye: false, notes: {} });
    ajoutes++;
  }
  sauvegarderEleves();
  zone.value = "";
  let msg = document.getElementById("msg-bulk");
  let texteMsg = "✅ " + ajoutes + " élèves ajoutés !" + (ignores ? " ⚠️ " + ignores + " ignorés (classe inconnue, ex : 2nde LA)" : "");
  if (msg) msg.textContent = texteMsg;
  else alert(texteMsg);
  afficherEleves();
  document.getElementById("matricule").value = genererMatricule();
}

function supprimerEleve(index) {
  if (confirm("Tu veux vraiment supprimer " + eleves[index].nom + " ?")) {
    eleves.splice(index, 1);
    sauvegarderEleves();
    afficherEleves();
    document.getElementById("matricule").value = genererMatricule();
  }
}

function passerClasseSuperieure(index) {
  let eleve = eleves[index];
  let suivante = {
    "2nde LA":"1ère L2A", "2nde LB":"1ère L2B",
    "2nde SA":"1ère S2A", "2nde SB":"1ère S2B",
    "1ère L2A":"Tle L2A", "1ère L2B":"Tle L2B",
    "1ère S2A":"Tle S2A", "1ère S2B":"Tle S2B"
  };
  if (eleve.classe === "Diplômé") { alert(eleve.nom + " est déjà Diplômé 🎓"); return; }
  if (eleve.classe.startsWith("Tle")) {
    if (confirm(eleve.nom + " passe de " + eleve.classe + " à Diplômé ?")) {
      eleve.classe = "Diplômé";
      eleve.anneeDiplome = new Date().getFullYear();
      sauvegarderEleves(); afficherEleves();
    }
    return;
  }
  let dest = suivante[eleve.classe];
  if (!dest) { alert("Classe inconnue : " + eleve.classe + "\nUtilise ✏️ Modifier pour la corriger."); return; }
  if (!confirm(eleve.nom + " passe de " + eleve.classe + " à " + dest + " ?")) return;
  eleve.classe = dest;
  delete eleve.anneeDiplome;
  sauvegarderEleves(); afficherEleves();
}

function retournerEleve(index) {
  let eleve = eleves[index];
  let precedente = {
    "1ère L2A":"2nde LA", "1ère L2B":"2nde LB",
    "1ère S2A":"2nde SA", "1ère S2B":"2nde SB",
    "Tle L2A":"1ère L2A", "Tle L2B":"1ère L2B",
    "Tle S2A":"1ère S2A", "Tle S2B":"1ère S2B"
  };
  if (eleve.classe === "Diplômé") {
    let dest = prompt(eleve.nom + " retourne en quelle classe ?", "Tle L2A");
    if (dest === null) return;
    dest = normaliserClasse(dest.trim());
    if (!CLASSES.includes(dest) || dest === "Diplômé") { alert("❌ Classe inconnue : " + dest); return; }
    eleve.classe = dest;
    delete eleve.anneeDiplome;
    sauvegarderEleves(); afficherEleves();
    return;
  }
  let dest = precedente[eleve.classe];
  if (!dest) { alert(eleve.nom + " est déjà en " + eleve.classe + ", on ne peut pas descendre plus bas."); return; }
  if (!confirm(eleve.nom + " retourne de " + eleve.classe + " à " + dest + " ?")) return;
  eleve.classe = dest;
  sauvegarderEleves(); afficherEleves();
}

function voirCode(el){
  el.textContent = (el.textContent === "****") ? el.dataset.code : "****";
}

function voirCarte(index) {
  let eleve = eleves[index];
  ouvrirDansTerminal("carte.html?matricule=" + eleve.matricule, "💳 Carte - " + eleve.nom);
}

function voirNotes(index) {
  let eleve = eleves[index];
  ouvrirDansTerminal("note.html?matricule=" + eleve.matricule + "&mode=prof", "Notes - " + eleve.nom);
}

// ===== 5B. CHANGER CODE + MODIFIER + REPARER =====
function changerCode(index){
  let eleve = eleves[index];
  let ancien = eleve.code;
  if(!confirm("Tu veux vraiment changer le code de " + eleve.nom + " ?\nAncien code : " + ancien + "\nL'ancien ne marchera plus.")) return;
  let nouveau;
  do { nouveau = String(Math.floor(1000 + Math.random() * 9000)); }
  while (eleves.some((e, j) => j !== index && String(e.code) === nouveau) || nouveau === String(ancien));
  eleve.code = nouveau;
  sauvegarderEleves();
  afficherEleves();
  let texte = "🎓 Les Pionniers\nÉlève : " + eleve.nom + "\nClasse : " + eleve.classe + "\nMatricule : " + eleve.matricule + "\nNOUVEAU Code parent : " + nouveau + "\nNe donnez ce code qu'au parent. L'ancien code ne marche plus.";
  if(confirm(texte + "\n\nTu veux copier ce message pour WhatsApp ?")){
    navigator.clipboard.writeText(texte).then(()=> alert("✅ Nouveau code copié ! Envoie-le au parent.\nAncien : " + ancien + " -> Nouveau : " + nouveau));
  } else {
    alert("✅ Nouveau code de " + eleve.nom + " : " + nouveau);
  }
}

function modifierEleve(index){
  let eleve = eleves[index];
  let nouveauNom = prompt("Corriger le nom de l'élève :", eleve.nom);
  if(nouveauNom === null) return;
  nouveauNom = nouveauNom.trim();
  if(nouveauNom === ""){ alert("Le nom ne peut pas être vide !"); return; }

  let nouvelleClasse = prompt(
    "Classe de " + nouveauNom + " :\n" + CLASSES.join("  •  "),
    eleve.classe
  );
  if(nouvelleClasse === null) return;
  nouvelleClasse = normaliserClasse(nouvelleClasse.trim());
  if(!CLASSES.includes(nouvelleClasse)){
    alert("❌ Classe inconnue : " + nouvelleClasse + "\nCopie exactement un nom de la liste.");
    return;
  }

  eleve.nom = nouveauNom;
  eleve.classe = nouvelleClasse;
  if(nouvelleClasse !== "Diplômé") delete eleve.anneeDiplome;
  sauvegarderEleves();
  afficherEleves();
  alert("✅ Modifié !\n" + eleve.nom + " → " + eleve.classe);
}

function reparerEleves(){
  let nbRepare = 0;
  let nbDoublon = 0;
  let codesVus = new Set();

  eleves.forEach(e => {
    if(!e.code || String(e.code).trim() === ""){
      e.code = genererCode();
      nbRepare++;
    }
    if(codesVus.has(String(e.code))){
      e.code = genererCode();
      nbDoublon++;
    }
    codesVus.add(String(e.code));
    if(!e.matricule){ e.matricule = genererMatricule(); nbRepare++; }
    if(!e.classe || !CLASSES.includes(normaliserClasse(e.classe))){ e.classe = "Tle L2A"; nbRepare++; }
    else e.classe = normaliserClasse(e.classe);
    if(!e.notes) e.notes = {};
    if(e.moyenne === undefined) e.moyenne = 0;
  });

  sauvegarderEleves();
  afficherEleves();
  alert("🔧 Réparation terminée !\n\n- Réparations : " + nbRepare + "\n- Codes en double réparés : " + nbDoublon + "\n- Total élèves : " + eleves.length);
}

// ===== 6. EXPORT / IMPORT =====
function exporterEleves() {
  if (eleves.length === 0) { alert("⚠️ Aucun élève à exporter !"); return; }
  if(!tokenGithub){ alert("Clique d'abord sur 🔑 GitHub"); return; }
  pousserElevesAuto().then(()=> alert("✅ Exporté sur GitHub : " + eleves.length + " élèves (eleves.json + eleves.js)"));
}

function importerEleves(event) {
  let file = event.target.files[0];
  if (!file) return;
  let reader = new FileReader();
  reader.onload = function(e) {
    try {
      let nouveaux = JSON.parse(e.target.result);
      if (!Array.isArray(nouveaux)) { alert("❌ Ce fichier n'est pas bon !"); return; }
      if (confirm("Tu veux importer " + nouveaux.length + " élèves ?\nÇa va remplacer la liste actuelle.")) {
        eleves = nouveaux;
        eleves.forEach(el => { if(!el.code) el.code = genererCode(); });
        sauvegarderEleves();
        classeOuverte = null;
        document.getElementById("filtreClasse").value = "Toutes";
        document.getElementById("recherche").value = "";
        afficherEleves();
        alert("✅ Super ! " + nouveaux.length + " élèves importés !");
      }
    } catch (err) { alert("❌ Fichier illisible !"); }
  };
  reader.readAsText(file);
  event.target.value = "";
}

// ===== 7. INIT =====
let rech = document.getElementById("recherche");
if(rech) rech.addEventListener("input", function() {
  afficherEleves();
  if (this.value.trim() !== "") defilerVersTableau();
});
let filt = document.getElementById("filtreClasse");
if(filt) filt.addEventListener("change", function() {
  if (this.value !== "Toutes") classeOuverte = this.value;
  else classeOuverte = null;
  afficherEleves();
  if (this.value !== "Toutes") defilerVersTableau();
});

afficherEleves();
let matInput = document.getElementById("matricule");
if(matInput) matInput.value = genererMatricule();