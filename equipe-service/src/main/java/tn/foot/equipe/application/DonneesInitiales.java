package tn.foot.equipe.application;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import tn.foot.equipe.domain.*;

/** Données de démonstration (joueurs fictifs), insérées si la base est vide. */
@Component
public class DonneesInitiales implements CommandLineRunner {
    private final EquipeRepository repo;
    public DonneesInitiales(EquipeRepository repo) { this.repo = repo; }

    @Override
    public void run(String... args) {
        if (repo.count() > 0) return;
        String[][] equipes = {
                {"Étoile Sportive du Sahel", "Seniors"}, {"Espérance Sportive de Tunis", "Seniors"},
                {"Club Africain", "Seniors"}, {"Club Sportif Sfaxien", "Seniors"},
                {"Étoile Sportive du Sahel", "Juniors"}};
        String[] prenoms = {"Ahmed", "Youssef", "Mohamed", "Aymen", "Seifeddine",
                "Hamza", "Oussama", "Skander", "Wassim", "Malek", "Rayen"};
        String[] noms = {"Ben Salah", "Trabelsi", "Gharbi", "Mejri", "Jaziri"};
        int[] numeros = {1, 2, 3, 4, 5, 6, 8, 10, 7, 9, 11};
        for (int i = 0; i < equipes.length; i++) {
            Equipe e = new Equipe(equipes[i][0], equipes[i][1], "2026-2027");
            for (int j = 0; j < numeros.length; j++) {
                String poste = j == 0 ? "Gardien" : j < 5 ? "Défenseur" : j < 8 ? "Milieu" : "Attaquant";
                e.ajouter(new Membre(prenoms[j] + " " + noms[i], poste, numeros[j]));
            }
            repo.save(e);
        }
    }
}