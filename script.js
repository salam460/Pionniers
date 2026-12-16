// ===== DONNÉES DE L'ÉLÈVE =====
// Si tu veux changer un élève, tu changes JUSTE ici !

let eleve = {
  nom: "Fatou Salam Mbengue",
  classe: "Terminale",
  ecole: "Les Pionniers de Rufisque",
  matricule: "2026-001",
  notes: [
    { matiere: "Mathématiques", note: 14 },
    { matiere: "Français", note: 15 },
    { matiere: "Anglais", note: 12 }
  ],
  paiement: "✅ PAYÉ - Janvier",
  reste: "0 F"
};

// ===== ON AFFICHE LES DONNÉES DANS LA PAGE =====
document.getElementById("nom-eleve").textContent = eleve.nom;
document.getElementById("classe-eleve").textContent = eleve.classe;
document.getElementById("infos-ecole").innerHTML = "École : " + eleve.ecole + "<br>Matricule : " + eleve.matricule;

// On fabrique la liste des notes
let htmlNotes = "";
for (let n of eleve.notes) {
  htmlNotes += "<p>" + n.matiere + " : " + n.note + " / 20</p>";
}
document.getElementById("notes-eleve").innerHTML = htmlNotes;

// Calcul de la moyenne automatique !
let total = 0;
for (let n of eleve.notes) { total += n.note; }
let moyenne = (total / eleve.notes.length).toFixed(2);
document.getElementById("moyenne-eleve").textContent = "Moyenne : " + moyenne + " / 20";

document.getElementById("statut-paiement").textContent = eleve.paiement;
document.getElementById("reste-payer").textContent = "Reste à payer : " + eleve.reste;
// ===== ON CRÉE LE QR CODE =====
// Le QR contient le matricule de l'élève
let lienQR = "https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=" + eleve.matricule + "-" + eleve.nom;
document.getElementById("qr-code").src = lienQR;