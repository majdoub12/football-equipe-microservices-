package tn.foot.equipe.application;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.foot.equipe.domain.*;

@Service
@Transactional
public class EquipeService {
  private final EquipeRepository repo;
  public EquipeService(EquipeRepository repo) { this.repo = repo; }

  public List<Equipe> lister(String saison) { return repo.findBySaison(saison); }

  public Equipe creer(String club, String categorie, String saison) {
    Equipe equipe = new Equipe(club, categorie, saison);
    if (repo.existsByClubIgnoreCaseAndCategorieAndSaison(club.trim(), categorie, saison))
      throw new RegleMetier("Cette équipe existe déjà pour la saison.");
    return repo.save(equipe);
  }
  public Equipe ajouter(Long id, String saison, Membre m) {
    Equipe e = trouver(id);
    if (repo.findBySaison(saison).stream().anyMatch(x -> x.contient(m.nom())))
      throw new RegleMetier("Ce joueur est déjà dans un effectif cette saison.");
    e.ajouter(m);
    return e;
  }
  public Equipe retirer(Long id, int numero) {
    Equipe e = trouver(id);
    e.retirer(numero);
    return e;
  }
  private Equipe trouver(Long id) {
    return repo.findById(id).orElseThrow(() -> new RegleMetier("Équipe introuvable."));
  }
}
