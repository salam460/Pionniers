// ==========================================
// NOTE.JS - PROPRE + FINAL + SÉCURISÉ
// - Trouve par matricule, jamais eleves[0]
// - Si pas prof, impossible d'enregistrer
// - Pousse eleves.json + eleves.js
// ==========================================

let eleves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");

const paramsNote = new URLSearchParams(window.location.search);
const matriculeNote = paramsNote.get("matricule") || paramsNote.get("id");
const modeNote = paramsNote.get("mode") || ""; // "prof" si vient du tableau
const EST_PROF = (modeNote === "prof");

let eleve = null;
let matieres = ["Maths","Francais","Anglais","Histoire","Physique","SVT"];

// --- Si localStorage vide (téléphone parent), on charge eleves.json GitHub ---
async function chargerEleveDepuisGithub(){
  try{
    let r = await fetch('eleves.json?v=' + Date.now());
    if(r.ok){
      let data = await r.json();
      if(Array.isArray(data) && data.length > 0){
        // On ne remplace pas si on a déjà la liste locale
        if(eleves.length === 0) eleves = data;
        let trouve = data.find(e => String(e.matricule) === String(matriculeNote));
        if(trouve){
          eleve = trouve;
          // On met à jour la liste locale pour l'affichage
          let idx = eleves.findIndex(e => String(e.matricule) === String(matriculeNote));
          if(idx >= 0) eleves[idx] = eleve; else eleves.push(eleve);
          remplirChamps();
          afficherPaiement();
        }
      }
    }
  }catch(e){}
}

// On cherche SANS fallback vers eleves[0] - jamais !
if(matriculeNote){
  eleve = eleves.find(e => String(e.matricule) === String(matriculeNote)) || null;
}
if(!eleve && matriculeNote){
  // Pas trouvé en local, on essaie GitHub
  chargerEleveDepuisGithub();
}

// ===== AUTO-PUSH : eleves.json + eleves.js =====
async function getSha(nomFichier, token){
  try{
    let res = await fetch("https://api.github.com/repos/salam460/Pionniers/contents/" + nomFichier, {
      headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" }
    });
    if(res.ok){ let d = await res.json(); return d.sha; }
  }catch(e){}
  return null;
}
async function pousserFichier(nomFichier, contenu, token, sha){
  await fetch("https://api.github.com/repos/salam460/Pionniers/contents/" + nomFichier, {
    method: "PUT",
    headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" },
    body: JSON.stringify({ message: "auto: notes/paiement a jour", content: btoa(unescape(encodeURIComponent(contenu))), sha: sha || undefined })
  });
}
async function pousserElevesAuto(){
  let token = localStorage.getItem("token_github") || "";
  if(!token) return;
  try{
    let shaJson = await getSha("eleves.json", token);
    await pousserFichier("eleves.json", JSON.stringify(eleves, null, 2), token, shaJson);
    let obj = {};
    eleves.forEach(e => { obj[e.matricule] = e; });
    let js = "const ELEVES = " + JSON.stringify(obj, null, 2) + ";\n";
    let shaJs = await getSha("eleves.js", token);
    await pousserFichier("eleves.js", js, token, shaJs);
    console.log("✅ Auto-push notes OK");
  }catch(e){ console.log("Erreur auto-push", e); }
}
function pousserApresSave(){
  clearTimeout(window._timerPushNote);
  window._timerPushNote = setTimeout(pousserElevesAuto, 1000);
}

function remplirChamps(){
  if(!eleve) return;
  let nomEl = document.getElementById("nom-eleve");
  if(nomEl) nomEl.textContent = eleve.nom;
  let clEl = document.getElementById("classe-eleve");
  if(clEl) clEl.textContent = eleve.classe;
  let matEl = document.getElementById("matricule-eleve");
  if(matEl) matEl.textContent = eleve.matricule;
  let codeEl = document.getElementById("code-secret");
  if(codeEl) codeEl.value = eleve.code || "1234";
if(!eleve.code) eleve.code = "1234";
  matieres.forEach(function(m){
    let n = (eleve.notes && eleve.notes[m]) || {};
    // Si notes[m] est un chiffre (ancien format), on le met en d1
    if(typeof n === "number") n = {d1: n};
    ["d1","d2","d3","d4"].forEach(function(d){
      let el = document.getElementById(m + "-" + d);
      if(el && n[d] !== undefined && n[d] !== "") el.value = n[d];
    });
  });
  calculerMoyenne();
}

if(eleve) remplirChamps();

function calculerMoyenne() {
  let total = 0; let count = 0;
  matieres.forEach(function(m){
    let notes = ["d1","d2","d3","d4"].map(d => {
      let el = document.getElementById(m + "-" + d);
      return el ? el.value : "";
    }).filter(v => v !== "" && v != null).map(Number);
    if(notes.length > 0){
      let moy = notes.reduce((a,b) => a+b, 0) / notes.length;
      let elMoy = document.getElementById(m + "-moy");
      if(elMoy) elMoy.textContent = moy.toFixed(2);
      total += moy; count++;
    }
  });
  let elGen = document.getElementById("moyenne");
  if(elGen) elGen.textContent = count ? (total/count).toFixed(2) : "...";
  matieres.forEach(function(m){
    ["d1","d2","d3","d4"].forEach(function(d){
      let el = document.getElementById(m + "-" + d);
      if(el) el.oninput = calculerMoyenne;
    });
  });
}

// ===== SÉCURITÉ : SEUL LE PROF PEUT ENREGISTRER =====
function sauvegarderNotes() {
  if(!EST_PROF){ alert("🔒 Lecture seule - Seul l'école peut modifier les notes"); return; }
  if(!eleve) return;
  eleve.notes = eleve.notes || {};
  matieres.forEach(function(m){
    let d1 = document.getElementById(m + "-d1").value;
    let d2 = document.getElementById(m + "-d2").value;
    let d3 = document.getElementById(m + "-d3").value;
    let d4 = document.getElementById(m + "-d4").value;
    eleve.notes[m] = { d1: d1, d2: d2, d3: d3, d4: d4 };
  });
  // Le code ne change QUE si on est prof et que le champ n'est pas vide
  let codeInput = document.getElementById("code-secret");
  if(codeInput && codeInput.value.trim() !== "") eleve.code = codeInput.value.trim();
  let elGen = document.getElementById("moyenne");
  eleve.moyenne = elGen ? parseFloat(elGen.textContent) || 0 : 0;
  localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  pousserApresSave();
  alert("✅ Notes enregistrées avec Devoir 4 ! + Auto-push en cours...");
}

function marquerPaiement(paye) {
  if(!EST_PROF){ alert("🔒 Lecture seule - Seul l'école peut modifier le paiement"); return; }
  if(!eleve) return;
  let mois = document.getElementById("mois-paiement").value;
  let montant = document.getElementById("montant-paiement").value || "10000";
  eleve.paye = paye ? true : false;
  eleve.paiement = paye
    ? { total: Number(montant), paye: Number(montant), reste: 0 }
    : { total: Number(montant), paye: 0, reste: Number(montant) };
  eleve.mois = mois;
  eleve.montant = montant;
  localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  pousserApresSave();
  afficherPaiement();
  alert(paye ? "✅ " + mois + " : PAYÉ" : "❌ " + mois + " : NON PAYÉ");
}

function afficherPaiement() {
  let bandeau = document.getElementById("bandeau-paiement");
  let statut = document.getElementById("statut-paiement");
  if(!eleve || !bandeau) return;
  let estPaye = eleve.paye === true || (eleve.paiement && eleve.paiement.reste === 0);
  if(estPaye){
    bandeau.textContent = "🟢 " + (eleve.mois || "Décembre") + " : PAYÉ - " + (eleve.montant || "") + " F - ENTRÉE AUTORISÉE";
    bandeau.style.background = "#d1fae5"; bandeau.style.color = "green";
    if(statut) statut.textContent = "✅ Payé";
  } else {
    bandeau.textContent = "🔴 " + (eleve.mois || "Décembre") + " : NON PAYÉ - " + (eleve.montant || "") + " F - ENTRÉE REFUSÉE";
    bandeau.style.background = "#fee2e2"; bandeau.style.color = "red";
    if(statut) statut.textContent = "❌ Non payé";
  }
}
afficherPaiement();