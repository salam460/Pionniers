/* ==================================================
   CARTE.JS - Carte PVC Les Pionniers de Rufisque - CORRIGÉ
   ================================================== */

const LIEN_SITE = "https://salam460.github.io/Pionniers";

// Données de secours si le téléphone n'a pas la mémoire
const ELEVES_DEFAUT = [
  {
    nom: "Fatou Salam Mbengue",
    classe: "Terminale",
    matricule: "2026-001",
    paiement: "PAYÉ",
    notes: { "Mathématiques": "14/20", "Français": "15/20", "Anglais": "12/20" }
  }
];

let photoChoisie = null;

/* --- RÉCUPÉRER L'ÉLÈVE --- */
function getEleve() {
  const elevesStockes = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");
  const eleves = elevesStockes.length > 0 ? elevesStockes : ELEVES_DEFAUT;

  // 1. PRIORITÉ : matricule OU id dans l'adresse
  const params = new URLSearchParams(window.location.search);
  const matriculeURL = params.get("matricule") || params.get("id");
  if (matriculeURL) {
    const trouve = eleves.find(e => e.matricule === matriculeURL);
    if (trouve) return trouve;
    // Si on est sur téléphone et qu'on ne trouve pas, on prend le 1er par défaut
    if (elevesStockes.length === 0) return ELEVES_DEFAUT[0];
  }

  // 2. SINON : nom envoyé par le tableau
  const nomSelectionne = localStorage.getItem("eleveSelectionne");
  if (nomSelectionne) {
    const trouveNom = eleves.find(e => e.nom === nomSelectionne);
    if (trouveNom) return trouveNom;
  }

  // 3. Si un matricule est dans le lien mais pas trouvé, on montre quand même le défaut
  if (matriculeURL && elevesStockes.length === 0) return ELEVES_DEFAUT[0];

  return null;
}

/* --- AFFICHER L'ÉLÈVE SUR LA CARTE --- */
function afficherEleve() {
  const eleve = getEleve();
  const params = new URLSearchParams(window.location.search);
  const vue = params.get("vue") || "parent"; // gardien ou parent

  if (!eleve) {
    document.getElementById("nom-carte").textContent = "Aucun élève";
    document.getElementById("classe-carte").textContent = "...";
    document.getElementById("matricule-carte").textContent = "...";
    return;
  }

  document.getElementById("nom-carte").textContent = eleve.nom;
  document.getElementById("classe-carte").textContent = eleve.classe;
  document.getElementById("matricule-carte").textContent = eleve.matricule;

  // --- AFFICHAGE SELON QUI REGARDE ---
  // Gardien : seulement PAIEMENT
  // Parent : NOTES + PAIEMENT
  const zoneInfos = document.getElementById("infos-carte");
  if (zoneInfos) {
    if (vue === "gardien") {
      const statut = eleve.paiement || "NON PAYÉ";
      zoneInfos.innerHTML = "<b>PAIEMENT : " + statut + "</b><br>" + (statut === "PAYÉ" ? "✅ Accès autorisé" : "❌ Accès refusé");
    } else {
      let html = "<b>PAIEMENT : " + (eleve.paiement || "NON PAYÉ") + "</b><br><br><b>NOTES :</b><br>";
      if (eleve.notes) {
        for (let matiere in eleve.notes) {
          html += matiere + " : " + eleve.notes[matiere] + "<br>";
        }
      } else {
        html += "Aucune note";
      }
      zoneInfos.innerHTML = html;
    }
  }

  // Photo
  const photoSauvee = eleve.photo || localStorage.getItem("photo_" + eleve.matricule);
  if (photoSauvee) {
    const img = document.getElementById("photo-eleve");
    img.src = photoSauvee;
    img.style.display = "block";
    document.getElementById("photo-defaut").style.display = "none";
  }

  // QR : VRAI LIEN vers la vue gardien
  const lienQR = LIEN_SITE + "/carte.html?matricule=" + eleve.matricule + "&vue=gardien";
  const qrDiv = document.getElementById("qr-carte");
  if (qrDiv) {
    qrDiv.innerHTML = "";
    new QRCode(qrDiv, {
      text: lienQR,
      width: 110,
      height: 110,
      correctLevel: QRCode.CorrectLevel.M
    });
  }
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
  event.target.value = "";
}

/* --- ENREGISTRER LA PHOTO --- */
function enregistrerCarte() {
  const eleve = getEleve();
  if (!eleve) { alert("❌ Élève introuvable"); return; }
  let photoAEnregistrer = photoChoisie;
  if (!photoAEnregistrer) {
    const img = document.getElementById("photo-eleve");
    if (img && img.src && img.style.display !== "none") photoAEnregistrer = img.src;
  }
  if (!photoAEnregistrer) { alert("⚠️ Choisis d'abord une photo !"); return; }
  const eleves = JSON.parse(localStorage.getItem("eleves_pionniers") || "[]");
  const index = eleves.findIndex(e => e.matricule === eleve.matricule);
  if (index !== -1) {
    eleves[index].photo = photoAEnregistrer;
    localStorage.setItem("eleves_pionniers", JSON.stringify(eleves));
  }
  localStorage.setItem("photo_" + eleve.matricule, photoAEnregistrer);
  alert("✅ Photo enregistrée pour " + eleve.nom + " !");
  photoChoisie = null;
}

/* --- TÉLÉCHARGER LA CARTE --- */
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
  if (!verso) { alert("Verso introuvable"); return; }
  const canvasVerso = await html2canvas(verso, { scale: 2, useCORS: true });
  const lien2 = document.createElement("a");
  lien2.download = matricule + "-verso.png";
  lien2.href = canvasVerso.toDataURL("image/png");
  lien2.click();
  alert("Carte téléchargée : Recto + Verso ✅");
}

/* --- LANCEMENT --- */
afficherEleve();