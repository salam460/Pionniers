let eleves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");
let nomChoisi = localStorage.getItem("eleveSelectionne");
let eleve = eleves.find(e => e.nom === nomChoisi) || eleves[0];
let matieres = ["Maths","Francais","Anglais","Histoire","Physique","SVT"];

if (eleve) {
  document.getElementById("nom-eleve").textContent = eleve.nom;
  document.getElementById("classe-eleve").textContent = eleve.classe;
  document.getElementById("matricule-eleve").textContent = eleve.matricule;
  document.getElementById("code-secret").value = eleve.code || "";
  // Remplir les devoirs existants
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
  // Recalculer à chaque frappe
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
  // Moyenne générale cachée mais calculée
  let elGen = document.getElementById("moyenne");
  eleve.moyenne = elGen ? parseFloat(elGen.textContent) || 0 : 0;
  localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  alert("✅ Notes enregistrées avec Devoir 4 !");
}

function marquerPaiement(paye) {
  if (!eleve) return;
  let mois = document.getElementById("mois-paiement").value;
  let montant = document.getElementById("montant-paiement").value || "10000";
  eleve.paiement = paye ? "PAYE" : "NON PAYE";
  eleve.mois = mois;
  eleve.montant = montant;
  localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  afficherPaiement();
  alert(paye ? "✅ " + mois + " : PAYÉ" : "❌ " + mois + " : NON PAYÉ");
}

function afficherPaiement() {
  let bandeau = document.getElementById("bandeau-paiement");
  let statut = document.getElementById("statut-paiement");
  if (!eleve || !bandeau) return;
  if (eleve.paiement === "PAYE") {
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