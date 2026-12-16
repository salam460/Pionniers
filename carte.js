/* ==================================================
   CARTE.JS - Carte PVC Les Pionniers de Rufisque
   ================================================== */

const LIEN_SITE = "https://boisterous-starburst-35d166.netlify.app";
let photoChoisie = null;

/* --- RÉCUPÉRER L'ÉLÈVE --- */
function getEleve() {
  const eleves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");

  // 1. PRIORITÉ : matricule dans l'adresse ?matricule=2026-031
  const params = new URLSearchParams(window.location.search);
  const matriculeURL = params.get("matricule");
  if (matriculeURL) {
    const trouve = eleves.find(e => e.matricule === matriculeURL);
    if (trouve) return trouve;
  }

  // 2. SINON : nom envoyé par le tableau
  const nomSelectionne = localStorage.getItem("eleveSelectionne");
  if (nomSelectionne) {
    const trouveNom = eleves.find(e => e.nom === nomSelectionne);
    if (trouveNom) return trouveNom;
  }

  return null;
}

/* --- AFFICHER L'ÉLÈVE SUR LA CARTE --- */
function afficherEleve() {
  const eleve = getEleve();

  if (!eleve) {
    document.getElementById("nom-carte").textContent = "Aucun élève";
    document.getElementById("classe-carte").textContent = "...";
    document.getElementById("matricule-carte").textContent = "...";
    return;
  }

  document.getElementById("nom-carte").textContent = eleve.nom;
  document.getElementById("classe-carte").textContent = eleve.classe;
  document.getElementById("matricule-carte").textContent = eleve.matricule;

  // Photo : dans l'élève OU dans la sauvegarde secours
  const photoSauvee = eleve.photo || localStorage.getItem("photo_" + eleve.matricule);
  if (photoSauvee) {
    const img = document.getElementById("photo-eleve");
    img.src = photoSauvee;
    img.style.display = "block";
    document.getElementById("photo-defaut").style.display = "none";
  }

  // QR : lien vers la page parent
  const lienQR = LIEN_SITE + "/parent.html?matricule=" + eleve.matricule;
  const qrDiv = document.getElementById("qr-carte");
  qrDiv.innerHTML = "";
  new QRCode(qrDiv, {
    text: lienQR,
    width: 110,
    height: 110,
    correctLevel: QRCode.CorrectLevel.M
  });
}

/* --- CHANGER LA PHOTO --- */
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

  // Pour pouvoir re-choisir la même photo
  event.target.value = "";
}

/* --- ENREGISTRER LA PHOTO --- */
function enregistrerCarte() {
  const eleve = getEleve();
  if (!eleve) {
    alert("❌ Élève introuvable");
    return;
  }

  // Si pas de nouvelle photo, on prend celle déjà affichée
  let photoAEnregistrer = photoChoisie;
  if (!photoAEnregistrer) {
    const img = document.getElementById("photo-eleve");
    if (img && img.src && img.style.display !== "none") {
      photoAEnregistrer = img.src;
    }
  }

  if (!photoAEnregistrer) {
    alert("⚠️ Choisis d'abord une photo, puis clique sur Enregistrer !");
    return;
  }

  // 1. Sauvegarde dans la liste des élèves
  const eleves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");
  const index = eleves.findIndex(e => e.matricule === eleve.matricule);
  if (index !== -1) {
    eleves[index].photo = photoAEnregistrer;
    localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  }

  // 2. Sauvegarde de secours
  localStorage.setItem("photo_" + eleve.matricule, photoAEnregistrer);

  alert("✅ Photo enregistrée pour " + eleve.nom + " !");
  photoChoisie = null;
}

/* --- TÉLÉCHARGER LA CARTE (RECTO + VERSO) --- */
async function telechargerCarte() {
  const matricule = document.getElementById("matricule-carte").innerText || "eleve";

  // 1. RECTO
  const recto = document.getElementById("carte-a-telecharger");
  const canvasRecto = await html2canvas(recto, { scale: 2, useCORS: true });
  const lien1 = document.createElement("a");
  lien1.download = matricule + "-recto.png";
  lien1.href = canvasRecto.toDataURL("image/png");
  lien1.click();

  await new Promise(r => setTimeout(r, 500));

  // 2. VERSO
  const verso = document.getElementById("carte-verso");
  if (!verso) {
    alert("Verso introuvable : vérifie que tu as bien id=\"carte-verso\" dans carte.html");
    return;
  }
  const canvasVerso = await html2canvas(verso, { scale: 2, useCORS: true });
  const lien2 = document.createElement("a");
  lien2.download = matricule + "-verso.png";
  lien2.href = canvasVerso.toDataURL("image/png");
  lien2.click();

  alert("Carte téléchargée : Recto + Verso ✅");
}

/* --- LANCEMENT --- */
afficherEleve();