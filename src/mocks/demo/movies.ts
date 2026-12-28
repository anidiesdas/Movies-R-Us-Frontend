/**
 * Filme der Vorführdaten, eine Zeile je Film:
 * Status | Titel | Originaltitel | Kinostart | Minuten | Wertung | FSK | Sprache | Genres | Regie | Besetzung | Handlung
 *
 * Status: `W 9.5 tags` gesehen mit Punkten (`-` ohne Bewertung), `L` Watchlist, `D` abgebrochen,
 * `N` jetzt im Kino, `U` demnächst. Ein leerer Originaltitel ist gleich dem Titel. Zahlen, Termine
 * und Texte sind Beispiele, keine Daten von TMDB.
 */
export const DEMO_MOVIE_LINES = `
W 10 imax,lieblingsfilm|Der Herr der Ringe: Die zwei Türme|The Lord of the Rings: The Two Towers|2002-12-18|179|8.4|12|en|Abenteuer,Fantasy,Action|Peter Jackson|Elijah Wood,Viggo Mortensen,Andy Serkis|Die Gefährten sind getrennt, und Rohan rüstet sich in Helms Klamm zur Schlacht.
W 10 lieblingsfilm|Der Herr der Ringe: Die Rückkehr des Königs|The Lord of the Rings: The Return of the King|2003-12-17|201|8.5|12|en|Abenteuer,Fantasy,Action|Peter Jackson|Elijah Wood,Viggo Mortensen,Ian McKellen|Frodo und Sam erreichen Mordor, während Aragorn um Minas Tirith kämpft.
W 9.5 klassiker|Zurück in die Zukunft|Back to the Future|1985-07-03|116|8.3|12|en|Abenteuer,Komödie,Science-Fiction|Robert Zemeckis|Michael J. Fox,Christopher Lloyd,Lea Thompson|Marty landet im Jahr 1955 und muss dafür sorgen, dass sich seine Eltern verlieben.
W 8.5 klassiker|Zurück in die Zukunft II|Back to the Future Part II|1989-11-22|108|7.8|12|en|Abenteuer,Komödie,Science-Fiction|Robert Zemeckis|Michael J. Fox,Christopher Lloyd,Thomas F. Wilson|Eine Reise ins Jahr 2015 bringt die Gegenwart gehörig durcheinander.
W 8 klassiker|Zurück in die Zukunft III|Back to the Future Part III|1990-05-25|118|7.5|12|en|Abenteuer,Komödie,Science-Fiction|Robert Zemeckis|Michael J. Fox,Christopher Lloyd,Mary Steenburgen|Marty sucht Doc im Wilden Westen von 1885.
W 9 mit freunden|Inception||2010-07-16|148|8.4|12|en|Action,Science-Fiction,Abenteuer|Christopher Nolan|Leonardo DiCaprio,Elliot Page,Tom Hardy|Ein Dieb stiehlt Geheimnisse aus Träumen und soll diesmal eine Idee einpflanzen.
W 8.5 kino|The Dark Knight||2008-07-18|152|8.5|16|en|Action,Krimi,Drama,Thriller|Christopher Nolan|Christian Bale,Heath Ledger,Aaron Eckhart|Der Joker stürzt Gotham ins Chaos und treibt Batman an seine Grenzen.
W 8 kino,imax|Oppenheimer||2023-07-21|181|8.1|12|en|Drama,Geschichte|Christopher Nolan|Cillian Murphy,Emily Blunt,Robert Downey Jr.|Der Physiker J. Robert Oppenheimer leitet den Bau der ersten Atombombe.
W 7.5|Dune|Dune: Part One|2021-10-22|155|7.8|12|en|Science-Fiction,Abenteuer|Denis Villeneuve|Timothée Chalamet,Zendaya,Rebecca Ferguson|Paul Atreides zieht mit seiner Familie auf den gefährlichen Wüstenplaneten Arrakis.
W 9 imax|Dune: Part Two||2024-03-01|167|8.2|12|en|Science-Fiction,Abenteuer|Denis Villeneuve|Timothée Chalamet,Zendaya,Austin Butler|Paul schließt sich den Fremen an und sucht Rache für seine Familie.
W 7 date|La La Land||2016-12-09|129|7.9|0|en|Komödie,Drama,Liebesfilm,Musik|Damien Chazelle|Ryan Gosling,Emma Stone,John Legend|Eine Schauspielerin und ein Jazzpianist träumen in Los Angeles vom Durchbruch.
W 9.5|Whiplash||2014-10-10|107|8.4|12|en|Drama,Musik|Damien Chazelle|Miles Teller,J. K. Simmons,Paul Reiser|Ein junger Schlagzeuger gerät an einen Lehrer, der keine Grenzen kennt.
W 6.5 date|Titanic||1997-12-19|194|7.9|12|en|Drama,Liebesfilm|James Cameron|Kate Winslet,Leonardo DiCaprio,Billy Zane|Rose und Jack verlieben sich an Bord eines Schiffs, das nie ankommen wird.
W 8 gruselig|Get Out||2017-02-24|104|7.6|16|en|Horror,Thriller,Mystery|Jordan Peele|Daniel Kaluuya,Allison Williams,Catherine Keener|Ein Wochenende bei den Eltern der Freundin wird immer beunruhigender.
W 5.5 gruselig|Hereditary – Das Vermächtnis|Hereditary|2018-06-08|127|7.3|16|en|Horror,Mystery,Thriller|Ari Aster|Toni Collette,Alex Wolff,Milly Shapiro|Nach dem Tod der Großmutter zerbricht eine Familie an ihrem Erbe.
W 7 gruselig,klassiker|Shining|The Shining|1980-05-23|144|8.2|16|en|Horror,Thriller|Stanley Kubrick|Jack Nicholson,Shelley Duvall,Danny Lloyd|Ein Schriftsteller hütet im Winter ein leeres Hotel und verliert den Verstand.
W 8.5 mit familie|Findet Nemo|Finding Nemo|2003-05-30|100|7.8|0|en|Animation,Familie,Abenteuer|Andrew Stanton|Albert Brooks,Ellen DeGeneres,Alexander Gould|Ein Clownfisch durchquert den Ozean, um seinen Sohn zu finden.
W 9 mit familie|Coco – Lebendiger als das Leben!|Coco|2017-11-22|105|8.2|0|en|Animation,Familie,Musik,Fantasy|Lee Unkrich|Anthony Gonzalez,Gael García Bernal,Benjamin Bratt|Miguel landet im Land der Toten und sucht seinen berühmten Vorfahren.
W 8 mit familie|Drachenzähmen leicht gemacht|How to Train Your Dragon|2010-03-26|98|7.9|6|en|Animation,Familie,Fantasy,Abenteuer|Chris Sanders|Jay Baruchel,Gerard Butler,America Ferrera|Ein Wikingerjunge freundet sich mit dem Drachen an, den er jagen sollte.
W 9.5 animation|Spider-Man: A New Universe|Spider-Man: Into the Spider-Verse|2018-12-14|117|8.4|6|en|Animation,Action,Abenteuer,Science-Fiction|Bob Persichetti|Shameik Moore,Jake Johnson,Hailee Steinfeld|Miles Morales trifft Spider-Helden aus anderen Welten.
W 7.5|Das Boot||1981-09-17|149|8.1|16|de|Drama,Kriegsfilm,Geschichte|Wolfgang Petersen|Jürgen Prochnow,Herbert Grönemeyer,Klaus Wennemann|Die Besatzung eines U-Boots kämpft unter Wasser gegen Enge und Angst.
W 8 deutsch|Good Bye, Lenin!||2003-02-13|121|7.5|6|de|Komödie,Drama|Wolfgang Becker|Daniel Brühl,Katrin Saß,Chulpan Khamatova|Alex lässt für seine kranke Mutter die DDR in der Wohnung weiterleben.
W 7 deutsch|Lola rennt||1998-08-20|81|7.3|12|de|Action,Drama,Thriller|Tom Tykwer|Franka Potente,Moritz Bleibtreu,Herbert Knaup|Lola hat zwanzig Minuten, um 100.000 Mark aufzutreiben.
W 6 stummfilm,klassiker|Metropolis||1927-01-10|153|8.1|6|de|Drama,Science-Fiction|Fritz Lang|Brigitte Helm,Gustav Fröhlich,Alfred Abel|In einer Stadt der Zukunft leben die Reichen oben und die Arbeiter unten.
W 9 klassiker|Die zwölf Geschworenen|12 Angry Men|1957-04-10|97|8.5|12|en|Drama,Krimi|Sidney Lumet|Henry Fonda,Lee J. Cobb,Martin Balsam|Ein einziger Geschworener zweifelt an der Schuld des Angeklagten.
W 7.5 klassiker|Psycho||1960-06-16|109|8.4|16|en|Horror,Thriller,Mystery|Alfred Hitchcock|Anthony Perkins,Janet Leigh,Vera Miles|Eine Frau auf der Flucht hält an einem einsamen Motel.
W 8.5 klassiker|Zwei glorreiche Halunken|Il buono, il brutto, il cattivo|1966-12-23|161|8.5|16|it|Western,Abenteuer|Sergio Leone|Clint Eastwood,Eli Wallach,Lee Van Cleef|Drei Männer jagen im Bürgerkrieg einem vergrabenen Goldschatz nach.
W 10 klassiker|Der Pate|The Godfather|1972-03-24|175|8.7|16|en|Drama,Krimi|Francis Ford Coppola|Marlon Brando,Al Pacino,James Caan|Michael Corleone wollte nie ins Familiengeschäft einsteigen.
W 4|Cats||2019-12-20|110|4.1|0|en|Fantasy,Komödie,Drama,Musik|Tom Hooper|Francesca Hayward,Judi Dench,Idris Elba|Ein Stamm von Katzen wählt in einer Nacht, wer ein neues Leben bekommt.
W 0 nie wieder|The Room||2003-06-27|99|3.7|12|en|Drama,Liebesfilm|Tommy Wiseau|Tommy Wiseau,Greg Sestero,Juliette Danielle|Johnnys Welt zerbricht, als seine Verlobte ihn mit dem besten Freund betrügt.
W 1.5 trash|Sharknado||2013-07-11|86|3.7|16|en|Horror,Science-Fiction,Action|Anthony C. Ferrante|Ian Ziering,Tara Reid,John Heard|Ein Wirbelsturm schleudert Haie durch Los Angeles.
W 3 trash|Batman & Robin||1997-06-20|125|4.3|12|en|Action,Komödie,Fantasy|Joel Schumacher|George Clooney,Arnold Schwarzenegger,Uma Thurman|Mr. Freeze und Poison Ivy wollen Gotham einfrieren.
W 8 mit freunden|Grand Budapest Hotel|The Grand Budapest Hotel|2014-03-06|100|8.0|12|en|Komödie,Drama|Wes Anderson|Ralph Fiennes,Tony Revolori,Saoirse Ronan|Ein Concierge und sein Lehrling geraten in einen Streit um ein Gemälde.
W 6 mit freunden|Hangover|The Hangover|2009-06-05|100|7.3|12|en|Komödie|Todd Phillips|Bradley Cooper,Ed Helms,Zach Galifianakis|Nach einem Junggesellenabschied in Las Vegas fehlt der Bräutigam.
W 9|Alles steht Kopf|Inside Out|2015-06-19|95|7.9|0|en|Animation,Familie,Komödie,Drama|Pete Docter|Amy Poehler,Phyllis Smith,Bill Hader|In Rileys Kopf streiten Freude und Kummer um die Kontrolle.
W - |Fight Club||1999-10-15|139|8.4|18|en|Drama,Thriller|David Fincher|Brad Pitt,Edward Norton,Helena Bonham Carter|Ein schlafloser Angestellter gründet mit Tyler Durden einen geheimen Club.
W 7.5 doku|Free Solo||2018-09-28|100|8.0|6|en|Dokumentarfilm,Abenteuer|Jimmy Chin|Alex Honnold,Tommy Caldwell|Alex Honnold klettert ohne Seil eine 900 Meter hohe Felswand hinauf.
L|Blade Runner 2049||2017-10-06|164|7.6|12|en|Science-Fiction,Drama,Mystery|Denis Villeneuve|Ryan Gosling,Harrison Ford,Ana de Armas|Ein Blade Runner stößt auf ein Geheimnis, das alles verändern könnte.
L|Die fabelhafte Welt der Amélie|Le Fabuleux Destin d'Amélie Poulain|2001-04-25|122|7.9|6|fr|Komödie,Liebesfilm|Jean-Pierre Jeunet|Audrey Tautou,Mathieu Kassovitz|Amélie beschließt, das Leben der Menschen um sie herum schöner zu machen.
L klassiker|2001: Odyssee im Weltraum|2001: A Space Odyssey|1968-04-10|149|8.1|12|en|Science-Fiction,Mystery,Abenteuer|Stanley Kubrick|Keir Dullea,Gary Lockwood|Ein rätselhafter Monolith führt eine Crew und ihren Computer zum Jupiter.
L|Everything Everywhere All at Once||2022-03-25|139|7.8|16|en|Action,Abenteuer,Science-Fiction,Komödie|Daniel Kwan|Michelle Yeoh,Ke Huy Quan,Stephanie Hsu|Eine Waschsalonbesitzerin muss alle Versionen ihres Lebens retten.
L gruselig|Nosferatu – Der Untote|Nosferatu|2024-12-25|133|6.7|16|en|Horror,Fantasy|Robert Eggers|Lily-Rose Depp,Bill Skarsgård,Nicholas Hoult|Ein uralter Vampir ist von einer jungen Frau besessen.
L|Porträt einer jungen Frau in Flammen|Portrait de la jeune fille en feu|2019-09-18|122|8.1|12|fr|Drama,Liebesfilm,Geschichte|Céline Sciamma|Noémie Merlant,Adèle Haenel|Eine Malerin soll eine Frau heimlich porträtieren.
L|Knives Out – Mord ist Familiensache|Knives Out|2019-11-27|131|7.8|12|en|Komödie,Krimi,Mystery|Rian Johnson|Daniel Craig,Ana de Armas,Chris Evans|Ein Detektiv untersucht den Tod eines reichen Krimiautors.
L mit familie|Das wandelnde Schloss|ハウルの動く城|2004-11-20|119|8.4|6|ja|Animation,Fantasy,Abenteuer|Hayao Miyazaki|Chieko Baisho,Takuya Kimura|Eine verfluchte Hutmacherin findet Zuflucht bei einem Zauberer.
L|Mad Max: Fury Road||2015-05-15|121|7.6|16|en|Action,Abenteuer,Science-Fiction|George Miller|Tom Hardy,Charlize Theron,Nicholas Hoult|Furiosa und Max fliehen durch die Wüste vor einem Tyrannen.
L deutsch|Systemsprenger||2019-09-19|118|7.8|12|de|Drama|Nora Fingscheidt|Helena Zengel,Albrecht Schuch|Die neunjährige Benni passt in kein Heim und will nur zu ihrer Mutter.
L klassiker|Casablanca||1942-11-26|102|8.1|6|en|Drama,Liebesfilm|Michael Curtiz|Humphrey Bogart,Ingrid Bergman|Rick trifft in seinem Café die Frau wieder, die er nie vergessen konnte.
D|Transformers: Ära des Untergangs|Transformers: Age of Extinction|2014-06-27|165|5.9|12|en|Science-Fiction,Action,Abenteuer|Michael Bay|Mark Wahlberg,Nicola Peltz|Ein Mechaniker findet einen alten Lastwagen, der keiner ist.
D|Morbius||2022-04-01|104|6.0|12|en|Action,Science-Fiction,Fantasy|Daniel Espinosa|Jared Leto,Matt Smith|Ein Arzt heilt sich selbst und bekommt Durst auf Blut.
D|The Irishman||2019-11-01|209|7.6|16|en|Krimi,Drama,Geschichte|Martin Scorsese|Robert De Niro,Al Pacino,Joe Pesci|Ein alter Mann erinnert sich an seine Zeit bei der Mafia.
D|Fifty Shades of Grey||2015-02-13|125|5.9|16|en|Drama,Liebesfilm,Thriller|Sam Taylor-Johnson|Dakota Johnson,Jamie Dornan|Eine Studentin lernt einen geheimnisvollen Unternehmer kennen.
N|Avengers: Doomsday||2026-12-18|160|8.0|12|en|Action,Abenteuer,Science-Fiction|Anthony Russo|Robert Downey Jr.,Chris Hemsworth,Pedro Pascal|Helden aus mehreren Welten stellen sich gegen Doctor Doom.
N|Dune: Part Three||2026-12-18|165|8.3|12|en|Science-Fiction,Abenteuer,Drama|Denis Villeneuve|Timothée Chalamet,Zendaya,Florence Pugh|Paul herrscht als Imperator und zahlt einen hohen Preis dafür.
N|Die Tribute von Panem: Der Tag bricht an|The Hunger Games: Sunrise on the Reaping|2026-11-20|150|7.4|12|en|Abenteuer,Science-Fiction,Drama|Francis Lawrence|Joseph Zada,Whitney Peak|Der junge Haymitch muss in die fünfzigsten Hungerspiele.
N|Der Super Mario Galaxy Film|The Super Mario Galaxy Movie|2026-04-01|98|7.2|0|en|Animation,Familie,Abenteuer,Komödie|Aaron Horvath|Chris Pratt,Anya Taylor-Joy,Jack Black|Mario und Luigi reisen durch fremde Galaxien.
N|Der Astronaut – Project Hail Mary|Project Hail Mary|2026-03-20|156|8.2|12|en|Science-Fiction,Abenteuer,Drama|Phil Lord|Ryan Gosling,Sandra Hüller|Ein Lehrer wacht allein in einem Raumschiff auf und soll die Erde retten.
N|Die Odyssee|The Odyssey|2026-07-17|172|8.1|12|en|Abenteuer,Action,Fantasy|Christopher Nolan|Matt Damon,Tom Holland,Zendaya|Odysseus kämpft sich nach dem Krieg zurück nach Ithaka.
N|Toy Story 5||2026-06-19|102|7.6|0|en|Animation,Familie,Komödie|Andrew Stanton|Tom Hanks,Tim Allen,Joan Cusack|Die Spielzeuge bekommen Konkurrenz von einem Tablet.
N|Spider-Man: Brand New Day||2026-07-31|140|7.9|12|en|Action,Abenteuer,Science-Fiction|Destin Daniel Cretton|Tom Holland,Zendaya,Jon Bernthal|Niemand erinnert sich an Peter Parker, doch New York braucht ihn.
N|Supergirl||2026-06-26|124|7.0|12|en|Action,Abenteuer,Science-Fiction|Craig Gillespie|Milly Alcock,Matthias Schoenaerts|Kara reist quer durchs All, um ein Unrecht zu sühnen.
N|Star Wars: The Mandalorian and Grogu||2026-05-22|132|7.3|12|en|Science-Fiction,Abenteuer,Action|Jon Favreau|Pedro Pascal,Sigourney Weaver|Der Kopfgeldjäger und sein Schützling übernehmen einen Auftrag der Neuen Republik.
N|Vaiana||2026-07-10|115|6.8|0|en|Familie,Abenteuer,Musik|Thomas Kail|Catherine Lagaʻaia,Dwayne Johnson|Vaiana verlässt ihre Insel und sucht den Halbgott Maui.
N|Minions & Monster|Minions & Monsters|2026-07-01|90|6.7|0|en|Animation,Familie,Komödie|Pierre Coffin|Pierre Coffin,Trey Parker|Die Minions wollen in Hollywood einen Monsterfilm drehen.
N|Scream 7||2026-02-27|114|6.4|16|en|Horror,Mystery,Thriller|Kevin Williamson|Neve Campbell,Courteney Cox|Ghostface hat es diesmal auf Sidneys Tochter abgesehen.
N|Winterlicht über Pankow||2026-12-03|108|7.1|6|de|Drama,Liebesfilm|Jana Reuter|Mara Lenz,Ole Brandt|Zwei Nachbarn teilen sich einen kaputten Ofen und einen langen Winter.
N|Der letzte Gong||2026-12-10|96|6.9|0|de|Komödie,Familie|Tim Sander|Lea Vogt,Karim Said|Eine Schulklasse rettet das einzige Kino im Dorf.
N|Tiefe Wasser|Eaux profondes|2026-11-26|119|7.5|16|fr|Thriller,Krimi|Claire Moreau|Inès Valmont,Hugo Perrin|Eine Taucherin findet in einem Stausee mehr als ein versunkenes Dorf.
N|Neonherz|ネオンハート|2026-12-04|112|7.8|12|ja|Animation,Science-Fiction,Drama|Haru Tanabe|Aoi Mizuno,Ren Fujita|Ein ausgemusterter Roboter lernt in Tokio, was Heimweh ist.
N gruselig|Haus Nummer 9||2026-10-29|101|6.3|16|de|Horror,Mystery|Selma Krug|Tilda Horn,Jonas Beck|In jeder Wohnung des Hauses fehlt seit Jahren dasselbe Zimmer.
N|Planet der Wale||2026-11-12|88|8.0|0|en|Dokumentarfilm,Familie|Maya Lindqvist|Nora Hale|Ein Jahr mit den größten Tieren der Welt von Tonga bis Island.
N|Sechs Saiten|Seis cuerdas|2026-12-17|105|7.4|6|es|Musik,Drama|Lucía Ferrer|Mateo Ríos,Carla Vidal|Ein Straßenmusiker findet in Sevilla die Gitarre seines Großvaters.
U|The Batman 2|The Batman Part II|2027-10-01|155|0|-|en|Krimi,Action,Drama|Matt Reeves|Robert Pattinson,Colin Farrell|Batman ermittelt wieder in Gothams dunkelsten Ecken.
U|Shrek 5||2027-06-30|95|0|-|en|Animation,Komödie,Familie,Fantasy|Walt Dohrn|Mike Myers,Eddie Murphy,Cameron Diaz|Der Oger und sein Esel kehren in den Sumpf zurück.
U|The Legend of Zelda||2027-04-30|130|0|-|en|Fantasy,Abenteuer|Wes Ball|Benjamin Evan Ainsworth,Bo Bragason|Link bricht auf, um Hyrule und Zelda zu retten.
U|Star Wars: Starfighter||2027-05-28|135|0|-|en|Science-Fiction,Abenteuer|Shawn Levy|Ryan Gosling,Mia Goth|Ein Pilot soll einen Jungen quer durch die Galaxis bringen.
U|Sonic the Hedgehog 4||2027-03-19|110|0|-|en|Action,Familie,Komödie|Jeff Fowler|Ben Schwartz,Jim Carrey|Der blaue Igel trifft auf einen neuen Gegner.
U|Man of Tomorrow||2027-07-09|130|0|-|en|Action,Science-Fiction|James Gunn|David Corenswet,Nicholas Hoult|Superman und Lex Luthor müssen zusammenarbeiten.
U|Spider-Man: Beyond the Spider-Verse||2027-06-18|140|0|-|en|Animation,Action,Science-Fiction|Bob Persichetti|Shameik Moore,Hailee Steinfeld|Miles sucht den Weg zurück in sein eigenes Universum.
U|Drachenzähmen leicht gemacht 2|How to Train Your Dragon 2|2027-06-11|120|0|-|en|Familie,Fantasy,Abenteuer|Dean DeBlois|Mason Thames,Nico Parker|Hicks und Ohnezahn entdecken eine Höhle voller unbekannter Drachen.
U|Die Eiskönigin 3|Frozen III|2027-11-24|105|0|-|en|Animation,Familie,Musik|Jennifer Lee|Kristen Bell,Idina Menzel|Anna und Elsa brechen in ein neues Abenteuer auf.
U|Avengers: Secret Wars||2027-12-17|165|0|-|en|Action,Abenteuer,Science-Fiction|Anthony Russo|Robert Downey Jr.,Chris Evans|Aus vielen Welten bleibt nur eine übrig.
U|Godzilla x Kong: Supernova||2027-03-26|118|0|-|en|Action,Science-Fiction|Grant Sputore|Kaitlyn Dever,Jack O'Connell|Die Titanen treffen auf eine Bedrohung aus dem All.
U|Ice Age 6|Ice Age: Boiling Point|2027-02-05|94|0|-|en|Animation,Familie,Komödie|John C. Donkin|Ray Romano,Queen Latifah|Die Herde muss durch ein Tal voller Lava und Dinosaurier.
U|A Quiet Place 3|A Quiet Place Part III|2027-07-30|100|0|-|en|Horror,Science-Fiction,Thriller|John Krasinski|Emily Blunt,Cillian Murphy|Wer überleben will, darf noch immer kein Geräusch machen.
U|Der Kartograf||2027-01-14|124|0|-|de|Abenteuer,Geschichte,Drama|Anton Weiß|Lukas Ahrend,Sophia Kern|Ein Landvermesser zeichnet 1790 eine Insel ein, die es nicht geben darf.
U|Mitternachtsimbiss||2027-01-21|92|0|-|de|Komödie,Liebesfilm|Ayla Demir|Deniz Arslan,Pauline Roth|In einer Berliner Imbissbude kreuzen sich jede Nacht dieselben Wege.
U|Zimmer mit Meerblick|Camera con vista mare|2027-01-28|103|0|-|it|Komödie,Drama|Giulia Conti|Marco Bellini,Elena Russo|Drei Geschwister erben ein Hotel, das niemand haben will.
U gruselig|Unter dem Eis||2027-02-11|109|0|-|en|Horror,Thriller|Erik Nyström|Ida Holm,Sam Whitlock|Eine Forschungsstation empfängt Klopfzeichen aus der Tiefe.
U|Rosies Raumschiff||2027-02-18|86|0|-|en|Animation,Familie,Science-Fiction|Priya Nair|Ella Brooks,Omar Reed|Rosie baut aus Schrott ein Raumschiff, das wirklich fliegt.
U|Der zwölfte Zeuge||2027-02-25|127|0|-|de|Krimi,Thriller|Miriam Falk|Henrik Stahl,Nadja Wolf|Elf Zeugen sagen dasselbe, der zwölfte ist seit Jahren tot.
U|Bis zum Refrain|Until the Chorus|2027-03-11|111|0|-|en|Musik,Liebesfilm,Komödie|Tessa Quinn|Jude Carter,Amara Cole|Zwei Songschreiber streiten seit zehn Jahren über eine einzige Zeile.
`
