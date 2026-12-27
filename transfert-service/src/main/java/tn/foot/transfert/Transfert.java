package tn.foot.transfert;
import com.fasterxml.jackson.annotation.JsonAutoDetect;
import jakarta.persistence.*;

@Entity
@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
public class Transfert {
  @Id String id;
  Long source, destination;
  int numero, nouveauNumero;
  String statut = "EN_ATTENTE", motif;
  String joueur, poste;
  java.time.Instant date = java.time.Instant.now();
}
