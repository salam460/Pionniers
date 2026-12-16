// ==========================================
// NOTE.JS - PROPRE + FINAL
// Trouve par matricule, jamais par nom
// Paiement en objet, pour que le gardien comprenne
// Auto-push GitHub, plus besoin d'exporter
// ==========================================

let eleves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");

// 1. ON CHERCHE PAR MATRICULE DANS L'URL, JAMAIS PAR eleveSelectionne
const paramsNote = new URLSearchParams(window.location.search);
const matriculeNote = paramsNote.get("matricule") || paramsNote.get("id");
let eleve = eleves.find(e => String(e.matricule) === String(matriculeNote)) || eleves[0];
let matieres = ["Maths","Francais","Anglais","Histoire","Physique","SVT"];

// ===== AUTO-PUSH GITHUB - même token que le tableau =====
async function pousserElevesAuto(){
  let token = localStorage.getItem("token_github") || "";
  if(!token) return;
  try{
    let res = await fetch("https://api.github.com/repos/salam460/Pionniers/contents/eleves.json", {
      headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" }
    });
    let sha = null;
    if(res.ok){ let data = await res.json(); sha = data.sha; }
    let contenu = btoa(unescape(encodeURIComponent(JSON.stringify(eleves, null, 2))));
    await fetch("https://api.github.com/repos/salam460/Pionniers/contents/eleves.json", {
      method: "PUT",
      headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" },
      body: JSON.stringify({ message: "auto: notes/paiement a jour", content: contenu, sha: sha || undefined })
    });
  }catch(e){ console.log("Erreur auto-push", e); }
}
function pousserApresSave(){
  clearTimeout(window._timerPushNote);
  window._timerPushNote = setTimeout(pousserElevesAuto, 1000);
}

if (eleve) {
  document.getElementById("nom-eleve").textContent = eleve.nom;
  document.getElementById("classe-eleve").textContent = eleve.classe;
  document.getElementById("matricule-eleve").textContent = eleve.matricule;
  document.getElementById("code-secret").value = eleve.code || "";
  matieres.forEach(function(m){
    let n = (eleve.notes && eleve.notes[m]) || {};
    ["d1","d2","d3","d4"].forEach(function(d){
      let el = document.getElementById(m + "-" + d);
      if (el && n[d] !== undefined && n[d] !== "") el.value = n[d];
    });
  });
  calculerMoyenne();
}

function calculerMoyenne() {
  let total = 0; let count = 0;
  matieres.forEach(function(m){
    let v1 = document.getElementById(m + "-d1") ? document.getElementById(m + "-d1").value : "";
    let v2 = document.getElementById(m + "-d2") ? document.getElementById(m + "-d2").value : "";
    let v3 = document.getElementById(m + "-d3") ? document.getElementById(m + "-d3").value : "";
    let v4 = document.getElementById(m + "-d4") ? document.getElementById(m + "-d4").value : "";
    let notes = [v1, v2, v3, v4].filter(v => v !== "" && v != null).map(Number);
    if (notes.length > 0) {
      let moy = notes.reduce((a,b) => a+b, 0) / notes.length;
      let elMoy = document.getElementById(m + "-moy");
      if (elMoy) elMoy.textContent = moy.toFixed(2);
      total += moy; count++;
    }
  });
  let elGen = document.getElementById("moyenne");
  if (elGen) elGen.textContent = count ? (total/count).toFixed(2) : "...";
  matieres.forEach(function(m){
    ["d1","d2","d3","d4"].forEach(function(d){
      let el = document.getElementById(m + "-" + d);
      if (el) el.oninput = calculerMoyenne;
    });
  });
}

function sauvegarderNotes() {
  if (!eleve) return;
  eleve.notes = eleve.notes || {};
  matieres.forEach(function(m){
    let d1 = document.getElementById(m + "-d1").value;
    let d2 = document.getElementById(m + "-d2").value;
    let d3 = document.getElementById(m + "-d3").value;
    let d4 = document.getElementById(m + "-d4").value;
    eleve.notes[m] = { d1: d1, d2: d2, d3: d3, d4: d4 };
  });
  eleve.code = document.getElementById("code-secret").value;
  let elGen = document.getElementById("moyenne");
  eleve.moyenne = elGen ? parseFloat(elGen.textContent) || 0 : 0;
  localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  pousserApresSave();
  alert("✅ Notes enregistrées avec Devoir 4 ! + Auto-push en cours...");
}

function marquerPaiement(paye) {
  if (!eleve) return;
  let mois = document.getElementById("mois-paiement").value;
  let montant = document.getElementById("montant-paiement").value || "10000";
  // FORMAT QUE LE GARDIEN COMPREND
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
  if (!eleve || !bandeau) return;
  let estPaye = eleve.paye === true || eleve.paiement === "PAYE" || (eleve.paiement && eleve.paiement.reste === 0);
  if (estPaye) {
    bandeau.textContent = "🟢 " + (eleve.mois || "Décembre") + " : PAYÉ - " + (eleve.montant || "") + " F - ENTRÉE AUTORISÉE";
    bandeau.style.background = "#d1fae5"; bandeau.style.color = "green";
    if (statut) statut.textContent = "✅ Payé";
  } else {
    bandeau.textContent = "🔴 " + (eleve.mois || "Décembre") + " : NON PAYÉ - " + (eleve.montant || "") + " F - ENTRÉE REFUSÉE";
    bandeau.style.background = "#fee2e2"; bandeau.style.color = "red";
    if (statut) statut.textContent = "❌ Non payé";
  }
}
afficherPaiement();