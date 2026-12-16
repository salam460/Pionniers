// NOTE-PARENT.JS - PROPRE - Adapté au vrai tableau ELEVES
function getParam(nom) {
  let url = new URLSearchParams(window.location.search);
  return url.get(nom);
}

// ===== TON VRAI TABLEAU - Même que dans carte.js et gardien.html =====
const ELEVES = {
  "2026-031": {
    nom: "KARIM SALAM",
    classe: "2nde A",
    code: "2580",
    photo: "photo-karim.jpg",
    notes: {
      "Maths": [16, 14],
      "PC": [15, 18],
      "SVT": [13, 12],
      "Français": [11, 10]
    },
    paiement: { total: 75000, paye: 50000, reste: 25000 }
  }
};

const nomsAffichage = { "Maths": "Maths", "PC": "Physique-Chimie", "SVT": "SVT", "Français": "Français" };

// 1. On cherche l'élève par matricule dans le lien QR
let matriculeQR = getParam("matricule");
let eleve = null;
if (matriculeQR && ELEVES[matriculeQR]) {
  eleve = ELEVES[matriculeQR];
  eleve.matricule = matriculeQR;
} else {
  // Secours : localStorage pour tester sur ton PC
  try {
    let eleves = JSON.parse(localStorage.getItem("eleves_pionniers")) || [];
    let choisi = localStorage.getItem("eleveSelectionne");
    eleve = Array.isArray(eleves) ? (eleves.find(e => e.matricule === choisi) || eleves.find(e => e.nom === choisi) || eleves[0]) : null;
  } catch(e) {}
  if (!eleve) eleve = { nom: "Aucun élève", classe: "-", matricule: "-", notes: {}, paiement: null, code: "2580" };
}

document.getElementById("nom-eleve").textContent = eleve.nom;
document.getElementById("classe-eleve").textContent = eleve.classe;
document.getElementById("matricule-eleve").textContent = eleve.matricule;

// ===== BANDE PAIEMENT PARENT =====
const bande = document.getElementById("bande-statut");
if (bande && eleve.paiement) {
  const reste = eleve.paiement.reste || 0;
  if (reste === 0) {
    bande.className = "bande-verte";
    bande.textContent = "✅ PAIEMENT : PAYÉ - Reste 0 F";
  } else {
    bande.className = "bande-rouge";
    bande.textContent = "❌ PAIEMENT : RESTE " + reste + " F";
  }
  bande.style.display = "block";
  const detail = document.getElementById("detail-paiement");
  if (detail) detail.textContent = "Total " + eleve.paiement.total + " F - Payé " + eleve.paiement.paye + " F - Reste " + reste + " F";
}

// ===== NOTES : [16,14] -> Moyenne =====
let html = "";
let total = 0, nb = 0;
for (let m in eleve.notes) {
  let notes = eleve.notes[m];
  let d1 = Array.isArray(notes) ? notes[0] : "-";
  let d2 = Array.isArray(notes) ? (notes[1] !== undefined ? notes[1] : "-") : "-";
  let vals = Array.isArray(notes) ? notes.filter(v => v !== "" && v !== null && v !== undefined).map(Number) : [];
  let moy = vals.length > 0 ? (vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(2) : "-";
  if (moy !== "-") { total += parseFloat(moy); nb++; }
  let couleur = moy !== "-" && parseFloat(moy) >= 10 ? "background:#dcfce7;color:#166534;" : "background:#fee2e2;color:#991b1b;";
  html += `<tr><td>${nomsAffichage[m] || m}</td><td>${d1}</td><td>${d2}</td><td style="${couleur}" class="moy">${moy}</td></tr>`;
}
document.getElementById("table-notes").innerHTML = html;
document.getElementById("moyenne").textContent = nb > 0 ? (total/nb).toFixed(2) : "0";

// ===== CODE SECRET - Vient du tableau, pas 1234 =====
let codeVrai = eleve.code || getParam("code") || "2580";
function verifierCode() {
  let tape = document.getElementById("input-code").value;
  if (tape === codeVrai) {
    document.getElementById("zone-code").style.display = "none";
    document.getElementById("zone-notes").style.display = "block";
  } else {
    document.getElementById("msg-erreur").style.display = "block";
  }
}
// Au début, on cache les notes
document.getElementById("zone-notes").style.display = "none";