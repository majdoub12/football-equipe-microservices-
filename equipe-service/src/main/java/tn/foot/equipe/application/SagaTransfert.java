package tn.foot.equipe.application;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import tn.foot.equipe.domain.*;

/** Saga chorégraphiée : chaque étape est une transaction locale. */
@Component
public class SagaTransfert {
  public record Evt(String type, String id, Long source, Long destination, int numero, int nouveauNumero,
                    String nom, String poste, String motif) {
    Evt suite(String t, String n, String p, String m) {
      return new Evt(t, id, source, destination, numero, nouveauNumero, n, p, m);
    }
  }
  private final EquipeRepository equipes;
  private final TraiteRepository traites;
  private final ApplicationEventPublisher events;
  private final KafkaTemplate<String, String> kafka;
  private final ObjectMapper json;

  public SagaTransfert(EquipeRepository equipes, TraiteRepository traites, ApplicationEventPublisher events,
                       KafkaTemplate<String, String> kafka, ObjectMapper json) {
    this.equipes = equipes; this.traites = traites; this.events = events; this.kafka = kafka; this.json = json;
  }

  @KafkaListener(topics = "transferts")
  @Transactional
  public void recevoir(String message) throws Exception {
    Evt e = json.readValue(message, Evt.class);
    String cle = e.id() + ":" + e.type();
    if (traites.existsById(cle)) return;
    switch (e.type()) {
      case "TransfertDemande" -> retirer(e);
      case "JoueurRetire" -> ajouter(e);
      case "AjoutRefuse" -> reintegrer(e);
      default -> { return; }
    }
    traites.save(new Traite(cle));
  }

  private void retirer(Evt e) {
    try {
      Equipe source = equipes.findById(e.source()).orElseThrow(() -> new RegleMetier("Équipe source introuvable."));
      Membre m = source.membre(e.numero());
      source.retirer(e.numero());
      events.publishEvent(e.suite("JoueurRetire", m.nom(), m.poste(), null));
    } catch (RegleMetier x) {
      events.publishEvent(e.suite("RetraitRefuse", null, null, x.getMessage()));
    }
  }
  private void ajouter(Evt e) {
    try {
      Equipe source = equipes.findById(e.source()).orElseThrow();
      Equipe dest = equipes.findById(e.destination()).orElseThrow(() -> new RegleMetier("Destination introuvable."));
      if (!dest.deSaison(source.saison())) throw new RegleMetier("Saisons différentes.");
      dest.ajouter(new Membre(e.nom(), e.poste(), e.nouveauNumero()));
      events.publishEvent(e.suite("JoueurAjoute", e.nom(), e.poste(), null));
    } catch (RegleMetier x) {
      events.publishEvent(e.suite("AjoutRefuse", e.nom(), e.poste(), x.getMessage()));
    }
  }
  /** Compensation. */
  private void reintegrer(Evt e) {
    equipes.findById(e.source()).orElseThrow().ajouter(new Membre(e.nom(), e.poste(), e.numero()));
    events.publishEvent(e.suite("JoueurReintegre", e.nom(), e.poste(), e.motif()));
  }

  @TransactionalEventListener
  public void publier(Evt e) throws Exception {
    kafka.send("transferts", e.id(), json.writeValueAsString(e));
  }
}
