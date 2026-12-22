# MathSpace LT – grupinės pamokos ir registracija

## Kas pakeista
- Išsaugotas esamas svetainės stilius, individualios pamokos, kainos, kontaktai ir Calendly.
- Pagrindinis ir viršutinės navigacijos mygtukai „Registracija“, programos nuoroda. Pašalinta Excel paslauga ir atnaujintas socialinio dalijimosi vizualas.
- Trys grupių programos: PUPP 10 kl., VBE 11 kl., VBE 12 kl. Numatyta kaina 14 € mokiniui už pamoką, 3–5 mokiniai.
- Viena registracija į visą kas savaitę vykstančią grupę; kainos nekeičia ankstesnių registracijų. Laikus administratorei reikia įvesti pačiai.
- Penkios vietos apima rezervuotas ir patvirtintas. Šeštas mokinys patenka į laukiančiųjų sąrašą. Administratorė patvirtina, atšaukia ir rankiniu būdu skiria atsilaisvinusią vietą; pasiekus tris patvirtintus mokinius rodoma, kad grupė suformuota.
- /admin leidžia kurti, redaguoti, uždaryti grupes, valdyti registracijas ir ištrinti atšauktos registracijos duomenis.
- Nėra automatinių mokėjimų ar el. laiškų; su šeimomis susisiekiama rankiniu būdu.
- Paliktas info@mathspace.lt, kaip buvo kode; nepatvirtinus kitų pasirinkimų, išsaugotas Calendly ir numatyta registracija į nuolatinę grupę.

## 1. Hostinger MySQL duomenų bazė
1. Hostinger → Websites → mathspace.lt → Databases → Hostinger MySQL → Create. Pavadink mathspace, vartotoją mathspace_app. Jei jau sukurta, antrą kartą kurti nereikia.
2. Išsaugok sugeneruotą DB slaptažodį slaptažodžių tvarkyklėje. Hostinger automatiškai prideda DATABASE_URL. Nesiųsk šio kintamojo ar slaptažodžio kitiems.
3. Atidaryk naujos bazės phpMyAdmin → Import → pasirink mysql/mathspace.sql iš šio projekto → Import. Tai sukuria lenteles, nieko neištrina. Nenaudok kitos svetainės bazės.
4. Environment variables skiltyje, šalia automatinio DATABASE_URL, pridėk MS_ADMIN_EMAIL (savo el. paštą), MS_ADMIN_PASSWORD (naują unikalų, atsitiktinį bent 20 simbolių slaptažodį), MS_SITE_ORIGIN=https://mathspace.lt, MS_PRIVACY_READY=false. Tik serverio kintamieji, be VITE_ prefikso. Nerašyk realių reikšmių į GitHub/.env.example. Administratoriaus slaptažodis nėra DB slaptažodis.

## 2. Diegimas
- Patikrink veikiančius Hostinger diegimo nustatymus ir Node 22.12+ ar 24.
- Build komanda: npm run build; start komanda: npm start (node .output/server/index.mjs).
- Į GitHub kelk kaip peržiūrai skirtą atskirą branch, o ne tiesiai į automatiškai diegiamą main. Nekelk .env, node_modules ar .output. Naujas ZIP yra pilnas projekto šaltinis su npm package-lock.json; seną bun.lock reikia pašalinti, kad diegimas naudotų npm.
- MS_PRIVACY_READY palik false; tai leidžia testuoti administravimą, bet blokuoja realią viešą registraciją. Jei nėra sėkmingo DB prisijungimo, API neleidžia registruoti ir nerodo netikrų vietų.
- Sujungus branch su main, Hostinger automatiškai perkompiliuos, jei taip nustatyta. Nekeisk domeno/DNS. Patikrink deployment logus ir /admin.

## 3. Patikrinimas prieš atidarant
- Nueik į /admin, prisijunk; sukurk testinę grupę su savo pirmos ir paskutinės pamokos datomis, pradžia ir pabaiga. Grupės datos – kas savaitę tos pačios savaitės dienos pamokos, Lietuvos laiku.
- Atskiroje testinėje aplinkoje po privatumo patvirtinimo įjunk MS_PRIVACY_READY=true, pateik 6 išgalvotas registracijas ir patikrink, kad 5 rezervuotos, 1 laukia. Patikrink vienu metu pateikiamas užklausas, atšaukimą, laukiančiojo perkėlimą, 3 patvirtintų mokinių būseną ir anoniminio vartotojo prieigos draudimą.
- Patikrink formą telefone, el. pašto adresą, administravimo prisijungimą, rinkimo sąlygas, laiko juostą ir Hostinger serverio logus.
- Prieš tikrų mokinių registraciją papildyk registracijos privatumo informaciją patvirtintais veiklos vykdytojo duomenimis, saugojimo terminu ir duomenų tvarkymo sąlygomis; nustatyk atšauktų registracijų ištrynimo tvarką. Dabartinis tekstas yra trumpas projekto juodraštis, ne išsami privatumo politika. Pasirūpink pakankama apsauga nuo automatizuoto šlamšto (pagrindiniai limitai jau yra, tačiau nėra CAPTCHA / el. pašto patvirtinimo).
- Po patikros pašalink testinius įrašus. Tik tada leisk tikras registracijas su MS_PRIVACY_READY=true.

## Ribos
- Calendly individualių laikų automatiškai nesinchronizuoja su grupėmis: administratorei reikia patikrinti individualių pamokų kalendorių. Grupės tarpusavio laikų persidengimai tikrinami DB.
- Grupėje nėra atskiro mokinių prisijungimo, automatinio laukiančiųjų perkėlimo, mokėjimų ar priminimų. Administratoriaus prisijungimas galioja iki sesijos pabaigos (iki 1 val.); slaptažodį keisk Hostinger Environment variables (senos sesijos po slaptažodžio pakeitimo ir redeploy nebegalios).
- Rezervacijos užima vietą, kol administratorė patvirtina arba atšaukia; nėra automatinio rezervo galiojimo termino.
- MySQL versija tikrinta lokaliais API ir tvarkaraščių testais; reali Hostinger duomenų bazė šiame pokalbyje nepasiekiama. Prieš įjungiant registracijas būtina patikrinti SQL importą, vienalaikį registravimą, administratoriaus prisijungimą, atšaukimą ir laukiančiųjų perkėlimą.
