package tn.foot.equipe.domain;
import com.fasterxml.jackson.annotation.JsonAutoDetect;
import jakarta.persistence.*;
import java.util.*;

/** Racine d'agrégat : toute modification de l'effectif passe par elle. */
@Entity
@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
public class Equipe {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  private String club, categorie, saison;
  @ElementCollection(fetch = FetchType.EAGER)
  private List<Membre> membres = new ArrayList<>();

  protected Equipe() {}
  public Equipe(String club, String categorie, String saison) {
    if (club == null || club.isBlank() || categorie == null || saison == null)
      throw new RegleMetier("Club, catégorie et saison sont obligatoires.");
    this.club = club.trim(); this.categorie = categorie; this.saison = saison;
  }
  public void ajouter(Membre m) {
    if (membres.size() >= 30) throw new RegleMetier("Effectif complet (30 joueurs).");
    if (membres.stream().anyMatch(x -> x.numero() == m.numero()))
      throw new RegleMetier("Le numéro " + m.numero() + " est déjà pris.");
    membres.add(m);
  }
  public void retirer(int numero) {
    if (!membres.removeIf(x -> x.numero() == numero)) throw new RegleMetier("Joueur introuvable.");
  }
  public boolean contient(String nom) { return membres.stream().anyMatch(x -> x.nom().equalsIgnoreCase(nom)); }
  public boolean deSaison(String s) { return saison.equals(s); }
  public String saison() { return saison; }
  public Membre membre(int numero) {
    return membres.stream().filter(x -> x.numero() == numero).findFirst()
        .orElseThrow(() -> new RegleMetier("Joueur introuvable."));
  }
}
