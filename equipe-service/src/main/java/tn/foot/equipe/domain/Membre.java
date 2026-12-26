package tn.foot.equipe.domain;
import jakarta.persistence.Embeddable;

/** Value object : la place d'un joueur dans un effectif. */
@Embeddable
public record Membre(String nom, String poste, int numero) {
  public Membre {
    if (nom == null || nom.isBlank()) throw new RegleMetier("Le nom du joueur est obligatoire.");
    if (numero < 1 || numero > 99) throw new RegleMetier("Le numéro doit être entre 1 et 99.");
    nom = nom.trim();
  }
}
