package tn.foot.transfert;
import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

/** Appel synchrone vers equipe-service, trouvé par son nom dans Eureka. */
@Component
public class EquipeClient {
  private final WebClient client;
  public EquipeClient(WebClient.Builder builder) { client = builder.baseUrl("http://equipe-service").build(); }

  private Mono<JsonNode> equipe(Long id) {
    return client.get().uri("/api/equipes/{id}", id).retrieve().bodyToMono(JsonNode.class);
  }
  public void verifier(Long source, Long destination, int numero) {
    boolean valide;
    try {
      valide = Mono.zip(equipe(source), equipe(destination))
          .map(t -> t.getT1().get("saison").equals(t.getT2().get("saison"))
              && t.getT1().get("membres").findValuesAsText("numero").contains(String.valueOf(numero)))
          .timeout(Duration.ofSeconds(3))
          .block(); // contrôleur MVC, hors chaîne réactive
    } catch (Exception e) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Vérification impossible.");
    }
    if (!valide) throw new ResponseStatusException(HttpStatus.CONFLICT, "Transfert invalide.");
  }
}
