/* ==========================================
   CARTE.JS - PROPRE
   Carte = Photo + Nom + Classe + Matricule + QR
   Le nom vient du TABLEAU, jamais d'une liste en dur
   ========================================== */

const LIEN_SITE = "https://salam460.github.io/Pionniers";

// Secours si le tableau est vide - MÊME liste que tableau.js
const ELEVES_SECOURS = {
  "2026-001": { nom: "Awa Diallo", classe: "Terminale A", photo: "photo-2026-001.jpg" },
  "2026-002": { nom: "Moussa Fall", classe: "Terminale A", photo: "photo-2026-002.jpg" },
  "2026-003": { nom: "Fatou Ndiaye", classe: "1ère A", photo: "photo-2026-003.jpg" },
  "2026-004": { nom: "Ibrahima Sow", classe: "2nde B", photo: "photo-2026-004.jpg" },
};

let photoChoisie = null;

function getEleve() {
  const params = new URLSearchParams(window.location.search);
  const mat = params.get("matricule") || params.get("id") || "2026-001";

  // 1. VRAIE LISTE : celle du tableau
  try {
    const sauves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");
    const trouve = sauves.find(e => String(e.matricule) === String(mat));
    if (trouve) return { ...trouve, matricule: mat };
  } catch(e) {}

  // 2. SECOURS
  if (ELEVES_SECOURS[mat]) return { ...ELEVES_SECOURS[mat], matricule: mat };

  return { matricule: mat, nom: "Élève introuvable", classe: "-", photo: "" };
}

function afficherEleve() {
  const eleve = getEleve();
  document.getElementById("nom-carte").textContent = eleve.nom;
  document.getElementById("classe-carte").textContent = eleve.classe;
  document.getElementById("matricule-carte").textContent = eleve.matricule;

  const photoSauvee = localStorage.getItem("photo_" + eleve.matricule) || eleve.photo;
  const img = document.getElementById("photo-eleve");
  if (photoSauvee && img) {
    img.src = photoSauvee;
    img.style.display = "block";
    document.getElementById("photo-defaut").style.display = "none";
  }

  const lienQR = LIEN_SITE + "/gardien.html?matricule=" + eleve.matricule;
  const qrDiv = document.getElementById("qr-carte");
  if (qrDiv) {
    qrDiv.innerHTML = "";
    new QRCode(qrDiv, { text: lienQR, width: 110, height: 110, correctLevel: QRCode.CorrectLevel.M });
  }
}

function changerPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = document.getElementById("photo-eleve");
    img.src = e.target.result;
    img.style.display = "block";
    document.getElementById("photo-defaut").style.display = "none";
    photoChoisie = e.target.result;
  };
  reader.readAsDataURL(file);
  event.target.value = "";
}

function enregistrerCarte() {
  const eleve = getEleve();
  let photoAEnregistrer = photoChoisie;
  if (!photoAEnregistrer) {
    const img = document.getElementById("photo-eleve");
    if (img && img.src && img.style.display !== "none") photoAEnregistrer = img.src;
  }
  if (!photoAEnregistrer) { alert("⚠️ Choisis d'abord une photo !"); return; }
  localStorage.setItem("photo_" + eleve.matricule, photoAEnregistrer);
  alert("✅ Photo enregistrée pour " + eleve.nom + " !");
  photoChoisie = null;
}

async function telechargerCarte() {
  const matricule = document.getElementById("matricule-carte").innerText || "eleve";
  const recto = document.getElementById("carte-a-telecharger");
  const canvasRecto = await html2canvas(recto, { scale: 2, useCORS: true });
  const lien1 = document.createElement("a");
  lien1.download = matricule + "-recto.png";
  lien1.href = canvasRecto.toDataURL("image/png");
  lien1.click();
  await new Promise(r => setTimeout(r, 500));
  const verso = document.getElementById("carte-verso");
  const canvasVerso = await html2canvas(verso, { scale: 2, useCORS: true });
  const lien2 = document.createElement("a");
  lien2.download = matricule + "-verso.png";
  lien2.href = canvasVerso.toDataURL("image/png");
  lien2.click();
  alert("Carte téléchargée : Recto + Verso ✅");
}

afficherEleve();