/* Presentation-only translations. Game identifiers and saved score keys stay unchanged. */
(function () {
    'use strict';
    const languages = [['de', 'Deutsch'], ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano · beta'], ['pt', 'Português · beta'], ['th', 'ไทย · เบตา'], ['nl', 'Nederlands · bèta']];
    const rows = [
        ['Am Kartentisch','At the card table','À la table de cartes','En la mesa de cartas'],
        ['Schließe eine Royal-Cards-Runde ab.','Complete a Royal Cards round.','Termine une partie de Royal Cards.','Completa una partida de Royal Cards.'],
        ['Gute Hand','Good hand','Belle main','Buena mano'],
        ['Gewinne eine Royal-Cards-Runde.','Win a Royal Cards round.','Gagne une partie de Royal Cards.','Gana una partida de Royal Cards.'],
        ['Paare im Kopf','Pair memory','Mémoire des paires','Memoria de parejas'],
        ['Finde alle acht Memory-Paare.','Find all eight Memory pairs.','Trouve les huit paires de Memory.','Encuentra las ocho parejas de Memory.'],
        ["Klassisch", "Classic", "Classique", "Clásico"],
        ["Tempojagd", "Speed run", "Course rapide", "Carrera rápida"],
        ["Spiegel", "Mirror", "Miroir", "Espejo"],
        ["Früchtefieber", "Fruit frenzy", "Folie des fruits", "Fiebre de frutas"],
        ["Grüne Festung", "Green Keep", "Forteresse verte", "Fortaleza verde"],
        ["Tannenpass", "Pine Pass", "Col des pins", "Paso de pinos"],
        ["Sonnenklamm", "Sun Canyon", "Canyon solaire", "Cañón solar"],
        ["Eisgrat", "Frostline", "Crête glacée", "Cresta helada"],
        ["Runden-Ereignis", "Round event", "Événement de manche", "Evento de ronda"],
        ["Event", "Event", "Événement", "Evento"],
        ["Mensch", "Human", "Humain", "Humano"],
        ["Rangliste", "Leaderboard", "Classement", "Clasificación"],
        ["Ranglisten", "Leaderboards", "Classements", "Clasificaciones"],
        ["ARCADE · RANGLISTEN", "ARCADE · LEADERBOARDS", "ARCADE · CLASSEMENTS", "ARCADE · CLASIFICACIONES"],
        ["Arena-Rangliste", "Arena leaderboard", "Classement Arena", "Clasificación Arena"],
        ["Spiel", "Game", "Jeu", "Juego"],
        ["Kategorie", "Category", "Catégorie", "Categoría"],
        ["Schließen", "Close", "Fermer", "Cerrar"],
        ["Mehr", "More", "Plus", "Más"],
        ["Spieloptionen", "Game options", "Options de jeu", "Opciones del juego"],
        ["Spielsteuerung", "Game controls", "Commandes du jeu", "Controles del juego"],
        ["Audio, Anleitung und Teilen. Eine laufende Runde bleibt sichtbar pausiert.", "Audio, guide and sharing. An active round stays visibly paused.", "Audio, guide et partage. Une partie en cours reste visiblement en pause.", "Audio, guía y compartir. La partida permanece en pausa visible."],
        ["Bauplatz wählen", "Choose a building pad", "Choisir un emplacement", "Elige una plataforma"],
        ["Wähle einen Turm oder Bauplatz.", "Choose a tower or building pad.", "Choisissez une tour ou un emplacement.", "Elige una torre o plataforma."],
        ["Aufwerten", "Upgrade", "Améliorer", "Mejorar"],
        ["Stufe", "Level", "Niveau", "Nivel"],
        ["Öffentliche Profilbestleistungen · Browserrekorde bleiben lokal.", "Public profile bests · Browser records stay local.", "Records publics du profil · Les records du navigateur restent locaux.", "Récords públicos del perfil · Los del navegador son locales."],
        ["Diese Runde wird nur lokal gewertet.", "This round counts locally only.", "Cette partie compte uniquement en local.", "Esta partida cuenta solo en local."],
        ["Lokal gespeichert · Mit Profil spielst du auch in den Ranglisten.", "Saved locally · A profile lets you join the leaderboards.", "Enregistré en local · Un profil permet de participer aux classements.", "Guardado localmente · Con un perfil participas en las clasificaciones."],
        ["Bestleistung wird gespeichert …", "Saving your result …", "Enregistrement du résultat…", "Guardando el resultado…"],
        ["Neue Bestleistung gespeichert!", "New personal best saved!", "Nouveau record personnel enregistré !", "¡Nuevo récord personal guardado!"],
        ["Ergebnis gespeichert · Deine bessere Bestleistung bleibt erhalten.", "Result saved · Your better personal best is retained.", "Résultat enregistré · Votre meilleur record est conservé.", "Resultado guardado · Se conserva tu mejor récord."],
        ["Fortschritt gespeichert · Kein Ranglistenergebnis.", "Progress saved · No leaderboard result.", "Progression enregistrée · Aucun résultat classé.", "Progreso guardado · Sin resultado clasificatorio."],
        ["Wertung", "Scoring", "Classement", "Clasificación"],
        ["Abschlusszeit", "Completion time", "Temps de réussite", "Tiempo de finalización"],
        ["Öffentliche Wertung konnte nicht gespeichert werden. Dein lokaler Rekord bleibt erhalten.", "Could not save the public result. Your local record is retained.", "Résultat public non enregistré. Votre record local est conservé.", "No se pudo guardar el resultado público. Se conserva tu récord local."],
        ["Deine abgeschlossenen Runden werden deinem Profil zugeordnet.", "Completed rounds are assigned to your profile.", "Les parties terminées sont associées à votre profil.", "Las partidas completadas se asignan a tu perfil."],
        ["Spiele ohne Anmeldung. Mit Profil erhältst du einen Platz in der Rangliste.", "Play without signing in. A profile gives you a place on the leaderboard.", "Jouez sans connexion. Un profil vous donne une place au classement.", "Juega sin iniciar sesión. Con un perfil obtienes un puesto en la clasificación."],
        ["Rangliste wird geladen …", "Loading leaderboard …", "Chargement du classement…", "Cargando clasificación…"],
        ["Hier wurde noch keine Partie gewertet. Spiele die erste Runde mit deinem Profil.", "No results yet. Play the first round with your profile.", "Aucun résultat. Jouez la première partie avec votre profil.", "Aún no hay resultados. Juega la primera partida con tu perfil."],
        ["Teamwertung: gemeinsame Punkte, pro Profil ein persönlicher Teambestwert. ", "Team score: shared points, one team personal best per profile. ", "Score d’équipe : points partagés, un record d’équipe par profil. ", "Puntuación de equipo: puntos compartidos y un récord de equipo por perfil. "],
        ["Persönliche Bestleistung. ", "Personal best. ", "Record personnel. ", "Récord personal. "],
        [" Danach zuerst erreicht und stabile Profilreihenfolge.", " Then earliest achievement and stable profile order.", " Puis premier résultat atteint et ordre stable des profils.", " Después, primer logro y orden estable de perfiles."],
        ["Noch keine öffentlichen Bestleistungen in dieser Kategorie.", "No public results in this category yet.", "Aucun record public dans cette catégorie.", "Aún no hay récords públicos en esta categoría."],
        ["Dein Platz", "Your place", "Votre place", "Tu puesto"],
        ["Du stehst auf Platz {rank}.", "You are in place {rank}.", "Vous êtes à la place {rank}.", "Estás en el puesto {rank}."],
        ["Deine Bestleistung: ", "Your personal best: ", "Votre record personnel : ", "Tu récord personal: "],
        [" · Wegen der Profileinstellung nicht öffentlich.", " · Hidden by profile settings.", " · Masqué par le réglage du profil.", " · Oculto por los ajustes del perfil."],
        ["Noch keine abgeschlossene Wertung für diese Kategorie.", "No completed result for this category yet.", "Aucun résultat terminé pour cette catégorie.", "Aún no tienes un resultado completado en esta categoría."],
        ["Melde dich unter Freunde & Profil an, um automatisch teilzunehmen.", "Sign in under Friends & Profile to join automatically.", "Connectez-vous dans Amis et profil pour participer automatiquement.", "Inicia sesión en Amigos y perfil para participar automáticamente."],
        ["Die Rangliste ist gerade nicht erreichbar.", "The leaderboard is currently unavailable.", "Le classement est temporairement indisponible.", "La clasificación no está disponible ahora."],
        ["Erneut versuchen", "Try again", "Réessayer", "Reintentar"],
        ["Kategorien werden geladen …", "Loading categories …", "Chargement des catégories…", "Cargando categorías…"],
        ["Verbindung zum Ranglistenserver fehlgeschlagen.", "Could not connect to the leaderboard server.", "Connexion au serveur de classement impossible.", "No se pudo conectar al servidor de clasificaciones."],
        ["Profil wird geladen …", "Loading profile …", "Chargement du profil…", "Cargando perfil…"],
        ["Zur Rangliste", "Back to leaderboard", "Retour au classement", "Volver a la clasificación"],
        ["Dieses Profil ist nicht öffentlich sichtbar.", "This profile is not public.", "Ce profil n’est pas public.", "Este perfil no es público."],
        [" · Du", " · You", " · Vous", " · Tú"],
        ["Erfolge · ", "Achievements · ", "Succès · ", "Logros · "],
        ["Wochenaufgaben & Arcade-Quest", "Weekly challenges & arcade quest", "Défis hebdomadaires et quête arcade", "Retos semanales y misión arcade"],
        ["Wochenstarter", "Weekly starter", "Départ hebdomadaire", "Inicio semanal"],
        ["Schließe eine Wochenaufgabe ab", "Complete a weekly challenge", "Terminez un défi hebdomadaire", "Completa un reto semanal"],
        ["Arcade-Reise", "Arcade journey", "Voyage arcade", "Viaje arcade"],
        ["Schließe eine Hub-Quest ab", "Complete a hub quest", "Terminez une quête du hub", "Completa una misión del hub"],
        ["Aufmerksame Augen", "Eagle eyes", "Œil attentif", "Ojos atentos"],
        ["Finde drei versteckte Hub-Easter-Eggs", "Find three hidden hub Easter eggs", "Trouvez trois secrets cachés du hub", "Encuentra tres secretos del hub"],
        ["Lokale Rekorde", "Local records", "Records locaux", "Récords locales"],
        ["Lokale Cup-Punkte", "Local cup points", "Points locaux du tournoi", "Puntos locales de la copa"],
        ["Nur Arena; andere Spiele besitzen eigene Touch-Steuerungen.", "Arena only; other games have their own touch controls.", "Arena uniquement ; les autres jeux ont leurs propres commandes tactiles.", "Solo Arena; los demás juegos tienen controles táctiles propios."],
        ["Solo", "Solo", "Solo", "Individual"],
        ["Team", "Team", "Équipe", "Equipo"],
        ["Personen", "players", "joueurs", "personas"],
        ["Modus", "Mode", "Mode", "Modo"],
        ["Karte", "Map", "Carte", "Mapa"],
        ["Aufgabe", "Challenge", "Défi", "Reto"],
        ["Mission", "Mission", "Mission", "Misión"],
        ["Endlos", "Endless", "Infini", "Sin fin"],
        ["Zeitmodus", "Timed mode", "Mode chronométré", "Modo contrarreloj"],
        ["Bahnen", "Holes", "Trous", "Hoyos"],
        ["Tempo", "Speed", "Vitesse", "Velocidad"],
        ["Hindernisse", "Obstacles", "Obstacles", "Obstáculos"],
        ["Wände", "Walls", "Murs", "Paredes"],
        ["Bonus", "Bonus", "Bonus", "Bonificación"],
        ["Mehrspieler", "Multiplayer", "Multijoueur", "Multijugador"],
        ["An", "On", "Activé", "Activado"],
        ["Aus", "Off", "Désactivé", "Desactivado"],
        ["Überleben", "Survival", "Survie", "Supervivencia"],
        ["Bergung", "Salvage", "Récupération", "Rescate"],
        ["Herausforderung", "Challenge", "Défi", "Reto"],
        ["Fangen", "Tag", "Chat", "Pilla-pilla"],
        ["Zombie-Solo", "Zombie solo", "Zombies solo", "Zombis individual"],
        ["Zombie-Koop", "Zombie co-op", "Zombies coop", "Zombis cooperativo"],
        ["Boss-Solo", "Boss solo", "Boss solo", "Jefe individual"],
        ["Boss-Koop", "Boss co-op", "Boss coop", "Jefe cooperativo"],
        ["Vorratsregen", "Supply drops", "Ravitaillement", "Suministros"],
        ["Doppelte Punkte", "Double points", "Points doublés", "Puntos dobles"],
        ["Boss-Frühstart", "Early boss", "Boss anticipé", "Jefe temprano"],
        ["Normal", "Normal", "Normal", "Normal"],
        ["Schwer", "Hard", "Difficile", "Difícil"],
        ["Portalrand", "Portal edges", "Bords portails", "Bordes con portal"],
        ["Feste Wände", "Solid walls", "Murs solides", "Paredes sólidas"],
        ["Ausgewogen", "Balanced", "Équilibré", "Equilibrado"],
        ["Belagerung", "Siege", "Siège", "Asedio"],
        ["Kopfgeld", "Bounty", "Prime", "Recompensa"],
        ["Boss-Sturm", "Boss rush", "Assaut de boss", "Oleada de jefes"],
        ["Himmelsbrücke", "Sky bridge", "Pont céleste", "Puente celeste"],
        ["Wiese", "Meadow", "Prairie", "Pradera"],
        ["Kristalljäger", "Crystal collector", "Chasseur de cristaux", "Coleccionista de cristales"],
        ["Langer Lauf", "Long run", "Longue course", "Carrera larga"],
        ["Ohne Kratzer", "Untouched", "Sans égratignure", "Sin un rasguño"],
        ["Erste Bergung", "First salvage", "Première récupération", "Primer rescate"],
        ["Beende deine erste Neon-Salvage-Expedition", "Finish your first Neon Salvage expedition", "Terminez votre première expédition Neon Salvage", "Termina tu primera expedición de Neon Salvage"],
        ["Goldene Route", "Golden route", "Route dorée", "Ruta dorada"],
        ["Liefere 25 Frachten zur Basis", "Deliver 25 cargo loads to the base", "Livrez 25 cargaisons à la base", "Entrega 25 cargamentos en la base"],
        ["Trümmerfeld", "Debris field", "Champ de débris", "Campo de escombros"],
        ["Zerlege 100 Asteroiden", "Break up 100 asteroids", "Détruisez 100 astéroïdes", "Destruye 100 asteroides"],
        ["Beende deinen ersten New-York-Lauf", "Finish your first New York run", "Terminez votre première course à New York", "Termina tu primera carrera en Nueva York"],
        ["Laufe 5.000 Meter durch New York", "Run 5,000 metres through New York", "Courez 5 000 mètres dans New York", "Corre 5.000 metros por Nueva York"],
        ["Sammle 100 Broadway-Sterne", "Collect 100 Broadway stars", "Ramassez 100 étoiles de Broadway", "Recoge 100 estrellas de Broadway"],
        ["Biege 20 Mal um eine Straßenecke ab", "Turn 20 street corners", "Tournez à 20 coins de rue", "Dobla 20 esquinas"],
        ["Betritt fünf U-Bahn-Stationen", "Enter five subway stations", "Entrez dans cinq stations de métro", "Entra en cinco estaciones de metro"],
        ["Prismenstart", "Prism beginner", "Premier prisme", "Primer prisma"],
        ["Beende eine Runde Prism Merge", "Finish a round of Prism Merge", "Terminez une partie de Prism Merge", "Termina una partida de Prism Merge"],
        ["Stein für Steinchen", "Small steps, bright gems", "Petits pas, grands prismes", "Pequeñas piezas"],
        ["Verschmelze 100 Steinpaare in Prism Merge", "Merge 100 tile pairs in Prism Merge", "Fusionnez 100 paires de tuiles dans Prism Merge", "Combina 100 pares de fichas en Prism Merge"],
        ["Leuchtkristall", "Glowing crystal", "Cristal lumineux", "Cristal luminoso"],
        ["Erreiche einen 512er-Stein", "Reach a 512 tile", "Obtenez une tuile 512", "Consigue una ficha de 512"],
        ["Prismenmeister", "Prism master", "Maître des prismes", "Maestro de prismas"],
        ["Erreiche den 2048er-Stein", "Reach the 2048 tile", "Obtenez la tuile 2048", "Consigue la ficha de 2048"],
        ["Wolkenhüpfer", "Cloud hopper", "Sauteur de nuages", "Saltanubes"],
        ["Beende eine Runde Cloud Hop", "Finish a round of Cloud Hop", "Terminez une partie de Cloud Hop", "Termina una partida de Cloud Hop"],
        ["Hoch hinaus", "Up in the sky", "Toujours plus haut", "Hasta el cielo"],
        ["Erreiche 250 Meter in Cloud Hop", "Reach 250 metres in Cloud Hop", "Atteignez 250 mètres dans Cloud Hop", "Alcanza 250 metros en Cloud Hop"],
        ["Himmelslichter", "Sky lights", "Lumières du ciel", "Luces del cielo"],
        ["Sammle 100 Sterne in Cloud Hop", "Collect 100 stars in Cloud Hop", "Ramassez 100 étoiles dans Cloud Hop", "Recoge 100 estrellas en Cloud Hop"],
        ["Federleicht", "Light as a feather", "Léger comme une plume", "Ligero como una pluma"],
        ["Lande 100 Mal auf einer Insel", "Land on an island 100 times", "Atterrissez 100 fois sur une île", "Aterriza 100 veces en una isla"],
        ["Burgwache", "Castle watch", "Garde du château", "Guardia del castillo"],
        ["Beende eine Runde Tower Bastion", "Finish a Tower Bastion round", "Terminez une partie de Tower Bastion", "Termina una partida de Tower Bastion"],
        ["Wellenbrecher", "Wave breaker", "Briseur de vagues", "Rompeoleadas"],
        ["Erreiche Welle 8 in Tower Bastion", "Reach wave 8 in Tower Bastion", "Atteignez la vague 8 dans Tower Bastion", "Alcanza la oleada 8 en Tower Bastion"],
        ["Geschützmeister", "Turret master", "Maître des tourelles", "Maestro de torres"],
        ["Besiege 100 Monster in Tower Bastion", "Defeat 100 monsters in Tower Bastion", "Vainquez 100 monstres dans Tower Bastion", "Derrota 100 monstruos en Tower Bastion"],
        ["Bauleiter", "Builder", "Bâtisseur", "Constructor"],
        ["Baue 10 Geschütze in Tower Bastion", "Build 10 towers in Tower Bastion", "Construisez 10 tours dans Tower Bastion", "Construye 10 torres en Tower Bastion"],
        ["Feinmechaniker", "Upgrade engineer", "Ingénieur des améliorations", "Ingeniero de mejoras"],
        ["Verbessere Geschütze 20 Mal in Tower Bastion", "Upgrade towers 20 times in Tower Bastion", "Améliorez les tours 20 fois dans Tower Bastion", "Mejora las torres 20 veces en Tower Bastion"],
        ["Bossjäger", "Boss hunter", "Chasseur de boss", "Cazador de jefes"],
        ["Besiege 3 Bosse in Tower Bastion", "Defeat 3 bosses in Tower Bastion", "Vainquez 3 boss dans Tower Bastion", "Derrota 3 jefes en Tower Bastion"],
        ["Unberührte Burg", "Untouched castle", "Château intact", "Castillo intacto"],
        ["Gewinne Tower Bastion ohne ein Leben zu verlieren", "Win Tower Bastion without losing a life", "Gagnez Tower Bastion sans perdre de vie", "Gana Tower Bastion sin perder vidas"],
        ["Goldreserve", "Gold reserve", "Réserve d’or", "Reserva de oro"],
        ["Sammle 1000 Gold in einer Runde Tower Bastion", "Collect 1000 gold in one Tower Bastion round", "Collectez 1000 pièces d’or en une partie de Tower Bastion", "Reúne 1000 de oro en una partida de Tower Bastion"],
        ["Alchemistische Wache", "Alchemical guard", "Garde alchimique", "Guardia alquímica"],
        ["Kombiniere drei unterschiedliche MAX-Türme zu einem Morph", "Combine three different MAX towers into a morph", "Combinez trois tours MAX différentes en un morph", "Combina tres torres MAX diferentes en un morph"],
        ["Zweite Chance", "Second Chance", "Seconde chance", "Segunda oportunidad"],
        ["Verkaufe 10 Türme in Tower Bastion", "Sell 10 towers in Tower Bastion", "Vendez 10 tours dans Tower Bastion", "Vende 10 torres en Tower Bastion"],
        ["Fünffache Verteidigung", "Fivefold Defense", "Défense quintuple", "Defensa quíntuple"],
        ["Baue in einer Runde fünf verschiedene Turmtypen", "Build five different tower types in one round", "Construisez cinq types de tours différents en une partie", "Construye cinco tipos de torre diferentes en una partida"],
        ["Sturmrufer", "Storm Caller", "Maître de la tempête", "Señor de la tormenta"],
        ["Lande 100 Spezialangriffe mit Frost und Sturm", "Land 100 special attacks with Frost and Storm", "Réussissez 100 attaques spéciales avec le Givre et la Tempête", "Acierta 100 ataques especiales de escarcha y tormenta"],
        ["Unendliche Wache", "Endless Sentinel", "Sentinelle infinie", "Centinela infinito"],
        ["Erreiche Welle 20 im Unendlich-Modus", "Reach wave 20 in Endless mode", "Atteignez la vague 20 en mode infini", "Alcanza la oleada 20 en el modo infinito"],

        ["Satz und Sieg", "Match winner", "Victoire au match", "Victoria en la pista"],
        ["Gewinne Neon Rally gegen den Computer", "Win Neon Rally against the computer", "Gagnez Neon Rally contre l’ordinateur", "Gana Neon Rally contra el ordenador"],
        ["Beende eine Runde Neon Rally", "Finish a round of Neon Rally", "Terminez une partie de Neon Rally", "Termina una partida de Neon Rally"],
        ["Hin und her", "Back and forth", "Allers-retours", "Ida y vuelta"],
        ["Triff den Ball 100 Mal in Neon Rally", "Hit the ball 100 times in Neon Rally", "Frappez la balle 100 fois dans Neon Rally", "Golpea la pelota 100 veces en Neon Rally"],
        ["Ballwechsel", "Long rally", "Long échange", "Peloteo"],
        ["Erreiche 15 Treffer in einem Ballwechsel", "Reach 15 hits in a single rally", "Atteignez 15 frappes dans un échange", "Consigue 15 golpes en un peloteo"],
        ["Abflug", "Lift off", "Décollage", "Despegue"],
        ["Beende eine Runde Orbit Dash", "Finish a round of Orbit Dash", "Terminez une partie d’Orbit Dash", "Termina una partida de Orbit Dash"],
        ["Sternensammler", "Star collector", "Collectionneur d’étoiles", "Coleccionista de estrellas"],
        ["Sammle 100 Sterne in Orbit Dash", "Collect 100 stars in Orbit Dash", "Ramassez 100 étoiles dans Orbit Dash", "Recoge 100 estrellas en Orbit Dash"],
        ["Eine Minute im All", "A minute in space", "Une minute dans l’espace", "Un minuto en el espacio"],
        ["Überlebe 60 Sekunden in Orbit Dash", "Survive 60 seconds in Orbit Dash", "Survivez 60 secondes dans Orbit Dash", "Sobrevive 60 segundos en Orbit Dash"],
        ["Sternenrekord", "Stellar record", "Record stellaire", "Récord estelar"],
        ["Erreiche 5000 Punkte in Orbit Dash", "Reach 5000 points in Orbit Dash", "Atteignez 5000 points dans Orbit Dash", "Consigue 5000 puntos en Orbit Dash"],

        ['CALYPSO ARCADE', 'CALYPSO ARCADE', 'CALYPSO ARCADE', 'CALYPSO ARCADE'],
        ['Blau', 'Blue', 'Bleu', 'Azul'],
        ['Grün', 'Green', 'Vert', 'Verde'],
        ['Orange', 'Orange', 'Orange', 'Naranja'],
        ['Pink', 'Pink', 'Rose', 'Rosa'],
        ['Gelb', 'Yellow', 'Jaune', 'Amarillo'],
        ['Türkis', 'Turquoise', 'Turquoise', 'Turquesa'],
        ['Weiß', 'White', 'Blanc', 'Blanco'],
        ['Limette', 'Lime', 'Citron vert', 'Lima'],
        ['Kreis', 'Circle', 'Cercle', 'Círculo'],
        ['Quadrat', 'Square', 'Carré', 'Cuadrado'],
        ['Diamant', 'Diamond', 'Losange', 'Rombo'],
        ['Sechseck', 'Hexagon', 'Hexagone', 'Hexágono'],
        ['Dreieck', 'Triangle', 'Triangle', 'Triángulo'],
        ['Stern', 'Star', 'Étoile', 'Estrella'],
        ['Kreuz', 'Cross', 'Croix', 'Cruz'],
        ['1 vs 1 Fangen', '1 vs 1 Tag', 'Chat à 2 joueurs', 'Pilla-pilla 1 contra 1'],
        ['1-Spieler Zombie-Überleben', 'Zombie Survival · Solo', 'Survie zombies · Solo', 'Supervivencia zombi · Solo'],
        ['2-Spieler Koop-Überleben', 'Co-op Survival · 2 Players', 'Survie coop · 2 joueurs', 'Supervivencia cooperativa · 2 jugadores'],
        ['1-Spieler Bosskampf', 'Boss Battle · Solo', 'Combat de boss · Solo', 'Batalla contra jefe · Solo'],
        ['2-Spieler Bosskampf', 'Boss Battle · 2 Players', 'Combat de boss · 2 joueurs', 'Batalla contra jefe · 2 jugadores'],
        ['Klassisch', 'Classic', 'Classique', 'Clásico'],
        ['Labyrinth', 'Maze', 'Labyrinthe', 'Laberinto'],
        ['Offenes Feld', 'Open Field', 'Terrain ouvert', 'Campo abierto'],
        ['Kreuzung', 'Crossroads', 'Carrefour', 'Cruce'],
        ['Festung', 'Fortress', 'Forteresse', 'Fortaleza'],
        ['Säulenhalle', 'Pillar Hall', 'Salle des colonnes', 'Sala de columnas'],
        ['Zickzack', 'Zigzag', 'Zigzag', 'Zigzag'],
        ['Vier Kammern', 'Four Chambers', 'Quatre salles', 'Cuatro cámaras'],
        ['Leicht', 'Easy', 'Facile', 'Fácil'],
        ['Mittel', 'Medium', 'Moyen', 'Medio'],
        ['Schwer', 'Hard', 'Difficile', 'Difícil'],
        ['Erste Schritte', 'First Steps', 'Premiers pas', 'Primeros pasos'],
        ['Veteran', 'Veteran', 'Vétéran', 'Veterano'],
        ['Süchtig', 'Dedicated Player', 'Joueur assidu', 'Jugador habitual'],
        ['Teamwork', 'Teamwork', 'Esprit d’équipe', 'Trabajo en equipo'],
        ['Überlebenskünstler', 'Survival Expert', 'Expert en survie', 'Experto en supervivencia'],
        ['Marathonläufer', 'Marathon Runner', 'Marathonien', 'Maratonista'],
        ['Jäger', 'Hunter', 'Chasseur', 'Cazador'],
        ['Power-Junkie', 'Power Collector', 'Amateur de bonus', 'Coleccionista de poderes'],
        ['Sammler', 'Collector', 'Collectionneur', 'Coleccionista'],
        ['Waffennarr', 'Weapon Enthusiast', 'Passionné d’armes', 'Aficionado a las armas'],
        ['Arsenal', 'Arsenal', 'Arsenal', 'Arsenal'],
        ['Boss-Killer', 'Boss Slayer', 'Tueur de boss', 'Cazajefes'],
        ['Boss-Schlächter', 'Boss Conqueror', 'Conquérant des boss', 'Conquistador de jefes'],
        ['Wächter-Albtraum', 'The Guardian’s Nightmare', 'Cauchemar du gardien', 'La pesadilla del guardián'],
        ['Unsterblich', 'Immortal', 'Immortel', 'Inmortal'],
        ['Raser', 'Speedster', 'Bolide', 'Velocista'],
        ['Schildwache', 'Shield Bearer', 'Porte-bouclier', 'Portaescudos'],
        ['Geist', 'Ghost', 'Fantôme', 'Fantasma'],
        ['Eiszeit', 'Ice Age', 'Ère glaciaire', 'Edad de hielo'],
        ['Ameise', 'Ant', 'Fourmi', 'Hormiga'],
        ['Maschinenstürmer', 'Machine Breaker', 'Briseur de machines', 'Rompe máquinas'],
        ['Unbesiegbar', 'Unbeatable', 'Invincible', 'Invencible'],
        ['Stammgast', 'Regular Player', 'Habitué', 'Jugador habitual'],
        ['Starkes Team', 'Strong Team', 'Équipe solide', 'Gran equipo'],
        ['Langer Atem', 'Endurance', 'Endurance', 'Resistencia'],
        ['Fünf Minuten Ruhm', 'Five Minutes of Fame', 'Cinq minutes de gloire', 'Cinco minutos de fama'],
        ['Fangprofi', 'Tag Expert', 'Expert du chat', 'Experto en pilla-pilla'],
        ['Extras für alle', 'Power-ups for Everyone', 'Des bonus pour tous', 'Poderes para todos'],
        ['Voll ausgerüstet', 'Fully Equipped', 'Tout équipé', 'Equipamiento completo'],
        ['Entdecker', 'Explorer', 'Explorateur', 'Explorador'],
        ['Vielseitig', 'Versatile', 'Polyvalent', 'Versátil'],
        ['Schlangenstart', 'Snake Starter', 'Premiers pas de serpent', 'Primeros pasos en Snake'],
        ['Schlangenfreund', 'Snake Friend', 'Ami des serpents', 'Amigo de las serpientes'],
        ['Apfelkorb', 'Apple Basket', 'Panier de pommes', 'Cesta de manzanas'],
        ['Obstgarten', 'Orchard', 'Verger', 'Huerto'],
        ['Lang und länger', 'Longer and Longer', 'Toujours plus long', 'Cada vez más larga'],
        ['Schlangenmeister', 'Snake Master', 'Maître du serpent', 'Maestro de Snake'],
        ['Kombo-König', 'Combo King', 'Roi des combos', 'Rey de los combos'],
        ['Spiele auf allen 8 Karten', 'Play on all 8 maps', 'Joue sur les 8 cartes', 'Juega en los 8 mapas'],
        ['Probiere alle 5 Arena-Modi', 'Try all 5 Arena modes', 'Essaie les 5 modes de l’arène', 'Prueba los 5 modos de Arena'],
        ['Beende deine erste Snake-Runde', 'Finish your first Snake round', 'Termine ta première partie de Snake', 'Termina tu primera partida de Snake'],
        ['Spiele deine erste Runde', 'Play your first round', 'Joue ta première partie', 'Juega tu primera partida'],
        ['Besiege den Wächter', 'Defeat the Guardian', 'Bats le gardien', 'Derrota al guardián'],
        ['Spiel-Demo', 'Game Demo', 'Démo du jeu', 'Demo del juego'],
        ['Zurück', 'Back', 'Retour', 'Volver'],
        ['Zurück zum Hub', 'Back to Hub', 'Retour au hub', 'Volver al hub'],
        ['Zum Hub', 'Back to hub', 'Retour au hub', 'Volver al hub'],
        ['Zurück zum Spiel', 'Back to Game', 'Retour au jeu', 'Volver al juego'],
        ['Zurück zum Menü', 'Back to Menu', 'Retour au menu', 'Volver al menú'],
        ['Beenden?', 'Quit?', 'Quitter ?', '¿Salir?'],
        ['Runde verlassen?', 'Leave this round?', 'Quitter cette partie ?', '¿Salir de la partida?'],
        ['Hub schließen', 'Close Hub', 'Fermer le hub', 'Cerrar el hub'],
        ['Du kannst diesen Tab jetzt schließen.', 'You can close this tab now.', 'Tu peux maintenant fermer cet onglet.', 'Ya puedes cerrar esta pestaña.'],
        ['Weiter im Hub', 'Continue to Hub', 'Continuer vers le hub', 'Continuar al hub'],
        ['Sprache', 'Language', 'Langue', 'Idioma'],
        ['Datenschutz & Impressum', 'Privacy & Legal Notice', 'Confidentialité et mentions légales', 'Privacidad y aviso legal'],
        ['Impressum & Datenschutz', 'Legal Notice & Privacy', 'Mentions légales et confidentialité', 'Aviso legal y privacidad'],
        ['IMPRESSUM & DATENSCHUTZ', 'LEGAL NOTICE & PRIVACY', 'MENTIONS LÉGALES ET CONFIDENTIALITÉ', 'AVISO LEGAL Y PRIVACIDAD'],
        ['Demo pausieren', 'Pause Demo', 'Mettre la démo en pause', 'Pausar demo'],
        ['Demo fortsetzen', 'Resume Demo', 'Reprendre la démo', 'Continuar demo'],
        ['Bewegen', 'Move', 'Se déplacer', 'Moverse'],
        ['Fangen', 'Tag', 'Chat', 'Pilla-pilla'],
        ['Überleben', 'Survive', 'Survivre', 'Sobrevivir'],
        ['Bosskampf', 'Boss Battle', 'Combat de boss', 'Batalla contra jefe'],
        ['Rollen wechseln bei Berührung', 'Touch to swap roles', 'Touche pour échanger les rôles', 'Toca para intercambiar roles'],
        ['Goldene Punkte sammeln', 'Collect golden points', 'Ramasse les points dorés', 'Recoge puntos dorados'],
        ['Pause', 'Pause', 'Pause', 'Pausa'],
        ['AN', 'ON', 'OUI', 'SÍ'],
        ['AUS', 'OFF', 'NON', 'NO'],
        ['FPS-Anzeige', 'FPS Display', 'Afficher les FPS', 'Mostrar FPS'],
        ['Touch-Steuerung', 'Touch Controls', 'Commandes tactiles', 'Controles táctiles'],
        ['Maussteuerung P1', 'P1 Mouse Control', 'Souris joueur 1', 'Ratón del jugador 1'],
        ['Computer-Stärke', 'Computer Difficulty', 'Difficulté de l’ordinateur', 'Dificultad del ordenador'],
        ['Spielmodus', 'Game Mode', 'Mode de jeu', 'Modo de juego'],
        ['Map / Spielfeld', 'Map / Arena', 'Carte / Arène', 'Mapa / Campo'],
        ['Spieler 1: Skin', 'Player 1: Shape', 'Joueur 1 : Forme', 'Jugador 1: Forma'],
        ['Spieler 2: Skin', 'Player 2: Shape', 'Joueur 2 : Forme', 'Jugador 2: Forma'],
        ['Spieler 1: Farbe', 'Player 1: Color', 'Joueur 1 : Couleur', 'Jugador 1: Color'],
        ['Spieler 2: Farbe', 'Player 2: Color', 'Joueur 2 : Couleur', 'Jugador 2: Color'],
        ['Demo läuft automatisch', 'Demo plays automatically', 'La démo se lance automatiquement', 'La demo se reproduce automáticamente'],
        ['Alle Spiele', 'All Games', 'Tous les jeux', 'Todos los juegos'],
        ['SPIELE-HUB', 'GAME HUB', 'HUB DE JEUX', 'HUB DE JUEGOS'],
        ['Spiel auswählen', 'Choose a Game', 'Choisir un jeu', 'Elegir un juego'],
        ['Wähle dein Spiel', 'Choose your game', 'Choisis ton jeu', 'Elige tu juego'],
        ['Snake 1.7', 'Snake 1.7', 'Snake 1.7', 'Snake 1.7'],
        ['Modern Snake · Master Edition', 'Modern Snake · Master Edition', 'Modern Snake · Master Edition', 'Modern Snake · Master Edition'],
        ['Mehr Spiele folgen', 'More games coming soon', 'D’autres jeux à venir', 'Próximamente más juegos'],
        ['Weitere spannende Projekte für diesen Hub sind in Planung!', 'More games are planned for this hub!', 'D’autres jeux sont prévus pour ce hub !', '¡Hay más juegos previstos para este hub!'],
        ['Spielen: Ultimate Arena', 'Play: Ultimate Arena', 'Jouer : Ultimate Arena', 'Jugar: Ultimate Arena'],
        ['Demnächst: Neues Spiel 1', 'Coming Soon: New Game 1', 'Bientôt : nouveau jeu 1', 'Próximamente: nuevo juego 1'],
        ['Demnächst: Neues Spiel 2', 'Coming Soon: New Game 2', 'Bientôt : nouveau jeu 2', 'Próximamente: nuevo juego 2'],
        ['Impressum', 'Legal Notice', 'Mentions légales', 'Aviso legal'],
        ['IMPRESSUM', 'LEGAL NOTICE', 'MENTIONS LÉGALES', 'AVISO LEGAL'],
        ['Datenschutz', 'Privacy', 'Confidentialité', 'Privacidad'],
        ['DATENSCHUTZERKLÄRUNG', 'PRIVACY POLICY', 'POLITIQUE DE CONFIDENTIALITÉ', 'POLÍTICA DE PRIVACIDAD'],
        ['Lokale Daten löschen', 'Delete Local Data', 'Effacer les données locales', 'Borrar datos locales'],
        ['Daten wirklich löschen?', 'Delete this data?', 'Effacer ces données ?', '¿Borrar estos datos?'],
        ['Abbrechen', 'Cancel', 'Annuler', 'Cancelar'],
        ['Löschen', 'Delete', 'Effacer', 'Borrar'],
        ['Daten gelöscht', 'Data deleted', 'Données effacées', 'Datos borrados'],
        ['Noch gesperrt', 'Locked', 'Verrouillé', 'Bloqueado'],
        ['Freigeschaltet', 'Unlocked', 'Débloqué', 'Desbloqueado'],
        ['Spielentwicklung', 'Game Development', 'Développement des jeux', 'Desarrollo de juegos'],
        ['Browser-Umsetzung & Hub', 'Browser Adaptation & Hub', 'Adaptation navigateur et hub', 'Adaptación al navegador y hub'],
        ['Technik', 'Technology', 'Technologie', 'Tecnología'],
        ['Originaldateien', 'Original Files', 'Fichiers originaux', 'Archivos originales'],
        ['Vielen Dank fürs Spielen!', 'Thanks for playing!', 'Merci d’avoir joué !', '¡Gracias por jugar!'],
        ['Spielmodus  (Maus oder Tasten M/1)', 'Game Mode  (Mouse or M/1)', 'Mode de jeu  (Souris ou M/1)', 'Modo de juego  (Ratón o M/1)'],
        ['Map / Spielfeld  (Maus oder Tasten N/2)', 'Map / Arena  (Mouse or N/2)', 'Carte / Arène  (Souris ou N/2)', 'Mapa / Campo  (Ratón o N/2)'],
        ['>> BOSS TEST-MODUS AKTIV <<', '>> BOSS TEST MODE ACTIVE <<', '>> MODE TEST DU BOSS ACTIF <<', '>> MODO DE PRUEBA DEL JEFE ACTIVO <<'],
        ['SPIEL STARTEN', 'START GAME', 'JOUER', 'INICIAR JUEGO'],
        ['Menü komplett per Touch, Gamepad oder Maus bedienbar', 'Use touch, a gamepad or your mouse to navigate', 'Navigation tactile, à la manette ou à la souris', 'Navega con controles táctiles, mando o ratón'],
        ['Spieler 1', 'Player 1', 'Joueur 1', 'Jugador 1'],
        ['Spieler 2', 'Player 2', 'Joueur 2', 'Jugador 2'],
        ['Computer', 'Computer', 'Ordinateur', 'Ordenador'],
        ['COMPUTER', 'COMPUTER', 'ORDINATEUR', 'ORDENADOR'],
        ['WASD  /  Maus  /  Gamepad 1', 'WASD  /  Mouse  /  Gamepad 1', 'WASD  /  Souris  /  Manette 1', 'WASD  /  Ratón  /  Mando 1'],
        ['Pfeiltasten  /  Gamepad 2', 'Arrow Keys  /  Gamepad 2', 'Flèches  /  Manette 2', 'Flechas  /  Mando 2'],
        ['Steuert sich selbst - Stärke in den Einstellungen', 'Automatic control · difficulty in Settings', 'Contrôle automatique · difficulté dans Réglages', 'Control automático · dificultad en Ajustes'],
        ['Spieler 2: MENSCH  (Taste P)', 'Player 2: HUMAN  (P)', 'Joueur 2 : HUMAIN  (P)', 'Jugador 2: HUMANO  (P)'],
        ['--- Spieler 2 inaktiv ---', '--- Player 2 inactive ---', '--- Joueur 2 inactif ---', '--- Jugador 2 inactivo ---'],
        ['Highscores', 'High Scores', 'Records', 'Récords'],
        ['HIGHSCORES', 'HIGH SCORES', 'RECORDS', 'RÉCORDS'],
        ['Erfolge', 'Achievements', 'Succès', 'Logros'],
        ['ERFOLGE', 'ACHIEVEMENTS', 'SUCCÈS', 'LOGROS'],
        ['Einstellungen', 'Settings', 'Réglages', 'Ajustes'],
        ['EINSTELLUNGEN', 'SETTINGS', 'RÉGLAGES', 'AJUSTES'],
        ['Anleitung', 'How to Play', 'Comment jouer', 'Cómo jugar'],
        ['SPIELANLEITUNG', 'HOW TO PLAY', 'COMMENT JOUER', 'CÓMO JUGAR'],
        ['Credits & Info', 'Credits & Info', 'Crédits et infos', 'Créditos e información'],
        ['CREDITS & INFO', 'CREDITS & INFO', 'CRÉDITS ET INFOS', 'CRÉDITOS E INFORMACIÓN'],
        ['Beenden', 'Quit', 'Quitter', 'Salir'],
        ['Spiel Beenden', 'Quit Game', 'Quitter le jeu', 'Salir del juego'],
        ['SPIEL PAUSIERT', 'GAME PAUSED', 'JEU EN PAUSE', 'JUEGO EN PAUSA'],
        ['Weiter', 'Resume', 'Reprendre', 'Continuar'],
        ['Hauptmenü', 'Main Menu', 'Menu principal', 'Menú principal'],
        ['Auflösung wird für Smartphones automatisch skaliert!', 'The display automatically adapts to your screen.', 'L’affichage s’adapte automatiquement à ton écran.', 'La pantalla se adapta automáticamente a tu dispositivo.'],
        ['Noch kein Versuch', 'No attempts yet', 'Aucune partie', 'Sin intentos'],
        ['Berühre die LILA Kugel in der Mitte!', 'Touch the PURPLE ball in the middle!', 'Touche la boule VIOLETTE au centre !', '¡Toca la bola MORADA del centro!'],
        ['BOSS BESIEGT! IHR GEWINNT!', 'BOSS DEFEATED! YOU WIN!', 'BOSS VAINCU ! VICTOIRE !', '¡JEFE DERROTADO! ¡VICTORIA!'],
        ['NEUER HIGHSCORE!', 'NEW HIGH SCORE!', 'NOUVEAU RECORD !', '¡NUEVO RÉCORD!'],
        ['Unentschieden!', 'Draw!', 'Égalité !', '¡Empate!'],
        ['Tippe auf den Bildschirm oder (A) für das Menü', 'Tap the screen or press (A) for the menu', 'Touche l’écran ou appuie sur (A) pour le menu', 'Toca la pantalla o pulsa (A) para ir al menú'],
        ['Kontakt:', 'Contact:', 'Contact :', 'Contacto:'],
        ['Willkommen in der Ultimate Arena! Hier sind die Regeln:', 'Welcome to Ultimate Arena! Here are the rules:', 'Bienvenue dans Ultimate Arena ! Voici les règles :', '¡Bienvenido a Ultimate Arena! Estas son las reglas:'],
        ['MODI:', 'MODES:', 'MODES :', 'MODOS:'],
        ['- 1 vs 1 Fangen: Sammelt goldene Punkte! Der rote Fänger ist schneller,', '- Tag: Collect gold points! The red chaser moves faster,', '- Chat : ramasse les points dorés ! Le poursuivant rouge est plus rapide,', '- Pilla-pilla: ¡Recoge puntos dorados! El perseguidor rojo es más rápido,'],
        ['  kann aber KEINE Punkte sammeln. Berühre den anderen, um die Rollen zu tauschen.', '  but cannot collect points. Touch the other player to swap roles.', '  mais ne peut pas prendre de points. Touche l’autre joueur pour échanger les rôles.', '  pero no puede recoger puntos. Toca al otro jugador para intercambiar los roles.'],
        ['- Zombie-Überleben: Weiche den Zombies aus und sammle Extras.', '- Zombie Survival: Avoid zombies and collect power-ups.', '- Survie zombies : évite les zombies et ramasse les bonus.', '- Supervivencia zombi: Esquiva a los zombis y recoge poderes.'],
        ['- Bosskampf: Zerstört den Wächter mit gedroppten Waffen.', '- Boss Battle: Defeat the Guardian with dropped weapons.', '- Boss : bats le gardien avec les armes qui apparaissent.', '- Batalla contra jefe: Derrota al guardián con las armas que aparecen.'],
        ['SPIELER 2 - MENSCH ODER COMPUTER:', 'PLAYER 2 - HUMAN OR COMPUTER:', 'JOUEUR 2 - HUMAIN OU ORDINATEUR :', 'JUGADOR 2 - HUMANO U ORDENADOR:'],
        ['Im Hauptmenü kannst du Spieler 2 zwischen Mensch und Computer umschalten.', 'Switch Player 2 between human and computer in the main menu.', 'Choisis un humain ou l’ordinateur pour le joueur 2 dans le menu principal.', 'Elige un humano o el ordenador para el jugador 2 en el menú principal.'],
        ['Die Stärke des Computers (Leicht / Mittel / Schwer) stellst du in den Einstellungen ein.', 'Choose the computer difficulty (Easy / Medium / Hard) in Settings.', 'Choisis la difficulté de l’ordinateur (Facile / Moyen / Difficile) dans les réglages.', 'Elige la dificultad del ordenador (Fácil / Medio / Difícil) en Ajustes.'],
        ['STEUERUNG:', 'CONTROLS:', 'COMMANDES :', 'CONTROLES:'],
        ['Spieler 1: W, A, S, D  |  Gamepad 1  |  Touchscreen Joysticks', 'Player 1: W, A, S, D  |  Gamepad 1  |  Touchscreen Joysticks', 'Joueur 1 : W, A, S, D  |  Manette 1  |  Joysticks tactiles', 'Jugador 1: W, A, S, D  |  Mando 1  |  Joysticks táctiles'],
        ['           (Die Steuerung auf Handys ist komplett automatisch)', '           (Touch controls are enabled automatically on phones)', '           (Les commandes tactiles s’activent automatiquement sur téléphone)', '           (Los controles táctiles se activan automáticamente en móviles)'],
        ['Spieler 2: Pfeiltasten  |  Gamepad 2', 'Player 2: Arrow Keys  |  Gamepad 2', 'Joueur 2 : Flèches  |  Manette 2', 'Jugador 2: Flechas  |  Mando 2'],
        ['Menü: Komplett per Touch, Maus oder Gamepad bedienbar.', 'Menu: Navigate using touch, a mouse or a gamepad.', 'Menu : utilise l’écran tactile, la souris ou la manette.', 'Menú: Navega con controles táctiles, ratón o mando.'],
        ['       Im Spiel kannst du jederzeit oben rechts pausieren.', '       Pause at any time using the button at the top right.', '       Mets en pause à tout moment avec le bouton en haut à droite.', '       Puedes pausar cuando quieras con el botón superior derecho.'],
        ['ULTIMATE ARENA v2 - Full-HD, Maus, Touch & Computer-Gegner (HTML5)', 'ULTIMATE ARENA v2 - Full HD, Mouse, Touch & Computer Opponent (HTML5)', 'ULTIMATE ARENA v2 - Full HD, souris, tactile et adversaire IA (HTML5)', 'ULTIMATE ARENA v2 - Full HD, ratón, controles táctiles y rival IA (HTML5)'],
        ['Ein dynamisches Couch-Coop-Projekt.', 'A local co-op action game.', 'Un jeu d’action coopératif local.', 'Un juego de acción cooperativo local.'],
        ['TIPPS FÜR DEN BOSS:', 'BOSS TIPS:', 'ASTUCES CONTRE LE BOSS :', 'CONSEJOS PARA EL JEFE:'],
        ['- Rote Kreise am Boss zeigen an, dass er gleich stürmt.', '- Red circles around the boss signal an incoming charge.', '- Des cercles rouges autour du boss annoncent une charge.', '- Los círculos rojos alrededor del jefe anuncian una embestida.'],
        ['- Eis-Waffen verlangsamen den Boss extrem (sehr nützlich!).', '- Ice weapons slow the boss down considerably.', '- Les armes de glace ralentissent fortement le boss.', '- Las armas de hielo ralentizan mucho al jefe.'],
        ['- Feuer-Waffen machen Schaden über Zeit.', '- Fire weapons deal damage over time.', '- Les armes de feu infligent des dégâts continus.', '- Las armas de fuego causan daño continuo.'],
        ['- Bomben machen sofort massiven Flächenschaden.', '- Bombs deal heavy area damage instantly.', '- Les bombes infligent immédiatement de lourds dégâts de zone.', '- Las bombas causan un gran daño de área al instante.'],
        ['TIPP GEGEN DEN COMPUTER:', 'COMPUTER OPPONENT TIP:', 'ASTUCE CONTRE L’ORDINATEUR :', 'CONSEJO CONTRA EL ORDENADOR:'],
        ['- Auf Stufe Schwer weicht er Geschossen gezielt aus - nutze Wände als Falle.', '- On Hard, it dodges projectiles. Use walls to trap it.', '- En Difficile, il esquive les tirs. Utilise les murs pour le piéger.', '- En Difícil, esquiva los proyectiles. Usa los muros para atraparlo.']
    ];

    rows.push(
        ['Erster Aufschlag','First serve','Premier service','Primer saque'],
        ['Beende eine Runde Neon Breaker','Finish a round of Neon Breaker','Termine une partie de Neon Breaker','Termina una partida de Neon Breaker'],
        ['Stein für Stein','Brick by brick','Brique par brique','Bloque a bloque'],
        ['Zerstöre 100 Blöcke in Neon Breaker','Destroy 100 bricks in Neon Breaker','Détruis 100 briques dans Neon Breaker','Destruye 100 bloques en Neon Breaker'],
        ['Neon-Rekord','Neon record','Record néon','Récord neón'],
        ['Erreiche 5000 Punkte in Neon Breaker','Score 5000 points in Neon Breaker','Marque 5000 points dans Neon Breaker','Consigue 5000 puntos en Neon Breaker'],
        ['Lichtspiel-Meister','Neon champion','Champion néon','Campeón neón'],
        ['Schaffe alle fünf Neon-Breaker-Level','Clear all five Neon Breaker levels','Termine les cinq niveaux de Neon Breaker','Completa los cinco niveles de Neon Breaker'],
        ['Eigenständiges Arcade-Spiel für diesen Hub: fünf Level, Bonusgegenstände und lokale Klänge.','An original arcade game for this hub: five levels, power-ups and local sound.','Un jeu d’arcade original pour ce hub : cinq niveaux, bonus et sons locaux.','Un juego arcade original para este hub: cinco niveles, mejoras y sonidos locales.']
    );
    rows.push(
        ['Crystal Run 3D','Crystal Run 3D','Crystal Run 3D','Crystal Run 3D'],
        ['Zwölf Spiele. Ein kleiner Arcade-Abend.','Twelve games. One little arcade night.','Douze jeux. Une petite soirée arcade.','Doce juegos. Una noche de arcade.'],
        ['Kristall-Kompass','Crystal Compass','Boussole de cristal','Brújula de cristal'],
        ['Beende deinen ersten Lauf in Crystal Run 3D','Finish your first Crystal Run 3D run','Termine ta première course dans Crystal Run 3D','Termina tu primera carrera en Crystal Run 3D'],
        ['Kristallsammler','Crystal Collector','Collectionneur de cristaux','Coleccionista de cristales'],
        ['Sammle 50 Kristalle in Crystal Run 3D','Collect 50 crystals in Crystal Run 3D','Ramasse 50 cristaux dans Crystal Run 3D','Recoge 50 cristales en Crystal Run 3D'],
        ['Lichtgeschwindigkeit','Light Speed','Vitesse lumière','Velocidad de la luz'],
        ['Erreiche 2.000 Meter in Crystal Run 3D','Reach 2,000 metres in Crystal Run 3D','Parcours 2 000 mètres dans Crystal Run 3D','Alcanza 2.000 metros en Crystal Run 3D'],
        ['Kristallklar','Crystal Clear','Cristal clair','Cristalino'],
        ['Beende einen Lauf ohne Treffer','Finish a run without taking a hit','Termine une course sans être touché','Termina una carrera sin recibir golpes'],
        ['Kristallpfad','Crystal Trail','Sentier de cristal','Sendero de cristal'],
        ['Weltenbummler','World Wanderer','Voyageur des mondes','Viajero de mundos'],
        ['Beende einen Lauf in zwei unterschiedlichen Kristallwelten','Finish a run in two different crystal worlds','Terminez une course dans deux mondes de cristal différents','Termina una carrera en dos mundos de cristal distintos'],
        ['Expeditionsmeister','Expedition Master','Maître des expéditions','Maestro de expediciones'],
        ['Beende einen Lauf in allen drei Kristallwelten','Finish a run in all three crystal worlds','Terminez une course dans les trois mondes de cristal','Termina una carrera en los tres mundos de cristal'],
        ['Sammle insgesamt 100 Kristalle','Collect 100 crystals in total','Ramasse 100 cristaux au total','Recoge 100 cristales en total']
    );
    rows.push(
        ['Belagerungsprofi','Siege expert','Expert du siège','Experto del asedio'],
        ['Schließe eine Turm-Herausforderung ab','Finish a Tower Bastion challenge','Termine un défi de Tower Bastion','Completa un desafío de Tower Bastion'],
        ['Gegen die Zeit','Against the clock','Contre la montre','Contra reloj'],
        ['Erreiche 512 Punkte im Prism-Zeitangriff','Score 512 points in Prism time attack','Marque 512 points en contre-la-montre Prism','Consigue 512 puntos en el contrarreloj Prism'],
        ['Kristallauftrag','Crystal assignment','Mission cristalline','Encargo de cristal'],
        ['Schließe drei Crystal-Run-Aufträge ab','Complete three Crystal Run missions','Termine trois missions de Crystal Run','Completa tres misiones de Crystal Run'],
        ['Schlangenmix','Snake mix','Variété de serpents','Variedad de serpientes'],
        ['Spiele drei unterschiedliche Snake-Varianten','Play three different Snake variants','Joue à trois variantes de Snake','Juega tres variantes distintas de Snake'],
        ['Sondereinsatz','Special operation','Opération spéciale','Operación especial'],
        ['Schließe eine Runde mit einem Arena-Ereignis ab','Finish an Arena round with a special event','Termine une manche d’Arène avec un événement spécial','Completa una ronda de Arena con un evento especial'],
        ['Hoher Kontrast','High contrast','Contraste élevé','Alto contraste'],
        ['Größere Schrift','Larger text','Texte agrandi','Texto más grande']
    );
    // New locale packs intentionally fall back to English for untranslated copy.
    const extraPhrases = {"Play":{"it":"Gioca","pt":"Jogar","th":"เล่น","nl":"Spelen"},"Playing":{"it":"In gioco","pt":"Em jogo"},"Play again":{"it":"Gioca ancora","pt":"Jogar novamente","th":"เล่นอีกครั้ง","nl":"Opnieuw spelen"},"Play online":{"it":"Gioca online","pt":"Jogar online","th":"เล่นออนไลน์","nl":"Online spelen"},"Online play":{"it":"Gioco online","pt":"Jogo online"},"Online":{"it":"Online","pt":"Online","th":"ออนไลน์","nl":"Online"},"Offline":{"it":"Offline","pt":"Offline"},"All games":{"it":"Tutti i giochi","pt":"Todos os jogos","th":"เกมทั้งหมด","nl":"Alle spellen"},"Your game collection":{"it":"La tua raccolta di giochi","pt":"A tua coleção de jogos"},"Thirteen games. One little arcade night.":{"it":"Tredici giochi. Una serata arcade.","pt":"Treze jogos. Uma noite de arcade.","th":"สิบสามเกม สนุกกับอาร์เคดในที่เดียว","nl":"Dertien spellen. Eén arcade-avond."},"Twelve games. One little arcade night.":{"it":"Dodici giochi. Una serata arcade.","pt":"Doze jogos. Uma noite de arcade."},"Search games":{"it":"Cerca giochi","pt":"Pesquisar jogos","th":"ค้นหาเกม","nl":"Spellen zoeken"},"Search games …":{"it":"Cerca giochi…","pt":"Pesquisar jogos…"},"Search":{"it":"Cerca","pt":"Pesquisar"},"Favorites":{"it":"Preferiti","pt":"Favoritos"},"★ Favorites":{"it":"★ Preferiti","pt":"★ Favoritos","th":"★ เกมโปรด","nl":"★ Favorieten"},"Recently played":{"it":"Giocati di recente","pt":"Jogados recentemente"},"On this device":{"it":"Su questo dispositivo","pt":"Neste dispositivo"},"Same device":{"it":"Stesso dispositivo","pt":"Mesmo dispositivo","th":"อุปกรณ์เดียวกัน","nl":"Hetzelfde apparaat"},"Friends":{"it":"Amici","pt":"Amigos","th":"เพื่อน","nl":"Vrienden"},"Friends & online profile":{"it":"Amici e profilo online","pt":"Amigos e perfil online"},"Friends & Profile":{"it":"Amici e profilo","pt":"Amigos e perfil"},"All":{"it":"Tutti","pt":"Todos"},"Settings":{"it":"Impostazioni","pt":"Definições","th":"การตั้งค่า","nl":"Instellingen"},"Language":{"it":"Lingua","pt":"Idioma","th":"ภาษา","nl":"Taal"},"Automatic (browser)":{"it":"Automatica (browser)","pt":"Automático (navegador)","th":"อัตโนมัติ (ตามเบราว์เซอร์)","nl":"Automatisch (browser)"},"Appearance":{"it":"Aspetto","pt":"Aspeto","th":"การแสดงผล","nl":"Weergave"},"Dark":{"it":"Scuro","pt":"Escuro","th":"มืด","nl":"Donker"},"Light":{"it":"Chiaro","pt":"Claro","th":"สว่าง","nl":"Licht"},"System":{"it":"Sistema","pt":"Sistema","th":"ตามระบบ","nl":"Systeem"},"Dark is the default. Choose Light or System at any time. Applies to all games and menus.":{"it":"La modalità scura è predefinita. Puoi scegliere Chiara o Sistema in qualsiasi momento. Vale per tutti i giochi e i menu.","pt":"O modo escuro é o predefinido. Podes escolher Claro ou Sistema a qualquer momento. Aplica-se a todos os jogos e menus."},"Back":{"it":"Indietro","pt":"Voltar","th":"กลับ","nl":"Terug"},"← Back":{"it":"← Indietro","pt":"← Voltar","th":"← กลับ","nl":"← Terug"},"Next":{"it":"Avanti","pt":"Seguinte","th":"ถัดไป","nl":"Volgende"},"Previous":{"it":"Precedente","pt":"Anterior","th":"ก่อนหน้า","nl":"Vorige"},"Continue":{"it":"Continua","pt":"Continuar"},"Resume":{"it":"Riprendi","pt":"Continuar","th":"เล่นต่อ","nl":"Hervatten"},"Close":{"it":"Chiudi","pt":"Fechar","th":"ปิด","nl":"Sluiten"},"Cancel":{"it":"Annulla","pt":"Cancelar","th":"ยกเลิก","nl":"Annuleren"},"Confirm":{"it":"Conferma","pt":"Confirmar","th":"ยืนยัน","nl":"Bevestigen"},"Save":{"it":"Salva","pt":"Guardar"},"Saved":{"it":"Salvato","pt":"Guardado"},"Delete":{"it":"Elimina","pt":"Eliminar"},"Reset":{"it":"Reimposta","pt":"Repor"},"Yes":{"it":"Sì","pt":"Sim","th":"ใช่","nl":"Ja"},"No":{"it":"No","pt":"Não","th":"ไม่","nl":"Nee"},"On":{"it":"Attivo","pt":"Ligado","th":"เปิด","nl":"Aan"},"Off":{"it":"Disattivato","pt":"Desligado","th":"ปิด","nl":"Uit"},"ON":{"it":"SÌ","pt":"SIM","th":"เปิด","nl":"AAN"},"OFF":{"it":"NO","pt":"NÃO","th":"ปิด","nl":"UIT"},"Game":{"it":"Gioco","pt":"Jogo"},"Games":{"it":"Giochi","pt":"Jogos"},"Game menu":{"it":"Menu di gioco","pt":"Menu do jogo","th":"เมนูเกม","nl":"Spelmenu"},"Main Menu":{"it":"Menu principale","pt":"Menu principal"},"Main menu":{"it":"Menu principale","pt":"Menu principal","th":"เมนูหลัก","nl":"Hoofdmenu"},"Back to hub":{"it":"Torna all’hub","pt":"Voltar ao hub","th":"กลับไปหน้ารวมเกม","nl":"Terug naar de hub"},"Back to game":{"it":"Torna al gioco","pt":"Voltar ao jogo","th":"กลับไปเล่นเกม","nl":"Terug naar het spel"},"Back to selection":{"it":"Torna alla selezione","pt":"Voltar à seleção"},"Start":{"it":"Inizia","pt":"Começar"},"Start game":{"it":"Avvia il gioco","pt":"Iniciar jogo","th":"เริ่มเกม","nl":"Spel starten"},"START GAME":{"it":"INIZIA PARTITA","pt":"INICIAR JOGO","th":"เริ่มเกม","nl":"SPEL STARTEN"},"Start round":{"it":"Inizia la partita","pt":"Começar partida"},"New round":{"it":"Nuova partita","pt":"Nova partida"},"New game":{"it":"Nuova partita","pt":"Novo jogo"},"Pause":{"it":"Pausa","pt":"Pausa","th":"หยุดชั่วคราว","nl":"Pauze"},"Paused":{"it":"In pausa","pt":"Em pausa"},"GAME PAUSED":{"it":"GIOCO IN PAUSA","pt":"JOGO EM PAUSA"},"Quit":{"it":"Esci","pt":"Sair"},"Quit Game":{"it":"Esci dal gioco","pt":"Sair do jogo"},"Quit game":{"it":"Esci dal gioco","pt":"Sair do jogo"},"Help":{"it":"Aiuto","pt":"Ajuda"},"Guide":{"it":"Guida","pt":"Guia","th":"คู่มือ","nl":"Uitleg"},"How to play":{"it":"Come giocare","pt":"Como jogar","th":"วิธีเล่น","nl":"Zo speel je"},"Controls":{"it":"Comandi","pt":"Controlos"},"CONTROLS:":{"it":"COMANDI:","pt":"CONTROLOS:"},"Game controls":{"it":"Comandi di gioco","pt":"Controlos do jogo","th":"การควบคุมเกม","nl":"Spelbesturing"},"Game options":{"it":"Opzioni di gioco","pt":"Opções do jogo"},"More":{"it":"Altro","pt":"Mais"},"Credits & Info":{"it":"Crediti e informazioni","pt":"Créditos e informações","th":"เครดิตและข้อมูล","nl":"Credits en info"},"Credits & info":{"it":"Crediti e informazioni","pt":"Créditos e informações"},"CREDITS & INFO":{"it":"CREDITI E INFORMAZIONI","pt":"CRÉDITOS E INFORMAÇÕES"},"Privacy & legal notice":{"it":"Privacy e note legali","pt":"Privacidade e informações legais","th":"ความเป็นส่วนตัวและข้อมูลทางกฎหมาย","nl":"Privacy en juridische informatie"},"Privacy & Legal Notice":{"it":"Privacy e note legali","pt":"Privacidade e informações legais"},"Player profile":{"it":"Profilo giocatore","pt":"Perfil do jogador","th":"โปรไฟล์ผู้เล่น","nl":"Spelersprofiel"},"Profile":{"it":"Profilo","pt":"Perfil"},"Your profile":{"it":"Il tuo profilo","pt":"O teu perfil"},"Public profile":{"it":"Profilo pubblico","pt":"Perfil público"},"Privacy":{"it":"Privacy","pt":"Privacidade"},"Achievements":{"it":"Traguardi","pt":"Conquistas","th":"ความสำเร็จ","nl":"Prestaties"},"Achievement":{"it":"Traguardo","pt":"Conquista"},"Progress":{"it":"Progressi","pt":"Progresso"},"Arcade pass":{"it":"Pass arcade","pt":"Passe arcade"},"Arcade Pass":{"it":"Pass arcade","pt":"Passe arcade"},"Your look":{"it":"Il tuo stile","pt":"O teu visual","th":"รูปลักษณ์ของคุณ","nl":"Jouw uiterlijk"},"Choose":{"it":"Scegli","pt":"Escolher","th":"เลือก","nl":"Kiezen"},"Selected":{"it":"Selezionato","pt":"Selecionado","th":"เลือกแล้ว","nl":"Geselecteerd"},"Active":{"it":"Attivo","pt":"Ativo"},"active":{"it":"attivo","pt":"ativo"},"Locked":{"it":"Bloccato","pt":"Bloqueado","th":"ยังไม่ปลดล็อก","nl":"Vergrendeld"},"Unlocked":{"it":"Sbloccato","pt":"Desbloqueado","th":"ปลดล็อกแล้ว","nl":"Ontgrendeld"},"Completed":{"it":"Completato","pt":"Concluído","th":"สำเร็จแล้ว","nl":"Voltooid"},"World":{"it":"Mondo","pt":"Mundo"},"Skin":{"it":"Aspetto","pt":"Visual"},"Color":{"it":"Colore","pt":"Cor"},"Classic":{"it":"Classico","pt":"Clássico"},"Default":{"it":"Predefinito","pt":"Predefinido"},"Play more rounds to unlock new looks.":{"it":"Gioca altre partite per sbloccare nuovi stili.","pt":"Joga mais partidas para desbloquear novos visuais."},"Leaderboard":{"it":"Classifica","pt":"Classificação","th":"ตารางอันดับ","nl":"Ranglijst"},"Leaderboards":{"it":"Classifiche","pt":"Classificações","th":"ตารางอันดับ","nl":"Ranglijsten"},"ARCADE · LEADERBOARDS":{"it":"ARCADE · CLASSIFICHE","pt":"ARCADE · CLASSIFICAÇÕES"},"Arena leaderboard":{"it":"Classifica Arena","pt":"Classificação Arena"},"Back to leaderboard":{"it":"Torna alla classifica","pt":"Voltar à classificação"},"Category":{"it":"Categoria","pt":"Categoria","th":"หมวดหมู่","nl":"Categorie"},"Scoring":{"it":"Punteggio","pt":"Pontuação"},"Your place":{"it":"La tua posizione","pt":"A tua posição","th":"อันดับของคุณ","nl":"Jouw plaats"},"Your personal best: ":{"it":"Il tuo record personale: ","pt":"O teu recorde pessoal: "},"Personal best":{"it":"Record personale","pt":"Recorde pessoal"},"Personal best. ":{"it":"Record personale. ","pt":"Recorde pessoal. "},"New personal best!":{"it":"Nuovo record personale!","pt":"Novo recorde pessoal!"},"New personal best saved!":{"it":"Nuovo record personale salvato!","pt":"Novo recorde pessoal guardado!"},"NEW HIGH SCORE!":{"it":"NUOVO RECORD!","pt":"NOVO RECORDE!"},"Best":{"it":"Record","pt":"Recorde"},"Record":{"it":"Record","pt":"Recorde"},"Local records":{"it":"Record locali","pt":"Recordes locais"},"Local best":{"it":"Record locale","pt":"Recorde local"},"Local game statistics":{"it":"Statistiche locali","pt":"Estatísticas locais"},"Loading leaderboard …":{"it":"Caricamento classifica…","pt":"A carregar classificação…","th":"กำลังโหลดตารางอันดับ…","nl":"Ranglijst laden…"},"Loading categories …":{"it":"Caricamento categorie…","pt":"A carregar categorias…"},"Loading profile …":{"it":"Caricamento profilo…","pt":"A carregar perfil…"},"Loading…":{"it":"Caricamento…","pt":"A carregar…"},"Loading …":{"it":"Caricamento…","pt":"A carregar…"},"No public results in this category yet.":{"it":"Nessun risultato pubblico in questa categoria.","pt":"Ainda não há resultados públicos nesta categoria.","th":"ยังไม่มีผลการแข่งขันสาธารณะในหมวดนี้","nl":"Nog geen openbare resultaten in deze categorie."},"No results yet. Play the first round with your profile.":{"it":"Ancora nessun risultato. Gioca la prima partita con il tuo profilo.","pt":"Ainda não há resultados. Joga a primeira partida com o teu perfil."},"The leaderboard is currently unavailable.":{"it":"La classifica non è disponibile al momento.","pt":"A classificação está indisponível de momento.","th":"ไม่สามารถเปิดตารางอันดับได้ในขณะนี้","nl":"De ranglijst is momenteel niet beschikbaar."},"Could not connect to the leaderboard server.":{"it":"Impossibile connettersi al server delle classifiche.","pt":"Não foi possível ligar ao servidor de classificações."},"Try again":{"it":"Riprova","pt":"Tentar novamente","th":"ลองอีกครั้ง","nl":"Opnieuw proberen"},"This profile is not public.":{"it":"Questo profilo non è pubblico.","pt":"Este perfil não é público."},"No completed result for this category yet.":{"it":"Nessun risultato completato in questa categoria.","pt":"Ainda não tens resultados concluídos nesta categoria."},"Saving your result …":{"it":"Salvataggio del risultato…","pt":"A guardar o resultado…"},"Result saved · Your better personal best is retained.":{"it":"Risultato salvato · Il tuo record migliore resta invariato.","pt":"Resultado guardado · O teu melhor recorde é mantido."},"Saved locally · A profile lets you join the leaderboards.":{"it":"Salvato in locale · Con un profilo puoi partecipare alle classifiche.","pt":"Guardado localmente · Com um perfil podes participar nas classificações."},"This round counts locally only.":{"it":"Questa partita vale solo in locale.","pt":"Esta partida conta apenas localmente."},"No attempts yet":{"it":"Nessun tentativo","pt":"Sem tentativas"},"Score":{"it":"Punteggio","pt":"Pontuação","th":"คะแนน","nl":"Score"},"Points":{"it":"Punti","pt":"Pontos","th":"คะแนน","nl":"Punten"},"points":{"it":"punti","pt":"pontos"},"Time":{"it":"Tempo","pt":"Tempo","th":"เวลา","nl":"Tijd"},"Completion time":{"it":"Tempo di completamento","pt":"Tempo de conclusão"},"Duration":{"it":"Durata","pt":"Duração"},"Distance":{"it":"Distanza","pt":"Distância"},"Height":{"it":"Altezza","pt":"Altura","th":"ความสูง","nl":"Hoogte"},"Crystals":{"it":"Cristalli","pt":"Cristais","th":"คริสตัล","nl":"Kristallen"},"Stars":{"it":"Stelle","pt":"Estrelas"},"Strokes":{"it":"Colpi","pt":"Tacadas","th":"จำนวนครั้งที่ตี","nl":"Slagen"},"strokes":{"it":"colpi","pt":"tacadas"},"Wins":{"it":"Vittorie","pt":"Vitórias","th":"ชัยชนะ","nl":"Overwinningen"},"Losses":{"it":"Sconfitte","pt":"Derrotas"},"Matches":{"it":"Partite","pt":"Partidas","th":"จำนวนแมตช์","nl":"Wedstrijden"},"Round":{"it":"Partita","pt":"Partida"},"Rounds":{"it":"Partite","pt":"Partidas"},"rounds":{"it":"partite","pt":"partidas"},"Level":{"it":"Livello","pt":"Nível"},"Wave":{"it":"Ondata","pt":"Vaga"},"Waves":{"it":"Ondate","pt":"Vagas"},"Mode":{"it":"Modalità","pt":"Modo"},"Map":{"it":"Mappa","pt":"Mapa"},"Challenge":{"it":"Sfida","pt":"Desafio","th":"ภารกิจท้าทาย","nl":"Uitdaging"},"Challenges":{"it":"Sfide","pt":"Desafios","th":"ภารกิจท้าทาย","nl":"Uitdagingen"},"Mission":{"it":"Missione","pt":"Missão"},"Challenge complete":{"it":"Sfida completata","pt":"Desafio concluído"},"Challenge completed":{"it":"Sfida completata","pt":"Desafio concluído"},"Try again!":{"it":"Riprova!","pt":"Tenta novamente!"},"Next challenge":{"it":"Prossima sfida","pt":"Desafio seguinte","th":"ภารกิจถัดไป","nl":"Volgende uitdaging"},"Challenge selection":{"it":"Scelta sfida","pt":"Seleção de desafio"},"Game over":{"it":"Fine partita","pt":"Fim do jogo","th":"จบเกม","nl":"Spel afgelopen"},"GAME OVER":{"it":"FINE PARTITA","pt":"FIM DO JOGO","th":"จบเกม","nl":"SPEL AFGELOPEN"},"You win!":{"it":"Hai vinto!","pt":"Ganhaste!","th":"คุณชนะ!","nl":"Je wint!"},"Victory":{"it":"Vittoria","pt":"Vitória"},"Defeat":{"it":"Sconfitta","pt":"Derrota"},"Draw!":{"it":"Pareggio!","pt":"Empate!"},"Results":{"it":"Risultati","pt":"Resultados"},"Result":{"it":"Risultato","pt":"Resultado"},"Solo":{"it":"Solo","pt":"Individual","th":"เล่นคนเดียว","nl":"Alleen"},"Team":{"it":"Squadra","pt":"Equipa"},"Multiplayer":{"it":"Multigiocatore","pt":"Multijogador","th":"ผู้เล่นหลายคน","nl":"Meerdere spelers"},"Co-op":{"it":"Cooperativa","pt":"Cooperativo"},"Local co-op":{"it":"Cooperativa locale","pt":"Cooperativo local"},"Human":{"it":"Persona","pt":"Pessoa"},"Computer":{"it":"Computer","pt":"Computador"},"Against computer":{"it":"Contro il computer","pt":"Contra o computador"},"Difficulty":{"it":"Difficoltà","pt":"Dificuldade"},"Easy":{"it":"Facile","pt":"Fácil"},"Medium":{"it":"Medio","pt":"Médio"},"Hard":{"it":"Difficile","pt":"Difícil"},"Player":{"it":"Giocatore","pt":"Jogador"},"Player 1":{"it":"Giocatore 1","pt":"Jogador 1"},"Player 2":{"it":"Giocatore 2","pt":"Jogador 2"},"PLAYER 2 - HUMAN OR COMPUTER:":{"it":"GIOCATORE 2 - PERSONA O COMPUTER:","pt":"JOGADOR 2 - PESSOA OU COMPUTADOR:"},"Human opponent":{"it":"Avversario umano","pt":"Adversário humano"},"Sound":{"it":"Audio","pt":"Som","th":"เสียง","nl":"Geluid"},"Audio":{"it":"Audio","pt":"Áudio"},"Background music":{"it":"Musica di sottofondo","pt":"Música de fundo","th":"เพลงประกอบ","nl":"Achtergrondmuziek"},"Game effects":{"it":"Effetti di gioco","pt":"Efeitos do jogo"},"Sound effects":{"it":"Effetti sonori","pt":"Efeitos sonoros","th":"เสียงเอฟเฟกต์","nl":"Geluidseffecten"},"Mute all":{"it":"Disattiva tutto l’audio","pt":"Silenciar tudo","th":"ปิดเสียงทั้งหมด","nl":"Alles dempen"},"Mute":{"it":"Disattiva audio","pt":"Silenciar"},"Volume":{"it":"Volume","pt":"Volume","th":"ระดับเสียง","nl":"Volume"},"Master volume":{"it":"Volume generale","pt":"Volume geral"},"Music volume":{"it":"Volume della musica","pt":"Volume da música","th":"ระดับเสียงเพลง","nl":"Muziekvolume"},"Effects volume":{"it":"Volume degli effetti","pt":"Volume dos efeitos","th":"ระดับเสียงเอฟเฟกต์","nl":"Effectvolume"},"Music style":{"it":"Stile musicale","pt":"Estilo musical","th":"รูปแบบเพลง","nl":"Muziekstijl"},"Lively":{"it":"Vivace","pt":"Animado"},"Calm":{"it":"Rilassato","pt":"Relaxado"},"Relaxed":{"it":"Rilassato","pt":"Relaxado"},"Arcade":{"it":"Arcade","pt":"Arcade"},"Next melody":{"it":"Melodia successiva","pt":"Melodia seguinte"},"Sound preview":{"it":"Anteprima audio","pt":"Prévia de som"},"Sound on":{"it":"Audio attivo","pt":"Som ligado"},"Sound off":{"it":"Audio disattivato","pt":"Som desligado"},"Music and effects are generated directly in your browser.":{"it":"Musica ed effetti sono generati direttamente nel browser.","pt":"A música e os efeitos são gerados diretamente no navegador."},"Display & controls":{"it":"Schermo e comandi","pt":"Ecrã e controlos"},"High contrast":{"it":"Contrasto elevato","pt":"Alto contraste","th":"ความเปรียบต่างสูง","nl":"Hoog contrast"},"Larger text":{"it":"Testo più grande","pt":"Texto maior","th":"ตัวอักษรขนาดใหญ่","nl":"Grotere tekst"},"FPS display":{"it":"Mostra FPS","pt":"Mostrar FPS"},"Touch controls":{"it":"Comandi touch","pt":"Controlos táteis"},"Mouse control P1":{"it":"Controllo mouse G1","pt":"Controlo do rato J1"},"Computer difficulty":{"it":"Difficoltà del computer","pt":"Dificuldade do computador"},"Game feel":{"it":"Sensazioni di gioco","pt":"Sensações do jogo"},"Controller vibration":{"it":"Vibrazione del controller","pt":"Vibração do comando"},"Extra animations":{"it":"Animazioni aggiuntive","pt":"Animações adicionais"},"Vibration strength":{"it":"Intensità della vibrazione","pt":"Intensidade da vibração"},"Test vibration":{"it":"Prova vibrazione","pt":"Testar vibração"},"Save progress":{"it":"Salva i progressi","pt":"Guardar progresso","th":"บันทึกความคืบหน้า","nl":"Voortgang opslaan"},"Saving enabled":{"it":"Salvataggio attivo","pt":"Gravação ativa","th":"เปิดการบันทึกแล้ว","nl":"Opslaan ingeschakeld"},"This session only":{"it":"Solo questa sessione","pt":"Apenas esta sessão","th":"เฉพาะครั้งนี้","nl":"Alleen deze sessie"},"Delete local data":{"it":"Elimina i dati locali","pt":"Eliminar dados locais"},"Direct game links":{"it":"Link diretti ai giochi","pt":"Ligações diretas aos jogos"},"Game links & navigation":{"it":"Link ai giochi e navigazione","pt":"Ligações dos jogos e navegação"},"Share hub · QR":{"it":"Condividi hub · QR","pt":"Partilhar hub · QR","th":"แชร์หน้ารวมเกม · QR","nl":"Hub delen · QR"},"Share":{"it":"Condividi","pt":"Partilhar"},"Copy link":{"it":"Copia link","pt":"Copiar ligação"},"Link copied":{"it":"Link copiato","pt":"Ligação copiada"},"Invite":{"it":"Invita","pt":"Convidar"},"Invite friends":{"it":"Invita amici","pt":"Convidar amigos"},"Invitation":{"it":"Invito","pt":"Convite"},"Join":{"it":"Entra","pt":"Entrar"},"Join room":{"it":"Entra nella stanza","pt":"Entrar na sala","th":"เข้าร่วมห้อง","nl":"Deelnemen aan kamer"},"Create room":{"it":"Crea stanza","pt":"Criar sala","th":"สร้างห้อง","nl":"Kamer maken"},"Room code":{"it":"Codice stanza","pt":"Código da sala","th":"รหัสห้อง","nl":"Kamercode"},"Friend code":{"it":"Codice amico","pt":"Código de amigo","th":"รหัสเพื่อน","nl":"Vriendencode"},"Ready":{"it":"Pronto","pt":"Pronto","th":"พร้อม","nl":"Klaar"},"Not ready":{"it":"Non pronto","pt":"Não pronto","th":"ยังไม่พร้อม","nl":"Niet klaar"},"Waiting":{"it":"In attesa","pt":"À espera"},"Connected":{"it":"Connesso","pt":"Ligado"},"Connecting…":{"it":"Connessione…","pt":"A ligar…"},"Disconnected":{"it":"Disconnesso","pt":"Desligado"},"Reconnect":{"it":"Riconnetti","pt":"Voltar a ligar"},"Leave room":{"it":"Esci dalla stanza","pt":"Sair da sala"},"Rematch":{"it":"Rivincita","pt":"Desforra"},"Sign in":{"it":"Accedi","pt":"Iniciar sessão","th":"เข้าสู่ระบบ","nl":"Aanmelden"},"Sign out":{"it":"Esci dall’account","pt":"Terminar sessão","th":"ออกจากระบบ","nl":"Afmelden"},"Create profile":{"it":"Crea profilo","pt":"Criar perfil"},"Create account":{"it":"Crea account","pt":"Criar conta","th":"สร้างบัญชี","nl":"Account maken"},"Username":{"it":"Nome utente","pt":"Nome de utilizador","th":"ชื่อผู้ใช้","nl":"Gebruikersnaam"},"Display name":{"it":"Nome visualizzato","pt":"Nome apresentado"},"Password":{"it":"Password","pt":"Palavra-passe","th":"รหัสผ่าน","nl":"Wachtwoord"},"Forgot password?":{"it":"Password dimenticata?","pt":"Esqueceste-te da palavra-passe?"},"Email":{"it":"E-mail","pt":"E-mail"},"Email address":{"it":"Indirizzo e-mail","pt":"Endereço de e-mail","th":"ที่อยู่อีเมล","nl":"E-mailadres"},"Recovery":{"it":"Recupero","pt":"Recuperação"},"Guest":{"it":"Ospite","pt":"Convidado","th":"ผู้เยี่ยมชม","nl":"Gast"},"Account":{"it":"Account","pt":"Conta"},"Request sent":{"it":"Richiesta inviata","pt":"Pedido enviado"},"Accept":{"it":"Accetta","pt":"Aceitar"},"Decline":{"it":"Rifiuta","pt":"Recusar"},"Block":{"it":"Blocca","pt":"Bloquear"},"Unblock":{"it":"Sblocca","pt":"Desbloquear"},"Remove friend":{"it":"Rimuovi amico","pt":"Remover amigo"},"Friend requests":{"it":"Richieste di amicizia","pt":"Pedidos de amizade"},"Your friends":{"it":"I tuoi amici","pt":"Os teus amigos"},"Online friends":{"it":"Amici online","pt":"Amigos online"},"No friends yet":{"it":"Ancora nessun amico","pt":"Ainda não tens amigos"},"Search players":{"it":"Cerca giocatori","pt":"Pesquisar jogadores"},"Public":{"it":"Pubblico","pt":"Público"},"Private":{"it":"Privato","pt":"Privado"},"Visible":{"it":"Visibile","pt":"Visível"},"Hidden":{"it":"Nascosto","pt":"Oculto"},"Profile publicly visible":{"it":"Profilo visibile pubblicamente","pt":"Perfil visível publicamente"},"Your account data":{"it":"I dati del tuo account","pt":"Os dados da tua conta"},"Download account data":{"it":"Scarica i dati dell’account","pt":"Descarregar dados da conta"},"Copy account data":{"it":"Copia i dati dell’account","pt":"Copiar dados da conta"},"Survival":{"it":"Sopravvivenza","pt":"Sobrevivência","th":"เอาชีวิตรอด","nl":"Overleven"},"Salvage":{"it":"Recupero","pt":"Resgate"},"Endless":{"it":"Infinito","pt":"Infinito"},"Timed mode":{"it":"Modalità a tempo","pt":"Modo cronometrado"},"Speed":{"it":"Velocità","pt":"Velocidade"},"Shield":{"it":"Scudo","pt":"Escudo"},"Nova":{"it":"Nova","pt":"Nova"},"Laser":{"it":"Laser","pt":"Laser"},"Power-ups":{"it":"Potenziamenti","pt":"Melhorias"},"Power-up":{"it":"Potenziamento","pt":"Melhoria"},"Spread shot":{"it":"Tiro multiplo","pt":"Disparo múltiplo"},"Railgun":{"it":"Cannone a rotaia","pt":"Canhão elétrico"},"Reflector shield":{"it":"Scudo riflettente","pt":"Escudo refletor"},"Controls:":{"it":"Comandi:","pt":"Controlos:"},"Move":{"it":"Muovi","pt":"Mover"},"Shoot":{"it":"Spara","pt":"Disparar"},"Jump":{"it":"Salta","pt":"Saltar"},"Aim":{"it":"Mira","pt":"Apontar"},"Charge":{"it":"Carica","pt":"Carregar"},"Release":{"it":"Rilascia","pt":"Soltar"},"Launch":{"it":"Lancia","pt":"Lançar"},"Build":{"it":"Costruisci","pt":"Construir"},"Upgrade":{"it":"Potenzia","pt":"Melhorar"},"Sell":{"it":"Vendi","pt":"Vender"},"Choose a tower or building pad.":{"it":"Scegli una torre o una piazzola.","pt":"Escolhe uma torre ou plataforma."},"Choose a building pad":{"it":"Scegli una piazzola","pt":"Escolher uma plataforma"},"Holes":{"it":"Buche","pt":"Buracos"},"Hole":{"it":"Buca","pt":"Buraco"},"Par":{"it":"Par","pt":"Par"},"Course":{"it":"Percorso","pt":"Percurso"},"Restart":{"it":"Ricomincia","pt":"Recomeçar"},"Eight card games":{"it":"Otto giochi di carte","pt":"Oito jogos de cartas","th":"เกมไพ่แปดเกม","nl":"Acht kaartspellen"},"Card games":{"it":"Giochi di carte","pt":"Jogos de cartas","th":"เกมไพ่","nl":"Kaartspellen"},"Your card collection":{"it":"La tua raccolta di carte","pt":"A tua coleção de cartas"},"Eight games. One table.":{"it":"Otto giochi. Un tavolo.","pt":"Oito jogos. Uma mesa."},"Your next move.":{"it":"La tua prossima mossa.","pt":"A tua próxima jogada."},"Choose a card game":{"it":"Scegli un gioco di carte","pt":"Escolher um jogo de cartas"},"Rules":{"it":"Regole","pt":"Regras"},"Options":{"it":"Opzioni","pt":"Opções"},"Animations":{"it":"Animazioni","pt":"Animações"},"At the card table":{"it":"Al tavolo da gioco","pt":"À mesa de cartas"},"Good hand":{"it":"Buona mano","pt":"Boa mão"},"Pair memory":{"it":"Memoria delle coppie","pt":"Memória de pares"},"Complete a Royal Cards round.":{"it":"Completa una partita di Royal Cards.","pt":"Conclui uma partida de Royal Cards."},"Win a Royal Cards round.":{"it":"Vinci una partita di Royal Cards.","pt":"Ganha uma partida de Royal Cards."},"Find all eight Memory pairs.":{"it":"Trova tutte le otto coppie di Memory.","pt":"Encontra os oito pares do Memory."},"Score: {n}":{"it":"Punteggio: {n}","pt":"Pontuação: {n}"},"Player {n}":{"it":"Giocatore {n}","pt":"Jogador {n}","th":"ผู้เล่น {n}","nl":"Speler {n}"},"Round {n}":{"it":"Partita {n}","pt":"Partida {n}"},"Level {n}":{"it":"Livello {n}","pt":"Nível {n}"},"Wave {n}":{"it":"Ondata {n}","pt":"Vaga {n}"},"You are in place {n}.":{"it":"Sei in posizione {n}.","pt":"Estás na posição {n}."},"{n} of {m} games":{"it":"{n} di {m} giochi","pt":"{n} de {m} jogos","th":"{n} จาก {m} เกม","nl":"{n} van {m} spellen"},"Open game: {name}":{"it":"Apri gioco: {name}","pt":"Abrir jogo: {name}","th":"เปิดเกม: {name}","nl":"Spel openen: {name}"},"Add favorite: {name}":{"it":"Aggiungi preferito: {name}","pt":"Adicionar favorito: {name}"},"Remove favorite: {name}":{"it":"Rimuovi preferito: {name}","pt":"Remover favorito: {name}"},"Previously opened: {name}":{"it":"Aperto di recente: {name}","pt":"Aberto recentemente: {name}"},"Open game":{"it":"Apri gioco","pt":"Abrir jogo"},"Action":{"it":"Azione","pt":"Ação"},"Skill":{"it":"Abilità","pt":"Habilidade"},"Space":{"it":"Spazio","pt":"Espaço"},"Space action":{"it":"Azione spaziale","pt":"Ação espacial"},"Number puzzle":{"it":"Puzzle numerico","pt":"Puzzle de números"},"Platformer":{"it":"Piattaforme","pt":"Plataformas"},"Paddle duel":{"it":"Duello di racchette","pt":"Duelo de raquetes"},"One device · 2":{"it":"Un dispositivo · 2","pt":"Um dispositivo · 2"},"One device · 2–4":{"it":"Un dispositivo · 2–4","pt":"Um dispositivo · 2–4"},"Online · 2 co-op":{"it":"Online · 2 in cooperativa","pt":"Online · 2 cooperativo"},"For you":{"it":"Per te","pt":"Para ti"},"Catch your opponent, survive waves or defeat the boss – choose your mode.":{"it":"Cattura l’avversario, sopravvivi alle ondate o sconfiggi il boss: scegli la modalità.","pt":"Apanha o adversário, sobrevive às vagas ou derrota o chefe: escolhe o teu modo."},"Collect apples, grow longer and avoid your own body.":{"it":"Raccogli mele, allungati ed evita il tuo corpo.","pt":"Recolhe maçãs, cresce e evita o teu próprio corpo."},"Keep the ball in play and clear the bricks across five levels.":{"it":"Mantieni la palla in gioco e distruggi i mattoni in cinque livelli.","pt":"Mantém a bola em jogo e destrói os blocos em cinco níveis."},"Send the ball past the other paddle. First to seven points wins.":{"it":"Fai passare la palla oltre la racchetta avversaria. Vince chi arriva a sette punti.","pt":"Faz a bola passar pela raquete adversária. Ganha quem chegar a sete pontos."},"Collect stars, dodge meteors and use your brief shield.":{"it":"Raccogli stelle, evita le meteore e usa il tuo scudo temporaneo.","pt":"Recolhe estrelas, evita meteoros e usa o teu escudo temporário."},"Survive asteroids and UFOs – solo or in a local duo. Power-ups, Nova and cleared waves save your team.":{"it":"Sopravvivi ad asteroidi e UFO, da solo o in duo locale. Potenziamenti, Nova e ondate superate salvano la squadra.","pt":"Sobrevive a asteroides e OVNIs, a solo ou em duo local. Melhorias, Nova e vagas concluídas salvam a tua equipa."},"Slide tiles and merge equal numbers up to 2048.":{"it":"Sposta le tessere e unisci numeri uguali fino a 2048.","pt":"Desliza as peças e junta números iguais até 2048."},"Guide the jumping fox onto platforms and collect stars on the way up.":{"it":"Guida la volpe sulle piattaforme e raccogli stelle durante la salita.","pt":"Guia a raposa pelas plataformas e recolhe estrelas na subida."},"Build and upgrade towers to stop monsters reaching your castle.":{"it":"Costruisci e potenzia le torri per fermare i mostri prima del castello.","pt":"Constrói e melhora torres para impedir os monstros de chegar ao castelo."},"Dodge rocks and thorns, collect crystals and unlock new skins.":{"it":"Evita rocce e spine, raccogli cristalli e sblocca nuovi aspetti.","pt":"Evita rochas e espinhos, recolhe cristais e desbloqueia novos visuais."},"Dodge obstacles, jump or slide and choose your route through New York.":{"it":"Evita ostacoli, salta o scivola e scegli il percorso per New York.","pt":"Evita obstáculos, salta ou desliza e escolhe o teu caminho por Nova Iorque."},"Aim, charge your shot and sink the ball in as few strokes as possible.":{"it":"Mira, dosa il colpo e manda la palla in buca con meno colpi possibile.","pt":"Aponta, regula a força e mete a bola no buraco com o mínimo de tacadas."},"Eight card games at your own table: Blackjack, Crazy Eights, Memory and five solitaire variants.":{"it":"Otto giochi al tuo tavolo: Blackjack, Mau-Mau, Memory e cinque solitari.","pt":"Oito jogos à tua mesa: Blackjack, Mau-Mau, Memory e cinco variantes de paciência."},"Your game library":{"it":"La tua raccolta di giochi","pt":"A tua coleção de jogos","th":"คลังเกมของคุณ","nl":"Je spelbibliotheek"},"Same device · 2":{"it":"Stesso dispositivo · 2","pt":"Mesmo dispositivo · 2","th":"อุปกรณ์เดียวกัน · 2 คน","nl":"Hetzelfde apparaat · 2"},"Same device · 2–4":{"it":"Stesso dispositivo · 2–4","pt":"Mesmo dispositivo · 2–4","th":"อุปกรณ์เดียวกัน · 2–4 คน","nl":"Hetzelfde apparaat · 2–4"},"Picked for you":{"it":"Scelto per te","pt":"Escolhido para ti"},"Add to favorites: {name}":{"it":"Aggiungi ai preferiti: {name}","pt":"Adicionar aos favoritos: {name}","th":"เพิ่มในรายการโปรด: {name}","nl":"Toevoegen aan favorieten: {name}"},"Remove from favorites: {name}":{"it":"Rimuovi dai preferiti: {name}","pt":"Remover dos favoritos: {name}"},"Tag your opponent, survive waves or defeat the boss – choose your mode.":{"it":"Cattura l’avversario, sopravvivi alle ondate o sconfiggi il boss: scegli la modalità.","pt":"Apanha o adversário, sobrevive às vagas ou derrota o chefe: escolhe o teu modo."},"Survive asteroids and UFOs, solo or in local duo. Power-ups, Nova and cleared waves keep your team alive.":{"it":"Sopravvivi ad asteroidi e UFO, da solo o in duo locale. Potenziamenti, Nova e ondate superate tengono in vita la squadra.","pt":"Sobrevive a asteroides e OVNIs, a solo ou em duo local. Melhorias, Nova e vagas concluídas mantêm a tua equipa viva."},"Slide the tiles and merge matching numbers to reach 2048.":{"it":"Sposta le tessere e unisci numeri uguali fino a 2048.","pt":"Desliza as peças e junta números iguais até 2048."},"Steer the jumping fox onto platforms and collect stars on your way up.":{"it":"Guida la volpe sulle piattaforme e raccogli stelle durante la salita.","pt":"Guia a raposa pelas plataformas e recolhe estrelas na subida."},"Build and upgrade towers to keep monsters from reaching your castle.":{"it":"Costruisci e potenzia le torri per fermare i mostri prima del castello.","pt":"Constrói e melhora torres para impedir os monstros de chegar ao castelo."},"Dodge rocks and spikes, collect crystals and unlock new skins.":{"it":"Evita rocce e spine, raccogli cristalli e sblocca nuovi aspetti.","pt":"Evita rochas e espinhos, recolhe cristais e desbloqueia novos visuais."},"Aim, set your shot power and sink the ball in as few strokes as possible.":{"it":"Mira, dosa il colpo e manda la palla in buca con meno colpi possibile.","pt":"Aponta, regula a força e mete a bola no buraco com o mínimo de tacadas."},"Eight card games at your own table: Blackjack, Mau-Mau, Memory and five solitaire variants.":{"it":"Otto giochi al tuo tavolo: Blackjack, Mau-Mau, Memory e cinque solitari.","pt":"Oito jogos à tua mesa: Blackjack, Mau-Mau, Memory e cinco variantes de paciência."},"Arcade-Pass":{"it":"Pass arcade","pt":"Passe arcade","th":"อาร์เคดพาส","nl":"Arcadepas"},"Solo & together · Touch, keyboard and controllers":{"it":"Solo e insieme · Touch, tastiera e controller","pt":"A solo e juntos · Toque, teclado e comandos"},"Menus: arrows to navigate · Enter to open · Escape / controller B clears search":{"it":"Menu: frecce per navigare · Invio per aprire · Esc / B del controller cancella la ricerca","pt":"Menus: setas para navegar · Enter para abrir · Escape / B do comando limpa a pesquisa"},"FPS Display":{"it":"Mostra FPS","pt":"Mostrar FPS"},"Touch Controls":{"it":"Comandi touch","pt":"Controlos táteis"},"P1 Mouse Control":{"it":"Controllo mouse G1","pt":"Controlo do rato J1"},"Computer Difficulty":{"it":"Difficoltà del computer","pt":"Dificuldade do computador"},"Dynamic":{"it":"Vivace","pt":"Animado"},"Next tune":{"it":"Melodia successiva","pt":"Melodia seguinte"},"Direct links are on by default: each game and online mode gets its own shareable address. Switching games never reloads the hub. Off: the hub address stays the same. This follows your saving preference.":{"it":"I link diretti sono attivi: ogni gioco e modalità online ha un indirizzo condivisibile. Cambiare gioco non ricarica l’hub. Se disattivati, l’indirizzo dell’hub resta invariato. La scelta segue le preferenze di salvataggio.","pt":"As ligações diretas estão ativas: cada jogo e modo online tem um endereço para partilhar. Mudar de jogo não recarrega o hub. Se desativadas, o endereço do hub não muda. A escolha segue a preferência de gravação."},"Arena only; other games have their own touch controls.":{"it":"Solo Arena; gli altri giochi hanno comandi touch propri.","pt":"Apenas Arena; os outros jogos têm os seus próprios controlos táteis."},"Snake also supports WASD, ESDF or IJKL; arrow keys remain available in solo play.":{"it":"Snake supporta anche WASD, ESDF o IJKL; in solitaria puoi sempre usare le frecce.","pt":"Snake também aceita WASD, ESDF ou IJKL; as setas continuam disponíveis no modo individual."},"Supported controllers respond briefly to game events.":{"it":"I controller compatibili vibrano brevemente durante alcuni eventi di gioco.","pt":"Os comandos compatíveis vibram brevemente durante alguns eventos do jogo."},"Save games, achievements and settings on this device.":{"it":"Salva partite, traguardi e impostazioni su questo dispositivo.","pt":"Guarda jogos, conquistas e definições neste dispositivo."},"Old saves are retained. Deletion is a separate action.":{"it":"I salvataggi precedenti restano disponibili. L’eliminazione è separata.","pt":"As gravações anteriores são mantidas. A eliminação é uma ação separada."},"Close guide":{"it":"Chiudi guida","pt":"Fechar guia","th":"ปิดคู่มือ","nl":"Uitleg sluiten"},"Watch again":{"it":"Guarda di nuovo","pt":"Ver novamente"},"Replay":{"it":"Ripeti","pt":"Repetir"},"Pause animation":{"it":"Metti in pausa l’animazione","pt":"Pausar animação"},"Resume animation":{"it":"Riprendi l’animazione","pt":"Continuar animação"},"Step {n} of {m}":{"it":"Passaggio {n} di {m}","pt":"Passo {n} de {m}"},"Start solo":{"it":"Gioca da solo","pt":"Jogar a solo"},"Start duo":{"it":"Gioca in duo","pt":"Jogar em duo"},"Local duo":{"it":"Duo locale","pt":"Duo local"},"Arcade mode":{"it":"Modalità arcade","pt":"Modo arcade"},"Expeditions":{"it":"Spedizioni","pt":"Expedições"},"Expedition":{"it":"Spedizione","pt":"Expedição"},"Weapon":{"it":"Arma","pt":"Arma"},"Weapons":{"it":"Armi","pt":"Armas"},"Double shot":{"it":"Doppio colpo","pt":"Disparo duplo"},"Rapid fire":{"it":"Fuoco rapido","pt":"Disparo rápido"},"Mines":{"it":"Mine","pt":"Minas"},"Enemies":{"it":"Nemici","pt":"Inimigos"},"Asteroids":{"it":"Asteroidi","pt":"Asteroides"},"Enemies destroyed":{"it":"Nemici distrutti","pt":"Inimigos destruídos"},"Power-up collected":{"it":"Potenziamento raccolto","pt":"Melhoria recolhida"},"Ready to play":{"it":"Pronto a giocare","pt":"Pronto para jogar"},"Start expedition":{"it":"Inizia la spedizione","pt":"Iniciar expedição","th":"เริ่มภารกิจ","nl":"Expeditie starten"},"Select challenge":{"it":"Scegli una sfida","pt":"Escolher desafio"},"No results yet":{"it":"Ancora nessun risultato","pt":"Ainda não há resultados"},"No public rooms right now.":{"it":"Nessuna stanza pubblica al momento.","pt":"Não há salas públicas de momento."},"Add to favorites":{"it":"Aggiungi ai preferiti","pt":"Adicionar aos favoritos","th":"เพิ่มในรายการโปรด","nl":"Toevoegen aan favorieten"},"Remove from favorites":{"it":"Rimuovi dai preferiti","pt":"Remover dos favoritos","th":"นำออกจากรายการโปรด","nl":"Verwijderen uit favorieten"},"Game mode":{"it":"Modalità di gioco","pt":"Modo de jogo"},"Pilots":{"it":"Piloti","pt":"Pilotos"},"Online duo":{"it":"Duo online","pt":"Duo online","th":"เล่นออนไลน์สองคน","nl":"Online duo"},"Duo · local":{"it":"Duo locale","pt":"Duo local"},"Salvage · 90 s":{"it":"Recupero · 90 s","pt":"Resgate · 90 s"},"No time limit":{"it":"Nessun limite di tempo","pt":"Sem limite de tempo","th":"ไม่จำกัดเวลา","nl":"Geen tijdslimiet"},"1 hit":{"it":"1 colpo","pt":"1 impacto","th":"โดนหนึ่งครั้ง","nl":"1 treffer"},"7 power-ups":{"it":"7 potenziamenti","pt":"7 melhorias"},"How long can you last?\nOne hit. A new best.":{"it":"Quanto riesci a resistere?\nUn colpo. Un nuovo record.","pt":"Quanto tempo aguentas?\nUm impacto. Um novo recorde."},"A SMALL SHIP. A BIG FIND.":{"it":"UNA PICCOLA NAVE. UNA GRANDE SCOPERTA.","pt":"UMA NAVE PEQUENA. UMA GRANDE DESCOBERTA."},"Survival best":{"it":"Record di sopravvivenza","pt":"Recorde de sobrevivência"},"No run yet":{"it":"Ancora nessuna partita","pt":"Ainda sem partidas","th":"ยังไม่ได้เล่น","nl":"Nog geen ronde"},"Play another game":{"it":"Gioca a un altro gioco","pt":"Jogar outro jogo"},"Challenge friends":{"it":"Sfida gli amici","pt":"Desafiar amigos"},"SECTOR · SURVIVAL":{"it":"SETTORE · SOPRAVVIVENZA","pt":"SETOR · SOBREVIVÊNCIA"},"turn":{"it":"ruota","pt":"rodar"},"Thrust":{"it":"Spinta","pt":"Impulso"},"brake":{"it":"frena","pt":"travar"},"Fire":{"it":"Fuoco","pt":"Disparar"},"Three quick steps. At your own pace.":{"it":"Tre brevi passaggi. Al tuo ritmo.","pt":"Três passos rápidos. Ao teu ritmo."},"Step {n}":{"it":"Passaggio {n}","pt":"Passo {n}"},"Step {n} / {m}":{"it":"Passaggio {n} / {m}","pt":"Passo {n} / {m}"},"Fly and fire":{"it":"Vola e spara","pt":"Voa e dispara"},"Survival has no time limit. One unprotected hit ends your run. Giant asteroids split into medium and tiny rocks.":{"it":"La sopravvivenza non ha limiti di tempo. Un colpo senza protezione conclude la partita. Gli asteroidi giganti si dividono in rocce medie e piccole.","pt":"A sobrevivência não tem limite de tempo. Um impacto sem proteção termina a partida. Os asteroides gigantes dividem-se em rochas médias e pequenas."},"A / D or ← / →: turn · W / ↑: thrust · J / X: fire":{"it":"A / D o ← / →: ruota · W / ↑: spinta · J / X: fuoco","pt":"A / D ou ← / →: rodar · W / ↑: impulso · J / X: disparar"},"Skip guide":{"it":"Salta la guida","pt":"Saltar guia","th":"ข้ามคู่มือ","nl":"Uitleg overslaan"},"Neon Salvage start menu":{"it":"Menu iniziale di Neon Salvage","pt":"Menu inicial de Neon Salvage"},"Neon Salvage. Survive without a time limit. Turn and thrust your ship, shoot with J or X, and trigger Nova with Q or Shift. One unprotected hit ends the round.":{"it":"Neon Salvage. Sopravvivi senza limiti di tempo. Ruota e accelera la nave, spara con J o X e attiva la Nova con Q o Maiusc. Un colpo senza protezione conclude la partita.","pt":"Neon Salvage. Sobrevive sem limite de tempo. Roda e acelera a nave, dispara com J ou X e ativa a Nova com Q ou Shift. Um impacto sem proteção termina a partida."},"Collect and upgrade":{"it":"Raccogli e potenzia","pt":"Recolhe e melhora"},"Dodge and survive":{"it":"Schiva e sopravvivi","pt":"Desvia-te e sobrevive"},"Play solo":{"it":"Gioca da solo","pt":"Jogar a solo"},"Two players":{"it":"Due giocatori","pt":"Dois jogadores"},"Local multiplayer":{"it":"Multigiocatore locale","pt":"Multijogador local"},"Start match":{"it":"Inizia la partita","pt":"Começar partida"},"First to 7 wins":{"it":"Vince chi arriva a 7","pt":"Ganha quem chegar a 7"},"Your paddle":{"it":"La tua racchetta","pt":"A tua raquete"},"Opponent":{"it":"Avversario","pt":"Adversário"},"Battle":{"it":"Battaglia","pt":"Batalha"},"Tag":{"it":"Acchiapparella","pt":"Apanhada"},"Zombie survival":{"it":"Sopravvivenza zombie","pt":"Sobrevivência zumbi"},"Boss battle":{"it":"Battaglia con il boss","pt":"Batalha contra chefe"},"Match":{"it":"Partita","pt":"Partida"},"Move left":{"it":"Muovi a sinistra","pt":"Mover para a esquerda"},"Move right":{"it":"Muovi a destra","pt":"Mover para a direita"},"Jump!":{"it":"Salta!","pt":"Salta!"},"Shield ready":{"it":"Scudo pronto","pt":"Escudo pronto"},"Nova ready":{"it":"Nova pronta","pt":"Nova pronta"},"Goal reached":{"it":"Obiettivo raggiunto","pt":"Objetivo alcançado"},"Attempt ended":{"it":"Tentativo terminato","pt":"Tentativa terminada"},"Best time":{"it":"Tempo migliore","pt":"Melhor tempo"},"Remaining":{"it":"Tempo rimasto","pt":"Tempo restante"},"Time left":{"it":"Tempo rimasto","pt":"Tempo restante"},"Lives":{"it":"Vite","pt":"Vidas"},"Coins":{"it":"Monete","pt":"Moedas"},"Collected":{"it":"Raccolti","pt":"Recolhidos"},"Continue playing":{"it":"Continua a giocare","pt":"Continuar a jogar"},"Statistics":{"it":"Statistiche","pt":"Estatísticas"},"Personal records":{"it":"Record personali","pt":"Recordes pessoais"},"New best":{"it":"Nuovo record","pt":"Novo recorde"},"Not completed":{"it":"Da completare","pt":"Por concluir"},"Progress saved":{"it":"Progressi salvati","pt":"Progresso guardado"},"Retry":{"it":"Riprova","pt":"Tentar novamente"},"Next mission":{"it":"Prossima missione","pt":"Missão seguinte"},"Mission complete":{"it":"Missione completata","pt":"Missão concluída"},"Mission failed":{"it":"Missione fallita","pt":"Missão falhada"},"Return to menu":{"it":"Torna al menu","pt":"Voltar ao menu"},"Restart round":{"it":"Ricomincia la partita","pt":"Recomeçar partida"},"Choose difficulty":{"it":"Scegli la difficoltà","pt":"Escolher dificuldade"},"Name, genre or player count …":{"it":"Nome, genere o numero di giocatori…","pt":"Nome, género ou número de jogadores…","th":"ชื่อเกม ประเภท หรือจำนวนผู้เล่น…","nl":"Naam, genre of aantal spelers…"},"Step":{"it":"Passaggio","pt":"Passo"},"Search card games":{"it":"Cerca giochi di carte","pt":"Pesquisar jogos de cartas"},"TIME FOR A GOOD HAND":{"it":"È IL MOMENTO DI UNA BUONA MANO","pt":"É HORA DE UMA BOA MÃO"},"One table. Many possibilities.":{"it":"Un tavolo. Tante possibilità.","pt":"Uma mesa. Muitas possibilidades."},"One table.":{"it":"Un tavolo.","pt":"Uma mesa."},"Many possibilities.":{"it":"Tante possibilità.","pt":"Muitas possibilidades."},"Eight card games for your table. Classics against the computer, relaxed solo rounds and thoughtful card puzzles.":{"it":"Otto giochi di carte al tuo tavolo. Classici contro il computer, partite rilassate e rompicapi di carte.","pt":"Oito jogos de cartas à tua mesa. Clássicos contra o computador, partidas relaxadas e puzzles de cartas."},"08 GAMES · PLAYABLE OFFLINE":{"it":"08 GIOCHI · ANCHE OFFLINE","pt":"08 JOGOS · TAMBÉM OFFLINE"},"AGAINST THE DEALER":{"it":"CONTRO IL BANCO","pt":"CONTRA A BANCA"},"TACTICS & LUCK":{"it":"TATTICA E FORTUNA","pt":"TÁTICA E SORTE"},"Beat the dealer with 21. Hit, stand, double or split.":{"it":"Batti il banco con 21. Chiedi carta, stai, raddoppia o dividi.","pt":"Vence a banca com 21. Pede carta, mantém, dobra ou divide."},"AGAINST COMPUTER":{"it":"CONTRO IL COMPUTER","pt":"CONTRA O COMPUTADOR"},"PLAY & COUNTER":{"it":"GIOCA E CONTRATTACCA","pt":"JOGA E CONTRA-ATACA"},"Be the first to play every card. Sevens, eights and jacks change the round.":{"it":"Sii il primo a finire le carte. Sette, otto e fanti cambiano la partita.","pt":"Sê o primeiro a jogar todas as cartas. Setes, oitos e valetes mudam a partida."},"SOLO · KLONDIKE":{"it":"SOLITARIO · KLONDIKE","pt":"INDIVIDUAL · KLONDIKE"},"THE CLASSIC":{"it":"IL CLASSICO","pt":"O CLÁSSICO"},"Build each suit from ace to king. With stock, hints and undo.":{"it":"Ordina i semi dall’asso al re. Con mazzo, suggerimenti e annullamento.","pt":"Ordena os naipes do ás ao rei. Com baralho, dicas e opção de anular."},"SOLO · STRATEGY":{"it":"SOLITARIO · STRATEGIA","pt":"INDIVIDUAL · ESTRATÉGIA"},"ALL CARDS FACE UP":{"it":"TUTTE LE CARTE SCOPERTE","pt":"TODAS AS CARTAS VISÍVEIS"},"Use four free cells to make space and build all four suits.":{"it":"Usa quattro celle libere per creare spazio e ordinare tutti i semi.","pt":"Usa quatro células livres para criar espaço e ordenar os quatro naipes."},"SOLO · ONE SUIT":{"it":"SOLITARIO · UN SEME","pt":"INDIVIDUAL · UM NAIPE"},"LONG SEQUENCES":{"it":"SEQUENZE LUNGHE","pt":"SEQUÊNCIAS LONGAS"},"Build eight complete king-to-ace sequences. A relaxed start with one suit.":{"it":"Crea otto sequenze complete dal re all’asso. Inizia con calma usando un solo seme.","pt":"Cria oito sequências completas do rei ao ás. Começa tranquilamente com um só naipe."},"SOLO · SHORT ROUNDS":{"it":"SOLITARIO · PARTITE BREVI","pt":"INDIVIDUAL · PARTIDAS CURTAS"},"ONE RANK AT A TIME":{"it":"UN VALORE ALLA VOLTA","pt":"UM VALOR DE CADA VEZ"},"One higher or lower: clear the columns before the stock runs out.":{"it":"Una carta più alta o più bassa: svuota le colonne prima che il mazzo finisca.","pt":"Um valor acima ou abaixo: limpa as colunas antes de o baralho acabar."},"SOLO · CARD PUZZLE":{"it":"SOLITARIO · ROMPICAPO","pt":"INDIVIDUAL · PUZZLE DE CARTAS"},"THIRTEEN TOGETHER":{"it":"INSIEME FINO A TREDICI","pt":"TREZE EM CONJUNTO"},"Play {name}":{"it":"Gioca a {name}","pt":"Jogar {name}"}};
    const extraLocales = new Set(['it', 'pt', 'th', 'nl']);
    const foldedPhrases = new Map(Object.entries(extraPhrases).map(([key, values]) => [key.trim().toLowerCase(), values]));
    const phrasePatterns = Object.entries(extraPhrases).filter(([key]) => /\{\w+\}/.test(key)).map(([key, values]) => {
        const names = [...key.matchAll(/\{(\w+)\}/g)].map(m => m[1]);
        const parts = key.split(/\{\w+\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        return {pattern: new RegExp('^' + parts.join('(.+?)') + '$'), names, values};
    });
    function localizeExtra(value, locale) {
        if (typeof value !== 'string' || !extraLocales.has(locale)) return value;
        if (extraPhrases[value]?.[locale] != null) return extraPhrases[value][locale];
        const folded = foldedPhrases.get(value.trim().toLowerCase());
        if (folded?.[locale] != null) {
            const translated = value === value.toUpperCase() && /[A-Z]/.test(value) ? (folded[locale] ?? value).toLocaleUpperCase(locale) : (folded[locale] ?? value);
            return value.replace(value.trim(), translated);
        }
        for (const {pattern, names, values} of phrasePatterns) {
            const match = value.match(pattern);
            if (match) return (values[locale] ?? value).replace(/\{(\w+)\}/g, (_, name) => match[names.indexOf(name) + 1]);
        }
        return value;
    }
    // Existing per-game copy stays authoritative. Read the English shape lazily,
    // so later Object.assign additions and dynamic values stay in sync.
    const localizedCopies = Object.fromEntries([...extraLocales].map(locale => [locale, new WeakMap()]));
    function extendCopies(copy) {
        const wrap = (value, locale) => {
            if (typeof value === 'string') return localizeExtra(value, locale);
            if (typeof value === 'function') return function(...args) { return wrap(value.apply(this, args), locale); };
            if (!value || typeof value !== 'object') return value;
            if (localizedCopies[locale].has(value)) return localizedCopies[locale].get(value);
            const localized = Array.isArray(value) ? value.map(item => wrap(item, locale)) :
                new Proxy(value, {get(target, key, receiver) { return wrap(Reflect.get(target, key, receiver), locale); }});
            localizedCopies[locale].set(value, localized);
            return localized;
        };
        for (const locale of extraLocales) if (!Object.hasOwn(copy, locale)) {
            Object.defineProperty(copy, locale, {configurable: true, get() { return wrap(copy.en, locale); }});
        }
        return copy;
    }
    const dictionaries = Object.create(null);
    for (let i = 1; i < 4; i++) {
        dictionaries[languages[i][0]] = new Map(rows.map(row => [row[0], row[i]]));
    }
    function detectLanguage() {
        const preferences = typeof navigator === 'undefined' ? [] :
            [...(Array.isArray(navigator.languages) ? navigator.languages : []), navigator.language];
        for (const preference of preferences) {
            const code = String(preference || '').toLowerCase().split(/[-_]/)[0];
            if (languages.some(item => item[0] === code)) return code;
        }
        return 'en';
    }
    let automatic = true;
    let language = detectLanguage();
    const cache = new Map();
    const choose = (en, fr, es) => ({en, fr, es})[language] || en;
    const rules = [
        [/^Skin: (.+)$/, (m, t) => choose(`Shape: ${t(m[1])}`, `Forme : ${t(m[1])}`, `Forma: ${t(m[1])}`)],
        [/^Farbe: (.+)$/, (m, t) => choose(`Color: ${t(m[1])}`, `Couleur : ${t(m[1])}`, `Color: ${t(m[1])}`)],
        [/^Sprache: (.+)$/, m => choose(`Language: ${m[1]}`, `Langue : ${m[1]}`, `Idioma: ${m[1]}`)],
        [/^Computer-Stärke: (.+)$/, (m, t) => choose(`Computer Difficulty: ${t(m[1])}`, `Difficulté ordinateur : ${t(m[1])}`, `Dificultad del ordenador: ${t(m[1])}`)],
        [/^Spieler 2: COMPUTER \((.+)\)$/, (m, t) => choose(`Player 2: COMPUTER (${t(m[1])})`, `Joueur 2 : ORDINATEUR (${t(m[1])})`, `Jugador 2: ORDENADOR (${t(m[1])})`)],
        [/^Boss im Zombie-Modus: (AN|AUS)  \(Taste B\)$/, m => choose(`Zombie Mode Boss: ${m[1] === 'AN' ? 'ON' : 'OFF'} (B)`, `Boss en mode zombies : ${m[1] === 'AN' ? 'OUI' : 'NON'} (B)`, `Jefe en modo zombi: ${m[1] === 'AN' ? 'SÍ' : 'NO'} (B)`)],
        [/^(FPS-Anzeige|Touch-Steuerung|Maussteuerung P1): (AN|AUS)$/, m => {
            const labels = {
                'FPS-Anzeige': choose('FPS Display', 'Afficher les FPS', 'Mostrar FPS'),
                'Touch-Steuerung': choose('Touch Controls', 'Commandes tactiles', 'Controles táctiles'),
                'Maussteuerung P1': choose('P1 Mouse Control', 'Souris joueur 1', 'Ratón del jugador 1')
            };
            return `${labels[m[1]]}: ${m[2] === 'AN' ? choose('ON', 'OUI', 'SÍ') : choose('OFF', 'NON', 'NO')}`;
        }],
        [/^Versuche: (\d+)$/, m => choose(`Attempts: ${m[1]}`, `Parties : ${m[1]}`, `Intentos: ${m[1]}`)],
        [/^Bester Versuch: (.+)$/, (m, t) => choose(`Best: ${t(m[1])}`, `Record : ${t(m[1])}`, `Mejor: ${t(m[1])}`)],
        [/^Boss besiegt nach ([\d.]+)s$/, m => choose(`Boss defeated in ${m[1]}s`, `Boss vaincu en ${m[1]} s`, `Jefe derrotado en ${m[1]} s`)],
        [/^Punkte-Runde: (\d+) gesammelt$/, m => choose(`Score round: ${m[1]} collected`, `Partie à points : ${m[1]} obtenus`, `Partida de puntos: ${m[1]} recogidos`)],
        [/^Überlebt:? ([\d.]+)s$/, m => choose(`Survived: ${m[1]}s`, `Survie : ${m[1]} s`, `Supervivencia: ${m[1]} s`)],
        [/^Gestorben nach: ([\d.]+)s$/, m => choose(`Survived ${m[1]}s`, `Survie de ${m[1]} s`, `Sobreviviste ${m[1]} s`)],
        [/^(.+) gewinnt!$/, (m, t) => choose(`${t(m[1])} wins!`, `${t(m[1])} gagne !`, `¡Gana ${t(m[1])}!`)],
        [/^(.+) Punkte: (\d+)$/, (m, t) => choose(`${t(m[1])} Score: ${m[2]}`, `${t(m[1])} Points : ${m[2]}`, `${t(m[1])} Puntos: ${m[2]}`)],
        [/^Zeit: (.+)$/, m => choose(`Time: ${m[1]}`, `Temps : ${m[1]}`, `Tiempo: ${m[1]}`)],
        [/^(.+): Lebt$/, (m, t) => choose(`${t(m[1])}: Alive`, `${t(m[1])} : En vie`, `${t(m[1])}: Con vida`)],
        [/^(.+): Wiederbelebung in (\d+)s$/, (m, t) => choose(`${t(m[1])}: Revive in ${m[2]}s`, `${t(m[1])} : Retour dans ${m[2]} s`, `${t(m[1])}: Revive en ${m[2]} s`)],
        [/^DER WÄCHTER: (.+)$/, m => choose(`THE GUARDIAN: ${m[1]}`, `LE GARDIEN : ${m[1]}`, `EL GUARDIÁN: ${m[1]}`)],
        [/^Zeit bis Boss: (\d+)s$/, m => choose(`Boss in: ${m[1]}s`, `Boss dans : ${m[1]} s`, `Jefe en: ${m[1]} s`)],
        [/^Modus: (.+?)\s+\|\s+Zeit: (.+)$/, (m, t) => choose(`Mode: ${t(m[1])} | Time: ${m[2]}`, `Mode : ${t(m[1])} | Temps : ${m[2]}`, `Modo: ${t(m[1])} | Tiempo: ${m[2]}`)],
        [/^(.+) \[ROT\] jagt!\s+(.+) muss Punkte sammeln!$/, (m, t) => choose(`${t(m[1])} [RED] is chasing! ${t(m[2])} collects points!`, `${t(m[1])} [ROUGE] poursuit ! ${t(m[2])} ramasse les points !`, `¡${t(m[1])} [ROJO] persigue! ¡${t(m[2])} recoge puntos!`)],
        [/^Spiele (\d+) Runden insgesamt$/, m => choose(`Play ${m[1]} rounds in total`, `Joue ${m[1]} parties au total`, `Juega ${m[1]} partidas en total`)],
        [/^Spiele (\d+) Runden im Co-op$/, m => choose(`Play ${m[1]} co-op rounds`, `Joue ${m[1]} parties en coop`, `Juega ${m[1]} partidas cooperativas`)],
        [/^Überlebe (\d+) Sekunden$/, m => choose(`Survive for ${m[1]} seconds`, `Survis pendant ${m[1]} secondes`, `Sobrevive ${m[1]} segundos`)],
        [/^Fange (\d+) Mal einen Spieler$/, m => choose(`Tag another player ${m[1]} times`, `Attrape un joueur ${m[1]} fois`, `Atrapa a otro jugador ${m[1]} veces`)],
        [/^Sammle (\d+) (Powerups|Waffen|Speed-Powerups|Schild-Powerups|Geist-Powerups|Freeze-Powerups|Schrumpf-Powerups)$/, m => {
            const items = {
                'Powerups': choose('power-ups', 'bonus', 'poderes'),
                'Waffen': choose('weapons', 'armes', 'armas'),
                'Speed-Powerups': choose('speed power-ups', 'bonus de vitesse', 'poderes de velocidad'),
                'Schild-Powerups': choose('shield power-ups', 'bonus bouclier', 'poderes de escudo'),
                'Geist-Powerups': choose('ghost power-ups', 'bonus fantôme', 'poderes de fantasma'),
                'Freeze-Powerups': choose('freeze power-ups', 'bonus de gel', 'poderes de hielo'),
                'Schrumpf-Powerups': choose('shrink power-ups', 'bonus de réduction', 'poderes de reducción')
            };
            return choose(`Collect ${m[1]} ${items[m[2]]}`, `Ramasse ${m[1]} ${items[m[2]]}`, `Recoge ${m[1]} ${items[m[2]]}`);
        }],
        [/^Besiege den Wächter (\d+) Mal$/, m => choose(`Defeat the Guardian ${m[1]} times`, `Bats le gardien ${m[1]} fois`, `Derrota al guardián ${m[1]} veces`)],
        [/^Werde (\d+) Mal wiederbelebt$/, m => choose(`Be revived ${m[1]} times`, `Reviens à la vie ${m[1]} fois`, `Revive ${m[1]} veces`)],
        [/^Gewinne (\d+) Mal gegen den Computer$/, m => choose(`Beat the computer ${m[1]} ${m[1] === '1' ? 'time' : 'times'}`, `Bats l’ordinateur ${m[1]} fois`, `Gana al ordenador ${m[1]} ${m[1] === '1' ? 'vez' : 'veces'}`)],
        [/^Beende (\d+) Snake-Runden$/, m => choose(`Finish ${m[1]} Snake rounds`, `Termine ${m[1]} parties de Snake`, `Termina ${m[1]} partidas de Snake`)],
        [/^Sammle (\d+) Äpfel in Snake$/, m => choose(`Collect ${m[1]} apples in Snake`, `Ramasse ${m[1]} pommes dans Snake`, `Recoge ${m[1]} manzanas en Snake`)],
        [/^Erreiche (\d+) Punkte in Snake$/, m => choose(`Score ${m[1]} points in Snake`, `Marque ${m[1]} points dans Snake`, `Consigue ${m[1]} puntos en Snake`)],
        [/^Erreiche eine (\d+)er-Kombo in Snake$/, m => choose(`Reach a ${m[1]}x combo in Snake`, `Atteins un combo de ${m[1]} dans Snake`, `Logra un combo de ${m[1]} en Snake`)],
        [/^FPS: (.+) \(Fixed\)$/, m => choose(`FPS: ${m[1]} (Fixed)`, `FPS : ${m[1]} (fixes)`, `FPS: ${m[1]} (fijos)`)]
    ];

    function translate(value) {
        const source = value == null ? '' : String(value);
        if (language === 'de' || !source) return source;
        if (cache.has(source)) return cache.get(source);
        let result = extraLocales.has(language) ? (dictionaries.en.has(source) || extraPhrases[source] || foldedPhrases.has(source.trim().toLowerCase()) ? localizeExtra(dictionaries.en.get(source) || source, language) : undefined) : dictionaries[language].get(source);
        if (result === undefined) {
            result = source;
            for (const [pattern, render] of rules) {
                const match = source.match(pattern);
                if (match) { result = localizeExtra(render(match, translate), language); break; }
            }
        }
        // Dynamic timers and scores cannot cause unbounded growth during long sessions.
        if (cache.size > 1500) cache.clear();
        cache.set(source, result);
        return result;
    }

    function applyLanguage() {
        cache.clear();
        if (document.documentElement) document.documentElement.lang = language;
        window.dispatchEvent?.(new Event('hub-language'));
    }
    function setLanguage(nextLanguage) {
        automatic = nextLanguage === 'auto';
        language = automatic ? detectLanguage() :
            (languages.some(item => item[0] === nextLanguage) ? nextLanguage : 'en');
        try { HubStorage.setItem('ua_language', automatic ? 'auto' : language); } catch (_) { /* Storage may be disabled. */ }
        applyLanguage();
        return language;
    }
    try {
        const saved = HubStorage.getItem('ua_language');
        if (languages.some(item => item[0] === saved)) { language = saved; automatic = false; }
    } catch (_) { /* Continue without persistence. */ }
    window.addEventListener?.('languagechange', () => {
        if (automatic) { language = detectLanguage(); applyLanguage(); }
    });
    if (document.documentElement) document.documentElement.lang = language;
    window.HubI18n = {languages, translate, setLanguage, detectLanguage, extendCopies, localizeExtra,
        get preference() { return automatic ? 'auto' : language; },
        get language() { return language; }};
})();
