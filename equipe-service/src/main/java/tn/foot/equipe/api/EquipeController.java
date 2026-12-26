package tn.foot.equipe.api;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.foot.equipe.application.EquipeService;
import tn.foot.equipe.domain.*;

@RestController
@RequestMapping("/api/equipes")
public class EquipeController {
  record NouvelleEquipe(String club, String categorie, String saison) {}
  private final EquipeService service;
  public EquipeController(EquipeService service) { this.service = service; }

  @GetMapping List<Equipe> lister(@RequestParam String saison) { return service.lister(saison); }
  @GetMapping("/{id}") Equipe une(@PathVariable Long id) { return service.trouver(id); }
  @PostMapping Equipe creer(@RequestBody NouvelleEquipe n) { return service.creer(n.club(), n.categorie(), n.saison()); }
  @PostMapping("/{id}/membres") Equipe ajouter(@PathVariable Long id, @RequestParam String saison, @RequestBody Membre m) {
    return service.ajouter(id, saison, m);
  }
  @DeleteMapping("/{id}/membres/{numero}") Equipe retirer(@PathVariable Long id, @PathVariable int numero) {
    return service.retirer(id, numero);
  }
  @ExceptionHandler(RegleMetier.class) @ResponseStatus(HttpStatus.CONFLICT)
  Map<String, String> erreur(RegleMetier e) { return Map.of("message", e.getMessage()); }
}
