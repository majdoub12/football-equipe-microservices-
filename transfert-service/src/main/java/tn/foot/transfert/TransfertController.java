package tn.foot.transfert;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/transferts")
public class TransfertController {
  record Demande(Long source, Long destination, int numero, int nouveauNumero) {}
  private final TransfertRepository repo;
  private final KafkaTemplate<String, String> kafka;
  private final ObjectMapper json;
  private final EquipeClient equipes;
  public TransfertController(TransfertRepository repo, KafkaTemplate<String, String> kafka, ObjectMapper json, EquipeClient equipes) {
    this.equipes = equipes; this.repo = repo; this.kafka = kafka; this.json = json;
  }

  @GetMapping List<Transfert> lister() { return repo.findAll(); }

  @PostMapping Transfert demander(@RequestBody Demande d) throws Exception {
    if (d.source().equals(d.destination()) || repo.existsBySourceAndNumeroAndStatut(d.source(), d.numero(), "EN_ATTENTE"))
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Transfert impossible.");
    equipes.verifier(d.source(), d.destination(), d.numero());
    Transfert t = new Transfert();
    t.id = UUID.randomUUID().toString();
    t.source = d.source(); t.destination = d.destination();
    t.numero = d.numero(); t.nouveauNumero = d.nouveauNumero();
    repo.save(t);
    kafka.send("transferts", t.id, json.writeValueAsString(Map.of("type", "TransfertDemande", "id", t.id,
        "source", t.source, "destination", t.destination, "numero", t.numero, "nouveauNumero", t.nouveauNumero)));
    return t;
  }

    @KafkaListener(topics = "transferts")
    public void suivre(String message) throws Exception {
        var e = json.readTree(message);
        repo.findById(e.get("id").asText()).ifPresent(t -> {
            if (e.hasNonNull("nom")) {
                t.joueur = e.get("nom").asText();
                t.poste = e.get("poste").asText();
            }
            switch (e.get("type").asText()) {
                case "JoueurAjoute" -> t.statut = "TERMINE";
                case "RetraitRefuse", "JoueurReintegre" -> {
                    t.statut = "ANNULE";
                    t.motif = e.path("motif").asText(null);
                }
                default -> {}
            }
            repo.save(t);
        });
    }
}
