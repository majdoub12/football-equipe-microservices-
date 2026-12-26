package tn.foot.transfert;
import org.springframework.data.jpa.repository.JpaRepository;
public interface TransfertRepository extends JpaRepository<Transfert, String> {
  boolean existsBySourceAndNumeroAndStatut(Long source, int numero, String statut);
}
