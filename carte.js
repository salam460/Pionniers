/* CARTE.JS PROPRE - Carte = Photo + Nom + Classe + Matricule + QR UNIQUEMENT */
const LIEN_SITE = "https://salam460.github.io/Pionniers";

const ELEVES = {
  "2026-031": {
    nom: "CHEIKH GUEYE",
    classe: "2nde A",
    code: "2580",
    photo: "photo-cheikh.jpg",
    notes: { "Maths": [16, 14], "PC": [15, 18], "SVT": [13, 12], "Français": [11, 10] },
    paiement: { total: 75000, paye: 50000, reste: 25000 }
  },
  "2025-021": {
    nom: "FATOU SALAM MBENGUE",
    classe: "Terminale",
    code: "2025",
    photo: "photo-fatou.jpg",
    notes: { "Maths": [14, 14], "Français": [14, 14], "Anglais": [12, 12] },
    paiement: { total: 75000, paye: 75000, reste: 0 }
  }
};

let photoChoisie = null;

function getEleve() {
  const params = new URLSearchParams(window.location.search);
  const matriculeURL = params.get("matricule") || params.get("id");
  if (matriculeURL && ELEVES[matriculeURL]) {
    ELEVES[matriculeURL].matricule = matriculeURL;
    return ELEVES[matriculeURL];
  }
  // Si pas de matricule dans l'URL, on ne devine PAS, on prend Cheikh par défaut
  ELEVES["2026-031"].matricule = "2026-031";
  return ELEVES["2026-031"];
}

function afficherEleve() {
  const eleve = getEleve();
  if (!eleve) return;
  document.getElementById("nom-carte").textContent = eleve.nom;
  document.getElementById("classe-carte").textContent = eleve.classe;
  document.getElementById("matricule-carte").textContent = eleve.matricule;

  const photoSauvee = eleve.photo || localStorage.getItem("photo_" + eleve.matricule);
  if (photoSauvee) {
    const img = document.getElementById("photo-eleve");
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