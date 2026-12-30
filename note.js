// ==========================================
// NOTE.JS - PROPRE + FINAL + SÉCURISÉ
// - Trouve par matricule, jamais eleves[0]
// - Si pas prof, impossible d'enregistrer
// - Pousse eleves.json + eleves.js
// - Matières + coefficients selon la série
// - Moyenne générale pondérée
// ==========================================

let eleves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");

const paramsNote = new URLSearchParams(window.location.search);
const matriculeNote = paramsNote.get("matricule") || paramsNote.get("id");
const modeNote = paramsNote.get("mode") || ""; // "prof" si vient du tableau
const EST_PROF = (modeNote === "prof");

let eleve = null;

// ===== MATIÈRES + COEFFICIENTS PAR SÉRIE =====
// Les clés (Maths, Francais, Histoire...) sont les anciennes :
// les notes déjà enregistrées restent compatibles.
const LIBELLES = {
  Maths: "Mathématiques",
  Francais: "Français",
  Anglais: "Anglais LV1",
  Histoire: "Histoire-Géographie",
  Physique: "Sciences Physiques",
  SVT: "SVT",
  Philosophie: "Philosophie",
  LV2: "LV2",
  EPS: "EPS"
};

const MATIERES_PAR_SERIE = {
  "2nde L":  [ {cle:"Francais",coef:4},{cle:"Anglais",coef:3},{cle:"Histoire",coef:3},{cle:"Maths",coef:2},{cle:"SVT",coef:2},{cle:"Physique",coef:2},{cle:"LV2",coef:2},{cle:"EPS",coef:1} ],
  "2nde S":  [ {cle:"Maths",coef:4},{cle:"Physique",coef:4},{cle:"SVT",coef:3},{cle:"Francais",coef:3},{cle:"Anglais",coef:2},{cle:"Histoire",coef:2},{cle:"LV2",coef:2},{cle:"EPS",coef:1} ],
  "1ère L2": [ {cle:"Francais",coef:5},{cle:"Histoire",coef:5},{cle:"Anglais",coef:4},{cle:"LV2",coef:3},{cle:"Maths",coef:2},{cle:"EPS",coef:1} ],
  "1ère S2": [ {cle:"Maths",coef:5},{cle:"Physique",coef:5},{cle:"SVT",coef:5},{cle:"Francais",coef:3},{cle:"Anglais",coef:2},{cle:"Histoire",coef:2},{cle:"EPS",coef:1} ],
  "Tle L2":  [ {cle:"Philosophie",coef:6},{cle:"Histoire",coef:6},{cle:"Francais",coef:5},{cle:"Anglais",coef:4},{cle:"Maths",coef:2},{cle:"LV2",coef:2},{cle:"EPS",coef:1} ],
  "Tle S2":  [ {cle:"SVT",coef:6},{cle:"Physique",coef:6},{cle:"Maths",coef:5},{cle:"Francais",coef:3},{cle:"Philosophie",coef:2},{cle:"Histoire",coef:2},{cle:"Anglais",coef:2},{cle:"EPS",coef:1} ]
};

function matieresEleve(){
  if(!eleve || !eleve.classe) return MATIERES_PAR_SERIE["Tle L2"];
  let c = eleve.classe;
  if(c.startsWith("2nde L"))  return MATIERES_PAR_SERIE["2nde L"];
  if(c.startsWith("2nde S"))  return MATIERES_PAR_SERIE["2nde S"];
  if(c.startsWith("1ère L2")) return MATIERES_PAR_SERIE["1ère L2"];
  if(c.startsWith("1ère S2")) return MATIERES_PAR_SERIE["1ère S2"];
  if(c.startsWith("Tle S2"))  return MATIERES_PAR_SERIE["Tle S2"];
  return MATIERES_PAR_SERIE["Tle L2"];
}

function genererLignesMatieres(){
  let corps = document.getElementById("corps-matieres");
  if(!corps) return;
  let verrouille = EST_PROF ? "" : " disabled";
  corps.innerHTML = matieresEleve().map(function(m){
    let inputs = ["d1","d2","d3","d4"].map(function(d){
      return '<td><input id="' + m.cle + '-' + d + '" type="number" min="0" max="20" step="0.25"' + verrouille + '></td>';
    }).join("");
    return '<tr><td>' + LIBELLES[m.cle] + '</td><td><b>' + m.coef + '</b></td>' + inputs +
           '<td id="' + m.cle + '-moy" class="moy-matiere">-</td> <td id="' + m.cle + '-app">-</td></tr>';
  }).join("");
}

// --- Si localStorage vide (téléphone parent), on charge eleves.json GitHub ---
async function chargerEleveDepuisGithub(){
  try{
    let r = await fetch('eleves.json?v=' + Date.now());
    if(r.ok){
      let data = await r.json();
      if(Array.isArray(data) && data.length > 0){
        if(eleves.length === 0) eleves = data;
        let trouve = data.find(e => String(e.matricule) === String(matriculeNote));
        if(trouve){
          eleve = trouve;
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
  let ligneCode = document.getElementById("ligne-code");
  if(ligneCode && EST_PROF) ligneCode.style.display = "block";

  genererLignesMatieres();

  matieresEleve().forEach(function(mat){
    let m = mat.cle;
    let n = (eleve.notes && eleve.notes[m]) || {};
    if(typeof n === "number") n = {d1: n};
    ["d1","d2","d3","d4"].forEach(function(d){
      let el = document.getElementById(m + "-" + d);
      if(el && n[d] !== undefined && n[d] !== "") el.value = n[d];
    });
  });
  calculerMoyenne();
}

if(eleve) remplirChamps();

function appreciation(moy){
  if(moy >= 16) return "Excellent";
  if(moy >= 14) return "Très Bien";
  if(moy >= 12) return "Bien";
  if(moy >= 10) return "Passable";
  if(moy >= 8) return "Insuffisant";
  return "Faible";
}


function calculerMoyenne() {
  let total = 0; let sommeCoef = 0;
  matieresEleve().forEach(function(mat){
    let m = mat.cle;
    let notes = ["d1","d2","d3","d4"].map(d => {
      let el = document.getElementById(m + "-" + d);
      return el ? el.value : "";
    }).filter(v => v !== "" && v != null).map(Number);
    let elMoy = document.getElementById(m + "-moy");
    if(notes.length > 0){
      let moy = notes.reduce((a,b) => a+b, 0) / notes.length;
            let elApp = document.getElementById(m + "-app");
      if(elApp) elApp.textContent = appreciation(moy);
      if(elMoy) elMoy.textContent = moy.toFixed(2);
      total += moy * mat.coef;
      sommeCoef += mat.coef;
    } else if(elMoy) elMoy.textContent = "-";
    ["d1","d2","d3","d4"].forEach(function(d){
      let el = document.getElementById(m + "-" + d);
      if(el) el.oninput = calculerMoyenne;
    });
  });
  let elGen = document.getElementById("moyenne");
  if(elGen) elGen.textContent = sommeCoef ? (total / sommeCoef).toFixed(2) : "...";

  let moyGen = sommeCoef ? total / sommeCoef : 0;
  let elMention = document.getElementById("bull-mention");
  if(elMention) elMention.textContent = sommeCoef ? appreciation(moyGen) : "—";
  let elRang = document.getElementById("bull-rang");
  if(elRang && eleve){
    let classe = eleves.filter(e => e.classe === eleve.classe && Number(e.moyenne) > 0)
                       .sort((a,b) => Number(b.moyenne) - Number(a.moyenne));
    let pos = classe.findIndex(e => String(e.matricule) === String(eleve.matricule));
    elRang.textContent = pos >= 0 ? (pos + 1) + (pos === 0 ? "er" : "e") + " / " + classe.length : "—";
  }
  let elDate = document.getElementById("bull-date");
  if(elDate) elDate.textContent = new Date().toLocaleDateString('fr-FR');
  }

// ===== SÉCURITÉ : SEUL LE PROF PEUT ENREGISTRER =====
function sauvegarderNotes() {
  if(!EST_PROF){ alert("🔒 Lecture seule - Seul l'école peut modifier les notes"); return; }
  if(!eleve) return;
  eleve.notes = eleve.notes || {};
  matieresEleve().forEach(function(mat){
    let m = mat.cle;
    eleve.notes[m] = {
      d1: document.getElementById(m + "-d1").value,
      d2: document.getElementById(m + "-d2").value,
      d3: document.getElementById(m + "-d3").value,
      d4: document.getElementById(m + "-d4").value
    };
  });
  let codeInput = document.getElementById("code-secret");
  if(codeInput && codeInput.value.trim() !== "") eleve.code = codeInput.value.trim();
  let elGen = document.getElementById("moyenne");
  eleve.moyenne = elGen ? parseFloat(elGen.textContent) || 0 : 0;
  localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  pousserApresSave();
  alert("✅ Notes enregistrées ! Moyenne pondérée : " + eleve.moyenne + " - Auto-push en cours...");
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

// ===== IMPRESSION BULLETIN =====
function imprimerBulletin(){
  let sep = location.search ? "&" : "?";
  window.open(location.href + sep + "print=1", "_blank");
}
if(new URLSearchParams(location.search).get("print") === "1"){
  setTimeout(function(){ window.print(); }, 1500);
}