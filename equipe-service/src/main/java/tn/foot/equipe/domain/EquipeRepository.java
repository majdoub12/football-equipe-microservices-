package tn.foot.equipe.domain;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EquipeRepository extends JpaRepository<Equipe, Long> {
  List<Equipe> findBySaison(String saison);
  boolean existsByClubIgnoreCaseAndCategorieAndSaison(String club, String categorie, String saison);
}
