# Portale Vismara — Camillo Vismara SA

**Portale tecnico aziendale** di Camillo Vismara SA, strutturato come
vuole l'azienda e accessibile solo su invito da computer, tablet e
telefono. Dopo l'accesso si arriva alla **Home**, con card grandi per
ogni sezione visibile al proprio ruolo:

- **📋 Scadenze permessi** — permessi speciali eccezionali dei veicoli
  (autogru, autocarri, rimorchi, semirimorchi, sollevatori…) con
  deroghe, data di scadenza e file; scadenze in verde / arancione /
  rosso ed **email di preavviso** (ad esempio 30, 14, 7 e 3 giorni
  prima) agli indirizzi scelti dall'amministratore.
- **🚛 Veicoli** — registro mezzi con schede tecniche, permessi e file.
- **Combinazioni carichi utili** (icona disegno trattore + semirimorchio)
  — trattore + semirimorchio: carico utile, limiti 36/40/44 ton e
  combinazioni vietate.
- **📖 Libro tecnico** — documenti PDF con ricerca parole chiave.
- **⚖️ Pesi TTPCP** — peso totale per veicolo (40 mezzi dalla
  VismarAPP), ricercabile per numero o nome.
- **📞 Numeri e picchetto** — picchetto officina, soccorso stradale
  ed emergenze 117/118/144 con pulsante chiama diretto.
- **🕘 Cronologia** — chi ha creato, modificato o eliminato cosa
  (amministratore sempre; altri solo col flag acceso dall'admin).
- **⚙️ Impostazioni** (solo amministratore) e **👤 Profilo**.

Menu semplice in stile app: su tablet/computer barra laterale con
tutte le sezioni; sul telefono barra in basso con **Home, Scadenze,
Veicoli, Combinazioni** e **Altro** (elenco completo). In
**Impostazioni → 🎨 Personalizza** l'amministratore sposta e
mostra/nasconde le sezioni: l'ordine vale sia per il menu sia per le
card della Home. L'indirizzo del sito resta quello di sempre
(`permessi-speciali`), cambia solo nome e schermata iniziale.

Accesso **solo su invito**, con tre ruoli:

- **Amministratore** — modifica tutto: veicoli, permessi, file,
  impostazioni, inviti. È l'unico che vede le Impostazioni.
- **Gestore** — carica e modifica veicoli, permessi e file (inclusa la
  lettura automatica), ma non vede Impostazioni, inviti e ruoli.
- **Solo visualizzazione** — vede veicoli, permessi e scadenze e può
  aprire i file, ma non può modificare niente.

## Tasto Indietro (telefono e browser)

Il tasto **Indietro** di Android/browser indietreggia di un passaggio
dentro il portale (scheda veicolo → elenco veicoli → Home, sezione → Home…) invece di uscire dal sito; anche **Avanti** funziona.
Con una finestra aperta (modifica, caricamento, lettura automatica),
Indietro chiude prima la finestra, chiedendo «Chiudere senza
salvare?» se ci sono dati non salvati. Alla Home, dove
non si può più indietreggiare, Indietro chiede **«Vuoi uscire dal
sito?»** con scelta **Resta / Esci**. Filtri e ricerca non creano
passaggi. L'indirizzo mostra la schermata (es. `#/veicoli`), così la
ricarica pagina resta sulla stessa schermata.

## Cronologia eventi

La voce **🕘 Cronologia** la vede sempre l'amministratore. Per gestori e
solo visualizzazione decide lui persona per persona con l'interruttore
**«🕘 Vede la Cronologia»** in Impostazioni → 👥 Persone con accesso
(di partenza spento per tutti; su un portale già attivo va prima
eseguita una volta `supabase/migrazione-cronologia-flag.sql` in
Supabase → SQL Editor → Run). La Cronologia registra chi ha
creato, modificato o eliminato veicoli, permessi, schede tecniche, libri tecnici, profili e impostazioni
notifiche, con data/ora, ricerca e filtri. La registrazione avviene nel
database (trigger), così anche le eliminazioni restano nella storia e
nessuno può modificare la cronologia dall'app. Su un portale già attivo
va accesa una volta eseguendo `supabase/migrazione-cronologia.sql` in
Supabase → SQL Editor → Run; finché non è attiva, la pagina lo segnala
e il resto del portale funziona normalmente.

## Schede tecniche del veicolo

Nella scheda di ogni veicolo c'è la sezione **📐 Schede tecniche**:
documenti del mezzo (schede tecniche, libretti, disegni…) separati dai
permessi, **senza scadenza** — non compaiono nella panoramica scadenze
e non mandano email. Amministratore e gestore caricano più PDF insieme
(massimo 20 MB l'uno, anche foto JPG/PNG), possono correggere il nome
di ogni documento, rinominarlo ed eliminarlo; solo visualizzazione li
vede e li apre. I file stanno nel bucket privato `permit-files` sotto
`vehicles/<id>/documents/` e si aprono con URL firmata a tempo, come i
permessi. Su un portale già attivo va accesa una volta eseguendo
`supabase/migrazione-schede-tecniche.sql` in Supabase → SQL Editor →
Run; finché non è attiva, la sezione lo segnala e il resto del portale
funziona normalmente.

## Libro tecnico con ricerca parole chiave

Nel menu principale c'è la sezione **📖 Libro tecnico** (vista completa e
vista semplice): libri/documenti tecnici PDF grandi, separati da veicoli
e permessi, con una **barra di ricerca grande** per cercare parole chiave
dentro il file. I risultati mostrano numero di pagina e frase con la
parola evidenziata; toccando un risultato il PDF si apre proprio a
quella pagina. La ricerca non distingue maiuscole e accenti e può
cercare in tutti i libri o in uno solo.

Amministratore e gestore caricano (PDF **massimo 50 MB**, limite del
piano gratuito Supabase: un PDF più grande va prima compresso o diviso),
rinominano ed eliminano; solo visualizzazione cerca e apre. All'upload
il browser estrae il testo pagina per pagina (pdf.js, gratis, sul
dispositivo) e crea l'indice di ricerca: per un libro grande può
volerci qualche minuto, lasciare la finestra visibile. Se il PDF è una
**scansione senza testo**, il libro si carica e si apre comunque, ma la
ricerca parole non funziona finché il PDF non contiene testo vero.

I file stanno nel bucket privato `permit-files` sotto
`technical-books/` e si aprono con URL firmata a tempo (60 secondi).
Su un portale già attivo la sezione va accesa una volta eseguendo
`supabase/migrazione-libro-tecnico.sql` in Supabase → SQL Editor → Run
(crea le tabelle `technical_books`/`technical_book_pages`, alza il
limite bucket a 50 MB e aggiunge la Cronologia dei libri); finché non
è attiva, la sezione lo segnala e il resto del portale funziona
normalmente. Permessi e schede tecniche restano con limite 20 MB.


### Oggetti del libro tecnico (card con foto)

Nella sezione **📖 Libro tecnico** ci sono due schede grandi:
**🧰 Oggetti** e **📖 Libro e ricerca**. In Oggetti ci sono le card con
foto dei **150 oggetti/veicoli** del Libro tecnico Vismara 2027
(316 pagine), con ricerca per nome e filtri categoria/capitolo;
toccando una card il visualizzatore si apre alla prima pagina
dell'oggetto e Prec./Succ. restano dentro le sue pagine. Le card si
aprono sul libro caricato da 316 pagine (se ce n'è più d'uno, il più
recente; se il libro non è caricato, la sezione lo segnala). Tutti i
ruoli attivi vedono gli oggetti; caricamento/rinomina/eliminazione
libro restano nella scheda Libro e ricerca.

L'indice oggetti è **incorporato in `app.js`** (`BOOK_OBJECTS`:
titolo, capitolo, categoria, pagine, foto) e le miniature stanno in
`oggetti-foto.js` (150 miniature WebP 320px come data URI, circa
1,4 MB, caricato solo aprendo la vista Oggetti; data URI perché la
pubblicazione GitHub accetta solo file di testo). Nessuna tabella DB aggiuntiva. **Nuova
versione del libro:** rigenerare indice e miniature dal nuovo PDF
(sommario/intestazioni pagina per pagina + ritaglio foto dalla prima
pagina di ogni oggetto), sostituire `BOOK_OBJECTS` e `oggetti-foto.js`,
aggiornare `BOOK_OBJECTS_PAGES` se cambia il numero di pagine, alzare
la cache `?v=` in `index.html` e ripubblicare.

## Caricare tanti permessi insieme

Con **📚 Carica tanti permessi insieme** (Panoramica o Veicoli,
amministratore e gestore) selezioni fino a **50 file in una volta**
(PDF o foto, anche trascinandoli nella finestra). Il portale li legge
uno a uno gratis nel browser, poi mostra un **elenco di controllo**:
una scheda per file con targa e scadenza correggibili, righe
escludibili con la spunta, possibili doppioni e targhe già registrate
segnalati. Solo dopo la spunta «Ho controllato le scadenze» salva:
crea i veicoli nuovi (stessa targa su più file = un solo veicolo con
più permessi), aggancia i permessi ai veicoli esistenti e allega ogni
file originale. Alla fine un riepilogo dice quanti creati, agganciati,
saltati ed errori; le righe con errore si possono riprovare senza
duplicare quelle già riuscite. Le scansioni possono richiedere circa
mezzo minuto l'una: con tanti file lascia la finestra aperta.

**Protezione anti-perdita-lavoro:** cliccare fuori da una finestra di
modifica non chiude mai niente. Annulla/Esc (o cambiare sezione) con
dati non salvati — veicolo, permesso, rinnovo, lettura singola o
multipla, impostazioni, inviti — chiede prima «Chiudere senza
salvare?». I dati letti nel caricamento multiplo vengono anche salvati
come **bozza sul dispositivo** (senza i file): riaprendo «Carica tanti
permessi insieme» puoi riprendere il controllo e riselezionare i file
originali per riagganciarli.

> Se il portale era già attivo con due ruoli, per attivare il Gestore
> esegui una volta `supabase/migrazione-gestore.sql` in SQL Editor e
> redeploya la Edge Function `invite-user` con il codice aggiornato.

> ⚠️ **Mai condividere la password dell'amministratore.** Ogni persona
> viene invitata con la propria email e sceglie la propria password.

---

## Architettura (in parole semplici)

| Pezzo | Servizio | Costo per partire |
|---|---|---|
| Interfaccia (HTML/CSS/JS statici, nessun build) | **GitHub Pages** | Gratis |
| Login, database, file dei permessi e permessi di accesso (RLS) | **Supabase** (nuovo progetto) | Piano gratuito |
| Email di preavviso scadenze | **Resend** (account già esistente) | Piano gratuito |

Indirizzo del portale una volta online:

**https://camillo-vismara-sa.github.io/permessi-speciali/**

### Perché un progetto Supabase separato dalla piattaforma ferie?

Perché sono due cose diverse e devono restare separate:

- **Ruoli diversi:** qui *amministratore / gestore / solo visualizzazione*, nella
  piattaforma ferie *approvatore / dipendente*. Chi guarda i permessi
  non deve vedere le ferie del personale, e viceversa.
- **Dati e file separati:** qui ci sono anche i file PDF dei permessi
  (bucket privato `permit-files`), là no.
- **Guasti separati:** se un domani cambi o chiudi uno dei due, l'altro
  continua a funzionare.

Quindi: nuovo repository GitHub `permessi-speciali` **e** nuovo progetto
Supabase `permessi-speciali`. Non riutilizzare quelli delle ferie.

### Struttura del progetto

```
index.html            Pagina principale
styles.css            Stili
app.js                Logica dell'applicazione
config.js             URL Supabase + chiave publishable (passo 4)
supabase/schema.sql   Database completo: tabelle, trigger, RLS,
                      bucket file, seed impostazioni
supabase/functions/invite-user/index.ts
                      Edge Function per invitare utenti dall'app (passo 7)
supabase/functions/notify-expiries/index.ts
                      Edge Function per le email di scadenza (passo 7)
README.md             Questa guida
```

La sicurezza vera è nel database (Row Level Security): anche se
qualcuno provasse a forzare l'interfaccia, un utente in sola
visualizzazione non può scrivere niente. Nel frontend va solo la
chiave **publishable** (pubblica per design): la chiave
**secret / service_role** non va mai messa nel codice pubblicato.

---

## Passo 1 — Crea il repository GitHub e pubblica il sito

1. Vai su GitHub, apri l'organizzazione **Camillo-Vismara-SA** e clicca
   **New repository**.
2. **Repository name:** `permessi-speciali`. Lascialo **Public** (come
   la piattaforma ferie: nel codice non ci sono segreti) e clicca
   **Create repository**.
3. Carica tutti i file di questa cartella, mantenendo le cartelle
   (`supabase/schema.sql`, `supabase/functions/...`):
   **Add file → Upload files**, trascina i file e le cartelle, poi
   **Commit changes**.
4. Vai in **Settings → Pages**.
5. Sotto **Build and deployment**, in **Source** scegli
   **Deploy from a branch**.
6. In **Branch** scegli `main` e cartella `/ (root)`, poi **Save**.
7. Aspetta un minuto e apri
   https://camillo-vismara-sa.github.io/permessi-speciali/ :
   deve comparire la pagina di accesso (il login funzionerà dopo i
   passi 2–6).

## Passo 2 — Crea il nuovo progetto Supabase

1. Vai su [supabase.com](https://supabase.com), accedi e clicca
   **New project**.
2. **Name:** `permessi-speciali`.
3. **Database password:** generane una robusta e **salvala nel tuo
   gestore di password**. Non mandarla in chat e non scriverla in
   questo file: serve solo per amministrare il database.
4. **Region:** **Central EU (Frankfurt)** — la più vicina, come per le
   ferie.
5. Se compaiono le opzioni **Data API** / esposizione delle tabelle
   (come nel progetto ferie), lascia la Data API attiva e lo schema
   `public` esposto: le protezioni le attiva `schema.sql` al passo 3
   (RLS su tutte le tabelle). Non serve altro.
6. Clicca **Create new project** e aspetta che sia pronto (un paio di
   minuti).

## Passo 3 — Crea il database (schema.sql)

1. Nel menu di sinistra apri **SQL Editor → New query**.
2. Apri il file [`supabase/schema.sql`](supabase/schema.sql) di questo
   progetto, copia **tutto** il contenuto e incollalo nell'editor.
3. Clicca **Run**. Deve comparire “Success. No rows returned”.
   Lo script crea tabelle (`profiles`, `vehicles`, `permits`,
   `notification_settings`, `notification_log`), trigger, policy di
   sicurezza (RLS), il bucket privato `permit-files` per i file
   (max 20 MB, solo PDF e immagini) e le impostazioni di notifica di
   partenza (preavvisi 30/14/7/3 giorni, nessun destinatario).
4. Lo script è **rieseguibile** senza cancellare i dati: se un domani
   lo aggiorniamo, puoi incollarlo e rieseguirlo.

## Passo 4 — Collega il frontend a Supabase (config.js)

1. In Supabase clicca il pulsante **Connect** in alto (oppure vai in
   **Project Settings → API Keys**).
2. Copia **Project URL** (tipo `https://abcdefgh.supabase.co`) e la
   chiave **publishable** (inizia con `sb_publishable_...`; nelle
   schermate vecchie si chiama chiave `anon` `public`).
3. Apri [`config.js`](config.js) e sostituisci i valori:

   ```js
   window.APP_CONFIG = {
     SUPABASE_URL: "https://abcdefgh.supabase.co",
     SUPABASE_ANON_KEY: "sb_publishable_...",
   };
   ```

4. Salva e ricarica il file su GitHub (stesso procedimento del
   passo 1: **Add file → Upload files** → **Commit changes**).

> ⚠️ In `config.js` va **solo** la chiave publishable. La chiave
> **secret / service_role** bypassa tutta la sicurezza: non metterla
> mai in questo file, su GitHub o in chat.

## Passo 5 — Configura gli URL di accesso e chiudi la registrazione

1. In Supabase vai in **Authentication → URL Configuration**.
2. **Site URL:** `https://camillo-vismara-sa.github.io/permessi-speciali/`
3. In **Redirect URLs** clicca **Add URL** e aggiungi lo stesso
   indirizzo: `https://camillo-vismara-sa.github.io/permessi-speciali/`
   poi **Save**. (Serve perché i link degli inviti riportino al
   portale giusto.)
4. Vai in **Authentication → Providers → Email**: lascia il provider
   **Email** attivo, ma **disattiva** “Allow new users to sign up”.
   Così nessuno può registrarsi da solo: gli account li crei/inviti
   solo tu. Gli inviti dall'app continuano a funzionare.

## Passo 6 — Crea il tuo utente e promuoviti amministratore

1. Vai in **Authentication → Users → Add user → Create new user**.
2. Inserisci la **tua email** e una password robusta (diversa da
   quella delle ferie, salvata nel gestore di password), spunta
   **Auto Confirm User** e crea l'utente.
   In automatico viene creato anche il tuo profilo, per ora in sola
   visualizzazione.
3. Torna in **SQL Editor → New query** ed esegui questa riga con la
   tua email (è la stessa che trovi in fondo a `schema.sql`):

   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Sacha Vismara', is_active = true
   where email = 'tua-email@esempio.it';
   ```

4. Controllo: esegui `select email, full_name, role, is_active from public.profiles;`
   Deve uscire la tua riga con `role = admin`.
5. Apri il portale e accedi con email e password: sei amministratore.

## Passo 7 — Pubblica le Edge Functions e imposta i segreti

Servono due piccole funzioni che girano sui server Supabase:

- **`invite-user`** — invia gli inviti dall'app ed elimina
  definitivamente gli account (richiede la chiave service_role, che
  non può stare nel frontend). Solo amministratore; mai sé stesso,
  mai l'ultimo amministratore attivo.
- **`notify-expiries`** — ogni giorno controlla le scadenze e manda le
  email di preavviso tramite Resend.

### 7a. Segreti (una volta sola)

Vai in **Edge Functions → Secrets** (o **Project Settings → Edge
Functions → Secrets**) e aggiungi con **Add new secret**:

| Nome | Valore |
|---|---|
| `RESEND_API_KEY` | Chiave API di Resend. Puoi riutilizzare l'account Resend già esistente (quello delle ferie): crea una **nuova chiave** dedicata a questo portale (consigliato) oppure usa la stessa. |
| `CRON_SECRET` | Una frase lunga inventata da te (es. 4–5 parole a caso con numeri). Serve a proteggere la funzione delle scadenze: la stessa frase andrà nel cron al passo 8. Salvala nel gestore di password, non scriverla su GitHub. |
| `NOTIFY_FROM_EMAIL` | *(facoltativo, più avanti)* Mittente delle email, es. `Permessi Speciali <permessi@vismara.ch>`. Impostalo **solo dopo** la verifica del dominio su Resend (vedi avvisi in fondo). Senza, il mittente è `Permessi Speciali <onboarding@resend.dev>`. |
| `NOTIFY_REPLY_TO` | *(facoltativo)* Indirizzo a cui arrivano le risposte alle email di avviso. |

Le variabili `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` le fornisce
Supabase da solo: **non** vanno inserite a mano.

### 7b. Funzione invite-user

1. Vai in **Edge Functions → Deploy a new function** (editor nel
   browser).
2. **Function name:** `invite-user` (esattamente così).
3. Cancella il codice di esempio, incolla tutto il contenuto di
   [`supabase/functions/invite-user/index.ts`](supabase/functions/invite-user/index.ts)
   e clicca **Deploy**.
4. Lascia **Verify JWT** **ATTIVO** (è l'impostazione predefinita):
   questa funzione deve essere chiamata solo da un utente loggato, e
   dentro controlla anche che sia amministratore.

### 7c. Funzione notify-expiries

1. **Edge Functions → Deploy a new function**, nome: `notify-expiries`.
2. Incolla tutto
   [`supabase/functions/notify-expiries/index.ts`](supabase/functions/notify-expiries/index.ts)
   e clicca **Deploy**.
3. Apri le impostazioni della funzione appena creata e **DISATTIVA
   Verify JWT**: il cron giornaliero non ha un utente loggato, la
   funzione si protegge da sola con l'header `x-cron-secret`
   (confrontato con `CRON_SECRET`; se il segreto manca, rifiuta tutto).

## Passo 8 — Attiva il controllo giornaliero delle scadenze (cron)

Opzione consigliata: **pg_cron + pg_net dentro Supabase**, niente
servizi esterni. Il SQL pronto è in fondo a
[`supabase/schema.sql`](supabase/schema.sql) (sezione commentata “2)
CRON GIORNALIERO”):

1. Copia quel blocco in **SQL Editor → New query** e togli i trattini
   `--` all'inizio delle righe.
2. Sostituisci `<PROJECT_REF>` con il riferimento del progetto: è la
   parte prima di `.supabase.co` nel Project URL del passo 4
   (es. se l'URL è `https://abcdefgh.supabase.co`, il ref è
   `abcdefgh`).
3. Sostituisci `<IL_TUO_CRON_SECRET>` con la stessa frase impostata
   come `CRON_SECRET` al passo 7a.
4. Clicca **Run**. Controllo: esegui
   `select jobid, jobname, schedule, active from cron.job;`
   deve uscire il job `notify-expiries-daily` attivo.

Orario: `0 6 * * *` è in **UTC**, cioè **07:00 in inverno e 08:00 in
estate** a Zurigo (pg_cron non segue l'ora legale). Va bene così: le
email arrivano la mattina. Per cambiare orario, riesegui lo stesso SQL
con un'ora diversa: il job con lo stesso nome viene aggiornato.

> Alternativa: uno scheduler esterno (servizio di cron online) che ogni
> mattina fa una POST a
> `https://<PROJECT_REF>.supabase.co/functions/v1/notify-expiries`
> con header `x-cron-secret: <CRON_SECRET>` e body `{}`. Funziona
> uguale, ma è un servizio in più da mantenere: pg_cron è più semplice.

### Come evita le email doppie (in breve)

Ogni invio viene registrato in `notification_log` con chiave unica
(permesso + soglia + scadenza) **prima** di spedire: anche se il cron
girasse due volte, parte una sola email per soglia. Se un giorno il
cron salta, il giorno dopo l'avviso parte comunque (recupero). Se
attivi le notifiche quando un permesso è già a 5 giorni dalla
scadenza, non arrivano 3 email insieme (30/14/7): ne arriva **una
sola**, quella più urgente, con i giorni reali rimanenti; la soglia
successiva (3 giorni) arriva regolarmente. Se vuoi anche un avviso il
giorno stesso della scadenza, aggiungi `0` ai preavvisi.
Se più permessi scadono con la stessa soglia lo stesso giorno, arriva
**una sola email di riepilogo**.

**Permessi già scaduti:** ogni mattina parte **un'unica email di
promemoria** (oggetto «⚠️ Permesso SCADUTO…», elenco dal più vecchio)
con tutti i permessi scaduti e non ancora rinnovati, e si ripete
**ogni giorno** finché non registri il rinnovo o archivi il permesso.
Vale anche per un permesso caricato già scaduto: la prima email
arriva la mattina dopo. Si può spegnere in **Impostazioni →
Notifiche scadenze** con l'interruttore «Promemoria giornaliero
permessi scaduti» (attivo di partenza; su un database già esistente
serve eseguire una volta `supabase/migrazione-promemoria-scaduti.sql`
in SQL Editor e redeployare la Edge Function `notify-expiries` con
**Verify JWT spento**, come al passo 7).

## Passo 9 — Impostazioni notifiche e inviti, dall'app

Da ora in poi si fa tutto dal portale, senza SQL.

1. Accedi come amministratore e apri **Impostazioni**.
2. **Notifiche scadenze via email:** controlla che siano attive,
   imposta **Preavvisi (giorni prima della scadenza)** (di partenza
   30, 14, 7, 3), l'interruttore **Promemoria giornaliero permessi
   scaduti** (email ogni mattina finché un permesso resta scaduto),
   **Email destinatari** (puoi metterne più di uno,
   uno per riga) e **Soglia arancione (giorni)** (entro quanti giorni
   una scadenza è mostrata in arancione; di partenza 30).
3. **Invita una persona:** sempre in Impostazioni, inserisci nome e
   cognome, email e ruolo (**Amministratore**, **Gestore** o **Solo
   visualizzazione**) e clicca **Invia invito**. Ognuno riceve
   un'email, clicca il link e sceglie la propria password. L'elenco
   di chi ha accesso è nella sezione **Persone con accesso**.
4. Per togliere l'accesso a qualcuno puoi **disattivare** il suo
   profilo (riattivabile) oppure **eliminare definitivamente
   l'account** con «🗑️ Elimina account» in **Persone con accesso**:
   la finestra di conferma mostra nome/email/ruolo e chiede di
   digitare l'email della persona; l'accesso viene tolto subito e
   non si può annullare (veicoli e permessi restano). Nota: non puoi
   declassare, disattivare o eliminare **te stesso**, né eliminare
   l'ultimo amministratore attivo.

## Passo 10 — Test completo (fallo prima di invitare tutti)

1. **Login admin:** accedi al portale con il tuo utente e verifica di
   vedere le Impostazioni.
2. **Veicolo + permesso con file:** crea un veicolo di prova (nome,
   marca/modello, targa, n. flotta, icona o foto), aggiungi un
   permesso con ente, numero, deroghe, scadenza e carica il file PDF.
   Riapi il file dal portale per verificare che si scarichi.
3. **Invito viewer:** invita un indirizzo di prova (o un collega) in
   sola visualizzazione, accedi con quell'utente e verifica che veda
   veicoli/permessi/file ma **non** possa modificare niente e non veda
   le Impostazioni.
4. **Email di prova:** in **Impostazioni → 🔔 Notifiche scadenze**
   (solo amministratore) clicca **«📧 Invia email di prova»**: parte
   subito un'email ai destinatari salvati, anche se le notifiche sono
   spente, senza registrare niente nel log. Verifica che arrivi.
5. **Permesso in scadenza:** crea un permesso di prova con scadenza
   tra 3 giorni (o oggi): alla prossima esecuzione del cron deve
   partire l'avviso. Per non aspettare domani, puoi lanciare subito la
   funzione a mano (vedi sotto): la risposta JSON dice quanti permessi
   ha controllato e quante email ha mandato. Rilanciandola subito,
   **non** deve mandare doppioni.
6. **Rinnovo con storico:** rinnova il permesso di prova (nuova
   scadenza): il vecchio deve finire nello storico come archiviato e
   il nuovo deve risultare attivo.
7. Cancella veicolo e permesso di prova.

Lanciare la funzione a mano (per il test, da terminale o chiedendo a
Dino): POST a
`https://<PROJECT_REF>.supabase.co/functions/v1/notify-expiries`
con header `x-cron-secret: <CRON_SECRET>` e body `{}` (controllo
normale) oppure `{ "test": true }` (solo email di prova, senza
registrare niente nel log).

---

## Avvisi importanti

- **Dominio email non ancora verificato:** finché `vismara.ch` non è
  verificato su Resend (record DNS da chiedere all'IT/Alwicom, come
  per le ferie), le email di avviso partono da
  `onboarding@resend.dev` e Resend le consegna **solo all'indirizzo
  con cui è registrato l'account Resend**. Quindi per ora metti come
  destinatario quell'indirizzo; gli altri destinatari funzioneranno
  dopo la verifica del dominio e l'impostazione di
  `NOTIFY_FROM_EMAIL` (passo 7a). Gli **inviti** agli utenti invece
  partono da Supabase Auth e arrivano normalmente.
- **Mai condividere la password amministratore**, e mai mettere chiavi
  secret (`service_role`, `RESEND_API_KEY`, `CRON_SECRET`) in
  `config.js`, su GitHub o in chat. Stanno solo nei Secrets Supabase.
- **Registrazione libera chiusa:** ricontrolla ogni tanto che “Allow
  new users to sign up” (passo 5) resti disattivato.

## Backup (note brevi)

- Il codice è su GitHub: quello è già una copia di interfaccia,
  schema e funzioni (ma **non** dei dati).
- I dati stanno nel progetto Supabase: in **Database → Backups**
  trovi i backup automatici secondo il piano attivo; verifica cosa
  copre il piano gratuito e valuta un piano a pagamento se i permessi
  diventano critici.
- Export manuale di emergenza: in **Table Editor** puoi esportare
  `vehicles` e `permits` in CSV; i file caricati stanno in
  **Storage → permit-files** e si possono scaricare da lì.
- Consiglio pratico: ogni tanto (es. a fine anno) scarica CSV di
  veicoli/permessi e una copia dei file dei permessi attivi, e
  conservali con gli altri documenti aziendali.

## Se qualcosa non va

- **L'invito non arriva:** controlla spam; verifica Site URL e
  Redirect URLs (passo 5); in Supabase **Authentication → Users**
  vedi se l'utente è stato creato.
- **Il viewer può modificare (non deve):** non dovrebbe succedere, le
  regole sono nel database. Controlla il suo ruolo in Impostazioni e
  segnalalo subito.
- **Le email di scadenza non arrivano:** controlla destinatari e
  interruttore in Impostazioni (passo 9), l'avviso sul dominio qui
  sopra, e i log in **Edge Functions → notify-expiries → Logs**;
  l'esecuzione del cron si vede con
  `select * from cron.job_run_details order by start_time desc limit 10;`
- **Errore in SQL Editor rieseguendo schema.sql:** lo script è fatto
  per essere rieseguito; se compare un errore, copia il messaggio
  esatto (senza password) e chiedi aiuto prima di modificare a mano.

## Combinazioni, TTPCP, Numeri e Personalizza

- Sezione **Combinazioni carichi utili** (di fianco a Veicoli): replica della
  sezione CARICO della VismarAPP. Scegli trattore e semirimorchio, il carico
  utile si calcola subito (limite 36/40t, box rosso per le combinazioni
  vietate). La spunta PERMESSO 44 TON compare solo se il SEMIRIMORCHIO
  scelto ha il flag «può andare a 44 ton» acceso e la combinazione è
  valida a 40t (mai a 36t). Tutti i ruoli la usano.
- **Impostazioni a scomparsa** (solo amministratore): ogni scheda
  (Notifiche, Invita, Persone, Personalizza, Categorie, Combinazioni,
  Pesi TTPCP, Numeri e picchetto)
  è una voce con freccia; si apre solo quella toccata, con menu rapido
  in alto per saltare alla sezione scelta. La sezione aperta resta
  ricordata sul dispositivo, per utente.
- **Impostazioni → 🎨 Personalizza** (solo amministratore): ordine e
  visibilità delle sezioni del menu (trascina o ⬆️⬇️, interruttore
  mostra/nascondi; Impostazioni e Profilo sempre visibili), categorie
  veicoli aggiungi/rinomina/elimina con icona (eliminazione con
  riassegnazione dei veicoli), trattori/semirimorchi/tare e regole di
  aggancio modificabili. L'interruttore «44 ton» sta su ogni semirimorchio
  (default acceso tranne Biga corta/lunga e Müller, a 36t): l'admin lo
  corregge lì. Vale per tutti gli utenti, vista semplice compresa.
- Riallineamento una tantum del flag 44t sui semirimorchi già in database:
  eseguire `supabase/migrazione-44ton-semirimorchi.sql` in SQL Editor
  (azzera il flag sui trattori, accende i semirimorchi seed tranne
  Biga/Müller; non tocca tare e regole).
- Attivazione una tantum: eseguire in SQL Editor
  `supabase/migrazione-personalizza-combinazioni.sql` (idempotente, seed
  con i 10 trattori, 19 semirimorchi e le 190 regole della VismarAPP).
  Finché non è eseguita il portale usa i valori incorporati in sola
  lettura e Personalizza lo segnala.
- **Pesi TTPCP e Numeri e picchetto**: dati esatti dalla VismarAPP
  (40 pesi, picchetto/soccorso/emergenze con chiamata diretta `tel:`),
  modificabili dall'admin in Impostazioni → Personalizza (schede
  «⚖️ Pesi TTPCP» e «📞 Numeri e picchetto»). Attivazione una tantum:
  eseguire `supabase/migrazione-ttpcp-numeri.sql` in SQL Editor
  (idempotente, seed compreso). Finché non è eseguita le due sezioni
  mostrano i valori incorporati in sola lettura.
