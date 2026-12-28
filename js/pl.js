'use strict';
/* POLISH — one phrase per line: English => Polish. {} is a number or your own text, {2} picks one by its place. */
if (PL) {
  const read = s => { const o = {}; s.split('\n').forEach(l => { const i = l.indexOf(' => '); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 4).trim(); }); return o; };
  TR.plur = { habit: ['nawyk', 'nawyki', 'nawyków'], block: ['blok', 'bloki', 'bloków'], day: ['dzień', 'dni', 'dni'], task: ['zadanie', 'zadania', 'zadań'], thing: ['wpis', 'wpisy', 'wpisów'], result: ['wynik', 'wyniki', 'wyników'], workout: ['trening', 'treningi', 'treningów'], class: ['zajęcia', 'zajęcia', 'zajęć'], week: ['tydzień', 'tygodnie', 'tygodni'], step: ['krok', 'kroki', 'kroków'] };
  // starter and sample names, shown in Polish wherever they appear
  TR.names = read(`
Study => Nauka
Coding => Programowanie
Project => Projekt
Reading => Czytanie
Admin => Sprawy
Other => Inne
No type => Bez typu
Food => Jedzenie
Home => Dom
Fun => Rozrywka
Transport => Transport
Health => Zdrowie
Learning => Rozwój
Subscriptions => Subskrypcje
Income => Przychód
Projects => Projekty
Personal => Osobiste
Skills => Umiejętności
Career => Kariera
Money => Finanse
Workout => Trening
Gym => Siłownia
Run => Bieg
Yoga => Joga
Walk => Spacer
Bike => Rower
Swim => Pływanie
Sport => Sport
Stretch => Rozciąganie
study => nauka
work => praca
sport => sport
friends => przyjaciele
family => rodzina
rest => odpoczynek
creative => twórczość
outside => na dworze
sick => choroba
travel => podróż
love => miłość
stress => stres
goal => cel
Focus => Skupienie
Imported => Zaimportowane
Finish the robot arm assembly in SolidWorks => Dokończyć złożenie ramienia robota w SolidWorks
Write the physics lab report => Napisać sprawozdanie z fizyki
Solder the nRF24 module to the remote => Przylutować moduł nRF24 do pilota
Review definite integrals => Powtórzyć całki oznaczone
Calculus lecture => Wykład z analizy
Physics lab => Laboratorium fizyki
C++ programming => Programowanie w C++
Physics lab report => Sprawozdanie z fizyki
Calculus midterm => Kolokwium z analizy
C++ project hand-in => Oddanie projektu C++
Semester GPA of 4.5+ => Średnia semestru 4,5+
Finish the RC remote => Dokończyć pilota RC
Pin plan => Plan pinów
Solder the nRF24 => Przylutować nRF24
First radio link => Pierwsze połączenie radiowe
Drive the robot => Pojechać robotem
Run 10 km non-stop => Przebiec 10 km bez przerwy
Read 12 books this year => 12 książek w tym roku
Read 20 minutes => 20 minut czytania
Study 2 hours => 2 godziny nauki
No screens before bed => Bez ekranów przed snem
`);
  TR.d = read(`
Today => Dziś
Days => Dni
Tasks => Zadania
Focus => Skupienie
Goals => Cele
Body => Ciało
Money => Finanse
Journal => Dziennik
Vault => Archiwum
Settings => Ustawienia
Tomorrow => Jutro
Yesterday => Wczoraj
Wanderer => Wędrowcze
Good night => Dobrej nocy
Good morning => Dzień dobry
Good afternoon => Dzień dobry
Good evening => Dobry wieczór
Hello => Cześć
Click to change your name => Kliknij, aby zmienić imię
Quick bar => Szybki pasek
Quick bar: add, jump, search => Szybki pasek: dodaj, przejdź, szukaj
Demo => Demo
Demo data => Dane demo
Demo mode => Tryb demo
Fill the app with months of sample data. Your own data stays untouched. => Wypełnij aplikację przykładowymi danymi z wielu miesięcy. Twoje dane zostają nietknięte.
Local only => Tylko tutaj
Synced => Zsynchronizowano
Syncing… => Synchronizacja…
Saving… => Zapisywanie…
Offline => Offline
Sync error => Błąd synchronizacji
Sync problem => Problem z synchronizacją
Sign in => Zaloguj się
Sign in to sync between your devices => Zaloguj się, aby synchronizować urządzenia
Signed in as {} => Zalogowano jako {}
Sample data — your own data is safe and comes back when you turn demo off => Dane przykładowe. Twoje są bezpieczne i wrócą po wyłączeniu demo.
{} of {} done today => {} z {} zrobione dziś
Add a task… e.g. lab report fri {} !{} => Dodaj zadanie… np. raport pt {} !{}
Add task => Dodaj zadanie
Overdue => Zaległe
Complete => Ukończ
overdue => zaległe
Start focusing on it => Zacznij nad tym pracować
{}/{} steps => {}/{} kroków
{} of {} steps => {} z {} kroków
notes => notatki
Anytime => Kiedykolwiek
Show done today => Pokaż zrobione dziś
Show {} done today => Pokaż zrobione dziś ({})
Hide done today => Ukryj zrobione dziś
Hide {} done today => Ukryj zrobione dziś ({})
Your day => Twój dzień
{} left => zostało: {}
nothing left => nic nie zostało
{} focused => skupienie: {}
{} planned => plan: {}
{} planned, {} focused => plan: {}, skupienie: {}
Now => Teraz
now => teraz
task => zadanie
Outer: plan => Zewnątrz: plan
Timed task => Zadanie z godziną
Inner: focus => Środek: skupienie
How are you? => Jak się czujesz?
Feeling awful => Czuję się fatalnie
Feeling low => Czuję się słabo
Feeling okay => Czuję się w porządku
Feeling good => Czuję się dobrze
Feeling great => Czuję się świetnie
Mood => Nastrój
Awful => Fatalnie
Low => Słabo
Okay => W porządku
Good => Dobrze
Great => Świetnie
Energy => Energia
Drained => Brak sił
Charged => Pełnia sił
Habits {} of {} => Nawyki {} z {}
of {} focus => z {} skupienia
of {} => z {}
free until {} => wolne do {}
free => wolne
free now => wolne teraz
until midnight => do północy
left today => zostało dziś
focused => skupienia
focus => skupienie
focus this week => skupienie w tym tygodniu
journal streak => seria dziennika
to {} => do: {}
to => do
{} to => {} do
Add a block… e.g. {}–{} Gym · add “daily” to repeat => Dodaj blok… np. {}–{} Siłownia · dopisz „codziennie”
Add block => Dodaj blok
Your classes. Import them from a file. => Twoje zajęcia. Zaimportuj je z pliku.
Timetable => Plan zajęć
Copy the plan from last week => Skopiuj plan z zeszłego tygodnia
Deadlines => Terminy
{} this week => {} w tym tygodniu
none this week => brak w tym tygodniu
This week => Ten tydzień
Later => Później
later => później
LATE => PO TERMINIE
TODAY => DZIŚ
day => dzień
days => dni
day late => dzień po
days late => dni po
{} late => {} po terminie
Mark as done => Oznacz jako zrobione
What is due? => Co i na kiedy?
Due date => Termin
Add deadline => Dodaj termin
No deadlines ahead. => Brak terminów.
Nothing due. => Brak terminów.
{} of {} => {} z {}
{} today => {} dziś
Type of work => Rodzaj pracy
Switch between stopwatch and timer => Przełącz stoper i minutnik
Stopwatch => Stoper
Timer => Minutnik
What exactly? (optional) => Co dokładnie? (opcjonalnie)
Start => Start
Pause => Pauza
Resume => Wznów
Finish => Zakończ
End break => Zakończ przerwę
Break => Przerwa
Stop & save => Zakończ i zapisz
Throw this block away => Odrzuć ten blok
Discard => Odrzuć
Discarded => Odrzucono
Open the timeline => Otwórz oś czasu
Tasks today => Zadania dziś
Focus today => Skupienie dziś
Next up => Następne
Happening now => Trwa teraz
Day is clear => Dzień jest wolny
Due in {} days => Terminy w {} dni
Due soon => Bliskie terminy
Balance => Saldo
Journal streak => Seria dziennika
ready => gotowe
paused => pauza
on a break => przerwa
running => trwa
since {} => od {}
Day complete => Dzień zakończony
Plan your day below => Zaplanuj dzień poniżej
Nothing else planned => Nic więcej w planie
Now · {} left => Teraz · jeszcze {}
Next · in {} => Następne · za {}
Next at {} => Następne o {}
in {} => za {}
Tomorrow at {} => Jutro o {}
{} blocks left => zostało bloków: {}
Plan => Plan
Nothing planned => Brak planu
Nothing planned yet. Add the first block below. => Jeszcze nic w planie. Dodaj pierwszy blok poniżej.
Nothing was planned. => Nic nie było zaplanowane.
No focus logged => Brak zapisu skupienia
{} free => {} wolnego
{} free · fill in => {} wolnego · uzupełnij
Also this day => Tego dnia także
task without a time => zadanie bez godziny
timed task => zadanie z godziną
task, done => zadanie, zrobione
deadline => termin
deadline, done => termin, zrobione
overlaps {} => pokrywa się: {}
done => zrobione
done {} => zrobione {}
done {} {} => zrobione {} {}
{}–{} Gym => {}–{} Siłownia
Add a block to this day => Dodaj blok do tego dnia
Day before => Dzień wcześniej
Day after => Dzień później
Day before (←) => Dzień wcześniej (←)
Day after (→) => Dzień później (→)
Go to a day => Przejdź do dnia
In {} days => Za {} dni
{} days ago => {} dni temu
Focus log => Dziennik skupienia
This day is still ahead. Your focus sessions will show up here. => Ten dzień jest jeszcze przed Tobą. Sesje skupienia pojawią się tutaj.
Nothing tracked yet today. => Dziś jeszcze nic nie zapisano.
Nothing was tracked. => Nic nie zapisano.
Nothing tracked. Add it below, or drag around the ring. => Nic nie zapisano. Dodaj poniżej albo przeciągnij po pierścieniu.
Tap a type on the left to start. Every block lands here with its start and end. => Kliknij rodzaj pracy po lewej, aby zacząć. Każdy blok trafi tu z początkiem i końcem.
Delete block => Usuń blok
Fill this gap => Uzupełnij tę lukę
Forgot one? {}-{} study integrals => Coś umknęło? {}-{} nauka całki
What needs doing? => Co jest do zrobienia?
What needs doing? e.g. lab report fri {} !{} => Co jest do zrobienia? np. raport pt {} !{}
Add it to => Dodaj na
Next week => Przyszły tydzień
No date => Bez daty
no date => bez daty
{} done => zrobione: {}
All => Wszystkie
Move all to today => Przenieś wszystko na dziś
was due {} => termin był: {}
▶ Focus => ▶ Skup się
Coming up => Nadchodzące
Search all tasks… => Szukaj zadań…
Completed => Ukończone
Results => Wyniki
Completed tasks collect here. => Tu zbierają się ukończone zadania.
Nothing matches. Try another word. => Nic nie pasuje. Spróbuj innego słowa.
↻ every day => ↻ codziennie
↻ every {} days => ↻ co {} dni
↻ every week => ↻ co tydzień
↻ every month => ↻ co miesiąc
↻ weekdays => ↻ dni robocze
whenever you like => kiedy zechcesz
All done. => Wszystko zrobione.
Nothing for today => Nic na dziś
Everything for today is done => Na dziś wszystko zrobione
Type above, or drag a task here from the right. => Wpisz powyżej albo przeciągnij tu zadanie z prawej.
Type above, or drag a task here. => Wpisz powyżej albo przeciągnij tu zadanie.
drop a task here => upuść zadanie tutaj
What are you doing? => Co robisz?
Task or topic (optional) => Zadanie lub temat (opcjonalnie)
not yet today => dziś jeszcze nie
Stop by itself after => Zatrzymaj samo po
Never => Nigdy
{}m => {} min
Edit types, goal and lengths => Zmień rodzaje, cel i długości
Day => Dzień
Week => Tydzień
Month => Miesiąc
Year => Rok
Galaxy => Galaktyka
Earlier => Wcześniej
Tracked today => Zapisane dziś
{} to your goal => {} do celu
goal reached => cel osiągnięty
Start {} => Start: {}
Log => Dziennik
Copy this week as text => Skopiuj ten tydzień jako tekst
Copy => Kopiuj
+{} vs last week => +{} niż tydzień temu
−{} vs last week => −{} niż tydzień temu
Average day => Średni dzień
goal {} => cel {}
Longest block => Najdłuższy blok
Streak => Seria
{} days => {} dni
{} day => {} dzień
with any work => z jakąkolwiek pracą
Where the week went => Na co poszedł tydzień
Most time on => Najwięcej czasu na
Last {} days => Ostatnie {} dni
Write what you work on to see this. => Zapisuj, nad czym pracujesz, aby to zobaczyć.
Nothing here yet. => Jeszcze nic tu nie ma.
No data yet => Brak danych
Automatic break => Automatyczna przerwa
{} active · {} achieved => aktywne: {} · osiągnięte: {}
{} active => aktywne: {}
{} achieved => osiągnięte: {}
{} over => {} po terminie
due today => termin dziś
Next => Następny
Next: {} => Następny: {}
New goal… => Nowy cel…
New goal => Nowy cel
Area => Obszar
Add goal => Dodaj cel
Show achieved ({}) => Pokaż osiągnięte ({})
Hide achieved ({}) => Ukryj osiągnięte ({})
Habits => Nawyki
Habit => Nawyk
this week {}% => ten tydzień {}%
week => tydzień
daily => codziennie
streak {} days => seria: {} dni
streak {} weeks => seria: {} tyg.
streak {} => seria: {}
streak — => seria: —
{} on {} => {}, {}
Edit habit => Edytuj nawyk
{}× week => {}× w tyg.
{}× a week => {}× w tygodniu
Add a habit… => Dodaj nawyk…
Target => Cel
Daily => Codziennie
Add habit => Dodaj nawyk
last {} weeks => ostatnie {} tygodni
of target => celu
current streak => obecna seria
current streak (days) => obecna seria (dni)
current streak (weeks) => obecna seria (tygodnie)
best run => najlepsza seria
best run (days) => najlepsza seria (dni)
best run (weeks) => najlepsza seria (tygodnie)
times in total => razem
Previous day => Poprzedni dzień
Next day => Następny dzień
Another question => Inne pytanie
One honest sentence is enough. => Jedno szczere zdanie wystarczy.
saving… => zapisywanie…
saved => zapisano
energy => energia
About => O czym
About: => O czym:
Mood and energy => Nastrój i energia
mostly awful => przeważnie fatalnie
mostly low => przeważnie słabo
mostly okay => przeważnie w porządku
mostly good => przeważnie dobrze
mostly great => przeważnie świetnie
energy drained => energia: brak sił
energy low => energia: słaba
energy okay => energia: w porządku
energy good => energia: dobra
energy charged => energia: pełnia sił
no mood => bez nastroju
no energy set => bez energii
No moods yet => Brak nastrojów
By weekday => Według dnia tygodnia
Your days were about => Twoje dni to
Year in moods => Rok w nastrojach
Previous year => Poprzedni rok
Next year => Następny rok
Moods of {} => Nastroje roku {}
{}% good or great => {}% dobrze lub świetnie
smoothed over a week => wygładzone do tygodnia
smoothed over three weeks => wygładzone do trzech tygodni
Find anything you ever wrote down: a task, a sentence, a purchase, a session… => Znajdź wszystko, co zostało zapisane: zadanie, zdanie, zakup, sesję…
Search everything => Szukaj wszędzie
Go to => Przejdź
Go to date => Przejdź do daty
What the brightness shows => Co pokazuje jasność
Everything => Wszystko
Tasks done => Zrobione zadania
Mon => Pn
Tue => Wt
Wed => Śr
Thu => Cz
Fri => Pt
Sat => Sb
Sun => Nd
tasks => zadania
habits => nawyki
body => ciało
money => finanse
journal => dziennik
goals => cele
plan => plan
upcoming => nadchodzące
quiet => cisza
full => pełnia
quiet day => cichy dzień
nothing logged => brak wpisów
awful day => fatalny dzień
low day => słaby dzień
okay day => zwykły dzień
good day => dobry dzień
great day => świetny dzień
tasks done => zrobione zadania
sleep => sen
steps => kroki
water => woda
spent => wydane
All {} => Wszystkie {}
Morning => Rano
Afternoon => Po południu
Evening => Wieczór
Night => Noc
All day => Cały dzień
A month earlier => Miesiąc wcześniej
Three months earlier => Trzy miesiące wcześniej
Six months earlier => Pół roku wcześniej
A year earlier => Rok wcześniej
{} logged => {}
Surprise me => Zaskocz mnie
Edit this day in the journal => Edytuj ten dzień w dzienniku
Write about this day => Napisz o tym dniu
Clear => Wyczyść
first {} results => pierwsze {} wyników
Nothing found. => Nic nie znaleziono.
Added task: {} => Dodano zadanie: {}
Deadline met => Termin dotrzymany
on the day => w dniu terminu
late => po terminie
{} early => {} przed czasem
for {} => na: {}
Previous month => Poprzedni miesiąc
Next month => Następny miesiąc
Current balance => Obecne saldo
tap to correct => kliknij, aby poprawić
Income => Przychód
Spent => Wydane
{} more than {} by now => {} więcej niż {} do dziś
{} less than {} by now => {} mniej niż {} do dziś
{} more than {} => {} więcej niż {}
{} less than {} => {} mniej niż {}
Net => Bilans
Budget left => Zostało z budżetu
on pace for {} => w tym tempie {}
over budget => ponad budżet
Add => Dodaj
Expense => Wydatek
Amount => Kwota
What was it? => Co to było?
Date => Data
Add expense => Dodaj wydatek
Budget => Budżet
{} of {} {} => {} z {} {}
New category => Nowa kategoria
limit => limit
Monthly limit => Limit miesięczny
Add category => Dodaj kategorię
Spending by day => Wydatki dzień po dniu
avg {} {} / day => śr. {} {} / dzień
Transactions => Transakcje
Search… => Szukaj…
From? e.g. scholarship => Skąd? np. stypendium
Add income => Dodaj przychód
Balance adjustment => Korekta salda
Repeat every month => Powtarzaj co miesiąc
Stop repeating => Przestań powtarzać
Category => Kategoria
Budget category => Kategoria budżetu
{} {} spent in {} => wydano {} {} · {}
Last {} months => Ostatnie {} miesięcy
Delete category => Usuń kategorię
Cards and goals → => Karty i cele →
Water => Woda
goal {} ml => cel {} ml
Sleep => Sen
goal {} h => cel {} h
hours => godziny
Bed => Do łóżka
Woke => Pobudka
sleepQ => jakość snu
Poor => Słabo
Steps => Kroki
of goal => celu
Type today's steps => Wpisz dzisiejsze kroki
Weight => Waga
Weight in kg => Waga w kg
how you feel => jak się czujesz
Shared with your journal check-in. => Wspólne z wpisem w dzienniku.
Average => Średnio
Best => Najlepiej
On goal => W celu
{} of {} days => {} z {} dni
Goal => Cel
Workouts => Treningi
Gym => Siłownia
Run => Bieg
Bike => Rower
Swim => Pływanie
Walk => Spacer
Sport => Sport
Yoga => Joga
Stretch => Rozciąganie
Other => Inne
Minutes => Minuty
Note => Notatka
Log workout => Zapisz trening
Delete workout => Usuń trening
workout => trening
Latest => Ostatnio
Change => Zmiana
Lowest => Najniżej
Highest => Najwyżej
Tabs => Zakładki
Look => Wygląd
Sound => Dźwięk
Body & Journal => Ciało i dziennik
Account & sync => Konto i synchronizacja
Your data => Twoje dane
How to use => Jak używać
← Back to the app => ← Wróć do aplikacji
Show only what you use. Drag a row (or use the arrows) to change the order. Hidden tabs keep all their data. => Pokazuj tylko to, czego używasz. Przeciągnij wiersz (lub użyj strzałek), aby zmienić kolejność. Ukryte zakładki zachowują dane.
your day at a glance => Twój dzień w skrócie
the ring of any day, past or future => pierścień dowolnego dnia, przeszłego i przyszłego
everything to do => wszystko do zrobienia
what you did, from when to when => co robisz, od kiedy do kiedy
goals and habits => cele i nawyki
water, sleep, steps, workouts => woda, sen, kroki, treningi
spending and budget => wydatki i budżet
mood and one line a day => nastrój i jedno zdanie dziennie
every day you lived, searchable => każdy przeżyty dzień, z wyszukiwaniem
Move up => W górę
Move down => W dół
always on => zawsze widoczna
Show {} => Pokaż {}
Show Days => Pokaż Dni
Show Tasks => Pokaż Zadania
Show Focus => Pokaż Skupienie
Show Goals => Pokaż Cele
Show Body => Pokaż Ciało
Show Money => Pokaż Finanse
Show Journal => Pokaż Dziennik
Show Vault => Pokaż Archiwum
Open the app on => Otwieraj aplikację na
Where I left off => Ostatnio otwartej zakładce
Demo switch in the top bar => Przełącznik demo na górnym pasku
Demo switch => Przełącznik demo
Turn it off when you no longer need it. You can still start the demo under Your data. => Wyłącz, gdy nie jest już potrzebny. Demo nadal włączysz w sekcji Twoje dane.
Ready-made looks => Gotowe style
Original => Oryginalny
Deep space => Głęboki kosmos
Northern lights => Zorza polarna
Paper => Papier
Terminal => Terminal
Candle => Świeca
Quiet => Cisza
Midnight jazz => Nocny jazz
Colour => Kolor
Theme => Motyw
Black => Czarny
Graphite => Grafit
Midnight => Północ
Warm => Ciepły
Highlight => Akcent
Buttons, progress and the open tab. The last one is your own colour. => Przyciski, postęp i otwarta zakładka. Ostatni to Twój własny kolor.
White => Biały
Ice => Lodowy
Sand => Piaskowy
Sage => Szałwiowy
Rose => Różany
Lilac => Liliowy
Mint => Miętowy
Sky => Błękitny
Gold => Złoty
Pink => Różowy
Your own colour => Własny kolor
Background => Tło
Scene => Scena
Nebula => Mgławica
Aurora => Zorza
Fly => Lot
Constellations => Konstelacje
Still => Nieruchome
Plain => Gładkie
Strength => Siła
Subtle => Delikatnie
Normal => Normalnie
Strong => Mocno
Speed => Szybkość
Slow => Wolno
Fast => Szybko
Stars => Gwiazdy
Few => Mało
Many => Dużo
Shooting stars => Spadające gwiazdy
Shapes and letters => Kształty i litery
Cards => Karty
Glass => Szkło
Solid => Pełne
Outline => Obrys
Corners => Rogi
Round => Okrągłe
Soft => Miękkie
Sharp => Ostre
Spacing => Odstępy
Space inside and between the cards => Miejsce w kartach i między nimi
Tight => Ciasno
Airy => Luźno
Heading font => Krój nagłówków
Text font => Krój tekstu
Grotesk => Grotesk
Inter => Inter
Serif => Szeryfowy
Mono => Mono
Windows => Windows
Size => Rozmiar
Large needs a big window, or it stays normal => Duży wymaga dużego okna, inaczej zostaje normalny
Small => Mały
Large => Duży
Top of the page => Góra strony
Header => Nagłówek
Slim is one line without the boxes, so the pages get more room => Wąski to jedna linia bez kafelków, więc strony mają więcej miejsca
Full => Pełny
Slim => Wąski
Hidden => Ukryty
Pill => Pigułka
Underline => Podkreślenie
Glow => Poświata
Movement => Ruch
Animations => Animacje
Calm keeps only short fades => Spokojne zostawia tylko krótkie przejścia
Calm => Spokojne
Off => Wyłączone
Changing tabs => Zmiana zakładek
Rise => Unoszenie
Slide => Przesuwanie
Zoom => Powiększenie
Fade => Przenikanie
Instant => Od razu
Start animation => Animacja startowa
Click or press a key to skip it => Kliknij lub naciśnij klawisz, aby pominąć
Play => Odtwórz
Short => Krótka
Back to the original look => Wróć do oryginalnego wyglądu
Your day always stays in the middle. => Twój dzień zawsze zostaje na środku.
Bring your classes in from an .ics file, for example from USOSweb => Wczytaj zajęcia z pliku .ics, na przykład z USOSweb
Import timetable => Importuj plan zajęć
The ring => Pierścień
Names of your blocks => Nazwy bloków
Around the ring => Wokół pierścienia
List beside it => Lista obok
Only when I point => Tylko po wskazaniu
Thickness => Grubość
Bold => Gruby
Colours of your blocks => Kolory bloków
Open a block to give it a colour of your own => Otwórz blok, aby nadać mu własny kolor
Vivid => Żywe
In the middle => Na środku
Clock => Zegar
Time left today => Ile dnia zostało
At the top of the ring => Na górze pierścienia
Noon => Południe
Around it => Dookoła
Mood and energy under the ring => Nastrój i energia pod pierścieniem
Numbers under the ring => Liczby pod pierścieniem
Four or five look best => Najlepiej wyglądają cztery lub pięć
Free time => Wolny czas
Day left => Reszta dnia
Focus this week => Skupienie w tygodniu
Nearest goal => Najbliższy cel
Cards at the sides => Karty po bokach
Boxes in the top right => Kafelki w prawym górnym rogu
Click one in the header to jump to it => Kliknij kafelek w nagłówku, aby do niego przejść
Your name => Twoje imię
You can also click it in the header => Możesz też kliknąć je w nagłówku
Types of work => Rodzaje pracy
What you want to see on the timeline. Rename freely, old blocks follow. => To, co chcesz widzieć na osi czasu. Zmieniaj nazwy swobodnie, stare bloki pójdą za nimi.
Type name => Nazwa rodzaju
Remove => Usuń
New type… => Nowy rodzaj…
New type => Nowy rodzaj
Add type => Dodaj rodzaj
Type colours => Kolory rodzajów
Daily goal => Cel dzienny
Minutes. {} turns it off. => Minuty. {} wyłącza cel.
Timer lengths => Długości minutnika
Up to four, in minutes => Do czterech, w minutach
Break length => Długość przerwy
Start the break by itself => Zaczynaj przerwę samoczynnie
After a finished timer => Po zakończonym minutniku
Sound when a timer ends => Dźwięk na koniec minutnika
Body cards => Karty ciała
Water goal => Cel wody
ml a day => ml dziennie
Sleep goal => Cel snu
Hours => Godziny
Steps goal => Cel kroków
A day => Dziennie
Ring of light => Pierścień światła
Grid => Siatka
Question of the day => Pytanie dnia
Shown above your journal line => Nad zdaniem w dzienniku
Journal tags => Tagi dziennika
Separate them with commas => Oddziel je przecinkami
Currency => Waluta
For the Money tab => Dla zakładki Finanse
Demo mode is on, so nothing here is saved or synced. Your own data is untouched. => Tryb demo jest włączony, więc nic tu się nie zapisuje ani nie synchronizuje. Twoje dane są nietknięte.
Turn demo off => Wyłącz demo
Demo mode is on. Your own data is safe and comes back when you turn it off. => Tryb demo jest włączony. Twoje dane są bezpieczne i wrócą po jego wyłączeniu.
Nine months of sample data. Nothing you do there is saved. => Dziewięć miesięcy przykładowych danych. Nic, co tam zrobisz, nie zostanie zapisane.
Sync is not configured in config.js. => Synchronizacja nie jest skonfigurowana w config.js.
Connecting to the sync server… (you may be offline) => Łączenie z serwerem… (możesz być offline)
Everything is synced => Wszystko zsynchronizowane
Offline, will sync when you are back online => Offline, zsynchronizuje się po powrocie do sieci
Sync now => Synchronizuj teraz
Sign out => Wyloguj się
Sign in with the account you use for Listo. Your data and settings then follow you between this computer and your phone. => Zaloguj się kontem z Listo. Dane i ustawienia będą wtedy wspólne dla komputera i telefonu.
Email => E-mail
Password => Hasło
Create account => Utwórz konto
Wrong email or password. => Zły e-mail lub hasło.
Confirm your email first (check your inbox). => Najpierw potwierdź e-mail (sprawdź skrzynkę).
Enter an email and a password of at least {} characters. => Podaj e-mail i hasło o długości co najmniej {} znaków.
Account created — confirm it from the email, then sign in. => Konto utworzone. Potwierdź je w e-mailu, potem się zaloguj.
Export => Eksport
One file with everything in it => Jeden plik ze wszystkim
Import => Import
Merges a file with what you have => Łączy plik z tym, co masz
Choose file… => Wybierz plik…
Erase this device => Wyczyść to urządzenie
Export first if you are not sure => Jeśli nie masz pewności, najpierw zrób eksport
Erase… => Wyczyść…
Version => Wersja
How to use Life OS => Jak używać Life OS
Guided tour => Przewodnik
Two minutes, right in the app => Dwie minuty, prosto w aplikacji
Start the tour => Zacznij
Close => Zamknij
Title => Tytuł
When => Kiedy
Someday => Kiedyś
Start time => Początek
End => Koniec
Repeat => Powtarzanie
Repeats => Powtarzanie
Does not repeat => Bez powtarzania
Once => Raz
Every day => Codziennie
every day => codziennie
Every weekday => W dni robocze
Weekdays => Dni robocze
weekdays => dni robocze
Every week => Co tydzień
every week => co tydzień
Every month => Co miesiąc
every month => co miesiąc
every {} days => co {} dni
Every {} days => Co {} dni
Give it a time and it appears on your day orbit. => Podaj godzinę, a pojawi się na pierścieniu dnia.
Priority => Priorytet
None => Brak
Tag => Tag
robot, home… => robot, dom…
Break it into a step… => Podziel na kroki…
Add step => Dodaj krok
Notes => Notatki
Links, details, thoughts… => Linki, szczegóły, myśli…
Complete task => Ukończ zadanie
Focus on it => Skup się na tym
Delete => Usuń
added {} => dodano {}
· added {} => · dodano {}
Added {} => Dodano {}
Done {} => Zrobione {}
Mark as not done => Oznacz jako niezrobione
Plan block => Blok planu
Every day since {} => Codziennie od {}
Every week since {} => Co tydzień od {}
Weekdays since {} => W dni robocze od {}
Name => Nazwa
Note (optional) => Notatka (opcjonalnie)
Note… (optional) => Notatka… (opcjonalnie)
{} · done => {} · zrobione
Medium => Średnio
High => Wysoko
Habits today => Nawyki dziś
Your classes, on the ring => Twoje zajęcia na pierścieniu
You get a file that ends with => Dostaniesz plik z końcówką
Open your timetable in USOSweb and export it. => Otwórz plan zajęć w USOSweb i wyeksportuj go.
Colour {} => Kolor {}
Automatic => Automatyczny
Skip today => Pomiń dziś
Skip {} => Pomiń: {}
Delete all repeats => Usuń wszystkie powtórzenia
Work block => Blok pracy
What exactly => Co dokładnie
e.g. Integrals, chapter {} => np. Całki, rozdział {}
From => Od
To => Do
What came out of it? Where did you stop? => Co z tego wyszło? Na czym koniec?
Done => Gotowe
Continue this now => Kontynuuj teraz
Paused once: {} => Jedna pauza: {}
Deadline => Termin
What => Co
Requirements, links, room… => Wymagania, linki, sala…
Add a prep task today => Dodaj dziś zadanie przygotowawcze
Reopen => Przywróć
In {} => Za {}
Due today => Termin dziś
Started {} => Początek {}
Target date => Data celu
Why it matters => Dlaczego to ważne
The reason you will remember on a hard day => Powód, który przypomnisz sobie w trudny dzień
Milestones => Kamienie milowe
progress follows them => postęp idzie za nimi
Progress => Postęp
Toggle milestone => Przełącz kamień milowy
Remove milestone => Usuń kamień milowy
Add a milestone… => Dodaj kamień milowy…
Add milestone => Dodaj kamień milowy
Mark as achieved => Oznacz jako osiągnięty
Achieved goal => Osiągnięty cel
Achieved {} => Osiągnięto {}
Reopen goal => Przywróć cel
{} times so far => razem: {}
{}% of target in {} days => {}% celu w {} dni
Delete habit => Usuń nawyk
Your classes, on the ring by themselves => Twoje zajęcia, same na pierścieniu
Demo is on, so an import here is only a try-out and is not saved. Turn Demo off first to keep it. => Demo jest włączone, więc import jest tylko próbą i się nie zapisze. Najpierw wyłącz Demo.
Open your timetable in USOSweb and export it. You get a file that ends with => Otwórz plan zajęć w USOSweb i wyeksportuj go. Dostaniesz plik z końcówką
Choose it here. You see what is inside before anything is added. => Wybierz go tutaj. Zobaczysz zawartość, zanim cokolwiek zostanie dodane.
Import a newer file any time. Changed classes are updated, nothing is added twice, and your own blocks stay as they are. => Nowszy plik możesz wczytać w każdej chwili. Zmienione zajęcia się zaktualizują, nic nie zdubluje, a Twoje bloki zostaną bez zmian.
Check your timetable => Sprawdź plan zajęć
{} to {} => {} do {}
new => nowe
changed => zmienione
cancelled => odwołane
unchanged => bez zmian
{} ahead · until {} => {} przed Tobą · do {}
{} ahead => {} przed Tobą
until {} => do {}
No classes ahead => Brak nadchodzących zajęć
Import a newer file => Importuj nowszy plik
Add {} => Dodaj {}
Update timetable => Aktualizuj plan
Cancel => Anuluj
Remove imported classes => Usuń zaimportowane zajęcia
Add a task, “{} lunch”, jump to a tab, search… => Dodaj zadanie, „{} obiad”, przejdź do zakładki, szukaj…
↑ ↓ choose · Enter do it · Esc close => ↑ ↓ wybór · Enter wykonaj · Esc zamknij
New task => Nowe zadanie
Start now => Zacznij teraz
Search => Szukaj
Open => Otwórz
“{}” in everything => „{}” wszędzie
vault => archiwum
import your classes => wczytaj swoje zajęcia
Undo => Cofnij
Skip => Pomiń
Back => Wstecz
Minimise => Minimalizuj
Maximise => Maksymalizuj
Restore => Przywróć
Sign out? Your data stays on this device. => Wylogować? Dane zostaną na tym urządzeniu.
Erase Life OS data on this device? Your synced copy stays on the server and comes back when you sign in. => Usunąć dane Life OS z tego urządzenia? Zsynchronizowana kopia zostaje na serwerze i wróci po zalogowaniu.
Erase ALL Life OS data on this device? This cannot be undone — export first if unsure. => Usunąć WSZYSTKIE dane Life OS z tego urządzenia? Tego nie można cofnąć. W razie wątpliwości najpierw zrób eksport.
Delete “{}”? Its past expenses keep their category name. => Usunąć „{}”? Dawne wydatki zachowają nazwę kategorii.
Import {} items? They are merged with what you have. => Zaimportować {} elementów? Zostaną połączone z tym, co masz.
Remove all {} imported classes? Blocks you added yourself stay. => Usunąć wszystkie zaimportowane zajęcia ({})? Twoje własne bloki zostaną.
All milestones done — mark the goal as achieved? => Wszystkie kamienie milowe gotowe. Oznaczyć cel jako osiągnięty?
Amount must be above {} => Kwota musi być większa niż {}
Balance already matches => Saldo już się zgadza
Balance updated => Zaktualizowano saldo
Block deleted => Usunięto blok
Block removed => Usunięto blok
Could not reach the clipboard => Brak dostępu do schowka
Could not read that file => Nie udało się odczytać pliku
Could not switch demo mode on this device => Nie udało się przełączyć trybu demo na tym urządzeniu
Deadline deleted => Usunięto termin
Demo mode: nine months of sample data => Tryb demo: dziewięć miesięcy przykładowych danych
Drag along the line to add a block => Przeciągnij po linii, aby dodać blok
Eight types is the limit. Fewer is easier to use. => Limit to osiem rodzajów. Mniej jest wygodniej.
Enter an amount => Podaj kwotę
Enter your current balance => Podaj obecne saldo
Every habit done today => Wszystkie nawyki na dziś zrobione
Expense added => Dodano wydatek
Give the task a name => Nazwij zadanie
Goal deleted => Usunięto cel
How many minutes? ({}–{}) => Ile minut? ({}–{})
Imported classes removed => Usunięto zaimportowane zajęcia
It will not repeat any more => Nie będzie się już powtarzać
Keep at least one type => Zostaw przynajmniej jeden rodzaj
Less than a minute, so nothing was saved => Mniej niż minuta, więc nic nie zapisano
Look is back to the original => Przywrócono oryginalny wygląd
Name the deadline first => Najpierw nazwij termin
No classes with a time in that file => W tym pliku nie ma zajęć z godziną
No past days yet => Brak przeszłych dni
Nothing logged in this week => Nic nie zapisano w tym tygodniu
Pick {}–{} minutes => Wybierz {}–{} minut
Pick a date => Wybierz datę
Prep task added for today => Dodano zadanie przygotowawcze na dziś
Signed in — syncing => Zalogowano, synchronizacja
Skipped for this day => Pominięto w tym dniu
Start with a time, like {}-{} or {}m => Zacznij od czasu, np. {}-{} albo {}m
Start with a time: {}-{} or {}m => Zacznij od czasu: {}-{} albo {}m
Start with a time, e.g. {}–{} Gym => Zacznij od godziny, np. {}–{} Siłownia
Name the block, e.g. {}–{} Gym => Nazwij blok, np. {}–{} Siłownia
That start time does not exist => Taka godzina początku nie istnieje
That end time does not exist => Taka godzina końca nie istnieje
Started => Rozpoczęto
Task added => Dodano zadanie
Task deleted => Usunięto zadanie
That category exists => Taka kategoria już jest
That file is not valid JSON => To nie jest poprawny plik JSON
That is not a calendar file. It should end with .ics => To nie jest plik kalendarza. Powinien kończyć się na .ics
That is still in the future => To jest jeszcze w przyszłości
That was a long one. Check the end time. => To był długi blok. Sprawdź godzinę końca.
The end has to be after the start => Koniec musi być po początku
This block is already longer than that => Ten blok jest już dłuższy
This device is out of storage — export your data in Settings => Brak miejsca na tym urządzeniu. Wyeksportuj dane w Ustawieniach
Transaction deleted => Usunięto transakcję
Unknown file — export from Life OS first => Nieznany plik. Najpierw zrób eksport z Life OS
Water goal reached => Cel wody osiągnięty
Week copied as text => Skopiowano tydzień jako tekst
Workout deleted => Usunięto trening
Write minutes, like {}, {}, {} => Wpisz minuty, np. {}, {}, {}
Already past {} minutes. Stop this block first. => Minęło już {} minut. Najpierw zakończ ten blok.
Imported {} items => Zaimportowano elementów: {}
Repeats on day {} of every month => Powtarza się {}. dnia miesiąca
Break over. Ready when you are. => Koniec przerwy. Możemy zaczynać.
Timetable updated => Zaktualizowano plan zajęć
{} added => Dodano: {}
{} copied => Skopiowano: {}
{} moved to today => Przeniesiono na dziś: {}
Moved to {} => Przeniesiono: {}
Planned for {} => Zaplanowano na {}
Added for {} => Dodano: {}
Added · {} => Dodano · {}
Done · back {} => Zrobione · wróci: {}
Notifications => Powiadomienia
{} of {} added => Dodano {} · {}
All day long => Cały dzień
Music => Muzyka
Music on => Muzyka włączona
Music off => Muzyka wyłączona
Sound and music => Dźwięk i muzyka
Language => Język
Music and sound effects => Muzyka i efekty dźwiękowe
Background music => Muzyka w tle
Slow night jazz, played live by the app. It never repeats the same way. => Powolny nocny jazz grany na żywo przez aplikację. Nigdy nie brzmi tak samo.
Music volume => Głośność muzyki
Sound effects => Efekty dźwiękowe
Soft notes in the same key as the music => Miękkie dźwięki w tej samej tonacji co muzyka
Effects volume => Głośność efektów
Vinyl crackle => Trzaski winylu
Saxophone => Saksofon
Rain => Deszcz
Listen => Posłuchaj
Volume => Głośność
Scroll to change the volume => Przewiń kółkiem, aby zmienić głośność
On => Włączone
Bigger => Większe
`);
}
if (PL) Object.assign(TR.d, { 'Sound & language': 'Dźwięk i język', 'More in Settings': 'Więcej w Ustawieniach', 'Next {}': 'Następne: {}', 'line only': 'tylko zdanie', 'Fun': 'Rozrywka' });
const GUIDE_PL = [
  ['Dziś', ['Pierścień to Twoje 24 godziny. Zewnętrzny pas to plan, wewnętrzny to prawdziwe skupienie, po jednym kolorze na rodzaj pracy.', 'Dodaj blok, pisząc <b>14:00–15:30 Siłownia</b>. Dopisz <b>codziennie</b>, <b>w dni robocze</b> lub <b>co tydzień</b>, aby się powtarzał.', 'Przeciągnij zadanie z lewej na pierścień, aby nadać mu godzinę.', 'Nastrój, energia i nawyki pod pierścieniem to jedno kliknięcie.', '<b>Plan zajęć</b> pod pierścieniem wczytuje zajęcia z pliku .ics, na przykład z USOSweb. Nowszy plik je zaktualizuje.', 'Kliknij blok, zadanie lub termin, aby go zmienić.']],
  ['Zadania', ['Pisz zwyczajnie: <b>raport pt 14:00 !1 #fizyka</b>. !1 to wysoki priorytet, # to tag.', '<b>codziennie</b>, <b>w każdy poniedziałek</b> lub <b>co miesiąc</b> sprawia, że zadanie wraca po ukończeniu.', 'Cztery kolumny: Dziś, Jutro, Później, Kiedyś. Pisz w tej, do której należy zadanie, albo przeciągnij kartę do innej.', '<b>Tematami</b> daje każdemu tagowi własną kartę, a <b>Gotowe</b> to historia. <b>← →</b> przełącza między nimi.', 'Kliknij małe paski na karcie, aby zobaczyć i odhaczyć kroki.', 'Na telefonie przesuń zadanie w prawo, aby je ukończyć, a w lewo, aby przenieść je na jutro.', 'Kliknij zadanie, aby zmienić datę, godzinę, kroki i notatki.']],
  ['Skupienie', ['Kliknij rodzaj pracy i czas rusza. Kliknij ponownie, aby zatrzymać na chwilę.', 'Robisz teraz coś innego? Kliknij to. Poprzedni blok zapisze się z godzinami, a następny ruszy.', 'Coś umknęło? Wpisz <b>9-10:30 nauka całki</b> lub <b>45 min programowanie</b>, przeciągnij po pierścieniu albo uzupełnij lukę.', '<b>Tydzień</b> pokazuje siedem dni obok siebie. Kopiuj daje tydzień jako tekst.', 'Kliknij blok, aby zmienić rodzaj, godziny lub notatkę.', 'Podczas sesji <b>Pełne skupienie</b> lub <b>Z</b> zostawia tylko zegar, muzykę i ciemność. <b>Esc</b> wraca do aplikacji.']],
  ['Dziennik', ['Wybierz księżyc dla nastroju, napisz jedno zdanie, dodaj tagi.', 'Kliknij dowolny dzień roku, aby otworzyć go w Archiwum.', 'Każdy miesiąc roku to pasmo wzgórz, a wyższe oznacza lepszy nastrój. Wskaż wzgórze, aby przeczytać dzień. <b>Miesiącami</b> daje każdemu miesiącowi własny obrazek. Pierścień i siatka są w Ustawieniach.', 'Nastrój i energia rysują dwie linie. Przełączaj 30 dni, 90 dni i cały rok.']],
  ['Archiwum', ['Pamiętnik czyta się jak książkę: zdanie z każdego dnia i to, co się działo. Kliknij dzień, a cała jego historia pojawi się po prawej.', 'W widoku miesiąca i roku w jaśniejsze dni działo się więcej. Kolory mówią co.', 'Wyszukiwarka przegląda wszystko, co zostało zapisane.', '<b>Co pokazywać</b> pomija to, czego nie chcesz tu widzieć, np. finanse lub ciało. Nic nie jest usuwane.', 'W Galaktyce kółko myszy przybliża, a przytrzymanie przesuwa. Podwójne kliknięcie wraca do całości.']],
  ['Finanse', ['Dodaj wydatek w dwóch krokach: kwota, kategoria. Znane opisy same wybiorą kategorię.', 'Otwórz transakcję i włącz <b>Powtarzaj co miesiąc</b> dla czynszu lub subskrypcji.', 'Kliknij saldo, aby zgadzało się z bankiem.']],
  ['Kalendarz', ['<b>Dzień</b> to pierścień dowolnego dnia, z planem po lewej i dziennikiem skupienia po prawej. Kliknij datę, aby wybrać z całego miesiąca.', 'Ten sam pierścień dla dowolnego dnia. Kręć nad nim kółkiem myszy, <b>chwyć go i obróć</b> albo naciśnij <b>← →</b>, aby przejść w przeszłość lub przyszłość.', 'Plan jest po lewej, a skupienie po prawej. Wskaż wiersz, a zaświeci się na pierścieniu.', '<b>Narysuj blok</b>: naciśnij puste miejsce na zewnętrznym pierścieniu i pociągnij. Wewnętrzny zapisuje skupienie. Pociągnij koniec bloku, aby go wydłużyć.', 'Rząd na dole to dni: kliknij jeden, przewiń albo przeskocz o tydzień przyciskami <b>« »</b>. Przycisk z miesiącem otwiera cały miesiąc do wyboru.', 'Chwyć wydarzenie na pierścieniu i przeciągnij je na inną godzinę. Palcem najpierw przytrzymaj przez chwilę.', 'Wydarzenia o tej samej porze leżą obok siebie. Wypełnione to plan, obrys to zadanie z godziną.', 'Każde wydarzenie ma własny kolor. Kliknij je, aby wybrać inny.', 'Dzień, Koło tygodnia, Tydzień i Miesiąc pokazują Twój czas. Połącz się z kimś, a zobaczysz oba kalendarze: kolor należy do wydarzenia, a faktura do osoby. Twoje jest gładkie, drugiej osoby w paski, a wspólne pół na pół.', 'Na tablecie koło tygodnia jest półkolem: przewijaj dni albo obracaj pierścień, a poruszą się razem. W Ustawieniach, w sekcji Wygląd, włączysz je też na komputerze.', 'Pociągnij po pustym miejscu, aby narysować blok. Białe łuki to godziny, w których oboje macie wolne.', 'Otwórz blok i włącz <b>Razem</b>: pojawi się w drugim kalendarzu, gdzie można go przyjąć lub nie.', 'Udostępniane są tylko godziny, a w <b>Udostępnianiu</b> wybierasz, co widzi druga osoba.']],
  ['Telefon i powiadomienia', ['Przesuń kartę, aby zmienić dzień, pociągnij panel w dół, aby go zamknąć, a resztę znajdziesz pod <b>Więcej</b>.', 'Ustawienia, Powiadomienia: każde urządzenie ma własny przełącznik i własne tematy.']],
  ['Cele i nawyki', ['<b>Zrobione</b> to prawdziwy postęp, a <b>Czas</b> to ile czasu już minęło. To dwa osobne paski, bo samo czekanie nie jest postępem.', 'Nawyki mają własną zakładkę. Jedno kliknięcie na dziś, a zapomniany dzień można uzupełnić.', 'Ciało i Finanse są na początku ukryte. Włączysz je w Ustawieniach, w sekcji Zakładki.', 'Każdy cel to szlak. Kliknij kamień, gdy krok jest zrobiony, a flaga będzie bliżej.', 'Procent celu może iść za <b>czasem</b> między początkiem a końcem, za <b>krokami</b>, za <b>liczbą</b>, np. 22 z 24 książek, albo ustawiasz go <b>ręcznie</b>.', 'Cienka biała kreska na szlaku to miejsce, w którym według kalendarza powinien być cel. Strzałka obok kroku robi z niego zadanie na dziś.']],
  ['Studia i egzaminy', ['Dodaj przedmiot, a sam znajdzie swoje zajęcia, zadania i godziny skupienia po nazwie. Plan zajęć nazywa go inaczej? Wpisz tę nazwę w przedmiocie.', 'Dodaj egzamin i potrzebne godziny. Aplikacja rozłoży je na wolne dni, a jedno kliknięcie wstawi je do kalendarza.', 'Godziny liczą się same, gdy skupiasz się na przedmiocie.']],
  ['Zaplanuj dzień', ['Przycisk nad pierścieniem bierze zadania, egzaminy i cele i układa je w wolnym czasie. Usuń to, czego nie chcesz, zmień długość i naciśnij przycisk na dole. Wcześniej nic się nie zmienia.', 'Uczy się, w jakich godzinach zwykle pracujesz w skupieniu, i tam daje ważne rzeczy.']],
  ['Kopia zapasowa', ['Raz dziennie aplikacja zapisuje na tym urządzeniu kopię wszystkiego. W Ustawieniach, w sekcji Twoje dane, otworzysz wybrany dzień i przywrócisz to, co zostało usunięte lub zmienione.', 'Na komputerze może też codziennie zapisywać plik w wybranym folderze, np. w OneDrive.']],
  ['Przegląd tygodnia', ['W niedzielę i poniedziałek nad zadaniami pojawia się zaproszenie do przeglądu: co się udało, gdzie poszło skupienie i co zostało otwarte.', 'Otwarte zadania przeniesiesz na następny tydzień jednym kliknięciem i wybierzesz <b>jedną rzecz</b> na ten tydzień. Czeka nad zadaniami.', 'Otworzysz go też w widokach tygodnia w Kalendarzu albo przez <b>Ctrl K</b>, „przegląd”.']],
  ['Klawiatura i mysz', ['<b>Ctrl K</b> szybki pasek: dodaj, przejdź, zacznij, szukaj', '<b>1–9</b> lub <b>Q E</b> zmienia zakładki, <b>N</b> nowy wpis, <b>Esc</b> zamyka', '<b>W A S D</b> lub strzałki chodzą po stronie, <b>Enter</b> otwiera, <b>Spacja</b> odhacza', '<b>Spacja</b> w Skupieniu włącza i zatrzymuje czas', '<b>M</b> muzyka, <b>F</b> pełny ekran, <b>Z</b> pełne skupienie', 'Kółko zmienia zakładki, dni, miesiące i głośność. Puste miejsce listy można chwycić i przesunąć.']],
];
const TOUR_PL = [
  ['today', '.h-orbit', 'Twój dzień', 'Pierścień to 24 godziny. Pas zewnętrzny to plan, wewnętrzny to prawdziwe skupienie. Nastrój, energia i nawyki są tuż pod nim. Blok dodasz na dole, np. „14:00–15:30 Siłownia”.'],
  ['today', '.h-tasks', 'Zadania na dziś', 'Wpisz „raport pt 14:00 !1”, a data, godzina i priorytet ustawią się same. Przeciągnij zadanie na pierścień, aby je zaplanować.'],
  ['calendar', '.dy-c', 'Dowolny dzień', 'Kręć kółkiem, aby zmieniać dni. Naciśnij puste miejsce pierścienia i pociągnij, aby narysować blok. Po lewej jest plan, po prawej dziennik skupienia.'],
  ['calendar', '#view .segs:has([data-act="c-view"])', 'Jeden kalendarz dla dwojga', 'Dzień, tydzień lub miesiąc jako koło albo siatka. Połącz się z kimś bliskim, a zobaczysz oba dni naraz.'],
  ['tasks', '.kbb', 'Wszystko na jednej tablicy', 'Wpisz zadanie w kolumnie, do której należy, albo je tam przeciągnij. Słowa jak „14:00 !1 #laboratorium” są rozumiane.'],
  ['tasks', '.ktop', 'Zacznij tutaj', 'Jedno zadanie warte zrobienia teraz. Po lewej przełączasz dni, tematy i to, co gotowe.'],
  ['goals', '.gp-g', 'Cele to szlaki', 'Każdy kamień to krok. Kliknij następny, gdy jest gotowy, a flaga będzie bliżej.'],
  ['study', '.gp-g', 'Wszystko o przedmiocie', 'Najbliższe zajęcia, oceny, godziny skupienia, zadania i egzamin na jednej karcie.'],
  ['study', '.sy-e', 'Egzaminy planowane od końca', 'Podaj datę i potrzebne godziny. Aplikacja rozłoży je na wolne dni.'],
  ['habits', '.gp-w', 'Nawyki', 'Jedno kliknięcie na dziś. Pierścień wokół przycisku to tydzień, a obok uzupełnisz zapomniany dzień.'],
  ['focus', '.fx-l', 'Jedno kliknięcie', 'Kliknij to, co robisz, i czas rusza. Kliknij coś innego, a poprzedni blok się zapisze.'],
  ['focus', '.fx-c', 'Od kiedy do kiedy', 'Gruby pierścień to praca, cienki to plan. Przeciągnij po nim, aby dopisać to, co umknęło.'],
  ['focus', '.fx-r', 'Dziennik skupienia', 'Każdy blok z początkiem i końcem. Wpisz „9-10:30 nauka całki”, aby dodać go ręcznie.'],
  ['money', '.m-add', 'Finanse', 'Kwota, kategoria, gotowe. Otwórz transakcję, aby powtarzała się co miesiąc.'],
  ['journal', '.j-today', 'Jedno zdanie dziennie', 'Wybierz księżyc dla nastroju i napisz jedno szczere zdanie.'],
  ['journal', '.j-year', 'Rok jak góry', 'Każde pasmo to miesiąc, a wyższe oznacza lepszy nastrój. Wskaż wzgórze, aby przeczytać dzień.'],
  ['vault', '.vp-m', 'Każdy przeżyty dzień', 'Czytaj jak książkę. Kliknij dzień, aby zobaczyć go całego po prawej.'],
  ['vault', '.vp-s', 'Znajdź wszystko', 'Zadania, zdania, zakupy, sesje: jedno pole przeszukuje całość.'],
  [null, '#qkBtn', 'Szybki pasek', 'Naciśnij Ctrl K w dowolnym miejscu, aby dodać zadanie lub wydatek, zmienić zakładkę albo szukać.'],
  [null, '#musBtn', 'Muzyka i dźwięki', 'Kliknij, aby włączyć lub wyłączyć muzykę. Wskaż, aby wybrać styl i głośność.'],
  [null, '.gear', 'Po Twojemu', 'Zakładki, kolory, tło, język i dźwięk są w Ustawieniach. Ten przewodnik też tam jest.'],
];
if (PL) Object.assign(TR.d, { 'Comes back': 'Wraca po ukończeniu', 'Feeling {}': 'Nastrój: {}', 'completed': 'ukończone', 'open task': 'otwarte zadanie' });
if (PL) Object.assign(TR.d, {
  'Log': 'Zapis', 'overlaps {}': 'pokrywa się: {}', 'tap to add {}': 'kliknij, aby dodać {}', 'slept': 'snu', 'Working on': 'Teraz robię', 'planned {}–{}': 'plan {}–{}', 'daily budget': 'budżet dzienny',
  'Completed: {}': 'Ukończone: {}', 'Deadline: {}': 'Termin: {}', 'Deadline met: {}': 'Termin dotrzymany: {}', 'New goal: {}': 'Nowy cel: {}', 'Milestone: {}': 'Kamień milowy: {}', 'Goal achieved: {}': 'Cel osiągnięty: {}',
  'habit done': 'nawyk zrobiony', 'income': 'przychód', 'balance adjusted': 'korekta salda', 'one line': 'jedno zdanie', 'missed': 'nie zrobione', 'due': 'termin', 'achieved': 'osiągnięty', 'once': 'raz',
  '{} more than {} by now': '{} więcej niż miesiąc temu', '{} less than {} by now': '{} mniej niż miesiąc temu', '{} more than {}': '{} więcej niż miesiąc wcześniej', '{} less than {}': '{} mniej niż miesiąc wcześniej',
  'Demo mode is on, so an import here is only a try-out and is not saved. Turn Demo off first to keep it.': 'Demo jest włączone, więc import jest tylko próbą i się nie zapisze. Najpierw wyłącz Demo.',
  'study, robot, home…': 'nauka, robot, dom…', 'What was it? (optional)': 'Co to było? (opcjonalnie)', 'Nothing here yet. Drop a task here or add one above.': 'Jeszcze nic tu nie ma. Upuść tu zadanie albo dodaj je powyżej.',
  'All milestones done': 'Wszystkie kamienie milowe gotowe', 'No milestones yet': 'Brak kamieni milowych', 'add steps, or set progress by hand': 'dodaj kroki albo ustaw postęp ręcznie', '{} of {} — progress follows them': '{} z {}, postęp idzie za nimi', 'Nothing found. Try a shorter word.': 'Nic nie znaleziono. Spróbuj krótszego słowa.',
  'Write something about this day': 'Napisz coś o tym dniu', 'Open the timeline': 'Otwórz oś czasu',
});
if (PL) Object.assign(TR.d, {
  'Remove “{}”? Its {} blocks stay, without a type.': 'Usunąć „{}”? Bloki ({}) zostaną, bez rodzaju.', 'Delete “{}”? Its past expenses keep their category name.': 'Usunąć „{}”? Dawne wydatki zachowają nazwę kategorii.',
  'Add a category below.': 'Dodaj kategorię poniżej.', 'Add a habit to start tracking.': 'Dodaj nawyk, aby zacząć.', 'Import a newer file when the next plan is out.': 'Wczytaj nowszy plik, gdy pojawi się następny plan.', 'No deadlines. Add one below.': 'Brak terminów. Dodaj pierwszy poniżej.', 'No plan yet.': 'Brak planu.',
  'Nothing due today. Pick something below or add a task.': 'Na dziś nic. Wybierz coś poniżej albo dodaj zadanie.', 'Nothing logged yet. Pick a type, minutes, then +.': 'Jeszcze nic nie zapisano. Wybierz rodzaj, minuty, potem +.', 'Pick a moon and your energy for a few days, and two lines will draw themselves here.': 'Wybieraj księżyc i energię przez kilka dni, a dwie linie narysują się tu same.', 'Tag your days to see patterns.': 'Taguj dni, aby zobaczyć wzory.',
  'Focusing on “{}”': 'Praca nad: „{}”', 'Started: {}': 'Rozpoczęto: {}', '{} of {} saved': 'Zapisano {} · {}', '{} of {} saved · {}–{}': 'Zapisano {} · {} · {}–{}', '{} of {} saved. Now: {}': 'Zapisano {} · {}. Teraz: {}',
  '{} of {} added': 'Dodano {} · {}', 'Habit “{}” deleted': 'Usunięto nawyk „{}”', '“{}” done': '„{}” gotowe', 'Added · every day': 'Dodano · codziennie', 'Workout logged': 'Zapisano trening',
});
if (PL) ['drained', 'low', 'okay', 'good', 'charged'].forEach(e => { TR.d['Energy: ' + e] = 'Energia'; });
if (PL) Object.assign(TR.d, {
  // music and sounds
  'Midnight jazz': 'Nocny jazz', 'electric piano, brushes and a sleepy saxophone': 'pianino elektryczne, miotełki i senny saksofon', 'Smoky noir': 'Zadymiony noir', 'slow blues with a muted trumpet': 'wolny blues z przytłumioną trąbką',
  'Blue club': 'Niebieski klub', 'walking bass, ride cymbal and a vibraphone': 'kroczący bas, talerz i wibrafon', 'Bossa café': 'Kawiarnia bossa', 'soft guitar, shaker and a flute': 'miękka gitara, shaker i flet',
  'Lo-fi study': 'Lo-fi do nauki', 'dusty keys over a lazy beat': 'zakurzone klawisze i leniwy rytm', 'Rainy piano': 'Deszczowe pianino', 'one piano, no drums': 'samo pianino, bez perkusji', 'Deep space': 'Głęboki kosmos', 'long quiet chords for hard thinking': 'długie, ciche akordy do myślenia',
  'Soft keys': 'Miękkie klawisze', 'the electric piano of the band': 'pianino elektryczne zespołu', 'Wood': 'Drewno', 'marimba and little knocks': 'marimba i lekkie stuknięcia', 'Glass': 'Szkło', 'clear bells': 'czyste dzwonki', 'Drops': 'Krople', 'water in a quiet room': 'woda w cichym pokoju',
  'Synth': 'Syntezator', 'round and electronic': 'okrągłe i elektroniczne', 'Typewriter': 'Maszyna do pisania', 'dry clicks, hardly any notes': 'suche kliknięcia, prawie bez nut',
  'Played live by the app, so it never repeats the same way.': 'Aplikacja gra ją na żywo, więc nigdy nie powtarza się tak samo.', 'Choose by the time of day': 'Wybieraj według pory dnia', 'A different style for the morning, afternoon, evening and night': 'Inny styl rano, po południu, wieczorem i w nocy',
  'In the full screen focus mode': 'W trybie pełnego skupienia', 'The music can change by itself while you work': 'Muzyka może sama się zmienić, gdy pracujesz', 'Same as always': 'Ta sama co zwykle', 'Solos': 'Solówki', 'Saxophone, trumpet, vibraphone or flute, depending on the style': 'Saksofon, trąbka, wibrafon lub flet, zależnie od stylu',
  'They play in the same key as the music': 'Grają w tej samej tonacji co muzyka', 'Clicks and moves': 'Kliknięcia i ruchy', 'Finishing and saving': 'Ukończenie i zapis', 'Music style': 'Styl muzyki', 'by the time of day': 'według pory dnia', 'Previous style': 'Poprzedni styl', 'Next style': 'Następny styl', 'Night': 'Noc',
  // looks
  'My looks': 'Moje wyglądy', 'Change anything below until you like it, then save it here under a name.': 'Zmień poniżej, co chcesz, a potem zapisz to tutaj pod własną nazwą.', 'Name this look…': 'Nazwij ten wygląd…', 'Name this look': 'Nazwij ten wygląd', 'Name of this look': 'Nazwa wyglądu', 'Save current look': 'Zapisz obecny wygląd',
  'In use': 'W użyciu', 'Use': 'Użyj', 'Update': 'Zaktualizuj', 'Save what you see now under this name': 'Zapisz pod tą nazwą to, co widzisz teraz', 'Delete this look': 'Usuń ten wygląd', 'Look deleted': 'Usunięto wygląd', 'Your look now matches what you see': 'Wygląd zapisany tak, jak teraz widzisz', 'Give your look a name': 'Nadaj wyglądowi nazwę',
  'That is a lot of looks. Delete one first.': 'To już dużo wyglądów. Najpierw usuń któryś.', 'Saved, but only until the demo ends': 'Zapisano, ale tylko do końca demo', '“{}” updated': 'Zaktualizowano „{}”', '“{}” saved': 'Zapisano „{}”',
  'Deep ocean': 'Głęboki ocean', 'Pine forest': 'Sosnowy las', 'Plum night': 'Śliwkowa noc', 'Red wine': 'Czerwone wino', 'Dusty rose': 'Przydymiony róż', 'Winter sky': 'Zimowe niebo', 'Old gold': 'Stare złoto', 'Electric': 'Elektryczny',
  'Ocean': 'Ocean', 'Forest': 'Las', 'Plum': 'Śliwka', 'Wine': 'Wino', 'Rose': 'Róż', 'Slate': 'Łupek', 'Gold': 'Złoto', 'Indigo': 'Indygo',
  'Moves with the music': 'Ruch w rytm muzyki', '{} is still. {} jumps on every beat.': '{} to spokój, {} to skok przy każdym uderzeniu.', 'Dim what is already over': 'Przyciemniaj to, co minęło', 'Finished blocks of today get paler': 'Zakończone bloki dnia bledną', 'Record': 'Płyta', 'Hills': 'Wzgórza',
  // tasks
  'Up next': 'Teraz', 'First that day': 'Pierwsze tego dnia', 'Start focusing': 'Zacznij pracę', 'Do it today': 'Zrób dziś', 'Another one': 'Inne', 'All done. Well played.': 'Wszystko zrobione. Brawo.', 'This day is behind you': 'Ten dzień już minął', 'A free day': 'Wolny dzień', 'Drop a task on this day, or leave it empty.': 'Upuść tu zadanie albo zostaw dzień pusty.',
  'All done': 'Wszystko zrobione', 'Nothing was left open': 'Nic nie zostało', 'Nothing planned': 'Nic w planie', 'Enjoy it, or pull something in.': 'Odpocznij albo przeciągnij coś tutaj.', 'Write a task below, or drop one here.': 'Wpisz zadanie poniżej albo upuść je tutaj.', 'This week': 'Ten tydzień', 'Next week': 'Następny tydzień', 'Last week': 'Zeszły tydzień', 'In {} weeks': 'Za {} tyg.', '{} weeks ago': '{} tyg. temu',
  '{} open': 'otwarte: {}', '{} done': 'zrobione: {}', '{} left': 'zostało: {}', '{} planned': 'plan: {}', '{} finished': 'ukończono: {}', '{} spent so far': 'dotąd {}', 'quiet': 'spokój', 'free': 'wolne', '{} of {}': '{} z {}', 'Waiting': 'Czeka', 'whenever you like': 'kiedy chcesz', 'Drop a task here to take its date away.': 'Upuść tu zadanie, aby zdjąć z niego datę.', 'Before this week': 'Przed tym tygodniem', 'The week after': 'Tydzień później',
  'Add for today…': 'Dodaj na dziś…', 'Add for this day…': 'Dodaj na ten dzień…', 'Add for today… lab report {} !{}': 'Dodaj na dziś… raport {} !{}', 'Add for this day… lab report {} !{}': 'Dodaj na ten dzień… raport {} !{}', 'An idea for someday…': 'Pomysł na kiedyś…', 'New task without a date': 'Nowe zadanie bez daty', 'Search all tasks…': 'Szukaj w zadaniach…', 'Search all tasks': 'Szukaj w zadaniach', 'Nothing matches. Try another word.': 'Brak wyników. Spróbuj innego słowa.',
  'Go to a day': 'Przejdź do dnia', 'Week before': 'Poprzedni tydzień', 'Week after': 'Następny tydzień', 'Move all to today': 'Przenieś na dziś', 'was due {}': 'termin: {}', 'Colour of {}': 'Kolor: {}', 'Colour of #{}': 'Kolor #{}', 'Show {} done': 'Pokaż zrobione ({})', 'Hide {} done': 'Ukryj zrobione ({})',
  // full focus
  'Full focus': 'Pełne skupienie', 'only the timer and the music': 'tylko zegar i muzyka', 'Only the timer, the music and the dark (Z)': 'Tylko zegar, muzyka i ciemność (Z)', 'Start a focus session first': 'Najpierw zacznij sesję skupienia', 'Well done': 'Dobra robota', 'saved': 'zapisano', 'Finish and save': 'Zakończ i zapisz', 'Music off': 'Wyłącz muzykę', 'Music on': 'Włącz muzykę', 'Back to the app': 'Wróć do aplikacji', 'Less than a minute, so nothing was saved': 'Mniej niż minuta, więc nic nie zapisano', 'Click for sound': 'Kliknij, aby włączyć dźwięk', 'Paused': 'Pauza',
  // journal and vault
  'No sentence that day': 'Bez zdania tego dnia', 'No moods yet. Pick a moon and the first hill starts to grow.': 'Jeszcze bez nastrojów. Wybierz księżyc, a wyrośnie pierwsze wzgórze.', 'higher means better': 'wyżej znaczy lepiej', 'a great day': 'świetny dzień', 'Diary': 'Pamiętnik', 'Today is still being written': 'Dzisiejszy dzień wciąż się pisze', '{} · a quiet day': '{} · spokojny dzień', '{}–{} · {} quiet days': '{}–{} · spokojne dni: {}', 'a quiet day': 'spokojny dzień', '{} quiet days': 'spokojne dni: {}',
  'goal step': 'krok do celu', 'deadline': 'termin', 'By subject': 'Tematami', 'By time': 'Godzinami', 'Nothing was logged in this month.': 'W tym miesiącu nic nie zapisano.', 'Demo mode: nine months of sample data': 'Tryb demo: dziewięć miesięcy przykładowych danych', 'Your own data is back': 'Twoje dane wróciły',
});
if (PL) Object.assign(TR.d, {
  // tasks, December 27
  'What needs to be done?': 'Co jest do zrobienia?', 'Pick a day': 'Wybierz dzień', 'Do this next': 'Zrób teraz', 'Next seven days': 'Następne siedem dni', 'Show only': 'Pokaż tylko', '! Important': '! Ważne', 'Important': 'Ważne', 'Toggle step': 'Przełącz krok', 'Remove step': 'Usuń krok', 'Tag': 'Tag', 'let us go': 'do dzieła', 'all clear': 'czysto', 'nothing yet': 'jeszcze nic', 'ideas wait here': 'tu czekają pomysły', 'finished tasks': 'ukończone zadania',
  'All done for today': 'Na dziś wszystko', 'Enjoy it, or take something from tomorrow.': 'Odpocznij albo weź coś z jutra.', 'Write a task above. That is all it takes.': 'Wpisz zadanie powyżej. To wszystko.', 'Well done. Nothing left.': 'Dobra robota. Nic nie zostało.', 'Your list is empty': 'Lista jest pusta', 'Add the first task and it appears here.': 'Dodaj pierwsze zadanie, a pojawi się tutaj.', 'Moved to someday': 'Przeniesiono na kiedyś', '{} of {} done': 'zrobione {} z {}', '{} done today': 'dziś zrobione: {}', 'Moved to tomorrow': 'Przeniesiono na jutro', 'Moved to today': 'Przeniesiono na dziś', 'Moved to {}': 'Przeniesiono: {}', 'Later': 'Później',
  // goals
  'That is {}%. Mark the goal as achieved?': 'To {}%. Oznaczyć cel jako osiągnięty?', 'Less progress': 'Mniej postępu', 'More progress': 'Więcej postępu', 'A new goal…': 'Nowy cel…', 'A new habit…': 'Nowy nawyk…', 'New habit': 'Nowy nawyk', 'Next step': 'Następny krok', 'Every step is done': 'Każdy krok zrobiony', 'Move it by hand': 'Przesuń ręcznie', 'Write it below. Then add a few small steps, and the trail draws itself.': 'Wpisz go poniżej. Dodaj potem kilka małych kroków, a szlak narysuje się sam.', 'Last seven days': 'Ostatnie siedem dni', 'every one done': 'wszystkie zrobione', '{} in a row': '{} z rzędu', '{} active': 'aktywne: {}', '{} achieved': 'osiągnięte: {}', 'week {}%': 'tydzień {}%', '{} weeks': '{} tyg.', 'Your first goal': 'Twój pierwszy cel', 'no streak yet': 'jeszcze bez serii',
  // drawing
  'New block': 'Nowy blok', '+ New block': '+ Nowy blok', 'Pick a time': 'Wybierz godzinę', 'Focus that day': 'Skupienie tego dnia',
  // calendar
  'Week circle': 'Koło tygodnia', 'Week': 'Tydzień', 'Together': 'Razem', 'together': 'razem', '{} together': '{} razem', 'Only me': 'Tylko ja', 'Both': 'Oboje', 'you': 'Ty', 'You': 'Ty', 'That day': 'Tego dnia', 'Free': 'Wolne', 'Free {}–{}': 'Wolne {}–{}', 'Free together': 'Wspólny wolny czas', 'no time left': 'już nic', 'nothing more today': 'dziś już nic', 'until {}': 'do {}', 'next {} {}': 'potem {} {}', 'focusing for {}': 'w skupieniu od {}', 'Free now': 'Teraz wolne',
  'You two': 'Wy dwoje', 'Say hi': 'Pomachaj', 'Send a small hello': 'Wyślij małe cześć', 'Sharing': 'Udostępnianie', 'Better with two': 'We dwoje lepiej', 'Connect with someone close. You see each other’s plans and focus here, find free time together and plan things for both of you.': 'Połącz się z kimś bliskim. Zobaczycie tu nawzajem swoje plany i skupienie, znajdziecie wspólny wolny czas i zaplanujecie coś razem.', 'Connect someone': 'Połącz z kimś',
  'Nothing planned together yet. Pick a free time below.': 'Nic wspólnego w planie. Wybierz wolny czas poniżej.', 'Both of you are free': 'Oboje macie wolne', 'You are free': 'Masz wolne', 'No longer gap in the next days.': 'W najbliższych dniach nie ma dłuższej przerwy.', 'Plan': 'Plan', 'I am in': 'Będę', 'Cannot': 'Nie mogę', 'I cannot make it': 'Nie dam rady', 'If you cannot make it, it disappears from your own day.': 'Jeśli nie dasz rady, zniknie z Twojego dnia.', 'Nothing here yet. Hold a finger on the ring and pull to draw a block.': 'Jeszcze nic. Przytrzymaj palec na pierścieniu i pociągnij, aby narysować blok.',
  '{} planned this for both of you': '{} planuje to dla was obojga', 'This is in the calendar of {}': 'To jest w kalendarzu: {}', 'Only {} can change it.': 'Zmienić to może tylko {}.', 'Shows up in the calendar of {} too': 'Pojawi się też w kalendarzu: {}', 'Waiting for an answer from {}': 'Czeka na odpowiedź: {}', '{} is coming': '{} będzie', '{} cannot make it': '{} nie da rady', 'Connected. {} has not opened the app since then.': 'Połączono. Aplikacja nie była jeszcze otwarta ({}).', 'your time and the time of someone close, together': 'Twój czas i czas kogoś bliskiego, razem',
  // connecting
  'Connect two calendars': 'Połącz dwa kalendarze', 'You both keep your own app. Only this tab is shared.': 'Każde z was ma swoją aplikację. Wspólna jest tylko ta zakładka.', 'Sign in first, so the app knows who is who. The other person needs an own account too.': 'Najpierw się zaloguj, aby aplikacja wiedziała, kto jest kim. Druga osoba też potrzebuje własnego konta.', 'You invite': 'Zapraszasz', 'You got a code': 'Masz kod', 'Make a code and give it to the other person.': 'Utwórz kod i podaj go drugiej osobie.', 'Make a code': 'Utwórz kod', 'Send it': 'Wyślij', 'Works once, for {} hours. This page notices by itself when it is used.': 'Działa raz, przez {} godziny. Ta strona sama zauważy, że został użyty.', 'Code': 'Kod', 'Connect': 'Połącz', 'What you share': 'Co udostępniasz', 'What you will share': 'Co będziesz udostępniać',
  'Only times go to the other person. Journal, tasks, goals and money are never shared.': 'Druga osoba dostaje tylko godziny. Dziennik, lista zadań, cele i finanse nigdy nie są udostępniane.', 'Names of your blocks': 'Nazwy bloków', 'Off means the other person only sees that you are busy': 'Po wyłączeniu widać tylko, że czas jest zajęty', 'Your focus sessions': 'Twoje sesje skupienia', 'Times and types of work, not what you wrote': 'Godziny i rodzaje pracy, bez Twoich notatek', 'When you are focusing right now': 'To, że teraz się skupiasz', 'Tasks that have a time': 'Zadania z godziną', 'Your colour': 'Twój kolor', 'This is how you look in both calendars': 'Tak wyglądasz w obu kalendarzach',
  'A made-up person, only for the demo': 'Zmyślona osoba, tylko na potrzeby demo', 'Connected. Waiting for the first times…': 'Połączono. Czekam na pierwsze godziny…', 'Calendar updated {} {}': 'Kalendarz z: {} {}', 'Calendar updated today {}': 'Kalendarz zaktualizowany dziś o {}', 'Calendar updated yesterday {}': 'Kalendarz zaktualizowany wczoraj o {}', 'Disconnect': 'Rozłącz', 'You are connected': 'Połączono', 'Disconnected. Nobody sees your calendar now.': 'Rozłączono. Nikt nie widzi teraz Twojego kalendarza.', 'Stop sharing calendars with {}? You both stop seeing each other at once.': 'Przestać udostępniać kalendarz ({})? Oboje od razu przestaniecie widzieć się nawzajem.', 'Code copied': 'Skopiowano kod', 'Message copied, send it to your person': 'Skopiowano wiadomość, wyślij ją drugiej osobie', 'The code has {} letters and numbers': 'Kod ma {} liter i cyfr',
  'The server is not prepared for sharing yet.': 'Serwer nie jest jeszcze przygotowany do udostępniania.', 'That code does not work. It may be used up or older than a day.': 'Ten kod nie działa. Mógł być już użyty lub ma ponad dzień.', 'This is your own code. The other person has to type it.': 'To Twój własny kod. Musi go wpisać druga osoba.', 'One of you is already connected with someone.': 'Jedno z was jest już z kimś połączone.', 'You are offline': 'Brak połączenia z internetem', 'Sent': 'Wysłano', '{} will see a small hello': '{} zobaczy małe cześć', '{} is thinking of you': '{} myśli o Tobie', '{} planned something together': '{} planuje coś razem', 'Your person': 'Druga osoba',
  // notifications
  'Notifications': 'Powiadomienia', 'Every device has its own switch, so the phone can speak while the computer stays quiet.': 'Każde urządzenie ma własny przełącznik, więc telefon może się odzywać, a komputer milczeć.', 'This device': 'To urządzenie', 'Name of this device': 'Nazwa tego urządzenia', 'Notifications on this device': 'Powiadomienia na tym urządzeniu', 'Your other devices': 'Twoje inne urządzenia', 'Forget this device': 'Zapomnij to urządzenie', 'Show me one': 'Pokaż przykład', 'Open Life OS on your phone, sign in and turn notifications on there. It then shows up here too.': 'Otwórz Life OS na telefonie, zaloguj się i włącz tam powiadomienia. Wtedy pojawi się też tutaj.', 'Times': 'Godziny', 'Before a planned block': 'Przed zaplanowanym blokiem', 'At the start': 'Na początku',
  'Planned blocks': 'Zaplanowane bloki', 'a few minutes before they start': 'kilka minut przed początkiem', 'Tasks with a time': 'Zadania z godziną', 'when it is time': 'o tej godzinie', 'the day before and on the day, at {}': 'dzień wcześniej i tego dnia, o {}', 'Focus timer': 'Minutnik', 'when a timer or a break is over': 'gdy minie czas lub przerwa', 'at {}, if some are still open': 'o {}, jeśli któreś zostały', 'at {}, if the day has no line yet': 'o {}, jeśli dzień nie ma jeszcze zdania', 'a hello, a plan together, an answer': 'pozdrowienie, wspólny plan, odpowiedź',
  'Demo mode is on. Turn it off first.': 'Tryb demo jest włączony. Najpierw go wyłącz.', 'On an iPhone or iPad first add Life OS to the Home Screen: Share, then Add to Home Screen. Open it from there and come back here.': 'Na iPhonie lub iPadzie najpierw dodaj Life OS do ekranu początkowego: Udostępnij, potem Do ekranu początkowego. Otwórz stamtąd i wróć tutaj.', 'Blocked by the system or the browser. Allow notifications for Life OS there first.': 'Zablokowane przez system lub przeglądarkę. Najpierw zezwól tam na powiadomienia Life OS.', 'Off on this device': 'Wyłączone na tym urządzeniu', 'On for this device': 'Włączone na tym urządzeniu', 'On, also when the app is closed': 'Włączone, także gdy aplikacja jest zamknięta', 'On. The Windows app shows them inside its own window, with a sound, while it is running.': 'Włączone. Aplikacja Windows pokazuje je w swoim oknie, z dźwiękiem, gdy działa.', 'On while the app is open. Sign in to get them when it is closed.': 'Włączone przy otwartej aplikacji. Zaloguj się, aby działały też po zamknięciu.', 'On while the app is open. The server part is not ready yet.': 'Włączone przy otwartej aplikacji. Część serwerowa nie jest jeszcze gotowa.',
  'Notifications are blocked for this app in the system settings': 'Powiadomienia tej aplikacji są zablokowane w ustawieniach systemu', 'Notifications are on for this device': 'Powiadomienia są włączone na tym urządzeniu', 'On, while the app is open on this device': 'Włączone, gdy aplikacja jest otwarta na tym urządzeniu', 'Could not reach the server': 'Brak połączenia z serwerem', 'Windows app': 'Aplikacja Windows', 'Windows browser': 'Przeglądarka Windows', 'Android phone': 'Telefon Android', 'Android tablet': 'Tablet Android', 'Computer': 'Komputer',
  // phone
  'More': 'Więcej', 'Everything': 'Wszystko', 'Account': 'Konto', 'Not signed in': 'Bez logowania', 'Next style': 'Następny styl', 'Change': 'Zmień',
  // focus and music
  'Change the colour': 'Zmień kolor', 'Tap a dot to change its colour. Rename freely, old blocks follow.': 'Kliknij kropkę, aby zmienić kolor. Nazwy też można zmieniać, stare bloki pójdą za nimi.',
  'Chill study': 'Spokojna nauka', 'warm keys, a soft beat and a little guitar hook': 'ciepłe klawisze, miękki rytm i mały motyw gitary', 'Golden hour': 'Złota godzina', 'picked guitar, shaker and a slow piano melody': 'gitara, shaker i powolna melodia pianina', 'Window seat': 'Miejsce przy oknie', 'lo-fi with a sleepy guitar and a round bass': 'lo-fi z senną gitarą i okrągłym basem', 'Slow lo-fi': 'Wolne lo-fi', 'the lo-fi beat, slower and softer': 'rytm lo-fi, wolniej i miękcej', 'Cloud nine': 'Siódme niebo', 'wide chords, small bells and a heartbeat': 'szerokie akordy, dzwonki i bicie serca', 'Half asleep': 'Półsen', 'felt piano and tape, almost no drums': 'filcowe pianino i taśma, prawie bez perkusji',
  'This tab could not be drawn': 'Nie udało się narysować tej zakładki', 'Try again': 'Spróbuj ponownie',
});
if (PL) Object.assign(TR.d, { 'Calendar': 'Kalendarz', 'Show Calendar': 'Pokaż Kalendarz', '▶ Start focusing': '▶ Zacznij pracę', '{}-day streak': 'seria: {} dni' });
// board of tasks, goals by time, hills by month, what the vault shows, days strip, calendar for two
if (PL) Object.assign(TR.d, {
  'By day': 'Dniami', 'Show the steps': 'Pokaż kroki', '{} done this week': '{} zrobione w tym tygodniu', 'Add a task…': 'Dodaj zadanie…', 'Nothing matches': 'Nic nie pasuje', 'Try another word.': 'Spróbuj innego słowa.', 'Nothing finished yet': 'Jeszcze nic gotowego', 'Without a subject': 'Bez tematu', 'No open tasks': 'Brak otwartych zadań', 'Add one in the view By day.': 'Dodaj je w widoku Dniami.',
  'Left from before': 'Zaległe', 'For today': 'Na dziś', 'Enjoy it, or pull something over from the right.': 'Ciesz się tym albo przeciągnij coś z prawej.', 'Write a task above, or pull one over from the right.': 'Wpisz zadanie wyżej albo przeciągnij je z prawej.', 'Add for tomorrow…': 'Dodaj na jutro…', 'dentist fri 9:30': 'dentysta pt 9:30', 'dentist fri {}': 'dentysta pt {}', 'sorted by day': 'według dni', 'Still empty': 'Jeszcze pusto', 'Pull a task here to move it to tomorrow.': 'Przeciągnij tu zadanie, aby przenieść je na jutro.',
  'Nothing further ahead': 'Dalej nic nie ma', 'Write a day with the task, like “fri” or “12 jan”.': 'Dopisz dzień do zadania, np. „pt” lub „12 sty”.', 'Write a day with the task, like “fri” or “{} jan”.': 'Dopisz dzień do zadania, np. „pt” lub „{} sty”.', 'in {} days': 'za {} dni', 'no date, no pressure': 'bez daty i bez presji', 'No ideas waiting': 'Żaden pomysł nie czeka', 'Write down anything that has no date yet.': 'Zapisz wszystko, co nie ma jeszcze daty.', 'A clear day': 'Czysty dzień', '{} finished today': 'Dziś gotowe: {}', 'Subject removed': 'Temat usunięty',
  'Nearest date': 'Najbliższa data', 'Most progress': 'Największy postęp', 'Least progress': 'Najmniejszy postęp', 'By area': 'Według obszaru', 'By name': 'Według nazwy', 'Order of the goals': 'Kolejność celów', 'The percentage now follows the time': 'Procent idzie teraz za czasem', 'Added to your tasks for today': 'Dodano do zadań na dziś', 'on pace': 'zgodnie z planem', '{} behind': '{} w tyle', '{} ahead': '{} do przodu',
  'The percentage follows': 'Co wyznacza procent', 'Time': 'Czas', 'A number': 'Liczba', 'My hand': 'Ręcznie', 'Choose an end date above and it starts counting.': 'Wybierz wyżej datę końca, a zacznie liczyć.', 'Add the first step below.': 'Dodaj niżej pierwszy krok.', '{} of {} steps are done': 'Zrobione kroki: {} z {}', 'By the calendar you are on pace.': 'Według kalendarza idzie zgodnie z planem.', 'By the calendar you are {} ahead.': 'Według kalendarza: {} do przodu.', 'By the calendar you are {} behind.': 'Według kalendarza: {} w tyle.', 'Of': 'Z', 'books': 'książki', 'km…': 'km…',
  'the small things that take you there': 'małe rzeczy, które tam prowadzą', 'Step': 'Krok', 'date': 'data', 'Date of this step': 'Data tego kroku', '→ task': '→ zadanie', 'task ✓': 'zadanie ✓', 'Add a step…': 'Dodaj krok…', 'Make it a task for today': 'Zrób z tego zadanie na dziś', 'Already in your tasks': 'Już jest w zadaniach', 'Day {} of {}': 'Dzień {} z {}', 'Starts in {}': 'Początek za {}', 'of {} {}': 'z {} {}', 'The time is up': 'Czas minął',
  'One range': 'Jedno pasmo', 'Month by month': 'Miesiącami', 'an okay day': 'zwykły dzień', 'Hills by month': 'Wzgórza miesiącami', 'Shown in the Vault': 'Widoczne w Archiwum', 'What you turn off stays saved, the Vault only leaves it out': 'To, co wyłączysz, pozostaje zapisane, Archiwum tylko to pomija', 'What you turn off stays saved. The Vault only leaves it out.': 'To, co wyłączysz, pozostaje zapisane. Archiwum tylko to pomija.', 'Body, Journal & Vault': 'Ciało, Dziennik i Archiwum', 'Journal & Vault': 'Dziennik i Archiwum', 'What to show': 'Co pokazywać', 'A quiet day': 'Spokojny dzień', 'Nothing was logged on this day.': 'Tego dnia nic nie zapisano.',
  'A week earlier': 'Tydzień wcześniej', 'A week later': 'Tydzień później', '{}: {} planned, {} focused': '{}: {} w planie, {} skupienia', '+{} more': '+{}'
});
if (PL) Object.assign(TR.d, { 'Tablet': 'Tablet', 'Week as a half circle': 'Tydzień jako półkole', 'The week circle in the Calendar, with every day beside it. The phone keeps its own layout': 'Koło tygodnia w Kalendarzu, a obok każdy dzień. Telefon ma własny układ', 'On tablets': 'Na tabletach', 'Also on the computer': 'Także na komputerze', 'Also on the phone': 'Także na telefonie', 'Never': 'Nigdy', 'Hide the system strip on top': 'Ukryj pasek systemu na górze', 'Android only, from your first tap in the app': 'Tylko Android, od pierwszego dotknięcia w aplikacji', 'Next week': 'Następny tydzień', 'New block': 'Nowy blok', '{} focused': '{} skupienia' });
if (PL) { TR.plur['bigger thing'] = ['większa rzecz', 'większe rzeczy', 'większych rzeczy']; Object.assign(TR.d, {
  'Habits': 'Nawyki', 'any day, week or month, alone or for two': 'dowolny dzień, tydzień lub miesiąc, dla jednej osoby albo dla dwojga', 'what you want to reach': 'to, co chcesz osiągnąć', 'the small things you repeat': 'małe rzeczy, które powtarzasz',
  'By the calendar you are {} behind': 'Według kalendarza: {} opóźnienia', 'By the calendar you are {} ahead': 'Według kalendarza: {} zapasu', 'By the calendar you are on pace': 'Według kalendarza: zgodnie z planem', 'of the time': 'czasu', 'Done': 'Zrobione', 'Time': 'Czas',
  'Forgot one? Tap the day': 'Coś umknęło? Kliknij dzień', 'in a row': 'z rzędu', 'of what you planned': 'zaplanowanego', 'The last twelve weeks': 'Ostatnie dwanaście tygodni', 'Habits done each week': 'Nawyki w kolejnych tygodniach', 'Strongest this month': 'Najmocniejszy w tym miesiącu', 'Needs some care': 'Potrzebuje uwagi', 'now': 'teraz', 'Last {} weeks': 'Ostatnie {} tygodnie', 'Last seven days': 'Ostatnie siedem dni', 'This week': 'Ten tydzień',
  'Add your first habit below. It becomes a button here.': 'Dodaj pierwszy nawyk poniżej. Tutaj stanie się przyciskiem.', 'Small things work best: ten minutes of reading, a glass of water, a walk.': 'Najlepiej działają małe rzeczy: dziesięć minut czytania, szklanka wody, spacer.', 'Small things work best': 'Najlepiej działają małe rzeczy', 'ten minutes of reading': 'dziesięć minut czytania', 'a glass of water': 'szklanka wody', 'a walk.': 'spacer.',
  'Progress is measured by': 'Postęp mierzą', 'Only time': 'Tylko czas', 'Day {} of {}. Good for a semester or a diet. For something you build': 'Dzień {} z {}. Dobre dla semestru lub diety. Gdy coś budujesz', 'Starts in {}. Good for a semester or a diet. For something you build': 'Początek za {}. Dobre dla semestru lub diety. Gdy coś budujesz', 'choose steps': 'wybierz kroki', 'time passes by itself': 'czas mija sam', 'the work does not.': 'a praca nie zrobi się sama.',
  'Look back at this week': 'Przegląd tego tygodnia', 'You two': 'Wy dwoje', 'Focus log': 'Dziennik skupienia', 'Choose a day from the whole month': 'Wybierz dzień z całego miesiąca', 'more happened': 'więcej się działo', 'bigger': 'większe', 'Colours of the Galaxy': 'Kolory Galaktyki', 'Type of work': 'Rodzaj pracy', 'Mood': 'Nastrój', 'White': 'Biały',
  'The essentials': 'Najważniejsze', 'Your data & demo': 'Dane i demo', 'More settings': 'Więcej ustawień', 'What most people change. Everything else is under More settings.': 'To, co zmienia się najczęściej. Cała reszta jest w sekcji Więcej ustawień.', 'You': 'Ty', 'The app': 'Aplikacja', 'Tabs you see': 'Widoczne zakładki', 'Hidden tabs keep all their data': 'Ukryte zakładki zachowują dane', 'A whole look in one choice': 'Cały wygląd jednym wyborem', 'Adjust': 'Dopasuj', 'My own': 'Własny', 'Styles': 'Style', 'Edit': 'Zmień', 'Look around': 'Rozejrzyj się', 'Look': 'Wygląd',
  'Nine months of sample data to look around in. Nothing you do there is saved': 'Dziewięć miesięcy przykładowych danych do obejrzenia. Nic, co tam zrobisz, się nie zapisze', 'your own data waits.': 'a Twoje dane czekają.', 'Leave the demo. Your own data comes back.': 'Wyjdź z demo. Wrócą Twoje dane.',
  'Weekly review': 'Przegląd tygodnia', 'what you finished and what moves on': 'co się udało i co idzie dalej', 'the whole week': 'cały tydzień', 'Your week': 'Twój tydzień', 'Your week so far': 'Twój tydzień do tej pory', 'What you finished': 'Co się udało', 'and {}': 'i {}', 'and {} bigger things': 'i {} większe rzeczy', 'and {} bigger thing': 'i {} większa rzecz', 'How the days felt': 'Jakie były dni', 'Where your focus went': 'Gdzie poszło skupienie', '{} more than the week before': '{} więcej niż tydzień wcześniej', '{} less than the week before': '{} mniej niż tydzień wcześniej', 'the same as the week before': 'tyle samo co tydzień wcześniej', 'best day': 'najlepszy dzień', 'Still open': 'Nadal otwarte', 'Move all to {}': 'Przenieś wszystko: {}', 'Move all to Today': 'Przenieś wszystko na dziś', 'Move all to Tomorrow': 'Przenieś wszystko na jutro', '{} moved to {}': 'Przeniesiono: {}, {}', '{} moved to Today': 'Przeniesiono na dziś: {}', '{} moved to Tomorrow': 'Przeniesiono na jutro: {}', 'Moved to Someday': 'Przeniesiono do Kiedyś',
  'This week in one sentence': 'Ten tydzień w jednym zdaniu', 'What will you remember?': 'Co warto zapamiętać?', 'The one thing for next week': 'Jedna rzecz na następny tydzień', 'It will wait above your tasks': 'Będzie czekać nad zadaniami', 'Close the week': 'Zamknij tydzień', 'Week closed. Have a good next one.': 'Tydzień zamknięty. Udanego następnego.', 'No finished tasks in this week.': 'Brak ukończonych zadań w tym tygodniu.',
  'Goal achieved': 'Osiągnięty cel', 'Deadline': 'Termin', 'The week is ending': 'Tydzień się kończy', 'Last week is still open': 'Poprzedni tydzień jest otwarty', 'Look back and close it': 'Zrób przegląd i zamknij go', 'The one thing this week': 'Jedna rzecz na ten tydzień', 'Not this week': 'Nie w tym tygodniu'
}); }
if (PL) { TR.plur.suggestion = ['propozycja', 'propozycje', 'propozycji']; TR.plur.subject = ['przedmiot', 'przedmioty', 'przedmiotów']; Object.assign(TR.d, {
  '{} day in a row': '{} dzień z rzędu', '{} days in a row': '{} dni z rzędu', '{} week in a row': '{} tydzień z rzędu', '{} weeks in a row': '{} tyg. z rzędu', 'A task for this subject… fri {}': 'Zadanie z tego przedmiotu… pt {}',
  'Studies': 'Studia', 'subjects, exams and grades': 'przedmioty, egzaminy i oceny', 'Next exam': 'Najbliższy egzamin', 'The one thing is done': 'Jedna rzecz zrobiona', 'Plan my day': 'Zaplanuj dzień', 'Plan it': 'Zaplanuj', 'your tasks in your free time': 'zadania w wolnym czasie', 'Fits your open tasks into your free time. You decide what stays.': 'Układa otwarte zadania w wolnym czasie. Ty decydujesz, co zostaje.', 'Fits your open tasks into your free time': 'Układa otwarte zadania w wolnym czasie',
  'at 21:30, if the day has no line yet, and on Sunday at 18:00 for the weekly review': 'o 21:30, jeśli dzień nie ma zdania, a w niedzielę o 18:00 przegląd tygodnia', 'at {}, if the day has no line yet, and on Sunday at {} for the weekly review': 'o {}, jeśli dzień nie ma zdania, a w niedzielę o {} przegląd tygodnia', 'Click one in the header to jump to it. The Today page leaves out what it already shows.': 'Kliknij w nagłówku, aby tam przejść. Strona Dziś pomija to, co już pokazuje.',
  '{} of focus': '{} skupienia', 'Focus on this goal': 'Skupienie na tym celu', 'Focus on this goal each week': 'Skupienie na tym celu w kolejnych tygodniach', '{} this week': '{} w tym tygodniu', '{} in total': '{} łącznie', 'Hours count by themselves when you focus on a step or a task of this goal, or start right here.': 'Godziny liczą się same, gdy skupiasz się na kroku lub zadaniu tego celu. Możesz też zacząć tutaj.', 'Focus on it now': 'Skup się na tym teraz', 'Started: {}': 'Start: {}', 'Counts for the goal': 'Liczy się do celu', 'None': 'Brak', 'Subject': 'Przedmiot',
  'How long it takes': 'Ile to zajmie', 'A task, a goal or your own words': 'Zadanie, cel lub własne słowa', 'It waits above your tasks all week. New words become a task by themselves.': 'Czeka nad zadaniami cały tydzień. Nowe słowa same staną się zadaniem.', 'Habits today': 'Nawyki dziś', 'the seven days before': 'siedem poprzednich dni', 'the {} weeks before, tap a day you forgot': '{} poprzednie tygodnie, kliknij zapomniany dzień', '{} in a row': '{} z rzędu',
  'the one thing this week': 'jedna rzecz na ten tydzień', 'overdue': 'po terminie', 'due that day': 'termin tego dnia', 'still open from today': 'otwarte z dziś', 'due {}': 'termin {}', 'the exam is in {}': 'egzamin za {}', 'next step: {}': 'następny krok: {}', 'shorter, to fit the gap': 'krócej, żeby się zmieściło', 'does not fit in this day': 'nie mieści się w tym dniu', 'Nothing to suggest': 'Nic do zaproponowania', '{} new': '{} nowych', 'Calm': 'Spokojnie', 'Normal': 'Zwykle', 'Full': 'Pełny', 'Up to {}': 'Do {}', 'Not before': 'Nie przed', 'Not after': 'Nie po', 'How long': 'Jak długo', 'Leave it out': 'Pomiń', 'Add it': 'Dodaj', 'Left out': 'Pominięte',
  'Important things go into the hours in which you usually focus best. There is always a short pause between them.': 'Ważne rzeczy trafiają w godziny, w których zwykle najlepiej się skupiasz. Między nimi jest zawsze krótka przerwa.', 'This day is free and nothing is waiting. Enjoy it.': 'Ten dzień jest wolny i nic nie czeka. Miłego dnia.', 'Put it into my day': 'Wstaw do mojego dnia', 'Put it into {}': 'Wstaw: {}', '{} added to {}': '{}, dodano: {}',
  'Subjects': 'Przedmioty', 'average': 'średnia', 'average {}': 'średnia {}', 'of {}': 'z {}', 'no class ahead': 'brak zajęć', 'focus this week': 'skupienia w tym tygodniu', 'No open tasks': 'Brak otwartych zadań', 'What do you study this semester?': 'Czego uczysz się w tym semestrze?', 'Add a subject below. Its classes, tasks and focus hours find it by its name.': 'Dodaj przedmiot poniżej. Zajęcia, zadania i godziny skupienia znajdą go po nazwie.', 'Add {} from your timetable': 'Dodaj {} z planu zajęć', 'A new subject…': 'Nowy przedmiot…', 'New subject': 'Nowy przedmiot', 'Add subject': 'Dodaj przedmiot', '{} added': 'Dodano: {}', 'This subject is already here': 'Ten przedmiot już jest',
  'Exams ahead': 'Nadchodzące egzaminy', 'No exam ahead. Add one below and say how many hours you need. The app spreads them over your free days.': 'Brak egzaminów. Dodaj egzamin poniżej i podaj, ile godzin potrzebujesz. Aplikacja rozłoży je na wolne dni.', 'Exam or test': 'Egzamin lub kolokwium', 'Name of the exam': 'Nazwa egzaminu', 'Hours': 'Godziny', 'Hours you need': 'Potrzebne godziny', 'Day of the exam': 'Dzień egzaminu', 'Add exam': 'Dodaj egzamin', 'Pick the day of the exam': 'Wybierz dzień egzaminu', '{} of {}': '{} z {}', 'tap to plan the preparation': 'kliknij, aby zaplanować naukę', 'In your calendar': 'W kalendarzu', 'About {} on {}': 'Około {} przez {}', 'not enough time': 'za mało czasu',
  'Exam preparation': 'Przygotowanie do egzaminu', '{} of {} done, counted from your focus on {}.': 'Zrobione {} z {}, liczone ze skupienia na: {}.', '{} of {} done, counted from your focus on {}': 'Zrobione {} z {}, liczone ze skupienia na: {}', '{} of {} done.': 'Zrobione {} z {}.', 'counted from your focus on {}.': 'liczone ze skupienia na: {}.', '{} of {} done': 'Zrobione {} z {}', 'Write how many hours you need. The app spreads them over your free days.': 'Wpisz, ile godzin potrzebujesz. Aplikacja rozłoży je na wolne dni.', 'There is not enough free time: {} do not fit before the exam. Start earlier in the day, or need fewer hours.': 'Za mało wolnego czasu: {} nie zmieści się przed egzaminem. Zacznij dzień wcześniej albo zmniejsz liczbę godzin.', 'There is not enough free time': 'Za mało wolnego czasu', 'and then': 'i dalej', 'Spread it again': 'Rozłóż ponownie', 'Put it into my calendar': 'Wstaw do kalendarza', 'Take it out': 'Usuń z kalendarza', '{} in your calendar': '{} w kalendarzu', 'No free time found before the exam': 'Brak wolnego czasu przed egzaminem', 'Preparation removed from the calendar': 'Nauka usunięta z kalendarza',
  'Next class: {} {}': 'Najbliższe zajęcia: {} {}', 'Next class': 'Najbliższe zajęcia', 'Grades': 'Oceny', 'Grade': 'Ocena', 'No grades yet.': 'Jeszcze brak ocen.', 'counts {}×': 'waga {}', 'Weight': 'Waga', 'How much it counts': 'Jak bardzo się liczy', 'What for': 'Za co', 'Add grade': 'Dodaj ocenę', 'Average you want': 'Średnia, której chcesz', 'Tag of its tasks': 'Tag zadań', 'Other names in your timetable': 'Inne nazwy w planie zajęć', 'separate them with commas': 'oddziel przecinkami', 'Focus on this subject each week': 'Skupienie na przedmiocie w kolejnych tygodniach', 'Exams': 'Egzaminy', 'No exam ahead.': 'Brak egzaminów.', 'Nothing open.': 'Nic otwartego.', 'A task for this subject… fri 14:00': 'Zadanie z tego przedmiotu… pt 14:00', 'Delete subject': 'Usuń przedmiot', 'Subject deleted. Tasks and hours stay.': 'Przedmiot usunięty. Zadania i godziny zostają.', 'Grade deleted': 'Ocena usunięta', 'Write the grade as a number, like 4.5': 'Wpisz ocenę jako liczbę, np. 4,5',
  'Automatic backup': 'Automatyczna kopia zapasowa', 'Every day the app keeps a copy of everything on this device: the last 14 days, then one a week for half a year.': 'Codziennie aplikacja zapisuje na tym urządzeniu kopię wszystkiego: ostatnie 14 dni, potem jedną na tydzień przez pół roku.', 'Every day the app keeps a copy of everything on this device': 'Codziennie aplikacja zapisuje na tym urządzeniu kopię wszystkiego', 'the last {} days': 'ostatnie {} dni', 'then one a week for half a year.': 'potem jedna na tydzień przez pół roku.', 'Copies on this device': 'Kopie na tym urządzeniu', 'Open one to see what changed and to bring things back': 'Otwórz kopię, aby zobaczyć zmiany i coś przywrócić', 'The first one is made today': 'Pierwsza powstanie dziś', 'Save one now': 'Zapisz teraz', 'saved by you': 'zapisana ręcznie', 'before bringing back': 'przed przywróceniem', 'Also into a folder': 'Także do folderu', 'For example a OneDrive folder. Then a broken computer is no problem either.': 'Na przykład folder OneDrive. Wtedy nawet awaria komputera nie szkodzi.', 'Choose a folder': 'Wybierz folder', 'The browser wants you to allow it again': 'Przeglądarka prosi o ponowną zgodę', '{}, one file a day': '{}, jeden plik dziennie', 'one file a day': 'jeden plik dziennie', 'Allow': 'Zezwól', 'A copy goes into this folder every day': 'Codziennie trafi tu kopia', 'This folder cannot be used': 'Nie można użyć tego folderu', 'More': 'Więcej', 'Backup saved': 'Kopia zapisana', 'Could not save a backup': 'Nie udało się zapisać kopii', 'Could not read this backup': 'Nie udało się odczytać kopii',
  'Backup': 'Kopia zapasowa', 'Deleted since then': 'Usunięte od tamtej pory', 'Bring back what was deleted': 'Przywróć usunięte', 'Nothing was deleted since this copy.': 'Od tej kopii nic nie zostało usunięte.', 'Changed since then': 'Zmienione od tamtej pory', 'Going back also undoes these changes. What you added later stays.': 'Powrót cofnie też te zmiany. To, co dodano później, zostaje.', 'Go back to this day': 'Wróć do tego dnia', 'Nothing was changed since this copy.': 'Od tej kopii nic się nie zmieniło.', 'Save as a file': 'Zapisz jako plik', '{} brought back': 'Przywrócono: {}', 'The backups on it go too. Export first if you are not sure': 'Kopie zapasowe na nim też znikną. W razie wątpliwości najpierw wyeksportuj dane'
}); }
