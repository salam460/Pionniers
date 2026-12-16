// NOTE-PARENT.JS - Lit les notes depuis le lien QR, pas depuis ton PC
function getParam(nom) {
  let url = new URLSearchParams(window.location.search);
  return url.get(nom);
}

let matieres = ["Maths","Francais","Anglais","Histoire","Physique","SVT"];
let nomsAffichage = { Maths:"Maths", Francais:"Français", Anglais:"Anglais", Histoire:"Histoire-Géo", Physique:"Physique-Chimie", SVT:"SVT" };

// 1. On essaie de lire depuis le lien QR : ?matricule=...&nom=...
let matriculeQR = getParam("matricule");
let nomQR = getParam("nom");
let classeQR = getParam("classe");

// 2. Si pas de lien QR, on essaie localStorage (pour tester sur ton PC)
let eleve = null;
if (matriculeQR) {
  eleve = { nom: nomQR || "Élève", classe: classeQR || "-", matricule: matriculeQR, notes: {} };
  // On lit les notes dans le lien : Maths_d1, Maths_d2...
  matieres.forEach(m => {
    eleve.notes[m] = {
      d1: getParam(m + "_d1") || "",
      d2: getParam(m + "_d2") || "",
      d3: getParam(m + "_d3") || ""
    };
  });
} else {
  let eleves = JSON.parse(localStorage.getItem("eleves_pionniers")) || [];
  let choisi = localStorage.getItem("eleveSelectionne");
  eleve = eleves.find(e => e.matricule === choisi) || eleves.find(e => e.nom === choisi) || eleves[0];
  if (!eleve) eleve = { nom: "Aucun élève", classe: "-", matricule: "-", notes: {} };
}

document.getElementById("nom-eleve").textContent = eleve.nom;
document.getElementById("classe-eleve").textContent = eleve.classe;
document.getElementById("matricule-eleve").textContent = eleve.matricule;

let html = "";
let total = 0, nb = 0;
matieres.forEach(m => {
  let n = (eleve.notes && eleve.notes[m]) || {};
  let d1 = n.d1 !== undefined && n.d1 !== "" && n.d1 !== null ? n.d1 : "-";
  let d2 = n.d2 !== undefined && n.d2 !== "" && n.d2 !== null ? n.d2 : "-";
  let d3 = n.d3 !== undefined && n.d3 !== "" && n.d3 !== null ? n.d3 : "-";
  let vals = [n.d1, n.d2, n.d3].filter(v => v !== "" && v !== undefined && v !== null).map(Number);
  let moy = vals.length > 0 ? (vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(2) : "-";
  if (moy !== "-") { total += parseFloat(moy); nb++; }
  html += `<tr><td>${nomsAffichage[m]}</td><td>${d1}</td><td>${d2}</td><td>${d3}</td><td class="moy">${moy}</td></tr>`;
});
document.getElementById("table-notes").innerHTML = html;
document.getElementById("moyenne").textContent = nb > 0 ? (total/nb).toFixed(2) : "0";
// Vérification du code secret
let codeVrai = getParam("code") || "1234";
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