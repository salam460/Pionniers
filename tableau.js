// ==========================================
// TABLEAU.JS - Les Pionniers - PROPRE + FINAL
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
  // En ligne : si localStorage vide, on charge eleves.json sur GitHub (31 élèves)
  // et pas les 4 par défaut
  fetch('eleves.json?v=' + Date.now())
    .then(r => r.json())
    .then(data => {
      if (Array.isArray(data) && data.length > 0) {
        eleves = data;
        eleves.forEach(e => { if(!e.code) e.code = genererCode(); });
        localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
        afficherEleves();
        let m = document.getElementById("matricule");
        if(m) m.value = genererMatricule();
      }
    }).catch(()=>{});
}

// Si un ancien élève n'a pas de code, on lui en donne un
if (eleves) eleves.forEach(e => { if(!e.code) e.code = genererCode(); });

let classeOuverte = null;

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
    // 1. eleves.json -> pour le tableau
    let shaJson = await getSha("eleves.json");
    await pousserFichier("eleves.json", JSON.stringify(eleves, null, 2), shaJson);
    // 2. eleves.js -> pour gardien + parent + carte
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
function normaliserClasse(classe) {
  if (!classe) return "Terminale A";
  let c = classe.trim().replace(/\s+/g, " ");
  c = c.replace(/1ere/gi, "1ère").replace(/1er/gi, "1ère");
  c = c.replace(/2nde/gi, "2nde").replace(/terminale/gi, "Terminale");
  return c;
}

function classeToCss(classe) {
  if (classe === "2nde A") return "c-2ndeA";
  if (classe === "2nde B") return "c-2ndeB";
  if (classe === "1ère A") return "c-1ereA";
  if (classe === "1ère B") return "c-1ereB";
  if (classe === "Terminale A") return "c-termA";
  if (classe === "Terminale B") return "c-termB";
  if (classe === "Diplômé") return "c-diplome";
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
  let classes = ["2nde A", "2nde B", "1ère A", "1ère B", "Terminale A", "Terminale B", "Diplômé"];
  let html = "";
  classes.forEach(nom => {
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
  let lignes = liste.map(ele => {
    let i = eleves.indexOf(ele);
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
        <td><b>${ele.nom}</b></td>
        <td>${ele.classe}</td>
        <td><b>${ele.code || ''}</b></td>
        <td>${boutons}</td>
      </tr>
    `;
  }).join("");

  if (detail) {
    detail.innerHTML = `
      <div style="background:white; border-radius:16px; overflow:hidden; box-shadow:0 10px 25px rgba(0,0,0,0.08); max-width:980px; margin:0 auto;">
        <h3 style="text-align:center; margin:0; padding:14px; background:#1e3a8a; color:white;">${titre}</h3>
        <table style="margin:0; box-shadow:none; border-radius:0; display:table !important;">
          <thead><tr><th>Matricule</th><th>Nom</th><th>Classe</th><th>Code Parent</th><th>Action</th></tr></thead>
          <tbody>
            ${lignes || '<tr><td colspan="4" style="text-align:center;">Aucun élève</td></tr>'}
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
    let classe = normaliserClasse(parties[1] || "Terminale A");
    if (!nom) continue;
    maxNum++;
    eleves.push({ matricule: "2026-" + String(maxNum).padStart(3, '0'), nom: nom, classe: classe, code: genererCode(), moyenne: 0, paye: false, notes: {} });
    ajoutes++;
  }
  sauvegarderEleves();
  zone.value = "";
  let msg = document.getElementById("msg-bulk");
  if (msg) msg.textContent = "✅ Super ! " + ajoutes + " élèves ajoutés !";
  else alert("✅ Super ! " + ajoutes + " élèves ajoutés !");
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
  let niveaux = ["2nde", "1ère", "Terminale"];
  let pos = niveaux.indexOf(eleve.classe.split(" ")[0]);
  if (pos === -1) { alert(eleve.nom + " est déjà en " + eleve.classe); return; }
  if (pos === niveaux.length - 1) {
    if (confirm(eleve.nom + " passe de " + eleve.classe + " à Diplômé ?")) {
      eleve.classe = "Diplômé";
      eleve.anneeDiplome = new Date().getFullYear();
      sauvegarderEleves();
      afficherEleves();
    }
    return;
  }
  let choix = prompt(eleve.nom + " passe en " + niveaux[pos + 1] + " : Tape A ou B", "A");
  if (choix === null) return;
  choix = choix.toUpperCase().trim();
  if (choix !== "A" && choix !== "B") { alert("Tape juste A ou B"); return; }
  eleve.classe = niveaux[pos + 1] + " " + choix;
  delete eleve.anneeDiplome;
  sauvegarderEleves();
  afficherEleves();
}

function retournerEleve(index) {
  let eleve = eleves[index];
  if (eleve.classe === "Diplômé") {
    let choix = prompt(eleve.nom + " retourne en Terminale : Tape A ou B", "A");
    if (choix === null) return;
    choix = choix.toUpperCase().trim();
    if (choix !== "A" && choix !== "B") { alert("Tape juste A ou B"); return; }
    eleve.classe = "Terminale " + choix;
    delete eleve.anneeDiplome;
    sauvegarderEleves();
    afficherEleves();
    return;
  }
  let niveaux = ["2nde", "1ère", "Terminale"];
  let pos = niveaux.indexOf(eleve.classe.split(" ")[0]);
  if (pos <= 0) { alert(eleve.nom + " est déjà en " + eleve.classe); return; }
  let choix = prompt(eleve.nom + " retourne en " + niveaux[pos - 1] + " : Tape A ou B", "A");
  if (choix === null) return;
  choix = choix.toUpperCase().trim();
  if (choix !== "A" && choix !== "B") { alert("Tape juste A ou B"); return; }
  eleve.classe = niveaux[pos - 1] + " " + choix;
  delete eleve.anneeDiplome;
  sauvegarderEleves();
  afficherEleves();
}

function voirCode(index){
  let eleve = eleves[index];
  if(!eleve.code){ eleve.code = genererCode(); sauvegarderEleves(); }
  let texte = "🎓 Les Pionniers\nÉlève : " + eleve.nom + "\nClasse : " + eleve.classe + "\nMatricule : " + eleve.matricule + "\nCode parent : " + eleve.code + "\nNe donnez ce code qu'au parent.";
  if(confirm(texte + "\n\nTu veux copier ce message pour WhatsApp ?")){
    navigator.clipboard.writeText(texte).then(()=> alert("✅ Copié ! Colle-le sur WhatsApp au parent."));
  } else {
    alert("Code de " + eleve.nom + " : " + eleve.code);
  }
}

function voirCarte(index) {
  let eleve = eleves[index];
  ouvrirDansTerminal("carte.html?matricule=" + eleve.matricule, "💳 Carte - " + eleve.nom);
}

function voirNotes(index) {
  let eleve = eleves[index];
 ouvrirDansTerminal("note.html?matricule=" + eleve.matricule + "&mode=prof", "Notes - " + eleve.nom);
}
// ===== 5B. NOUVEAU : CHANGER CODE + REPARER =====
function changerCode(index){
  let eleve = eleves[index];
  let ancien = eleve.code;
  if(!confirm("Tu veux vraiment changer le code de " + eleve.nom + " ?\nAncien code : " + ancien + "\nL'ancien ne marchera plus.")) return;

  // Génère un nouveau code différent de tous les autres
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

  // 1. Modifier le nom
  let nouveauNom = prompt("Corriger le nom de l'élève :\nAncien nom : " + eleve.nom, eleve.nom);
  if(nouveauNom === null) return; // Si Annuler, on arrête
  nouveauNom = nouveauNom.trim();
  if(nouveauNom === ""){ alert("Le nom ne peut pas être vide !"); return; }

  // 2. Modifier la classe
  let nouvelleClasse = prompt("Corriger la classe de " + nouveauNom + " :\nAncienne classe : " + eleve.classe + "\n\nTape par exemple : 2nde A, 1ère B, Terminale A", eleve.classe);
  if(nouvelleClasse === null) return;
  nouvelleClasse = normaliserClasse(nouvelleClasse);

  // 3. On enregistre
  eleve.nom = nouveauNom;
  eleve.classe = nouvelleClasse;
  sauvegarderEleves();
  afficherEleves();

  alert("✅ Modifié !\nNouveau nom : " + eleve.nom + "\nNouvelle classe : " + eleve.classe + "\n\nN'oublie pas de cliquer sur ⬇️ Exporter pour envoyer sur GitHub.");
}

function reparerEleves(){
  let nbRepare = 0;
  let nbDoublon = 0;
  let codesVus = new Set();

  eleves.forEach(e => {
    // 1. Si pas de code ou code vide -> on en crée un
    if(!e.code || String(e.code).trim() === ""){
      e.code = genererCode();
      nbRepare++;
    }
    // 2. Si code en double -> on en crée un nouveau
    if(codesVus.has(String(e.code))){
      e.code = genererCode();
      nbDoublon++;
    }
    codesVus.add(String(e.code));
    // 3. Si pas de matricule
    if(!e.matricule){ e.matricule = genererMatricule(); nbRepare++; }
    // 4. Si pas de classe
    if(!e.classe){ e.classe = "Terminale A"; nbRepare++; }
    // 5. Si pas de notes
    if(!e.notes) e.notes = {};
    if(e.moyenne === undefined) e.moyenne = 0;
  });

  sauvegarderEleves();
  afficherEleves();
  alert("🔧 Réparation terminée !\n\n- Codes manquants réparés : " + nbRepare + "\n- Codes en double réparés : " + nbDoublon + "\n- Total élèves : " + eleves.length + "\n\nSi tout est bon, clique sur ⬇️ Exporter pour envoyer sur GitHub.");
}

// ===== 6. EXPORT / IMPORT =====
function exporterEleves() {
  if (eleves.length === 0) { alert("⚠️ Aucun élève à exporter !"); return; }
  if(!tokenGithub){ alert("Clique d'abord sur 🔑 Connecter GitHub"); return; }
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
