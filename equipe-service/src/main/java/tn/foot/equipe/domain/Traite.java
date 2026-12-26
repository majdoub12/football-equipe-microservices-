package tn.foot.equipe.domain;
import jakarta.persistence.*;

/** Trace des événements déjà traités (idempotence). */
@Entity
public class Traite {
  @Id private String cle;
  protected Traite() {}
  public Traite(String cle) { this.cle = cle; }
}
