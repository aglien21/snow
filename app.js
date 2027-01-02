/* snow: mbështetje për WebView të vjetra (nga nderto.py) */
(function () {
  try {
    if (window.NodeList && NodeList.prototype && !NodeList.prototype.forEach) NodeList.prototype.forEach = Array.prototype.forEach;
    if (!Array.prototype.findIndex) Object.defineProperty(Array.prototype, "findIndex", { configurable: true, writable: true, value: function (f, t) {
      for (var i = 0; i < this.length; i++) { if (f.call(t, this[i], i, this)) return i; } return -1; } });
    if (!Math.trunc) Math.trunc = function (x) { x = +x; return x < 0 ? Math.ceil(x) : Math.floor(x); };
    var E = window.Element && Element.prototype;
    if (E) {
      if (!E.matches) E.matches = E.webkitMatchesSelector || E.msMatchesSelector || E.mozMatchesSelector;
      if (!E.closest) E.closest = function (s) { var el = this; while (el && el.nodeType === 1) { if (el.matches(s)) return el; el = el.parentNode; } return null; };
      if (!E.remove) E.remove = function () { if (this.parentNode) this.parentNode.removeChild(this); };
    }
  } catch (e) {}
})();
/* Snow IPTV për Samsung TV (Tizen) dhe Android (TV + telefon) – lojtar IPTV në shqip.
   Burimi: Xtream Codes (host + përdorues + fjalëkalim) ose link M3U.
   Videoja luhet me AVPlay të televizorit: luan .ts, HLS, MPEG-2, HEVC, MP2… direkt nga ofruesi. */
"use strict";
var VERSIONI = "1.9.20";
(function () {   // TV i vjetër pa "gap" te flex (Chromium < 84, p.sh. Samsung 2020): app.css përdor margin në vend të tij
  try {
    var d = document.createElement("div");
    d.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden";
    d.appendChild(document.createElement("div")); d.appendChild(document.createElement("div"));
    (document.body || document.documentElement).appendChild(d);
    var ka = d.scrollHeight === 1; d.parentNode.removeChild(d);
    if (!ka) document.documentElement.className += " pa-gap";
  } catch (e) {}
})();
var PANELI = "http://130.61.238.162:8000/snow/api/pajisja";   // paneli i administratorit (Oracle)
// Listat i cakton VETËM administratori nga paneli: klienti s'mund të shtojë/ndryshojë lista nga TV-ja.
// (Listat që TV-ja i kishte shtuar vetë më parë mbeten dhe mund të fshihen.) SNOW_LEJO_SHTIM vetëm për testet.
var LEJO_SHTIM = !!window.SNOW_LEJO_SHTIM;
var $ = function (s) { return document.querySelector(s); };
var NE_TV = !!(window.webapis && window.webapis.avplay);
function eSamsung() { return !!window.tizen && !window.SNOW_ANDROID && !window.SNOW_WEB; }   // vetëm TV Samsung (Android, PC, TVIP, LG/Hisense kanë tizen-in e tyre të rremë)
function eTvip() { return window.SNOW_WEB === "tvip"; }
function paNgjEkran() { return eSamsung() || eTvip(); }   // Samsung + TVIP: ▼ në fund → kanali i parë; butonat me ngjyra vetëm si udhëzim
try { if (eSamsung()) document.documentElement.classList.add("samsung"); if (eTvip()) document.documentElement.classList.add("tvip"); } catch (e) {}

// ------------------------------------------------------------------ ruajtja
var LS = {
  get: function (k, d) { try { var v = localStorage.getItem("mi_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem("mi_" + k, JSON.stringify(v)); } catch (e) {} if ((k === "pajisja_id" || k === "pajisja_celesi") && window.MI_RUAJ_IDENTITET) { try { window.MI_RUAJ_IDENTITET(); } catch (e2) {} } if (RZ_RE.test("mi_" + k)) rzNdryshoi(); }
};
// ⭐ kopja e të preferuarave te paneli: çdo ndryshim merr një numër (rz_rev) dhe dërgohet; kur paneli ka numër më të madh
// se TV-ja (TV-ja humbi ruajtjen), TV-ja i merr prej andej. Paneli i vjetër (pa "ruajtja_rev") = asgjë s'ndryshon.
var RZ_RE = /^mi_(fav_|favR_)/;
var RZ = { gati: false, aplikon: false, timer: null, duke: false };
// ------------------------------------------------------------------ gjuha (shqip / English)
var GJ = LS.get("gjuha", "sq") === "en" ? "en" : "sq";
var EN = {"🏆 Eventet sportive": "🏆 Sport events", "Asnjë ndeshje sot e nesër në kanalet e tua.": "No matches today or tomorrow on your channels.", "● LIVE · filloi në ": "● LIVE · started at ", "OK: shiko tani": "OK: watch now", "⏰ Kujtesa është vendosur: kur të fillojë, kalon vetë te kanali. OK: hiqe": "⏰ Reminder set: when it starts, it switches to the channel. OK: remove", "OK: ⏰ më kujto kur të fillojë (kalon vetë te kanali)": "OK: ⏰ remind me when it starts (switches to the channel)", "shkarkimi ngeci (s'erdhi asgjë për 90 sekonda)": "the download stalled (nothing arrived for 90 seconds)", "serveri s'u përgjigj për 60 sekonda": "the server did not respond for 60 seconds", "Ka filluar · ": "Started · ", "Fillon në ": "Starts at ", "🔴 Po luhet tani": "🔴 Live now", "🏆 Sporti sot në TV": "🏆 Sport on TV today", "🏆 Njoftimet e sportit": "🏆 Sport notifications", "Ndeshjet dhe garat e rëndësishme në cep të ekranit, kur e ke kanalin në listë": "Important matches and races in the corner of the screen, when the channel is in your list", "Provë": "Test", "Kategoria e Parë": "Albanian First Division", "✓ ⏰ Kalon vetë te ky kanal në ": "✓ ⏰ Switches to this channel at ", "OK: ✓ kalo vetë te ky kanal kur fillon": "OK: ✓ switch to this channel when it starts", "▲▼ programet · ◀ ▶ kanali tjetër · OK: ✓ / hiq kujtesën · <i class='ng ng-j'></i>/ Back: mbyll": "▲▼ programmes · ◀ ▶ other channel · OK: ✓ / remove reminder · <i class='ng ng-j'></i>/ Back: close", "⏰ Kujtesa u hoq": "⏰ Reminder removed", "✓ ⏰ Në ": "✓ ⏰ At ", " kalon vetë te ": " it switches to ", " (në një listë tjetër)": " (in another list)", " · kanali s'u gjet te lista": " · channel not found in the list", "⏰ Po fillon: ": "⏰ Starting now: ", "Kalon vetë pas ": "Switching in ", " sekondash": " seconds", "▶ Shko tani": "▶ Go now", "✖ Jo, qëndro këtu": "✖ No, stay here", "⏰ S'ke kujtesa. Te guida (🟢) zgjidh një program që s'ka filluar dhe shtyp OK.": "⏰ No reminders. In the guide (🟢) choose a programme that hasn't started and press OK.", "Mbyll": "Close", "⏰ Kujtesat (OK mbi njërën për ta hequr)": "⏰ Reminders (OK on one to remove it)", "⏰ Kujtesat": "⏰ Reminders", "Programet e shënuara me ✓ te guida: kanali hapet vetë kur fillojnë": "Programmes marked ✓ in the guide: the channel opens by itself when they start", "Rendit": "Sort", "Më të rejat": "Newest", "Vlerësimi": "Rating", "📅 Sipas datës (më të rejat)": "📅 By date added (newest)", "🔤 Sipas alfabetit (A–Z)": "🔤 Alphabetical (A–Z)", "⭐ Sipas vlerësimit": "⭐ By rating", "⌨️ Tastiera në ekran": "⌨️ On-screen keyboard", "Automatike": "Automatic", "Snow (me shigjeta)": "Snow (arrow keys)", "E sistemit": "System", "Nëse tastiera e Android TV mbyllet vetë, zgjidh Snow": "If the Android TV keyboard closes by itself, choose Snow", "▲▼◀▶ zgjidh · OK shkruaj · Back mbyll": "▲▼◀▶ choose · OK type · Back close", "Ndryshon gjuhën e aplikacionit (rihapet)": "Changes the app language (the app reopens)", "Serveri u përgjigj me gabim ": "The server replied with error ","Përgjigje e pakuptueshme nga serveri": "Unreadable reply from the server","S'u lidh dot me serverin. Kontrollo adresën dhe internetin.": "Could not connect to the server. Check the address and your internet.","Serveri nuk u përgjigj (koha mbaroi).": "The server did not reply (timed out).","Emri ose fjalëkalimi është i gabuar.": "Wrong username or password.","Pa emër": "No name","Linku nuk është playlist M3U.": "The link is not an M3U playlist.","Të tjera": "Other","Playlist-a është bosh.": "The playlist is empty.","guida është shumë e madhe për këtë TV (provo vetëm AL)": "the guide is too large for this TV (try only AL)","guida është shumë e madhe për këtë pajisje (provo vetëm AL)": "the guide is too large for this device (try only AL)","serveri u përgjigj ": "the server replied ","s'u lidh dot": "could not connect","koha mbaroi": "timed out","pa stream": "no stream","skedari .gz është i prerë": "the .gz file is truncated","skedari .gz është i dëmtuar": "the .gz file is damaged","skedari .gz s'mbështetet": "the .gz file is not supported","skedari .gz është bosh ose i dëmtuar": "the .gz file is empty or damaged","duke u shkarkuar…": "downloading…","asnjë kanal i listës s'u gjet në këtë guidë": "none of the list's channels were found in this guide",": skedari s'duket si guidë XMLTV": ": the file does not look like an XMLTV guide","pa link": "no link"," kanal": " channel"," kanale": " channels"," · po rifreskohet…": " · refreshing…","⚠️ s'u ngarkua": "⚠️ not loaded","përgjigje e gabuar": "invalid reply","paneli pret që administratori të pranojë çelësin e ri": "the panel is waiting for the administrator to accept the new key","paneli s'u arrit": "panel not reachable","📋 Listat u përditësuan nga administratori": "📋 The lists were updated by the administrator","📋 Administratori e hoqi listën": "📋 The administrator removed the list","📋 Administratori të dërgoi listën": "📋 The administrator sent you the list","📢 <b>Mesazh</b><br><div style='margin-top:16px;text-align:left;white-space:pre-wrap'>": "📢 <b>Message</b><br><div style='margin-top:16px;text-align:left;white-space:pre-wrap'>","U hoq nga të preferuarat": "Removed from favourites","⭐ U shtua te të preferuarat": "⭐ Added to favourites","Automatik": "Automatic","Mbush ekranin": "Fill screen","Origjinal (me shirita)": "Original (with bars)","🖼️ Figura: ": "🖼️ Picture: ","  · ruhet për këtë kanal": "  · saved for this channel","Nuk po hapet.": "It won't open.","S'u lidh dot me serverin e kanalit.": "Could not connect to the channel's server.","Formati i këtij kanali nuk mbështetet.": "This channel's format is not supported.","<small>Mund të jetë offline, ose abonimi po përdoret në një pajisje tjetër. (": "<small>It may be offline, or the subscription is in use on another device. (","Hap fillimisht një listë me kanale": "Open a list with channels first","<h2>🧪 Prova ": "<h2>🧪 Test "," (si tani)": " (current)","<div class='prog'><div class='tit'>A duket figura brenda kutisë lart?</div><div class='per'>Prit 2–3 sekonda pas çdo prove.</div></div>": "<div class='prog'><div class='tit'>Can you see the picture in the box above?</div><div class='per'>Wait 2–3 seconds after each test.</div></div>","<div class='prog'><div class='ora-p'>▼ prova tjetër · ▲ e mëparshmja</div><div class='tit'>OK = kjo punon (ruhet)</div><div class='per'>Back = anulo</div></div>": "<div class='prog'><div class='ora-p'>▼ next test · ▲ previous</div><div class='tit'>OK = this one works (saved)</div><div class='per'>Back = cancel</div></div>","✅ U ruajt prova ": "✅ Saved test "," për kutinë e vogël": " for the small box","✅ Kutia e vogël: si më parë": "✅ Small box: as before","Testi u anulua": "Test cancelled","📺 Të gjitha": "📺 All","⭐ Të preferuarat": "⭐ Favourites","🕘 Të fundit": "🕘 Recent","Këtu dalin kanalet që ke parë së fundi.": "Channels you watched recently appear here.","Bosh": "Empty","S'ka guidë për këtë kanal.": "No guide for this channel.","Duke marrë guidën…": "Loading the guide…","TANI · ": "NOW · ","TANI": "NOW","<div class='ndihme'>OK: shiko këtu · OK përsëri: ekran i plotë · Mbaj OK: ⭐<div class='ngjyrat'>": "<div class='ndihme'>OK: watch here · OK again: full screen · Hold OK: ⭐<div class='ngjyrat'>","Pastaj ": "Next ","▲▼ / CH: kanal tjetër · OK: menuja · ◀: lista · ◀◀: kategoritë · Back: dil<br>": "▲▼ / CH: other channel · OK: menu · ◀: list · ◀◀: categories · Back: exit<br>",">Figura (": ">Picture (","OK: pauzë · ◀ ▶: 10 sek · ⏪ ⏩: 1 min · Back: dil<br><span class='ngj'><i class='ng ng-v'></i>/ ▼: figura (": "OK: pause · ◀ ▶: 10 sec · ⏪ ⏩: 1 min · Back: exit<br><span class='ngj'><i class='ng ng-v'></i>/ ▼: picture (","Kanalet · ": "Channels · ","▶ Episodi tjetër": "▶ Next episode","Vazhdo nga ": "Resume from ","▶ Vazhdo": "▶ Resume","⟲ Nga fillimi": "⟲ From the start","Të gjitha": "All","Ende s'ke të preferuar. Mbaj OK të shtypur mbi një poster.": "No favourites yet. Hold OK on a poster to add one.","S'ka seriale.": "No series.","S'ka filma.": "No movies.","Duke hapur serialin…": "Opening the series…","Ky serial s'ka episode.": "This series has no episodes.","Sezoni ": "Season "," episode": " episodes","Serial-i nuk u hap: ": "The series did not open: ","Episodi ": "Episode ","Shkruaj të paktën 2 shkronja.": "Type at least 2 letters.","Kanal · ": "Channel · ","Film": "Movie","Serial": "Series","Asgjë me „": "Nothing for “","Shkruaj diçka për të kërkuar.": "Type something to search.","📺 ID e këtij TV": "📺 This TV's ID","Çelësi: ": "Key: "," · jepja administratorit": " · give it to the administrator","Duke pyetur panelin…": "Asking the panel…","📋 Lista aktive": "📋 Active list","➕ Shto listë të re": "➕ Add a new list","✏️ Ndrysho listën aktive": "✏️ Edit the active list","🗑️ Fshi listën aktive": "🗑️ Delete the active list","🔄 Rifresko kanalet": "🔄 Refresh channels","📅 Guida (EPG)": "📅 Guide (EPG)"," · OK: rifresko": " · OK: refresh","Shto linkun te „Ndrysho listën aktive“ (p.sh. AL)": "Add the link in “Edit the active list” (e.g. AL)","Duke shkarkuar guidën…": "Downloading the guide…","🎚️ Formati i kanaleve live": "🎚️ Live channel format","Nëse kanalet ngecin ose s'hapen, provo formatin tjetër": "If channels stutter or don't open, try the other format","🖼️ Formati i figurës": "🖼️ Picture format","Për të gjitha kanalet. Për një kanal të vetëm: shtyp ▶ kur je në ekran të plotë": "For all channels. For a single channel: press ▶ in full screen","🧪 Testo kutinë e videos": "🧪 Test the video box","Prova ": "Test ","Standarde": "Standard","Nëse figura s'del te kutia e vogël (zëri po): provo mënyrat një nga një": "If the small box has sound but no picture: try the modes one by one","📐 Shkalla e videos": "📐 Video scale","Normale": "Normal","VETËM nëse video del gabim ose s'duket (Samsung 4K 2020): provo ×2": "ONLY if the video is misplaced or missing (Samsung 4K 2020): try ×2","📐 Shkalla e videos: ": "📐 Video scale: "," · kthehu te Live dhe shiko kutinë": " · go back to Live and check the box","🔞 Kategoritë për të rritur": "🔞 Adult categories","Të fshehura": "Hidden","Të dukshme": "Visible","⬇️ Kontrollo për përditësim": "⬇️ Check for updates"," s'u hap": " failed to open","▶️ Kur hapet: nis kanalin e fundit": "▶️ On start: play the last channel","Po": "Yes","Jo": "No","përditësuar nga GitHub": "updated from GitHub","versioni i instaluar": "installed version","<div style='margin:-4px 0 14px;font-size:20px;color:#ff9f43;color:var(--theks2)'>⚠️ Versioni ": "<div style='margin:-4px 0 14px;font-size:20px;color:#ff9f43;color:var(--theks2)'>⚠️ Version "," s'u hap në këtë pajisje": " failed to open on this device",". „Kontrollo për përditësim” e provon përsëri.</div>": ". “Check for updates” will try it again.</div>","pa afat": "no expiry","Llogaria: <b>": "Account: <b>","</b><br>Statusi: <b>": "</b><br>Status: <b>","</b><br>Skadon: <b>": "</b><br>Expires: <b>","</b><br>Lidhje njëkohësisht: <b>": "</b><br>Max connections: <b>","<div style='background:#1c2333;border-radius:12px;padding:14px 18px;margin:0 0 14px'>📺 ID e TV-së: <b style='font-size:30px;letter-spacing:1px'>": "<div style='background:#1c2333;border-radius:12px;padding:14px 18px;margin:0 0 14px'>📺 TV ID: <b style='font-size:30px;letter-spacing:1px'>","</b><br>Çelësi: <b style='font-size:26px'>": "</b><br>Key: <b style='font-size:26px'>","</b><br>Paneli: ": "</b><br>Panel: ","✅ i lidhur": "✅ connected","duke u lidhur…": "connecting…","Kanale: <b>": "Channels: <b>","</b> · Filma: <b>": "</b> · Movies: <b>","</b> · Seriale: <b>": "</b> · Series: <b>","<br>Guida: <b>": "<br>Guide: <b>","<br><br><b>Telekomanda</b><br>▲▼◀▶ lëviz · OK zgjidh · Mbaj OK: ⭐ të preferuarat<br>CH+/CH−: faqja e listës (në ekran të plotë: kanali tjetër) · Numrat: shko te kanali<br>🔴 Listat · 🟢 Guida e plotë · 🟡 Formati i figurës · 🔵 Grupet e kanaleve<br>Back: kthehu": "<br><br><b>Remote</b><br>▲▼◀▶ move · OK select · Hold OK: ⭐ favourites<br>CH+/CH−: list page (full screen: other channel) · Numbers: go to channel<br>🔴 Lists · 🟢 Full guide · 🟡 Picture format · 🔵 Channel groups<br>Back: go back","🟡 Formati: hap fillimisht një kanal ose film": "🟡 Format: open a channel or movie first"," · duket në ekran të plotë": " · visible in full screen","🔵 Grupet: dil fillimisht nga filmi (Back)": "🔵 Groups: exit the movie first (Back)","📋 Zgjidh playlistën": "📋 Choose a playlist","E diel": "Sunday","E hënë": "Monday","E martë": "Tuesday","E mërkurë": "Wednesday","E enjte": "Thursday","E premte": "Friday","E shtunë": "Saturday","Sot": "Today","Nesër": "Tomorrow","Dje": "Yesterday"," orë": " h","Guida (EPG) e listës": "List guide (EPG)","Guida nga ofruesi": "Provider guide","Guida nga serveri": "Server guide","🟢 Guida është për kanalet live": "🟢 The guide is for live channels","🟢 Guida: shko te Live dhe zgjidh një kanal": "🟢 Guide: go to Live and choose a channel","S'ka guidë për këtë kanal.<br><br>Shto guidën te lista: Cilësimet → 📅 Guida (p.sh. <b>AL</b>).": "No guide for this channel.<br><br>Add a guide to the list: Settings → 📅 Guide (e.g. <b>AL</b>).","<span class='gp-etiketa tani'>TANI · mbaron pas ": "<span class='gp-etiketa tani'>NOW · ends in ","<span class='gp-etiketa'>Fillon pas ": "<span class='gp-etiketa'>Starts in ","Duke marrë përshkrimin…": "Loading the description…","S'ka përshkrim për këtë program.": "No description for this programme.","▲▼ programet · ◀ ▶ kanali tjetër · OK: shiko kanalin · <i class='ng ng-j'></i>/ Back: mbyll": "▲▼ programmes · ◀ ▶ other channel · OK: watch channel · <i class='ng ng-j'></i>/ Back: close","Cilën listë do të hapësh?": "Which list do you want to open?","🔒 Këtë listë e menaxhon administratori": "🔒 This list is managed by the administrator","Ta fshij listën „": "Delete the list “","🗑️ Po, fshije": "🗑️ Yes, delete","Ndrysho listën": "Edit list","Shto listë të re": "Add a new list","Mirë se erdhe! Shto listën e parë": "Welcome! Add your first list","Abonimi": "Subscription","📺 ID e këtij TV: <b>": "📺 This TV's ID: <b>","</b> · Çelësi: <b>": "</b> · Key: <b>","<br><small>Nëse administratori ta dërgon listën, ajo hapet vetë këtu.</small>": "<br><small>If the administrator sends you a list, it opens here automatically.</small>","◀  Xtream Codes (server + përdorues + fjalëkalim)  ▶": "◀  Xtream Codes (server + username + password)  ▶","◀  Link M3U  ▶": "◀  M3U link  ▶","Lista": "List","Plotëso serverin, përdoruesin dhe fjalëkalimin.": "Fill in the server, username and password.","Linku u kthye në Xtream (me guidë, filma e seriale)": "The link was converted to Xtream (with guide, movies and series)","Shkruaj linkun M3U.": "Enter the M3U link.","Duke u lidhur…": "Connecting…","Duke ngarkuar „": "Loading “","⚠️ Lista „": "⚠️ The list “","“ nuk u ngarkua.<br><small>": "” did not load.<br><small>","↻ Provo përsëri": "↻ Try again","⚙️ Ndrysho listën": "⚙️ Edit list","📋 Listë tjetër": "📋 Another list","S'ka kanal me numrin ": "No channel with number ","Të dalësh nga Snow IPTV?": "Exit Snow IPTV?","Po, dil": "Yes, exit","(në shfletues s'mund të dalë)": "(can't exit in a browser)","⏸ Pauzë": "⏸ Paused","▶ Vazhdon": "▶ Playing","Përditësimet s'janë aktive në këtë version": "Updates are not active in this version","Duke kontrolluar në GitHub…": "Checking GitHub…","⬇️ U shkarkua versioni i ri <b>": "⬇️ Downloaded the new version <b>","</b>.<br>Ta hap tani?": "</b>.<br>Open it now?","Po, rihape": "Yes, reopen","Më vonë": "Later","Listat": "Lists","Guida": "Guide","Formati": "Format","Grupet": "Groups"," program": " programme"," programe": " programmes","gabim ": "error ","Ende s'ke të preferuar.<br>Mbaj <b>OK</b> të shtypur mbi një kanal.": "No favourites yet.<br>Hold <b>OK</b> on a channel to add one."," (abonimi)": " (subscription)","“": "”","“?": "”?","“…": "”…","📺 Live": "📺 Live","🎬 Filma": "🎬 Movies","🎞️ Seriale": "🎞️ Series","🔍 Kërko": "🔍 Search","⚙️ Cilësimet": "⚙️ Settings","Kategoritë": "Categories","Kanalet": "Channels","Zgjidh një kanal": "Choose a channel","Filma": "Movies","Seriale": "Series","Sezonat": "Seasons","Episodet": "Episodes","Shkruaj emrin e kanalit, filmit ose serialit…": "Type the name of a channel, movie or series…","Shtyp OK te kutia për tastierën · ↓ për rezultatet": "Press OK on the box for the keyboard · ↓ for results","Shto listën": "Add list","Shkruaj të dhënat që të ka dhënë ofruesi. Shtyp": "Enter the details your provider gave you. Press","te një fushë për tastierën.": "on a field for the keyboard.","Mund të ngjitësh edhe linkun e plotë": "You can also paste the full link","te „Serveri“: e ndaj vetë.": "into “Server”: it is split automatically.","Emri i listës": "List name","p.sh. Abonimi": "e.g. Subscription","Lloji": "Type","Serveri (host:porta)": "Server (host:port)","Përdoruesi": "Username","Fjalëkalimi": "Password","Linku M3U": "M3U link","Guida EPG (opsionale) – p.sh.": "EPG guide (optional) – e.g.",", ose": ", or",", ose një link .xml / .xml.gz": ", or a .xml / .xml.gz link","✔ Ruaj dhe hyr": "✔ Save and enter","Anulo": "Cancel","http://serveri.com:8080": "http://server.com:8080","Duke u hapur…": "Opening…", "🔒 Listat i cakton administratori": "🔒 Lists are assigned by the administrator", "Mirë se erdhe në Snow IPTV!": "Welcome to Snow IPTV!", "<br><small>Jepja këto administratorit. Sapo të ta caktojë listën, ajo hapet vetë këtu.</small>": "<br><small>Give these to the administrator. As soon as they assign your list, it opens here automatically.</small>", "Guidën e cakton administratori te paneli": "The guide is set by the administrator in the panel", "⚽ Njoftimet e ndeshjeve": "⚽ Match notifications", "Ndeshjet e rëndësishme të futbollit në cep të ekranit (kanalet shqip dhe italisht)": "Important football matches in the corner of the screen (Albanian and Italian channels)", "⚽ Ka filluar · ": "⚽ Started · ", "⚽ Fillon në ": "⚽ Starts at ", "OK: shiko · Back: mbyll": "OK: watch · Back: close", "⚽ Ndeshjet e sotme": "⚽ Today's matches", " të tjera": " more", "OK: shiko të parën · Back: mbyll": "OK: watch the first · Back: close", "Kampionati Botëror": "World Cup", "Kampionati Europian": "European Championship", "Kualifikueset e Botërorit": "World Cup qualifiers", "Kualifikueset e Europianit": "Euro qualifiers", "Liga e Kombeve": "Nations League", "Ndeshje miqësore": "Friendly", " · ◀ kategoritë": " · ◀ categories", "↕ Ndrysho renditjen (lart / poshtë)": "↕ Change the order (up / down)", "☆ Hiq nga të preferuarat": "☆ Remove from favourites", "↕ ▲▼ lëviz · OK: ruaj": "↕ ▲▼ move · OK: save", "↕ Lëvize me ▲ ▼ · OK: ruaj": "↕ Move it with ▲ ▼ · OK: save", "✓ Renditja u ruajt": "✓ Order saved", " · Mbaj OK: rendit": " · Hold OK: reorder"};
(function () { var x = {"⏹ Ndalo": "⏹ Stop", "⏭ Filmi tjetër": "⏭ Next movie", "🔁 Përsërite": "🔁 Repeat", "⏭ Pas mbarimit të filmit": "⏭ When a movie ends", "Pas filmit: ": "After the movie: ", "Ndalo: kthehet te filmat · Filmi tjetër: nis vetë filmin pasardhës të kategorisë · Përsërite: e nis përsëri. Mund ta ndryshosh edhe te faqja e filmit": "Stop: back to movies · Next movie: plays the next movie of the category · Repeat: plays it again. You can also change it on the movie page", "▶ Shiko": "▶ Watch", "☆ Shto te të preferuarat": "☆ Add to favourites", "★ Hiq nga të preferuarat": "★ Remove from favourites", "Duke marrë përshkrimin…": "Loading the description…", "S'ka përshkrim për këtë film.": "No description for this movie.", "Regjia: ": "Director: ", "Aktorët: ": "Cast: ", " orë ": " h ", " min": " min", "◀ ▶ zgjidh · OK · ▲▼ lëviz përshkrimin · Back: kthehu": "◀ ▶ choose · OK · ▲▼ scroll the description · Back: go back", "⏭ Filmi tjetër: ": "⏭ Next movie: ", "🔁 Përsëri: ": "🔁 Again: ", "Përshkrimi: TMDB": "Description: TMDB", "si ": "as ", "Përshkrimi:": "Description:", "ℹ️ Rreth aplikacionit": "ℹ️ About", "Përshkrimet, posterat dhe aktorët e filmave vijnë nga TMDB": "Movie descriptions, posters and cast come from TMDB",
  "Përshkrimet, posterat dhe aktorët e filmave vijnë nga TMDB (themoviedb.org).": "Movie descriptions, posters and cast come from TMDB (themoviedb.org)."}; for (var k in x) EN[k] = x[k]; })();
EN["🎬 Si përdoret Snow"] = "🎬 How to use Snow"; EN["📖 Video udhëzuese"] = "📖 Guide video";
EN["<div class='ndihme'>OK: shiko videon<div class='ngjyrat'>"] = "<div class='ndihme'>OK: watch the video<div class='ngjyrat'>";
EN["◀ ▶ zgjidh butonin · OK: hape · ▲ / Back: kthehu"] = "◀ ▶ choose a button · OK: open · ▲ / Back: go back";
EN[" · 🔒 HTTPS"] = " · 🔒 HTTPS"; EN["Ora "] = "Time "; EN["Po kontrolloj llogarinë te ofruesi…"] = "Checking the account with the provider…"; EN["TV-ja s'ka internet"] = "The TV has no internet"; EN["Kontrollo Wi-Fi-n ose kabllon e rrjetit."] = "Check the Wi-Fi or the network cable."; EN["Serveri në shtëpi e refuzoi hyrjen"] = "The home server refused the login"; EN["Ofruesi e refuzoi llogarinë"] = "The provider refused the account"; EN["Llogaria është bllokuar ose fjalëkalimi s'pranohet më."] = "The account is blocked or the password is no longer accepted."; EN["Abonimi ka skaduar"] = "The subscription has expired"; EN["Skadoi më "] = "Expired on "; EN["Llogaria është bllokuar nga ofruesi"] = "The account was blocked by the provider"; EN["Llogaria nuk është aktive"] = "The account is not active"; EN["Abonimi është i zënë: "] = "The subscription is busy: "; EN[" nga "] = " of "; EN[" lidhje"] = " connections"; EN["Është i hapur në një pajisje tjetër, ose ofruesi s'e ka liruar ende lidhjen e mëparshme (zakonisht lirohet vetë)."] = "It is open on another device, or the provider has not yet released the previous connection (it usually frees up by itself)."; EN["Llogaria është në rregull, por ky film s'po vjen"] = "The account is fine, but this movie is not coming through"; EN["Llogaria është në rregull, por ky kanal s'po vjen"] = "The account is fine, but this channel is not coming through"; EN["Aktive · "] = "Active · "; EN[" lidhje. Provo një kanal tjetër: nëse s'hapet asnjë, ofruesi po e bllokon përkohësisht ose ka problem në server."] = " connections. Try another channel: if none opens, the provider is blocking it temporarily or has a server problem."; EN["PC-ja në shtëpi s'po përgjigjet"] = "The home PC is not responding"; EN["Serveri i ofruesit s'po përgjigjet"] = "The provider's server is not responding"; EN["Interneti yt punon (paneli u lidh). "] = "Your internet works (the panel connected). "; EN["Problemi është te serveri, jo te TV-ja."] = "The problem is with the server, not the TV."; EN["TV: "] = "TV: "; EN["Serveri s'u përgjigj. Po e provoj nga jashtë (Oracle)…"] = "The server did not answer. Testing it from outside (Oracle)…"; EN["Serveri i ofruesit s'përgjigjet as nga jashtë"] = "The provider's server does not answer from outside either"; EN["U provua edhe nga Oracle"] = "Also tested from Oracle"; EN["adresa s'u gjet"] = "address not found"; EN["porta s'pranon lidhje"] = "port refuses connections"; EN["s'u përgjigj"] = "no answer"; EN["Më shumë gjasa serveri ka rënë: s'është problem i internetit tënd. Prit pak ose njofto ofruesin."] = "Most likely the server is down: it is not your internet. Wait a little or tell the provider."; EN["Linja e shtëpisë s'arrin te serveri i ofruesit"] = "Your home line cannot reach the provider's server"; EN["Nga jashtë serveri punon (u provua nga Oracle). Ose ISP-ja (interneti i shtëpisë) po e bllokon, ose ofruesi ka bllokuar IP-në e shtëpisë. Me internetin e telefonit duhet të punojë."] = "The server works from outside (tested from Oracle). Either your ISP (home internet) is blocking it, or the provider has blocked your home IP. It should work on mobile data."; EN["Serveri punon nga jashtë. Po provoj adresën direkte (IP)…"] = "The server works from outside. Trying the direct address (IP)…"; EN["Interneti i shtëpisë po e bllokon adresën e ofruesit (DNS)"] = "Your home internet is blocking the provider's address (DNS)"; EN["Serveri punon: u arrit nga Oracle dhe nga TV-ja me IP direkte. Zgjidhja: vendos DNS 1.1.1.1 ose 8.8.8.8 te rrjeti i TV-së ose te ruteri."] = "The server works: reached from Oracle and from the TV by direct IP. Fix: set DNS 1.1.1.1 or 8.8.8.8 in the TV's network settings or on the router."; EN["🏠 Kanalet e mia"] = "🏠 My channels"; EN["🎬 Filmat e mi"] = "🎬 My movies"; EN["🎬 Film"] = "🎬 Movie"; EN["🎬 Film nga shtëpia"] = "🎬 Movie from home"; EN["<div class='ndihme'>OK: shiko filmin · Mbaj OK: ⭐<div class='ngjyrat'>"] = "<div class='ndihme'>OK: watch the movie · Hold OK: ⭐<div class='ngjyrat'>"; EN[" · HTTP (HTTPS s'u lidh)"] = " · HTTP (HTTPS did not connect)";
var EN2 = { "⭐ Të preferuarat u rikthyen nga paneli": "⭐ Favourites restored from the panel", "🎬 Duke ngarkuar filmat…": "🎬 Loading movies…", "🎞️ Duke ngarkuar serialet…": "🎞️ Loading series…", "📺 Duke ngarkuar kanalet…": "📺 Loading channels…",
  "⚠️ Filmat s'u ngarkuan: ": "⚠️ Movies did not load: ", "⚠️ Serialet s'u ngarkuan: ": "⚠️ Series did not load: ", "🎬 Kërko edhe te filmat dhe serialet": "🎬 Search movies and series too",
  "OK: ngarkoji (lista është e madhe, mund të zgjasë pak)": "OK: load them (big list, may take a moment)", "Duke hapur „": "Opening “",
  "🎨 Ngjyra e shiritit të programit": "🎨 Programme bar colour", "📏 Trashësia e shiritit të programit": "📏 Programme bar thickness",
  "🔎 Madhësia e emrave të kategorive dhe kanaleve": "🔎 Category and channel text size",
  "OK: kalo mes 7 ngjyrave": "OK: cycle through 7 colours", "OK: 5, 8 ose 12 px": "OK: 5, 8 or 12 px",
  "OK: normale → të mëdha → shumë të mëdha": "OK: Normal → Large → Extra large",
  "Blu e çelët (parazgjedhje)": "Light blue (default)", "E bardhë": "White", "E verdhë": "Yellow",
  "E gjelbër": "Green", "Portokalli": "Orange", "E kuqe": "Red", "Vjollcë": "Purple",
  "Të mëdha": "Large", "Shumë të mëdha": "Extra large",
  "⚙️ Cilësimet": "⚙️ Settings", "📋 Listat dhe guida": "📋 Lists and guide",
  "ID e TV-së, listat aktive, rifreskimi dhe guida e programeve": "TV ID, active lists, refresh and programme guide",
  "🖼️ Figura dhe video": "🖼️ Picture and video", "Formati i kanalit dhe rregullimet e videos": "Channel format and video adjustments",
  "📺 Pamja e listës Live": "📺 Live list appearance", "Shiriti i programit dhe madhësia e shkrimit në listë": "Programme bar and text size in the list",
  "🎬 Filma dhe përmbajtja": "🎬 Movies and content", "Sjellja pas filmit dhe kategoritë për të rritur": "After-movie behavior and adult categories",
  "🔔 Njoftime dhe kujtesa": "🔔 Notifications and reminders", "Kujtesat e programeve dhe njoftimet sportive": "Programme reminders and sports notifications",
  "⚙️ Sjellja e aplikacionit": "⚙️ App behavior", "Nisja, gjuha dhe tastiera": "Startup, language and keyboard",
  "ℹ️ Rreth aplikacionit": "ℹ️ About the app", "Versioni, të dhënat dhe përditësimet": "Version, details and updates",
  "Zgjidh kategorinë dhe shtyp OK. Back kthehet te skedat.": "Choose a category and press OK. Back returns to the tabs.",
  "Shtyp Back për t’u kthyer te kategoritë.": "Press Back to return to categories.",
  "Përditësimet": "Updates", "Për të kërkuar versionin e fundit, zgjidh „Kontrollo për përditësim“ në këtë nënfaqe.": "To check for the latest version, choose ‘Check for update’ on this page.",
  "Llogaria": "Account", "Statusi": "Status", "Skadon": "Expires", "Lidhje njëkohësisht": "Concurrent connections",
  "Paneli": "Panel", "Kanale": "Channels", "Telekomanda": "Remote control"
};
for (var k2 in EN2) if (EN[k2] === undefined) EN[k2] = EN2[k2];
function T(s) { return GJ === "en" && EN[s] !== undefined ? EN[s] : s; }
function perktheNgarkuesin(s) {   // mesazhet e js/ngarkuesi.js (skedar i instaluar, mbetet shqip)
  s = String(s == null ? "" : s);
  if (GJ !== "en") return s;
  var m = s.match(/^✅ Snow IPTV u përditësua në versionin (\S+)/);
  if (m) return "✅ Snow IPTV was updated to version " + m[1];
  m = s.match(/ke më të riun \(([^)]*)\)/); if (m) return "You have the latest version (" + m[1] + ")";
  m = s.match(/versioni (\S+) u prish më parë/); if (m) return "version " + m[1] + " failed before";
  var t = { "pa adresë": "no address", "shkarkimi dështoi": "download failed", "skedarët s'duken në rregull": "the files don't look right",
    "s'ka vend për ruajtje": "not enough storage", "u mbyll gjatë hapjes": "closed while opening", "s'u hap brenda 30 sekondave": "did not open within 30 seconds" };
  for (var k in t) if (s.indexOf(k) >= 0) return s.replace(k, t[k]);
  return s;
}
function perktheDOM(rr) {   // tekstet fikse të ui.html
  if (GJ !== "en") return;
  rr = rr || document.body;
  var w = document.createTreeWalker(rr, 4, null, false), n, t, k, i, f;
  while ((n = w.nextNode())) { t = n.nodeValue; k = t.replace(/^\s+|\s+$/g, ""); if (k && EN[k] !== undefined) n.nodeValue = t.replace(k, function () { return EN[k]; }); }
  f = rr.querySelectorAll("[placeholder]");
  for (i = 0; i < f.length; i++) { k = f[i].getAttribute("placeholder"); if (EN[k] !== undefined) f[i].setAttribute("placeholder", EN[k]); }
  document.documentElement.lang = "en";
}
function dergoGjuhen() { try { if (window.SnowAndroid && window.SnowAndroid.setLang) window.SnowAndroid.setLang(GJ); } catch (e) {} }
function zgjidhGjuhenFillim() {   // vetëm në hapjen e parë (pa lista, gjuha s'është zgjedhur kurrë)
  if (DG || S.listat.length) return;
  dialog("🌐 <b>Zgjidh gjuhën</b><br>Choose your language", [
    { t: "Shqip", f: function () { LS.set("gjuha", "sq"); dergoGjuhen(); } },
    { t: "English", f: function () { if (GJ !== "en") ndryshoGjuhen(); } }]);
}
function ndryshoGjuhen() {
  GJ = GJ === "en" ? "sq" : "en";
  LS.set("gjuha", GJ); dergoGjuhen();
  njofto(GJ === "en" ? "🌐 English…" : "🌐 Shqip…", 3000);
  setTimeout(function () { try { L.ndalo(); } catch (e) {} location.reload(); }, 400);
}
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
// \p{L} (Unicode) s'njihet nga WebView-të e vjetra (Android TV të vjetër, Chrome < 64): aty përdoret një listë shkronjash e thjeshtë
var RE_INICIALET = (function () { try { return new RegExp("[^\\p{L}\\p{N} ]", "gu"); } catch (e) { return /[^0-9A-Za-z\u00AA\u00B5\u00BA\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u03FF\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF ]/g; } })();
function inicialet(e) { return String(e || "?").replace(RE_INICIALET, "").trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase() || "TV"; }
function ngjyra(e) { var h = 0; e = String(e || ""); for (var i = 0; i < e.length; i++) h = (h * 31 + e.charCodeAt(i)) % 360; return "hsl(" + h + ",45%,32%)"; }
function ora(t) { var d = new Date(t * 1000); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
function kohe(ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s = s % 60;
  return (h ? h + ":" + ("0" + m).slice(-2) : m) + ":" + ("0" + s).slice(-2); }
function b64(s) { if (!s) return ""; try { return decodeURIComponent(escape(atob(s))); } catch (e) { try { return atob(s); } catch (e2) { return s; } } }
function tani() { return Date.now() / 1000; }

var SHIRIT_NGJYRAT = [
  { id: "default", ng: "", t: "Blu e çelët (parazgjedhje)" },
  { id: "white", ng: "#ffffff", t: "E bardhë" },
  { id: "yellow", ng: "#ffd54f", t: "E verdhë" },
  { id: "green", ng: "#62d26f", t: "E gjelbër" },
  { id: "orange", ng: "#ff9f43", t: "Portokalli" },
  { id: "red", ng: "#ff5b5b", t: "E kuqe" },
  { id: "purple", ng: "#b388ff", t: "Vjollcë" }
];
var SHIRIT_TRASHESE = [5, 8, 12];
var MADHESITE_EMRAVE_LIVE = [
  { id: 0, kat: 26, kanal: 28, hKat: 64, hKanal: 76, t: "Normale" },
  { id: 1, kat: 30, kanal: 32, hKat: 72, hKanal: 84, t: "Të mëdha" },
  { id: 2, kat: 34, kanal: 36, hKat: 80, hKanal: 92, t: "Shumë të mëdha" }
];
var CIL = { pasFilmit: LS.get("pasFilmit", "ndalo"), figura: LS.get("figura", "auto"), formati: LS.get("formati", "auto"), fshihTeRritur: LS.get("fshihTeRritur", true), nisFundit: LS.get("nisFundit", true), shkalla: LS.get("shkalla", 1), kutia: LS.get("kutia", null),
  shiritNgjyra: LS.get("shiritNgjyra", "default"), shiritTrashesi: LS.get("shiritTrashesi", 5), madhesiaEmraveLive: LS.get("madhesiaEmraveLive", 0),
  oraEkrani: LS.get("oraEkrani", true), oraCepi: LS.get("oraCepi", "djathtas-lart") };
var ORA_CEPE = [
  { id: "djathtas-lart", t: "Djathtas lart" },
  { id: "majtas-lart", t: "Majtas lart" },
  { id: "djathtas-poshte", t: "Djathtas poshtë" },
  { id: "majtas-poshte", t: "Majtas poshtë" }
];
function oraCepiTani() {
  var id = String(CIL && CIL.oraCepi || "djathtas-lart");
  for (var i = 0; i < ORA_CEPE.length; i++) if (ORA_CEPE[i].id === id) return ORA_CEPE[i];
  return ORA_CEPE[0];
}
function ngjyraShirititCil() {
  var id = String(CIL.shiritNgjyra || "default");
  for (var i = 0; i < SHIRIT_NGJYRAT.length; i++) if (SHIRIT_NGJYRAT[i].id === id) return SHIRIT_NGJYRAT[i];
  return SHIRIT_NGJYRAT[0];
}
function trashesiaShirititCil() {
  var n = Number(CIL.shiritTrashesi);
  for (var i = 0; i < SHIRIT_TRASHESE.length; i++) if (SHIRIT_TRASHESE[i] === n) return n;
  return 5;
}
function madhesiaEmraveLiveCil() {
  var i = Number(CIL.madhesiaEmraveLive);
  return MADHESITE_EMRAVE_LIVE[i] || MADHESITE_EMRAVE_LIVE[0];
}
function parametratPamjesLive() {
  var m = madhesiaEmraveLiveCil(), h = trashesiaShirititCil();
  return { madh: m, hShirit: h, ngjyraShirit: ngjyraShirititCil().ng, hKat: m.hKat, hKanal: m.hKanal + Math.max(0, h - 5) };
}
function zbatoPamjetLive(rivizato) {
  if (typeof UI === "undefined" || !UI) return;
  var p = parametratPamjesLive(), l = [[UI.lKat, p.hKat], [UI.vKat, p.hKat], [UI.sKat, p.hKat], [UI.zKat, p.hKat], [UI.lKan, p.hKanal], [UI.zLista, p.hKanal]];
  for (var i = 0; i < l.length; i++) if (l[i][0]) { l[i][0].h = l[i][1]; if (rivizato) l[i][0].vizato(); }
}
function ruajCil() { for (var k in CIL) LS.set(k, CIL[k]); }

// ------------------------------------------------------------------ rrjeti
function merr(url, lloji, sek) {
  return new Promise(function (ok, jo) {
    var x = new XMLHttpRequest(), mbaroi = false;
    x.open("GET", url, true);
    x.timeout = (sek || 25) * 1000;
    x.onload = function () {
      mbaroi = true;
      if (x.status < 200 || x.status >= 300) return jo(new Error(T("Serveri u përgjigj me gabim ") + x.status));
      if (lloji === "text") return ok(x.responseText);
      var d; try { d = JSON.parse(x.responseText); } catch (e) { return jo(new Error(T("Përgjigje e pakuptueshme nga serveri"))); }
      x = null; ok(d);
    };
    x.onerror = function () { if (!mbaroi) jo(new Error(T("S'u lidh dot me serverin. Kontrollo adresën dhe internetin."))); };
    x.ontimeout = function () { jo(new Error(T("Serveri nuk u përgjigj (koha mbaroi)."))); };
    x.send();
  });
}
// ku të çon në fund një link (disa ofrues ridrejtojnë .ts te një server tjetër)
function linkuFundit(url) {
  return new Promise(function (ok) {
    var x = new XMLHttpRequest(), u = url, kryer = false;
    function mbaro() { if (kryer) return; kryer = true; try { x.abort(); } catch (e) {} ok(u); }
    x.open("GET", url, true);
    x.onreadystatechange = function () { if (x.readyState >= 2) { u = x.responseURL || url; mbaro(); } };
    x.onerror = mbaro; setTimeout(mbaro, 6000);
    x.send();
  });
}

// ------------------------------------------------------------------ burimet
var TE_RRITUR = /adult|xxx|18\s*\+|porn|erot|sex|\+18/i;
var XTREAM_RE = /^(https?:\/\/[^\/]+)\/(?:live\/)?([^\/]+)\/([^\/]+)\/(\d+)(?:\.(ts|m3u8))?$/i;

function Xtream(host, user, pass) {
  this.host = host; this.user = user; this.pass = pass; this.info = null; this.formatet = ["ts", "m3u8"];
}
Xtream.prototype.api = function (veprimi, shtesa) {
  var u = this.host + "/player_api.php?username=" + encodeURIComponent(this.user) + "&password=" + encodeURIComponent(this.pass);
  if (veprimi) u += "&action=" + veprimi;
  return merr(u + (shtesa || ""), "json", veprimi && veprimi.indexOf("get_") === 0 && veprimi.indexOf("_streams") > 0 ? 60 : 25);
};
Xtream.prototype.hyr = function () {
  var self = this;
  return this.api("").then(function (d) {
    if (!d || !d.user_info || String(d.user_info.auth) !== "1") throw new Error((d && d.user_info && d.user_info.message) || T("Emri ose fjalëkalimi është i gabuar."));
    self.info = d;
    var f = d.user_info.allowed_output_formats;
    if (f && f.length) self.formatet = f;
    return d;
  });
};
function ngarkimTekst(t) { var e = document.getElementById("fillimi-tekst"); if (e && t) e.textContent = t; }
Xtream.prototype.ngarko = function () {
  // me radhë (jo të gjitha njëherësh): në TV me pak kujtesë, tri listat e mëdha bashkë e mbyllnin aplikacionin
  var self = this, bosh = function () { return []; }, D = { live: [], liveKat: [], vod: [], vodKat: [], ser: [], serKat: [] }, emri = $("#lista-emri") ? $("#lista-emri").textContent : "";
  var kat = function (l) { return (Array.isArray(l) ? l : []).map(function (k) { return { id: String(k.category_id), emri: k.category_name || T("Pa emër") }; }); };
  ngarkimTekst(T("📺 Duke ngarkuar kanalet…"));
  return Promise.all([this.api("get_live_categories").catch(bosh), this.api("get_vod_categories").catch(bosh), this.api("get_series_categories").catch(bosh)]).then(function (k) {
    D.liveKat = kat(k[0]); D.vodKat = kat(k[1]); D.serKat = kat(k[2]); k = null;
    return self.api("get_live_streams");
  }).then(function (r) {
    r = Array.isArray(r) ? r : [];
    for (var i = 0; i < r.length; i++) { var x = r[i]; if (!x) continue;
      D.live.push({ k: "l" + x.stream_id, sid: x.stream_id, num: +x.num || i + 1, emri: String(x.name || ""), logo: String(x.stream_icon || ""),
        kat: String(x.category_id), epg: String(x.epg_channel_id || "") }); r[i] = null; }
    r = null;
    D.vodPrit = D.serPrit = true;   // filmat e serialet: vetëm kur hapen (TV me pak kujtesë mbyllej)
    ngarkimTekst(T("Duke hapur „") + emri + "“…");
    return D;
  });
};
Xtream.prototype.ngarkoVod = function (lloji) {
  var ser = lloji === "ser";
  return this.api(ser ? "get_series" : "get_vod_streams").then(function (r) {
    r = Array.isArray(r) ? r : []; var D = [];
    if (ser) for (var i = 0; i < r.length; i++) { var x = r[i]; if (!x) continue;
      D.push({ k: "s" + x.series_id, sid: x.series_id, emri: String(x.name || ""), logo: String(x.cover || ""), kat: String(x.category_id),
        per: String(x.plot || "").slice(0, 400), vl: x.rating_5based ? (+x.rating_5based * 2).toFixed(1) : "" }); r[i] = null; }
    else for (var j = 0; j < r.length; j++) { var y = r[j]; if (!y) continue;
      D.push({ k: "v" + y.stream_id, sid: y.stream_id, emri: String(y.name || y.title || ""), logo: String(y.stream_icon || ""), kat: String(y.category_id), sh: +y.added || 0,
        ext: String(y.container_extension || "mp4"), vl: y.rating_5based ? (+y.rating_5based * 2).toFixed(1) : (y.rating && y.rating !== "0" ? String(y.rating) : "") }); r[j] = null; }
    r = null; return D;
  });
};
Xtream.prototype.ext = function () {
  if (CIL.formati === "ts" || CIL.formati === "m3u8") return CIL.formati;
  if (!NE_TV) return "m3u8";   // shfletuesi (vetëm për prova) s'luan .ts
  return this.formatet.indexOf("ts") >= 0 ? "ts" : "m3u8";
};
Xtream.prototype.baza = function (lloji) { return this.host + "/" + lloji + "/" + encodeURIComponent(this.user) + "/" + encodeURIComponent(this.pass) + "/"; };
Xtream.prototype.urlLive = function (it) { return this.baza("live") + it.sid + "." + this.ext(); };
Xtream.prototype.urlVod = function (it) { return this.baza("movie") + it.sid + "." + (it.ext || "mp4"); };
Xtream.prototype.urlEp = function (ep) { return this.baza("series") + ep.id + "." + (ep.container_extension || "mp4"); };
Xtream.prototype.epg = function (it, n) {
  return this.api("get_short_epg", "&stream_id=" + it.sid + "&limit=" + (n || 4)).then(function (d) {
    return ((d && d.epg_listings) || []).map(function (p) {
      return { fil: +p.start_timestamp || Date.parse(p.start) / 1000, mb: +p.stop_timestamp || Date.parse(p.end || p.stop) / 1000,
        tit: b64(p.title), per: b64(p.description) };
    }).filter(function (p) { return p.mb > tani(); });
  });
};
Xtream.prototype.epgTani = function () {   // vetëm serveri ynë Mini IPTV e ka: "tani/pastaj" për të gjitha kanalet
  return this.api("get_epg_tani").then(function (d) { return d && !Array.isArray(d) && typeof d === "object" && !d.user_info ? d : null; }).catch(function () { return null; });
};
Xtream.prototype.vodInfo = function (it) { return this.api("get_vod_info", "&vod_id=" + it.sid); };
Xtream.prototype.serial = function (it) { return this.api("get_series_info", "&series_id=" + it.sid); };

function M3U(url) { this.url = url; this.xt = null; }
M3U.prototype.hyr = function () { return Promise.resolve(null); };
M3U.prototype.ngarko = function () {
  var self = this;
  return merr(this.url, "text", 90).then(function (t) {
    if (t.indexOf("#EXT") < 0) throw new Error(T("Linku nuk është playlist M3U."));
    var koka = t.slice(0, 2000).split(/\r?\n/)[0] || "", tvg = koka.match(/(?:url-tvg|x-tvg-url)="([^"]+)"/i);
    self.tvgUrl = tvg ? tvg[1] : "";
    var D = { live: [], liveKat: [], vod: [], vodKat: [], ser: [], serKat: [] }, katL = {}, katV = {}, info = null, n = 0;
    var RA = { "group-title": /group-title="([^"]*)"/, "tvg-logo": /tvg-logo="([^"]*)"/, "tvg-id": /tvg-id="([^"]*)"/ }, poz = 0, gj = t.length;
    function rreshtat(f) {   // rresht pas rreshti, pa e ndarë gjithë skedarin në një varg të madh
      while (poz < gj) { var nl = t.indexOf("\n", poz); if (nl < 0) nl = gj; f(t.slice(poz, nl)); poz = nl + 1; }
    }
    rreshtat(function (l) {
      l = l.trim();
      if (l.indexOf("#EXTINF") === 0) { info = l; return; }
      if (!l || l[0] === "#" || !info) return;
      var a = function (e) { var m = info.match(RA[e] || new RegExp(e + '="([^"]*)"')); return m ? m[1] : ""; };
      var emri = info.slice(info.lastIndexOf(",") + 1).trim(), g = a("group-title") || T("Të tjera");
      var rr = l.split("?")[0].toLowerCase(), film = /\.(mp4|mkv|avi|mov|m4v|webm)$/.test(rr) || rr.indexOf("/movie/") >= 0 || rr.indexOf("/series/") >= 0;
      n++;
      if (film) {
        if (!katV[g]) { katV[g] = "m" + D.vodKat.length; D.vodKat.push({ id: katV[g], emri: g }); }
        D.vod.push({ k: "v" + n, sid: n, emri: emri, logo: a("tvg-logo"), kat: katV[g], url: l, vl: "" });
      } else {
        if (!katL[g]) { katL[g] = "g" + D.liveKat.length; D.liveKat.push({ id: katL[g], emri: g }); }
        var m = l.match(XTREAM_RE);
        if (m && !self.xt) self.xt = new Xtream(m[1], decodeURIComponent(m[2]), decodeURIComponent(m[3]));
        D.live.push({ k: "l" + n, sid: m ? +m[4] : n, num: D.live.length + 1, emri: emri, logo: a("tvg-logo"), kat: katL[g], url: l, epg: a("tvg-id"),
          xt: !!(m && self.xt && m[1] === self.xt.host && decodeURIComponent(m[2]) === self.xt.user) });
      }
      info = null;
    });
    if (!D.live.length && !D.vod.length) throw new Error(T("Playlist-a është bosh."));
    return D;
  });
};
M3U.prototype.urlLive = function (it) { return it.url; };
M3U.prototype.urlVod = function (it) { return it.url; };
M3U.prototype.epg = function (it, n) { return this.xt && it.xt ? this.xt.epg(it, n) : Promise.resolve([]); };  // linqe Xtream brenda M3U: guida nga ofruesi
M3U.prototype.epgTani = function () { return Promise.resolve(null); };

// ------------------------------------------------------------------ guida XMLTV (EPG nga një link — punon pa serverin/PC-në)
// Fusha "Guida EPG" e listës: lidhje .xml / .xml.gz (disa, të ndara me presje ose hapësirë), ose kode të shkurtra:
//   AL, IT, UK, DE… = epgshare01 (falas, rifreskohet çdo ditë) · OFRUESI = guida e plotë e abonimit Xtream (xmltv.php)
// Skedari lexohet copë-copë dhe mbahen vetëm kanalet e listës (36 orët e ardhshme), që TV-ja të mos mbushë kujtesën.
var GX = { prog: {}, harta: {}, n: 0, urls: [], gjendja: "", gabim: "", koha: 0, duke: false, nr: 0 };
var EPG_KODET = "https://epgshare01.online/epgshare01/epg_ripper_";
function linqetEpg(l) {
  var tekst = String((l && l.epg) || "") + " " + String((S.burim && S.burim.tvgUrl) || ""), pare = {}, r = [];
  tekst.split(/[\s,;]+/).forEach(function (u) {
    if (!u) return;
    if (/^[a-z]{2}\d?$/i.test(u)) {
      var sh = EPG_SH[u.toUpperCase().replace(/\d$/, "")] || [];   // 📅 burimet shtesë të panelit për këtë vend (plotësojnë boshllëqet)
      u = EPG_KODET + u.toUpperCase() + (/\d$/.test(u) ? "" : "1") + ".xml.gz";
      if (!pare[u]) { pare[u] = 1; r.push(u); }
      for (var j = 0; j < sh.length; j++) if (/^https?:\/\//i.test(sh[j]) && !pare[sh[j]]) { pare[sh[j]] = 1; r.push(sh[j]); }
      return;
    }
    else if (/^(ofruesi|provider|abonimi)$/i.test(u)) {
      if (!(l && l.lloji === "xtream" && l.host)) return;
      u = String(l.host).trim().replace(/\/+$/, "").replace(/^(?!https?:\/\/)/i, "http://") + "/xmltv.php?username=" + encodeURIComponent(l.user) + "&password=" + encodeURIComponent(l.pass);
    } else if (!/^https?:\/\//i.test(u)) { if (u.indexOf(".") < 0) return; u = "http://" + u; }
    if (!pare[u]) { pare[u] = 1; r.push(u); }
  });
  return r.slice(0, 6);
}
var EPG_SH = LS.get("epgsh", null) || {};   // {"AL": ["https://iptv-epg.org/…"]} nga paneli (1.8.1+)
function merrEpgSh(d) {
  if (!d || !d.hasOwnProperty("epg_shtesa")) return;   // paneli i vjetër
  var v = d.epg_shtesa && typeof d.epg_shtesa === "object" ? d.epg_shtesa : {};
  if (JSON.stringify(v) === JSON.stringify(EPG_SH)) return;
  EPG_SH = v; LS.set("epgsh", v);
  if (S.burim && S.live && GX.urls.join(" ") !== linqetEpg(S.listat[S.aktive]).join(" ")) nisGuiden(true);
}
// program-vend pa informacion: „Unknown show”, „Programi i Tring Family”, titulli = emri i kanalit
var EPG_BOSH = { unknownshow: 1, unknown: 1, noinformation: 1, noinfo: 1, na: 1, tba: 1, tobeannounced: 1, noprogramme: 1, noprogram: 1,
  noprograminformation: 1, noprogrammeinformation: 1, painformacion: 1, programi: 1, noepg: 1, epg: 1 };
function epgBosh(t, emriKanalit) {
  t = String(t || "").replace(/^\s+|\s+$/g, "");
  if (!t || EPG_BOSH[t.toLowerCase().replace(/[^a-z0-9]+/g, "")] || /^programi i /i.test(t)) return true;
  var e = epgNorm(t);
  return !!(e && emriKanalit && e === emriKanalit);
}
function emerEpg(u) {   // për ekranin: "epgshare01 · AL" / "serveri.com (abonimi)"
  var m = u.match(/epg_ripper_([A-Z0-9_]+)\.xml/i);
  if (m) return m[1].replace(/1$/, "");
  m = u.match(/^https?:\/\/([^\/:?#]+)/i);
  return (m ? m[1] : u) + (/xmltv\.php/i.test(u) ? T(" (abonimi)") : "");
}
function epgNorm(emri) {   // "AL: Top Channel HD" == "Top Channel" == "top.channel" (si në serverin Mini IPTV)
  var e = String(emri || "");
  try { e = e.normalize("NFKD"); } catch (x) {}
  e = e.replace(/[^\x00-\x7f]/g, "").toLowerCase();
  e = e.replace(/^\s*(\[[^\]]*\]|\|[^|]*\||[a-z]{2,3}\s*[:|]|[a-z]{2}\s+-\s+)\s*/, "");
  e = e.replace(/\(.*?\)|\[.*?\]/g, " ").replace(/[^a-z0-9+]+/g, " ").replace(/\bplus\b/g, "+");
  var hiq = { hd: 1, fhd: 1, uhd: 1, sd: 1, "4k": 1, hevc: 1, h265: 1, tv: 1, al: 1, alb: 1, backup: 1, raw: 1, live: 1, "1080p": 1, "720p": 1 };
  return epgAlias(e.split(" ").filter(function (f) { return f && !hiq[f]; }).join(""));
}
// i njëjti kanal me emër tjetër te ofruesi dhe te guida (si te paneli)
var EPG_ALIAS = { skycalcio: "skysportcalcio", skysportseriea: "skysportcalcio", skysportfootball: "skysportcalcio", skysportcalcio1: "skysportcalcio",
  skysport1: "skysportuno", skysport24news: "skysport24", skysportnews: "skysport24", skysportbasket: "skysportnba",
  tringnovelas: "novelas", tringclassic: "tringclassics" };
function epgAlias(e) {
  if (EPG_ALIAS[e]) return EPG_ALIAS[e];
  var m = /^skycalcio([1-9]|1[01])$/.exec(e);   // Sky Calcio 1…11 = Sky Sport 251…261
  if (m) return "skysport" + (250 + parseInt(m[1], 10));
  m = /^sky(?:sport|calcio)\d{0,2}(2[56]\d)$/.exec(e);   // "Sky Calcio 251", "Sky Calcio 10 260" = Sky Sport 251 / 260
  return m ? "skysport" + m[1] : e;
}
// 🔁 1.8.7: kanalet që te lista kanë emër tjetër nga guida (nga paneli: [["Tring Max", "Tring Action"]]).
// Vlen VETËM për guidën: kategoritë, logot, paketat dhe njoftimet s'preken. Kanali i tillë merr vetëm guidën e kanalit të zgjedhur.
var EPG_EMRAT = {}, EPG_EMRAT_N = 0;
function vendosEmratGuide(l) {
  EPG_EMRAT = {}; EPG_EMRAT_N = 0;
  (Array.isArray(l) ? l : []).forEach(function (x) {
    if (!x || x.length !== 2) return;
    var a = epgNorm(x[0]), b = epgNorm(x[1]);
    if (a && b && a !== b) { EPG_EMRAT[a] = b; EPG_EMRAT_N++; }
  });
}
vendosEmratGuide(LS.get("epg_emrat", []));
function emriGuides(it) { return EPG_EMRAT_N ? EPG_EMRAT[epgNorm(it.emri)] || "" : ""; }
function merrEmratGuide(d) {   // kur administratori ndryshon „Emrat në guidë”, guida lidhet përsëri
  if (!d || !d.hasOwnProperty("epg_emrat")) return;   // paneli i vjetër
  var l = Array.isArray(d.epg_emrat) ? d.epg_emrat : [];
  if (JSON.stringify(l) === JSON.stringify(LS.get("epg_emrat", []))) return;
  LS.set("epg_emrat", l); vendosEmratGuide(l);
  if (S.burim && S.live && GX.urls && GX.urls.length) nisGuiden(true);
}
function epgVendi(tvgId, xmlId) {   // "24TV.by" s'merr guidën e "24.TV.al"
  var a = /\.([a-z]{2})$/i.exec(tvgId || ""), b = /\.([a-z]{2})$/i.exec(xmlId || "");
  return !(a && b) || a[1].toLowerCase() === b[1].toLowerCase();
}
function xmlTekst(s) {
  s = String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  if (s.indexOf("&") >= 0) s = s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, function (m, k) {
    k = k.toLowerCase();
    if (k[0] === "#") { var c = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); try { return String.fromCharCode(c); } catch (e) { return ""; } }
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[k];
  });
  return s.replace(/\s+/g, " ").trim();
}
function xmlKoha(s) {   // "20261002180000 +0200" -> sekonda UTC
  var m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\s*([+-])?(\d\d)?(\d\d)?/.exec(s || "");
  if (!m) return 0;
  var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) / 1000;
  if (m[7]) t -= (m[7] === "-" ? -1 : 1) * (+m[8] * 3600 + (+m[9] || 0) * 60);
  return t;
}
function xmlAtr(el, emri) { var m = new RegExp("\\s" + emri + "\\s*=\\s*\"([^\"]*)\"").exec(el) || new RegExp("\\s" + emri + "\\s*=\\s*'([^']*)'").exec(el); return m ? xmlTekst(m[1]) : ""; }
function xmlFut(el, tag) { var m = new RegExp("<" + tag + "\\b[^>]*>([\\s\\S]*?)</" + tag + ">").exec(el); return m ? xmlTekst(m[1]) : ""; }

// lidh kanalet e listës me kanalet e një burimi XMLTV (i pari burim fiton)
function lidhKanaletEpg(kanalet, ids, emrat, src, harta) {
  var perdorur = {};
  kanalet.forEach(function (it) {
    if (harta[it.k]) return;
    var ng = emriGuides(it), id = null;
    if (ng) id = emrat[ng] || null;   // 🔁 emër tjetër te guida: vetëm kanali i zgjedhur nga administratori
    else {
      id = it.epg ? ids[String(it.epg).toLowerCase()] : null;
      if (!id) { var n = epgNorm(it.emri), c = n && emrat[n]; if (c && epgVendi(it.epg, c)) id = c; }
    }
    if (id) { harta[it.k] = src + "|" + id; perdorur[id] = 1; }
  });
  return perdorur;
}
// buxheti i memories për guidën (TV/Android të dobët + abonime me mijëra kanale)
var BUX = { p: 0, d: 0 };
// lexuesi copë-copë i një skedari XMLTV
function LexuesXmltv(src, kanalet, harta, fundi) {
  var b = "", ids = {}, emrat = {}, gati = false, duhen = {}, lok = {}, t0 = tani() - 3 * 3600, t1 = tani() + 36 * 3600, self = this;
  var dn = {}, pas = {};   // dn: emri (norm) i kanalit te ky burim · pas: kanali i burimit -> plotëso vetëm pas kësaj ore
  fundi = fundi || {};
  this.prog = {}; this.kanaleXml = 0; this.programe = 0; this.mbush = {}; this.bosh = {};   // bosh: programet-vend, vetëm si zgjidhja e fundit
  function lidh() {
    gati = true;
    if (!self.kanaleXml) kanalet.forEach(function (it) { if (it.epg) ids[String(it.epg).toLowerCase()] = String(it.epg).toLowerCase(); });   // pa <channel>: vetëm sipas tvg-id
    // kanalet pa guidë + ato që guida e burimit të mëparshëm s'i mbulon deri në 30 orët e ardhshme (p.sh. „Unknown show”)
    duhen = lidhKanaletEpg(kanalet.filter(function (it) { return !harta[it.k] || (fundi[it.k] || 0) < t1 - 6 * 3600; }), ids, emrat, src, lok);
    for (var q in lok) {
      var id = lok[q].slice(src.length + 1), nga = harta[q] ? (fundi[q] || 0) : 0;
      pas[id] = pas.hasOwnProperty(id) ? Math.min(pas[id], nga) : nga;
    }
  }
  function kanal(el) {
    var id = xmlAtr(el, "id").toLowerCase(); if (!id) return;
    self.kanaleXml++; ids[id] = id;
    var re = /<display-name\b[^>]*>([\s\S]*?)<\/display-name>/g, m;
    while ((m = re.exec(el))) { var n = epgNorm(xmlTekst(m[1])); if (n && !emrat[n]) emrat[n] = id; if (n && !dn[id]) dn[id] = n; }
  }
  function programi(el) {
    if (!gati) lidh();
    var ch = xmlAtr(el, "channel").toLowerCase(); if (!duhen[ch]) return;
    var fil = xmlKoha(xmlAtr(el, "start")), mb = xmlKoha(xmlAtr(el, "stop")) || fil + 1800;
    if (!fil || mb < t0 || fil > t1 || fil < (pas[ch] || 0) - 60) return;
    var tit = xmlFut(el, "title").slice(0, 120), bosh = epgBosh(tit, dn[ch]);   // „Unknown show”: mbahet mënjanë
    var k = src + "|" + ch, l = bosh ? (self.bosh[k] || (self.bosh[k] = [])) : (self.prog[k] || (self.prog[k] = []));
    if (l.length >= (BUX.p < 25000 ? 80 : BUX.p < 60000 ? 12 : 4)) return;   // pas një kufiri: më pak programe për kanalet e tjera
    var kt = xmlFut(el, "category").slice(0, 30), pr = xmlFut(el, "desc"), lim = BUX.d < 4e6 ? 900 : BUX.d < 7e6 ? 200 : 0;
    pr = !lim ? "" : pr.length > lim ? pr.slice(0, lim - 1) + "…" : pr;
    BUX.p++; BUX.d += pr.length;
    l.push(kt ? [fil, mb, tit, pr, kt] : [fil, mb, tit, pr]);
    self.programe++;
  }
  this.shto = function (t) {
    b += t;
    var i = 0, p = -2, c = -2;   // -1 = s'ka më në këtë copë (mos e kërko përsëri)
    for (;;) {
      if (p !== -1 && p < i) p = b.indexOf("<programme", i);
      if (c !== -1 && c < i) c = b.indexOf("<channel", i);
      if (p < 0 && c < 0) { i = Math.max(i, b.length - 16); break; }   // ruaj bishtin: mund të jetë "<progr…" e prerë
      var s = c >= 0 && (p < 0 || c < p) ? c : p, eKanal = s === c;
      var fundTag = b.indexOf(">", s); if (fundTag < 0) { i = s; break; }
      if (b.charAt(fundTag - 1) === "/") { (eKanal ? kanal : programi)(b.slice(s, fundTag + 1)); i = fundTag + 1; continue; }
      var mbyll = eKanal ? "</channel>" : "</programme>", e = b.indexOf(mbyll, fundTag);
      if (e < 0) { i = s; break; }
      (eKanal ? kanal : programi)(b.slice(s, e)); i = e + mbyll.length;
    }
    b = b.slice(i);
  };
  this.mbaro = function () {
    if (!gati) lidh();
    for (var k in self.prog) self.prog[k].sort(function (a, z) { return a[0] - z[0]; });
    for (k in self.bosh) self.bosh[k].sort(function (a, z) { return a[0] - z[0]; });
    for (var q in lok) {   // kanali lidhet vetëm me burimin që ka programe për të
      var kk = lok[q];
      if (!harta[q]) { if (self.prog[kk] || self.bosh[kk]) { harta[q] = kk; if (!self.prog[kk]) self.prog[kk] = []; } }
      else if (self.prog[kk]) self.mbush[q] = kk;   // ose plotëson boshllëkun (programet e vërteta) të burimit të mëparshëm
    }
  };
}

// --- shkarkimi: fetch copë-copë (kujtesë e vogël); nëse s'lejohet, XMLHttpRequest
function lexoRrjedhen(s, lexues) {
  var rd = s.getReader(), dec = new TextDecoder("utf-8");
  function hap() { return rd.read().then(function (p) { if (p.done) { lexues.shto(dec.decode()); return; } lexues.shto(dec.decode(p.value, { stream: true })); return hap(); }); }
  return hap();
}
function lexoBufferin(u, lexues) {
  if (u.length > 1 && u[0] === 0x1f && u[1] === 0x8b) {
    if (window.DecompressionStream && window.Response) return lexoRrjedhen(new Response(u).body.pipeThrough(new DecompressionStream("gzip")), lexues);
    if (u.length > 12e6) return Promise.reject(new Error(T("guida është shumë e madhe për këtë TV (provo vetëm AL)")));
    try { u = gunzip(u); } catch (e) { return Promise.reject(e); }
  }
  var dec = new TextDecoder("utf-8"), i = 0, H = 1 << 20;
  return new Promise(function (ok, jo) {
    (function hapi() {
      try {
        if (i >= u.length) { lexues.shto(dec.decode()); return ok(); }
        lexues.shto(dec.decode(u.subarray(i, i + H), { stream: true })); i += H;
        setTimeout(hapi, 0);   // mos e ngri telekomandën
      } catch (e) { jo(e); }
    })();
  });
}
function merrBinar(url, sek) {
  return new Promise(function (ok, jo) {
    var x = new XMLHttpRequest();
    x.open("GET", url, true); x.responseType = "arraybuffer"; x.timeout = (sek || 180) * 1000;
    x.onprogress = function (e) { if (e.loaded > 60e6) { x.onload = x.onerror = x.ontimeout = null; try { x.abort(); } catch (er) {} jo(new Error(T("guida është shumë e madhe për këtë pajisje (provo vetëm AL)"))); } };
    x.onload = function () { if (x.status < 200 || x.status >= 300) return jo(new Error(T("serveri u përgjigj ") + x.status)); ok(new Uint8Array(x.response)); };
    x.onerror = function () { jo(new Error(T("s'u lidh dot"))); };
    x.ontimeout = function () { jo(new Error(T("koha mbaroi"))); };
    x.send();
  });
}
function lexoBurimin(url, lexues) {
  function meXhr() { return merrBinar(url).then(function (u) { return lexoBufferin(u, lexues); }); }
  if (!window.fetch || !window.ReadableStream || !window.TextDecoder) return meXhr();
  var ctl = window.AbortController ? new AbortController() : null, filloi = false, ngeci = false, nisi = Date.now(), pret = nisi, mbaroi = false;
  var NG = window.SNOW_EPG_NGEC || 90000;   // (testet e shkurtojnë)
  // roja: ndalet vetëm kur shkarkimi s'sjell asgjë për 90 sekonda (60 para përgjigjes) ose zgjat mbi 20 minuta; leximi s'numërohet
  var timer = setInterval(function () {
    var n = Date.now();
    if (mbaroi || !ctl) return;
    if ((pret && n - pret > (filloi ? NG : NG * 2 / 3)) || n - nisi > 1200000) { ngeci = true; clearInterval(timer); ctl.abort(); }
  }, NG / 18);
  function lexo(rd) { pret = Date.now(); return rd.read().then(function (q) { pret = 0; if (q.done) mbaroi = true; return q; }); }
  return fetch(url, ctl ? { signal: ctl.signal, credentials: "omit" } : { credentials: "omit" }).then(function (r) {
    pret = 0;
    if (!r.ok) { var e = new Error(T("serveri u përgjigj ") + r.status); e.fund = true; throw e; }
    if (!r.body || !r.body.getReader) throw new Error(T("pa stream"));
    var rd = r.body.getReader();
    return lexo(rd).then(function (p) {
      filloi = true;
      var pare = p.value || new Uint8Array(0), gz = pare.length > 1 && pare[0] === 0x1f && pare[1] === 0x8b;
      var rr = new ReadableStream({
        start: function (c) { if (pare.length) c.enqueue(pare); if (p.done) c.close(); },
        pull: function (c) { return lexo(rd).then(function (q) { if (q.done) c.close(); else c.enqueue(q.value); }); }
      });
      if (gz && !(window.DecompressionStream && rr.pipeThrough)) {   // TV i vjetër: mblidhe të gjithë dhe hape në JS
        var copat = [], gj = 0, rd2 = rr.getReader();
        return (function mblidh() {
          return rd2.read().then(function (q) {
            if (!q.done) { copat.push(q.value); gj += q.value.length; if (gj > 12e6) throw new Error(T("guida është shumë e madhe për këtë TV (provo vetëm AL)")); return mblidh(); }
            var u = new Uint8Array(gj), o = 0; copat.forEach(function (c) { u.set(c, o); o += c.length; }); copat = null;
            return lexoBufferin(u, lexues);
          });
        })();
      }
      return lexoRrjedhen(gz ? rr.pipeThrough(new DecompressionStream("gzip")) : rr, lexues);
    });
  }).then(function () { clearInterval(timer); }, function (e) {
    clearInterval(timer);
    if (e && e.fund) throw e;
    if (ngeci) { e = new Error(filloi ? T("shkarkimi ngeci (s'erdhi asgjë për 90 sekonda)") : T("serveri s'u përgjigj për 60 sekonda")); e.ngeci = true; throw e; }
    if (filloi) throw e;   // u prish në mes: mos e shkarko të gjithën përsëri
    return meXhr();       // fetch s'u lejua (p.sh. CORS në TV): provo XHR
  });
}

// --- gunzip në JavaScript (për TV-të pa DecompressionStream, p.sh. Samsung 2020)
function gunzip(d) {
  var out = new Uint8Array(Math.max(65536, d.length * 8)), op = 0, pos = 0, bb = 0, bc = 0;
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var RENDI = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function vend(n) {
    if (op + n <= out.length) return;
    var nl = out.length * 2; while (nl < op + n) nl *= 2;
    if (nl > 200e6) throw new Error(T("guida është shumë e madhe për këtë TV (provo vetëm AL)"));
    var o2 = new Uint8Array(nl); o2.set(out.subarray(0, op)); out = o2;
  }
  function bit() { if (!bc) { if (pos >= d.length) throw new Error(T("skedari .gz është i prerë")); bb = d[pos++]; bc = 8; } var v = bb & 1; bb >>>= 1; bc--; return v; }
  function bite(n) { var v = 0; for (var i = 0; i < n; i++) v |= bit() << i; return v; }
  function Pema() { this.t = new Uint16Array(16); this.s = new Uint16Array(320); }
  function nderto(p, gj, off, n) {
    var i, o = new Uint16Array(16), sh = 0;
    for (i = 0; i < 16; i++) p.t[i] = 0;
    for (i = 0; i < n; i++) p.t[gj[off + i]]++;
    p.t[0] = 0;
    for (i = 0; i < 16; i++) { o[i] = sh; sh += p.t[i]; }
    for (i = 0; i < n; i++) if (gj[off + i]) p.s[o[gj[off + i]]++] = i;
  }
  function simboli(p) {
    var sh = 0, cur = 0, len = 0;
    do { cur = 2 * cur + bit(); if (++len > 15) throw new Error(T("skedari .gz është i dëmtuar")); sh += p.t[len]; cur -= p.t[len]; } while (cur >= 0);
    return p.s[sh + cur];
  }
  var lf = new Pema(), df = new Pema(), lt = new Pema(), dt = new Pema(), kt = new Pema(), g = new Uint8Array(320), i;
  for (i = 0; i < 144; i++) g[i] = 8; for (; i < 256; i++) g[i] = 9; for (; i < 280; i++) g[i] = 7; for (; i < 288; i++) g[i] = 8;
  nderto(lf, g, 0, 288);
  for (i = 0; i < 30; i++) g[i] = 5;
  nderto(df, g, 0, 30);
  function blloku(L, D) {
    for (;;) {
      var s = simboli(L);
      if (s < 256) { vend(1); out[op++] = s; }
      else if (s === 256) return;
      else {
        s -= 257; if (s > 28) throw new Error(T("skedari .gz është i dëmtuar"));
        var len = LB[s] + bite(LE[s]), ds = simboli(D); if (ds > 29) throw new Error(T("skedari .gz është i dëmtuar"));
        var dist = DB[ds] + bite(DE[ds]); if (dist > op) throw new Error(T("skedari .gz është i dëmtuar"));
        vend(len); for (var j = 0; j < len; j++) { out[op] = out[op - dist]; op++; }
      }
    }
  }
  function dinamik() {
    var hlit = bite(5) + 257, hdist = bite(5) + 1, hclen = bite(4) + 4, j, gj = new Uint8Array(320);
    for (j = 0; j < 19; j++) g[j] = 0;
    for (j = 0; j < hclen; j++) g[RENDI[j]] = bite(3);
    nderto(kt, g, 0, 19);
    for (var n = 0; n < hlit + hdist;) {
      var s = simboli(kt), para, sa;
      if (s < 16) { gj[n++] = s; continue; }
      if (s === 16) { if (!n) throw new Error(T("skedari .gz është i dëmtuar")); para = gj[n - 1]; sa = 3 + bite(2); }
      else if (s === 17) { para = 0; sa = 3 + bite(3); }
      else { para = 0; sa = 11 + bite(7); }
      if (n + sa > hlit + hdist) throw new Error(T("skedari .gz është i dëmtuar"));
      while (sa--) gj[n++] = para;
    }
    nderto(lt, gj, 0, hlit); nderto(dt, gj, hlit, hdist);
    blloku(lt, dt);
  }
  while (pos + 10 <= d.length && d[pos] === 0x1f && d[pos + 1] === 0x8b) {   // një ose disa pjesë gzip njëra pas tjetrës
    if (d[pos + 2] !== 8) throw new Error(T("skedari .gz s'mbështetet"));
    var flg = d[pos + 3]; pos += 10;
    if (flg & 4) pos += 2 + (d[pos] | (d[pos + 1] << 8));
    if (flg & 8) while (pos < d.length && d[pos++]) {}
    if (flg & 16) while (pos < d.length && d[pos++]) {}
    if (flg & 2) pos += 2;
    bb = 0; bc = 0;
    var fund;
    do {
      fund = bit(); var tipi = bite(2);
      if (tipi === 0) {
        bc = 0; if (pos + 4 > d.length) throw new Error(T("skedari .gz është i prerë"));
        var len = d[pos] | (d[pos + 1] << 8); pos += 4;
        if (pos + len > d.length) throw new Error(T("skedari .gz është i prerë"));
        vend(len); out.set(d.subarray(pos, pos + len), op); op += len; pos += len;
      } else if (tipi === 1) blloku(lf, df);
      else if (tipi === 2) dinamik();
      else throw new Error(T("skedari .gz është i dëmtuar"));
    } while (!fund);
    bc = 0; pos += 8;   // CRC32 + madhësia
  }
  if (!op) throw new Error(T("skedari .gz është bosh ose i dëmtuar"));
  return out.subarray(0, op);
}

// --- ngarkimi i guidës për listën aktive
function kaGuideXml(it) { var k = it && GX.harta[it.k], p = k && GX.prog[k]; return !!(p && p.length && p[p.length - 1][1] > tani()); }
function xmlPer(it) {
  var k = GX.harta[it.k], p = k && GX.prog[k]; if (!p) return null;
  var t = tani(), r = [];
  for (var i = 0; i < p.length && r.length < 6; i++) if (p[i][1] > t) r.push({ fil: p[i][0], mb: p[i][1], tit: p[i][2], per: p[i][3] });
  return r.length ? r : null;
}
function aplikoGuiden() {
  GX.n = 0; for (var k in GX.harta) if (GX.prog[GX.harta[k]]) GX.n++;
  if (!S.burim) return;
  rivizato();
  if (F.ekran === "live" && UI.lKan) infoKanali(UI.lKan.tani());
  if (S.luan && S.luan.lloji === "live" && document.body.classList.contains("plote") && !$("#osd").classList.contains("fsh")) osdLive(false);
  if (F.ekran === "cil") vizatoCil();
}
function nisGuiden(detyro) {
  var l = S.listat[S.aktive], urls = linqetEpg(l), celes = celesListe() + "|" + urls.join(" ") + "|e4" + (EPG_EMRAT_N ? "|" + JSON.stringify(EPG_EMRAT) : ""), nr = ++GX.nr;
  GX.prog = {}; GX.harta = {}; GX.n = 0; GX.urls = urls; GX.gabim = ""; GX.duke = false; GX.koha = 0;
  if (!urls.length) { GX.gjendja = ""; return; }
  var c = LS.get("xmltv", null);
  if (c && c.celes === celes && c.prog && c.harta) {   // guida e ruajtur: shfaqet menjëherë
    GX.prog = c.prog; GX.harta = c.harta; GX.koha = c.t || 0; aplikoGuiden();
    GX.gjendja = "gati";
    if (!detyro && tani() - GX.koha < 4 * 3600) return;
  }
  GX.duke = true; GX.gjendja = T("duke u shkarkuar…"); BUX = { p: 0, d: 0 };
  if (F.ekran === "cil") vizatoCil();
  var kanalet = S.live.slice(), harta = {}, prog = {}, gabimet = [], i = 0, fundi = {}, boshG = {};
  (function tjetri() {
    if (nr !== GX.nr) return;
    if (i >= urls.length) {
      GX.duke = false;
      var n = 0, perdor = {}; for (var k in harta) { n++; perdor[harta[k]] = 1; }
      for (k in perdor) if (boshG[k]) {   // programet-vend vetëm aty ku s'ka program të vërtetë nga asnjë burim
        var r = prog[k] || [], shto = boshG[k].filter(function (p) {
          for (var j = 0; j < r.length; j++) if (r[j][0] < p[1] - 60 && p[0] < r[j][1] - 60) return false;
          return true;
        });
        if (shto.length) prog[k] = r.concat(shto).sort(function (a, z) { return a[0] - z[0]; });
      }
      for (k in prog) if (!perdor[k]) delete prog[k];   // copat që u bashkuan te një burim tjetër
      if (!n) {   // asnjë kanal s'u gjet: mbaj guidën e vjetër nëse kishte
        GX.gabim = gabimet.length ? gabimet.join(" · ") : T("asnjë kanal i listës s'u gjet në këtë guidë");
        GX.gjendja = "gabim"; if (F.ekran === "cil") vizatoCil();
        return;
      }
      GX.prog = prog; GX.harta = harta; GX.koha = tani(); GX.gabim = gabimet.join(" · "); GX.gjendja = "gati";
      aplikoGuiden();
      try {   // ruaje (vetëm nëse s'është shumë e madhe, që të mos zërë vendin e listave/të preferuarave)
        localStorage.removeItem("mi_xmltv");
        var est = vleresoGuiden(prog, harta);
        for (var niv = 0; niv < 5; niv++) {   // nëse është e madhe, ngjeshe: pa përshkrime → vetëm 24 orët e ardhshme
          if (est[niv] > 1450000) continue;
          var j = JSON.stringify({ celes: celes, t: GX.koha, harta: harta, prog: niv ? ngjeshGuiden(prog, niv) : prog });
          if (j.length < 1500000) localStorage.setItem("mi_xmltv", j);
          break;
        }
      } catch (e) {}
      return;
    }
    var u = urls[i++], provat = 0;
    (function provo() {   // nëse shkarkimi ngec ose prishet në mes, provohet edhe një herë pas 3 sekondash
      var lx = new LexuesXmltv(String(i), kanalet, harta, fundi);
      lexoBurimin(u, lx).then(function () {
        lx.mbaro();
        for (var k in lx.prog) prog[k] = lx.prog[k];
        for (k in lx.bosh) boshG[k] = lx.bosh[k];
        var bere = {};
        for (var q in lx.mbush) {   // boshllëqet e burimit të mëparshëm: programet e këtij burimi pas orës ku mbaron ai
          var baza = harta[q], sh = prog[lx.mbush[q]], vj = prog[baza];
          if (!sh || !vj || bere[baza]) continue;
          bere[baza] = 1;
          var f = vj.length ? vj[vj.length - 1][1] : 0;
          for (var j = 0; j < sh.length; j++) if (sh[j][0] >= f - 60) { vj.push(sh[j]); f = Math.max(f, sh[j][1]); }
        }
        for (q in harta) { var pq = prog[harta[q]]; fundi[q] = pq && pq.length ? pq[pq.length - 1][1] : 0; }
        if (!lx.kanaleXml && !lx.programe) gabimet.push(emerEpg(u) + T(": skedari s'duket si guidë XMLTV"));
      }).catch(function (e) {
        if (!(e && e.fund) && provat++ < 1 && nr === GX.nr) return "sërish";
        gabimet.push(emerEpg(u) + ": " + (e && e.message || e));
      }).then(function (x) { if (x === "sërish") setTimeout(provo, 3000); else setTimeout(tjetri, 0); });
    })();
  })();
}
function vleresoGuiden(prog, harta) {   // madhësia e përafërt e JSON-it për çdo nivel ngjeshjeje
  var t = tani(), e = [0, 0, 0, 0, 0], k, h = 0;
  for (k in harta) h += k.length + harta[k].length + 8;
  for (k in prog) {
    var l = prog[k], j = 0;
    for (var i = 0; i < l.length; i++) {
      var p = l[i], b = 30 + p[2].length + (p[4] ? p[4].length + 3 : 0), d = p[3] ? p[3].length : 0;
      e[0] += b + d;
      if (p[1] <= t) continue;
      e[1] += b + (p[0] < t + 12 * 3600 ? d : 0); e[2] += b + (j < 3 ? d : 0); e[3] += b; if (p[0] < t + 24 * 3600) e[4] += b; j++;
    }
    for (i = 0; i < 5; i++) e[i] += k.length + 6;
  }
  return e.map(function (x) { return Math.round(x * 1.05) + h; });
}
function ngjeshGuiden(prog, niv) {
  var r = {}, t = tani(), deri = niv >= 4 ? t + 24 * 3600 : 1e12;
  for (var k in prog) r[k] = prog[k].filter(function (p) { return p[1] > t && p[0] < deri; }).map(function (p, i) {
    var per = niv === 1 ? (p[0] < t + 12 * 3600 ? p[3] : "") : niv === 2 && i < 3 ? p[3] : "";
    return p[4] ? [p[0], p[1], p[2], per, p[4]] : [p[0], p[1], p[2], per]; });
  return r;
}
function tekstGuida() {
  if (!GX.urls.length) return T("pa link");
  if (GX.duke && !GX.n) return T("duke u shkarkuar…");
  if (GX.n) return GX.n + (GX.n === 1 ? T(" kanal") : T(" kanale")) + (GX.duke ? T(" · po rifreskohet…") : "");
  return GX.gjendja === "gabim" ? T("⚠️ s'u ngarkua") : "—";
}

// ------------------------------------------------------------------ ID e TV-së dhe paneli i administratorit
function idPajisjes() {
  // ID-ja e ruajtur bëhet kanonike; mos e zëvendëso me MAC-un e Wi-Fi/Ethernet pas nisjes.
  var ruajtur = LS.get("pajisja_id", "");
  if (ruajtur) return ruajtur;
  var mac = "";
  try { if (window.webapis && webapis.network && webapis.network.getMac) mac = webapis.network.getMac() || ""; } catch (e) {}
  mac = String(mac).toUpperCase().replace(/[^0-9A-F]/g, "");
  if (mac.length === 12 && !/^0+$/.test(mac)) { mac = mac.match(/../g).join(":"); LS.set("pajisja_id", mac); return mac; }
  var id = "02"; for (var i = 0; i < 5; i++) id += ":" + ("0" + Math.floor(Math.random() * 256).toString(16)).slice(-2);
  id = id.toUpperCase(); LS.set("pajisja_id", id);
  return id;
}
function celesiPajisjes() {
  var c = LS.get("pajisja_celesi", "");
  if (!c) { c = String(100000 + Math.floor(Math.random() * 900000)); LS.set("pajisja_celesi", c); }
  return c;
}
function modeliTV() {
  try { return webapis.productinfo.getRealModel() || webapis.productinfo.getModel() || "Samsung"; } catch (e) { return NE_TV ? "Samsung" : "Shfletues"; }
}
var PN = { duke: false, gabimi: "", lidhur: 0, dergua: 0, shehK: "", shehKoha: 0, shehRaport: "" };
// Çfarë po shikon TV-ja tani (për panelin e administratorit): null kur s'luan asgjë
function shehTani() {
  if (!S.luan || !S.luan.it || !L.luan()) return null;
  if (S.luan.lloji === "live") return { l: "live", e: String(S.luan.it.emri || "").slice(0, 80) };
  return { l: /^e/.test(String(S.luan.celes || "")) ? "serial" : "film", e: String(S.luan.titull || S.luan.it.emri || "").slice(0, 80) };
}
function celesShehje(sh) { return sh ? sh.l + "|" + sh.e : ""; }
// skadimi i abonimit të listës që po përdoret (nga ofruesi) -> paneli, që administratori të dërgojë mesazhin automatik
function skadimiListes() {
  var b = S.burim, inf = b && ((b.info && b.info.user_info) || (b.xt && b.xt.info && b.xt.info.user_info));
  if (!inf) return null;
  var e = +inf.exp_date || 0;
  return { skadon: e > 0 ? Math.round(e) : 0, lista: String((S.listat[S.aktive] || {}).emri || "").slice(0, 60) };
}
// 🔒 1.8.2+: administratori e ndez HTTPS-në për çdo TV te paneli („Lidhja e sigurt”). Pa shenjë = HTTP si gjithmonë.
// Nëse HTTPS s'punon (çertifikatë e panjohur nga TV i vjetër, porta e bllokuar…), po ajo pyetje dërgohet menjëherë me HTTP
// dhe HTTPS provohet përsëri pas 1 ore (ose kur rihapet aplikacioni). Paneli pa këtë veçori (ose shenja e hequr) = HTTP.
var PN_HTTPS_PRITJE = 60 * 60000;
function adresaHttps() { var u = String(LS.get("https", "") || ""); return /^https:\/\/[a-z0-9.\-]+(:\d+)?\/[^\s"'<>]*\/$/i.test(u) ? u : ""; }
function dergoPanelit(url, ms, trupi, ok, gab) {
  var x = new XMLHttpRequest(), kryer = false;
  try { x.open("POST", url, true); } catch (e) { return gab("lidhja"); }
  x.timeout = ms;
  x.setRequestHeader("Content-Type", "application/json");
  x.onload = function () {
    if (kryer) return; kryer = true;
    var d = null; try { d = JSON.parse(x.responseText); } catch (e) {}
    if (!x.status) return gab("lidhja");
    if (!d) return gab("json " + x.status);
    ok(x, d);
  };
  x.onerror = function () { if (kryer) return; kryer = true; gab("lidhja"); };
  x.ontimeout = function () { if (kryer) return; kryer = true; gab("koha"); };
  try { x.send(JSON.stringify(trupi)); } catch (e) { if (!kryer) { kryer = true; gab("lidhja"); } }
}
function pyetPanelin() {
  if (!PANELI || PN.duke) return;
  PN.duke = true;
  var trupi = { id: idPajisjes(), celesi: celesiPajisjes(), v: VERSIONI, modeli: modeliTV() }, sk = skadimiListes();
  var sh = shehTani(); trupi.sheh = sh; PN.shehRaport = celesShehje(sh); PN.dergua = Date.now();
  if (sh) { if (PN.shehK !== PN.shehRaport) { PN.shehK = PN.shehRaport; PN.shehKoha = Date.now(); } sh.s = Math.max(0, Math.round((Date.now() - PN.shehKoha) / 1000)); }
  if (sk) { trupi.skadon = sk.skadon; trupi.skadon_lista = sk.lista; PN.skRaport = sk.skadon; }
  var hs = adresaHttps(), provo = !!hs && Date.now() - (PN.httpsKeq || 0) >= PN_HTTPS_PRITJE;
  trupi.prot = provo ? "https" : "http";
  if (SH.kfg) trupi.sh = SH.menyra;   // 🏠 "lan" / "ura" / "" (PC e fikur)
  var gq = LS.get("gabimet_dergo", []);
  if (gq instanceof Array && gq.length) trupi.gabimet = gq.map(function (g) {
    return { i: g.i, k: g.k, t: g.t, d: g.d, e: g.e, lista: g.lista, kodi: g.kodi, mosha: Math.max(0, Math.round((Date.now() - (g.koha || 0)) / 1000)) };
  });
  if (hs && !provo && PN.httpsGab) trupi.https_gab = PN.httpsGab;
  function mori(x, d) {
    PN.duke = false;
    PN.prot = trupi.prot;
    if (trupi.prot === "https") { PN.httpsKeq = 0; PN.httpsGab = ""; }
    if (x.status === 403 && d.gabim === "celesi") { PN.gabimi = T("paneli pret që administratori të pranojë çelësin e ri"); return; }
    if (!d.ok) { PN.gabimi = d.gabim || (T("gabim ") + x.status); return; }
    if (typeof d.https === "string" && /^https:\/\//.test(d.https)) { if (d.https !== hs) LS.set("https", d.https); }
    else if (hs) { try { localStorage.removeItem("mi_https"); } catch (e) {} }
    PN.gabimi = ""; PN.lidhur = Date.now(); PN.emri = d.emri || "";
    if (trupi.gabimet) {   // ⚠️ paneli i mori: hiqi nga radha
      var dg = {}; trupi.gabimet.forEach(function (g) { dg[g.i] = 1; });
      var mb = LS.get("gabimet_dergo", []); LS.set("gabimet_dergo", (mb instanceof Array ? mb : []).filter(function (g) { return !dg[g.i]; }));
    }
    aplikoListatPanelit(d.listat || []);
    (d.mesazhe || []).forEach(shtoMesazh);
    merrNdeshjet(d);
    merrKat(d); merrPaketat(d); merrLogot(d); merrEpgSh(d); merrShtepine(d); merrEmratGuide(d); merrUdhezuesin(d); merrTlf(d); merrFilma(d);
    try { merrRuajtjen(d); } catch (e) {}
    if (F.ekran === "cil") vizatoCil();
  }
  function sHttp(arsye) { PN.duke = false; PN.gabimi = /^json/.test(arsye) ? T("përgjigje e gabuar") : T("paneli s'u arrit"); }
  if (!provo) return dergoPanelit(PANELI, 15000, trupi, mori, sHttp);
  dergoPanelit(hs + "api/pajisja", 10000, trupi, mori, function (arsye) {   // HTTPS s'punoi: po ajo pyetje, menjëherë me HTTP
    PN.httpsKeq = Date.now(); PN.httpsGab = arsye;
    trupi.prot = "http"; trupi.https_gab = arsye;
    dergoPanelit(PANELI, 15000, trupi, mori, sHttp);
  });
}
function rzNdryshoi() {
  if (RZ.aplikon) return;
  LS.set("rz_rev", (+LS.get("rz_rev", 0) || 0) + 1);
  rzPlanifiko(3000);
}
function rzPlanifiko(ms) { if (!RZ.gati) return; clearTimeout(RZ.timer); RZ.timer = setTimeout(rzDergo, ms); }
function rzMbledh() {
  var o = {};
  try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && RZ_RE.test(k)) { var v = localStorage.getItem(k); if (v !== null) o[k] = v; } } } catch (e) {}
  return o;
}
function rzKa(o) { for (var k in o) if (o.hasOwnProperty(k) && o[k] && o[k] !== "[]" && o[k] !== "null") return true; return false; }
function rzDergo() {
  if (!RZ.gati) return;
  if (RZ.duke) return rzPlanifiko(2000);
  var rev = +LS.get("rz_rev", 0) || 0; if (rev < 1) return;
  RZ.duke = true;
  dergoPanelit(tlfBaza() + "api/pajisja/ruajtja", 20000, tlfTrupi({ rev: rev, te: rzMbledh() }), function (x, d) {
    RZ.duke = false;
    if (d.ok) { LS.set("rz_dergu", rev); if ((+LS.get("rz_rev", 0) || 0) > rev) rzPlanifiko(1000); }
    else if (d.gabim === "rev") rzMerr();          // paneli ka kopje më të re
  }, function () { RZ.duke = false; rzPlanifiko(60000); });
}
function merrRuajtjen(d) {
  if (typeof d.ruajtja_rev !== "number" || RZ.duke) return;   // paneli i vjetër
  var pr = d.ruajtja_rev, lr = +LS.get("rz_rev", 0) || 0;
  if (pr > lr) return rzMerr();
  RZ.gati = true;
  if (lr > pr || (+LS.get("rz_dergu", 0) || 0) < lr) return rzDergo();
  if (!pr && !lr && rzKa(rzMbledh())) { LS.set("rz_rev", 1); rzDergo(); }   // hera e parë me këtë version
}
function rzMerr() {
  RZ.duke = true;
  dergoPanelit(tlfBaza() + "api/pajisja/ruajtja/merr", 20000, tlfTrupi(), function (x, d) {
    RZ.duke = false;
    if (!d.ok || typeof d.rev !== "number" || !d.te || typeof d.te !== "object") return;
    var lokale = rzMbledh(), ka = false;
    RZ.aplikon = true;
    try {
      for (var k in lokale) if (lokale.hasOwnProperty(k) && !d.te.hasOwnProperty(k)) localStorage.removeItem(k);
      for (var k2 in d.te) if (d.te.hasOwnProperty(k2) && RZ_RE.test(k2) && typeof d.te[k2] === "string") {
        if (lokale[k2] !== d.te[k2]) localStorage.setItem(k2, d.te[k2]);
        if (d.te[k2] !== "[]") ka = true;
      }
    } catch (e) {}
    LS.set("rz_rev", d.rev); LS.set("rz_dergu", d.rev);
    RZ.aplikon = false; RZ.gati = true;
    if (S.burim && S.fav) {
      ngarkoFav();
      if (UI.lKat && UI.lKat.items.length) { var zg = UI.lKat.zgjedhur, id = katLiveTani(); UI.lKat.vendos(kategoriteLive(), UI.lKat.i); UI.lKat.zgjedhur = zg; UI.lKat.vizato(); if (id === "fav") zgjidhKatLive(zg, true); }
      rivizato();
    }
    if (ka) njofto(T("⭐ Të preferuarat u rikthyen nga paneli"), 4000);
  }, function () { RZ.duke = false; });
}
function thelbiListes(l) { return JSON.stringify([l.lloji || "xtream", l.host || "", l.user || "", l.pass || "", l.m3u || ""]); }
function aplikoListatPanelit(listat) {
  var json = JSON.stringify(listat);
  if (json === LS.get("paneli_json", "[]")) return;           // asgjë e re
  LS.set("paneli_json", json);
  var aktive = S.listat[S.aktive] || null, aktiveT = aktive ? thelbiListes(aktive) : "";
  var reja = listat.map(function (l) { return { emri: l.emri, lloji: l.lloji, host: l.host, user: l.user, pass: l.pass, m3u: l.m3u, epg: l.epg || "", paneli: true }; });
  S.listat = reja.concat(S.listat.filter(function (l) { return !l.paneli; }));
  LS.set("listat", S.listat);
  var idx = -1, hoqi = !reja.length || (aktive && aktive.paneli && !reja.some(function (l) { return thelbiListes(l) === aktiveT; }));
  S.listat.forEach(function (l, i) { if (idx < 0 && thelbiListes(l) === aktiveT) idx = i; });
  if (idx >= 0 && S.burim) {   // lista që po shikon s'ndryshoi
    S.aktive = idx; LS.set("aktive", idx);
    njofto(T("📋 Listat u përditësuan nga administratori"), 4000);
    if ((S.listat[idx].epg || "") !== (aktive.epg || "")) nisGuiden(true);   // administratori ndryshoi vetëm guidën
    if (F.ekran === "cil") vizatoCil();
    return;
  }
  S.aktive = 0; LS.set("aktive", 0);
  if (S.listat.length) { njofto(hoqi && !reja.length ? T("📋 Administratori e hoqi listën") : T("📋 Administratori të dërgoi listën"), 4000); ngarkoListen(); }
  else if (S.burim) { S.burim = null; hapForme(-1); }
}
var MQ = [];
function shtoMesazh(m) {
  if (!m || !m.id) return;
  if (LS.get("mesazhe_pare", []).indexOf(m.id) >= 0 || MQ.some(function (x) { return x.id === m.id; })) return;
  MQ.push(m);
  shfaqMesazhet();
}
function shfaqMesazhet() {
  if (!MQ.length) return;
  if (DG || !$("#fillimi").classList.contains("fsh") || (document.activeElement && document.activeElement.tagName === "INPUT")) { setTimeout(shfaqMesazhet, 2000); return; }
  var m = MQ.shift(), pare = LS.get("mesazhe_pare", []);
  pare.push(m.id); LS.set("mesazhe_pare", pare.slice(-200));
  dialog(T("📢 <b>Mesazh</b><br><div style='margin-top:16px;text-align:left;white-space:pre-wrap'>") + esc(m.tekst) + "</div>", [{ t: "OK" }]);
}

// ------------------------------------------------------------------ gjendja
var S = {
  listat: LS.get("listat", []), aktive: LS.get("aktive", 0), burim: null,
  live: [], liveKat: [], vod: [], vodKat: [], ser: [], serKat: [],
  epgTani: null, epgC: {}, fav: null, hist: [], luan: null, serTani: null
};
function celesListe() { var l = S.listat[S.aktive]; return l ? (l.lloji === "m3u" ? l.m3u : l.host + "|" + l.user) : ""; }
function ngarkoFav() {
  var f = LS.get("fav_" + celesListe(), []); S.fav = {}; f.forEach(function (k) { S.fav[k] = 1; });
  S.hist = LS.get("hist_" + celesListe(), []);
}
// ⭐ renditja e të preferuarave: derisa klienti s'e ndryshon, mbetet si më parë (sipas listës)
var RF = null;   // { k: kanali që po lëviz }
function favRendCel() { return "favR_" + celesListe(); }
function favLive() {
  var l = S.live.concat(SH.live, SH.filma).filter(function (x) { return S.fav[x.k]; });
  var r = LS.get(favRendCel(), null); if (!r || !r.length) return l;
  var poz = {}; r.forEach(function (k, i) { poz[k] = i; });
  var v = l.map(function (x, i) { return { x: x, i: i, p: poz.hasOwnProperty(x.k) ? poz[x.k] : 1e9 }; });
  v.sort(function (a, b) { return a.p - b.p || a.i - b.i; });   // të rejat (pa vend) shkojnë në fund
  return v.map(function (o) { return o.x; });
}
function favRuajRendin(l) {
  var k = l.map(function (x) { return x.k; }), r = LS.get(favRendCel(), []) || [];
  r.forEach(function (x) { if (S.fav[x] && k.indexOf(x) < 0) k.push(x); });   // të preferuarat që s'janë te lista tani mbeten
  LS.set(favRendCel(), k);
}
function katLiveTani() { var k = UI.lKat && UI.lKat.items[UI.lKat.zgjedhur]; return k ? k.id : ""; }
function rfMund() { return F.ekran === "live" && F.zona === "kan" && !document.body.classList.contains("plote") && katLiveTani() === "fav"; }
function menuFav(it) {
  dialog("⭐ <b>" + esc(it.emri) + "</b>", [
    { t: T("↕ Ndrysho renditjen (lart / poshtë)"), f: function () { rfFillo(it); } },
    { t: T("☆ Hiq nga të preferuarat"), f: function () {
      var i = UI.lKan.i; ndryshoFav(it); zgjidhKatLive(UI.lKat.zgjedhur);
      if (UI.lKan.items.length) { UI.lKan.i = Math.min(i, UI.lKan.items.length - 1); UI.lKan.vizato(); infoKanali(UI.lKan.tani()); } else vendosZone("kat");
      UI.lKat.items = kategoriteLive(); UI.lKat.vizato();
    } },
    { t: T("Anulo") }], true);
}
function rfIndeksi() { var l = UI.lKan.items; for (var q = 0; q < l.length; q++) if (RF && l[q].k === RF.k) return q; return -1; }
function rfFillo(it) {
  if (!rfMund()) return;
  var i = UI.lKan.items.indexOf(it); if (i < 0) return;
  RF = { k: it.k }; UI.lKan.i = i; UI.lKan.vizato();
  $("#l-kan-titull").textContent = T("↕ ▲▼ lëviz · OK: ruaj");
  njofto(T("↕ Lëvize me ▲ ▼ · OK: ruaj"), 3500);
}
function rfVendos(n) {   // e çon kanalin që po lëviz te vendi n
  var l = UI.lKan, i = rfIndeksi(); if (i < 0) return rfMbaro();
  n = Math.max(0, Math.min(l.items.length - 1, n)); if (n === i) return;
  var it = l.items.splice(i, 1)[0]; l.items.splice(n, 0, it);
  l.i = n; l.vizato(); favRuajRendin(l.items);
}
function rfMbaro() {
  if (!RF) return;
  var k = RF.k; RF = null;
  zgjidhKatLive(UI.lKat.zgjedhur);
  var l = UI.lKan; for (var q = 0; q < l.items.length; q++) if (l.items[q].k === k) { l.i = q; break; }
  l.vizato(); infoKanali(l.tani());
  njofto(T("✓ Renditja u ruajt"));
}
function tastRF(k) {
  if (k === K.LART) rfVendos(rfIndeksi() - 1);
  else if (k === K.POSHTE) rfVendos(rfIndeksi() + 1);
  else if (k === K.CHUP || k === K.PGUP) rfVendos(rfIndeksi() - 5);
  else if (k === K.CHDN || k === K.PGDN) rfVendos(rfIndeksi() + 5);
  else if (k === K.OK || k === K.PRAPA || k === K.MAJTAS) rfMbaro();
}
function ndryshoFav(it) {
  if (it && it.udh) return;   // videoja udhëzuese s'shtohet te të preferuarat
  it = kanR(it); if (!it) return;
  if (!it) return;
  if (S.fav[it.k]) { delete S.fav[it.k]; njofto(T("U hoq nga të preferuarat"));
    var fr = LS.get(favRendCel(), null); if (fr && fr.indexOf(it.k) >= 0) { fr.splice(fr.indexOf(it.k), 1); LS.set(favRendCel(), fr); } } else { S.fav[it.k] = 1; njofto(T("⭐ U shtua te të preferuarat")); }
  LS.set("fav_" + celesListe(), Object.keys(S.fav));
  rivizato();
}
function shtoHist(it) {
  S.hist = [it.k].concat(S.hist.filter(function (k) { return k !== it.k; })).slice(0, 30);
  LS.set("hist_" + celesListe(), S.hist);
}

// ------------------------------------------------------------------ lista virtuale (vetëm rreshtat e dukshëm vizatohen)
function Lista(el, opt) {
  this.el = el; this.h = opt.h || 76; this.render = opt.render; this.onFocus = opt.onFocus || function () {};
  this.items = []; this.i = 0; this.top = 0; this.aktiv = false; this.zgjedhur = -1; this.bosh = opt.bosh || ""; this.faqe = !!opt.faqe;
  el.innerHTML = '<div class="vl-brenda"></div><div class="vl-shirit"></div>';
  this.inner = el.firstChild; this.shirit = el.lastChild;
}
Lista.prototype.vendos = function (items, i) {
  this.items = items || []; this.i = Math.max(0, Math.min(i || 0, this.items.length - 1));
  this.top = this.faqe ? Math.floor(this.i / this.dukshme()) * this.dukshme() : Math.max(0, this.i - 3);   // me faqe: faqja ku ndodhet kanali
  this.vizato();
};
Lista.prototype.dukshme = function () { return Math.max(1, Math.floor((this.el.clientHeight || 700) / this.h)); };
Lista.prototype.leviz = function (d) {
  if (!this.items.length) return false;
  var n = this.i + d;
  if (n < 0 || n >= this.items.length) {
    if (Math.abs(d) > 1) n = n < 0 ? 0 : this.items.length - 1; else return false;
  }
  if (n === this.i) return false;
  this.i = n; this.vizato(); this.onFocus(this.tani(), this.i); return true;
};
Lista.prototype.tani = function () { return this.items[this.i]; };
// 📄 një faqe e tërë poshtë (d=1) ose lart (d=-1); në faqen e fundit/të parë shkon te kanali i fundit/i parë
Lista.prototype.faqja = function (d) {
  var n = this.items.length; if (!n) return false;
  var v = this.dukshme(), i0 = this.i;
  if (d > 0) { if (this.top + v >= n) this.i = n - 1; else { this.top += v; this.i = Math.min(n - 1, this.i + v); } }
  else { if (this.top <= 0) this.i = 0; else { this.top = Math.max(0, this.top - v); this.i = Math.max(0, this.i - v); } }
  if (this.i === i0) return false;
  this.vizato(); this.onFocus(this.tani(), this.i); return true;
};
Lista.prototype.vizato = function () {
  var v = this.dukshme(), n = this.items.length;
  if (this.faqe) {   // kur zgjedhja del nga faqja: faqja tjetër e plotë (jo një rresht)
    if (this.i >= this.top + v) this.top += v * Math.ceil((this.i - this.top - v + 1) / v);
    if (this.i < this.top) this.top = Math.max(0, this.top - v * Math.ceil((this.top - this.i) / v));
    if (n && this.top > n - 1) this.top = Math.floor((n - 1) / v) * v;
    if (this.i < this.top || this.i >= this.top + v) this.top = Math.floor(this.i / v) * v;
  } else {
  if (this.i < this.top) this.top = this.i;
  if (this.i >= this.top + v) this.top = this.i - v + 1;
  if (this.top > Math.max(0, n - v)) this.top = Math.max(0, n - v);
  }
  if (!n) { this.inner.innerHTML = this.bosh ? '<div class="bosh-tekst">' + this.bosh + "</div>" : ""; this.shirit.style.display = "none"; return; }
  var h = "";
  for (var k = this.top; k < Math.min(n, this.top + v); k++) h += this.render(this.items[k], k, this.aktiv && k === this.i, k === this.zgjedhur);
  this.inner.innerHTML = h;
  if (n > v) {
    var H = this.el.clientHeight || 700;
    this.shirit.style.display = "block"; this.shirit.style.height = Math.max(40, H * v / n) + "px"; this.shirit.style.top = (H - Math.max(40, H * v / n)) * Math.min(1, this.top / (n - v)) + "px";
  } else this.shirit.style.display = "none";
};
Lista.prototype.aktivizo = function (b) { this.aktiv = b; this.vizato(); };

// rrjeta e posterave (filma, seriale)
function Rrjet(el, opt) { Lista.call(this, el, opt); this.kol = opt.kol || 5; this.w = opt.w || 250; }
Rrjet.prototype = Object.create(Lista.prototype);
Rrjet.prototype.dukshme = function () { return Math.max(1, Math.floor((this.el.clientHeight || 850) / this.h)); };
Rrjet.prototype.leviz = function (d) {
  var n = this.i + d;
  if (!this.items.length || n < 0 || n >= this.items.length) {
    if (d === this.kol && this.i < this.items.length - 1 && Math.floor(this.i / this.kol) < Math.floor((this.items.length - 1) / this.kol)) n = this.items.length - 1;
    else return false;
  }
  if ((d === 1 && n % this.kol === 0) || (d === -1 && this.i % this.kol === 0)) return false;
  this.i = n; this.vizato(); this.onFocus(this.tani(), this.i); return true;
};
Rrjet.prototype.vizato = function () {
  var v = this.dukshme(), rr = Math.floor(this.i / this.kol), n = this.items.length;
  if (rr < this.top) this.top = rr;
  if (rr >= this.top + v) this.top = rr - v + 1;
  if (!n) { this.inner.innerHTML = this.bosh ? '<div class="bosh-tekst">' + this.bosh + "</div>" : ""; this.shirit.style.display = "none"; return; }
  var h = "";
  for (var k = this.top * this.kol; k < Math.min(n, (this.top + v) * this.kol); k++) {
    var r = Math.floor(k / this.kol) - this.top, c = k % this.kol;
    h += '<div class="karte' + (this.aktiv && k === this.i ? " fokus" : "") + '" style="left:' + (c * this.w + 10) + "px;top:" + (r * this.h) + 'px">' + this.render(this.items[k], k) + "</div>";
  }
  var vj = this.inner.getElementsByTagName("img");   // anulo shkarkimet e posterave që s'duken më
  for (var q = 0; q < vj.length; q++) { try { vj[q].removeAttribute("src"); } catch (e) {} }
  this.inner.innerHTML = h.replace(/<img src=/g, '<img decoding="async" data-src=');
  var self = this; clearTimeout(this._tImg);
  this._tImg = setTimeout(function () {   // posterat: pasi ndalon lëvizja
    var im = self.inner.querySelectorAll("img[data-src]");
    for (var q = 0; q < im.length; q++) { im[q].src = im[q].getAttribute("data-src"); im[q].removeAttribute("data-src"); }
  }, 180);
  var rreshta = Math.ceil(n / this.kol);
  if (rreshta > v) {
    var H = this.el.clientHeight || 850;
    this.shirit.style.display = "block"; this.shirit.style.height = Math.max(40, H * v / rreshta) + "px"; this.shirit.style.top = (H - Math.max(40, H * v / rreshta)) * this.top / (rreshta - v) + "px";
  } else this.shirit.style.display = "none";
};

// ------------------------------------------------------------------ vizatimi i rreshtave
function posterUrl(u) {   // TMDB: madhësi e vogël në vend të "original" (më pak memorie në TV)
  return u ? String(u).replace(/(image\.tmdb\.org\/t\/p\/)(original|w\d+(?:_and_h\d+[^\/]*)?)\//i, "$1w342/") : u;
}
var LOGO_RES = {};   // logoja -> logoja rezervë (kur e para s'hapet: guida -> ofruesi)
function logoHtml(emri, src, klasa) {
  if (klasa === "poster") src = posterUrl(src);
  var ini = esc(inicialet(emri)), res = src && LOGO_RES[src], ng = ngjyra(emri);
  if (src && klasa !== "poster")   // logoja: pa ngjyrë prapa (e tejdukshme); ngjyra vetëm për inicialet kur s'ka logo
    return '<div class="' + klasa + ' me-logo"><img src="' + esc(src) + '"' + (res ? ' data-r="' + esc(res) + '"' : "") +
      ' onerror="var r=this.getAttribute(\'data-r\');if(r){this.removeAttribute(\'data-r\');this.src=r}else{var p=this.parentNode;p.className=p.className.replace(\' me-logo\',\'\');p.style.background=\'' + ng + '\';p.textContent=\'' + ini + '\'}"></div>';
  return '<div class="' + klasa + '" style="background:' + ng + '">' +
    (src ? '<img src="' + esc(src) + '"' + (res ? ' data-r="' + esc(res) + '"' : "") +
      ' onerror="var r=this.getAttribute(\'data-r\');if(r){this.removeAttribute(\'data-r\');this.src=r}else this.parentNode.textContent=\'' + ini + '\'">' : ini) + "</div>";
}
function burimI(it) { return (it && it.b) || S.burim; }   // 🏠 kanalet e shtëpisë kanë serverin e tyre (it.b)
function epgTaniI(it) { if (it && it.film) return null; var m = it && it.sh ? SH.epgTani : S.epgTani; return m && it ? m[String(it.sid)] || null : null; }
function epgPer(it) {
  var t = tani(), l = null;
  if (epgTaniI(it) && !(emriGuides(it) && kaGuideXml(it))) l = epgTaniI(it).map(function (p) { return { fil: p[0], mb: p[1], tit: p[2] }; });
  else if ((l = xmlPer(it))) {}   // guida nga linku EPG i listës
  else if (S.epgC[it.k]) l = S.epgC[it.k].l;
  if (!l) return null;
  l = l.filter(function (p) { return p.mb > t; });
  return { tani: l[0] && l[0].fil <= t ? l[0] : null, pastaj: l[0] && l[0].fil > t ? l[0] : l[1] || null, lista: l };
}
// Shenja LIVE zë hapësirë në rreshtin flex. Rezervohet i njëjti vend edhe kur është e fshehur,
// që gjerësia e shiritit .shirit-epg të mos ndryshojë kur kalohet kanali që po luhet.
function rreshtKanal(it, i, fokus, zgj) {
  if (it.nd) return rreshtNgjarje(it, fokus, zgj);
  var p = parametratPamjesLive(), e = epgPer(it), dyte = "", luan = S.luan && S.luan.it && S.luan.it.k === it.k;
  if (it.film) dyte = '<div class="dyte">' + T("🎬 Film") + ((LS.get("poz_" + celesListe(), {})[it.k] || 0) ? " · ⏯ " + kohe(LS.get("poz_" + celesListe(), {})[it.k]) : "") + "</div>";
  else if (e && e.tani) {
    var pct = Math.min(100, Math.max(0, (tani() - e.tani.fil) / (e.tani.mb - e.tani.fil) * 100));
    dyte = '<div class="dyte">' + esc(e.tani.tit) + "</div>" + '<div class="shirit-epg" style="height:' + p.hShirit + 'px"><i style="width:' + pct.toFixed(0) + '%;' + (p.ngjyraShirit ? 'background:' + p.ngjyraShirit + ';' : '') + '"></i></div>';
  }
  var rf = RF && RF.k === it.k;   // ↕ kanali që po lëviz te të preferuarat
  return '<div class="rresht' + (rf ? " rf" : fokus ? " fokus" : "") + (zgj ? " zgjedhur" : "") + (luan ? " luan" : "") + '" style="height:' + p.hKanal + 'px">' +
    '<div class="nr">' + it.num + "</div>" + logoHtml(it.emri, it.logo, "logo-v") +
    '<div class="tekst"><div class="emri" style="font-size:' + p.madh.kanal + 'px">' + esc(it.emri) + "</div>" + dyte + "</div>" +
    (luan ? '<div class="live-shenje">● LIVE</div>' : '<div class="live-shenje" style="visibility:hidden" aria-hidden="true">● LIVE</div>') +
    (rf ? '<div class="rf-shigj">▲▼</div>' : S.fav[it.k] ? '<div class="yll">★</div>' : "") + "</div>";
}
var KAT_LOGO = { "*": "++kall", fav: "++kfav", hist: "++khist", nd: "++knd" };
function rreshtKat(k, i, fokus, zgj) {
  var p = parametratPamjesLive(), lg = KAT_LOGO[k.id] ? pkLogoUrl(KAT_LOGO[k.id]) : /^pk_/.test(k.id) ? pkLogoKat(k.id.slice(3)) : "";   // emoji → logoja nga paneli (kur ka)
  var vetem = lg && katUi(k.id).pe;   // „vetëm logo”: pa emër (kur logoja s'hapet, del emri)
  var em = lg ? '<img class="kat-logo' + (vetem ? " vetem" : "") + '" src="' + esc(lg) + '" data-e="' + esc(k.emri) + '" onerror="this.parentNode.textContent=this.getAttribute(\'data-e\')">' +
    (vetem ? "" : esc(k.emri.replace(/^[^\wÀ-ž]+\s*/, ""))) : esc(k.emri);
  return '<div class="rresht' + (fokus ? " fokus" : "") + (zgj ? " zgjedhur" : "") + '" style="height:' + p.hKat + 'px"><div class="tekst"><div class="emri" style="font-size:' + p.madh.kat + 'px">' + em +
    "</div></div>" + (k.n != null ? '<div class="numer-kat">' + k.n + "</div>" : "") + "</div>";
}
function karte(it) {
  return (S.fav[it.k] ? '<div class="yll">★</div>' : "") + (it.vl ? '<div class="vleresim">★ ' + esc(it.vl) + "</div>" : "") +
    posterHtml(it) + '<div class="emri">' + esc(it.emri) + "</div>";
}
// 🖼️ posterat që ofruesi s'i ka (ose s'hapen): paneli i gjen te TMDB (vetëm kur ka çelës) dhe i ruan për të gjithë
var PST = { m: {}, it: {}, q: [], qk: {}, t: null, duke: false };
function posterHtml(it) {
  var u = PST.m[it.k], h = logoHtml(it.emri, u || it.logo, "poster");
  if (it.film || !/^[vs]\d+$/.test(it.k)) return h;
  h = h.replace('<div class="poster"', '<div class="poster" data-pk="' + it.k + '"');
  if (u || u === "" || !PN.filma || !PANELI) return h;
  PST.it[it.k] = it;
  if (!it.logo) posterKerko(it);
  else h = h.replace(' onerror="', ' onerror="posterMungon(this);');
  return h;
}
function posterMungon(img) {
  var p = img.parentNode, k = p && p.getAttribute && p.getAttribute("data-pk");
  if (k && PST.it[k] && !img.getAttribute("data-r")) posterKerko(PST.it[k]);
}
function posterKerko(it) {
  if (!PN.filma || !PANELI || !it || PST.m.hasOwnProperty(it.k) || PST.qk[it.k] || it.film) return;
  PST.qk[it.k] = 1; PST.q.push(it);
  clearTimeout(PST.t); PST.t = setTimeout(posterDergo, 400);
}
function posterDergo() {
  if (PST.duke || !PST.q.length) return;
  var l = PST.q.splice(0, 30); PST.duke = true;
  dergoPanelit(tlfBaza() + "api/pajisja/postera", 30000,
    tlfTrupi({ lista: l.map(function (it) { return { k: it.k, emri: it.emri, s: it.k.charAt(0) === "s" ? 1 : 0 }; }) }),
    function (x, d) {
      PST.duke = false; var p = (d && d.ok && d.p) || {};
      l.forEach(function (it) { var u = p[it.k] || ""; PST.m[it.k] = u; delete PST.qk[it.k]; if (u) posterVendos(it.k, u); });
      if (PST.q.length) PST.t = setTimeout(posterDergo, 100);
    },
    function () { PST.duke = false; l.forEach(function (it) { PST.m[it.k] = ""; delete PST.qk[it.k]; }); if (PST.q.length) PST.t = setTimeout(posterDergo, 3000); });
}
function posterVendos(k, u) {
  var e = document.querySelectorAll('[data-pk="' + k + '"]');
  for (var i = 0; i < e.length; i++) { e[i].style.background = ""; e[i].innerHTML = '<img src="' + esc(u) + '">'; }
  if (FD && FD.it.k === k) vizatoFilmin();
}
function rreshtThjeshte(r, i, fokus) {
  return '<div class="rresht' + (fokus ? " fokus" : "") + '"><div class="tekst"><div class="emri">' + esc(r.t) + "</div>" +
    (r.d ? '<div class="dyte">' + esc(r.d) + "</div>" : "") + "</div>" + (r.v != null ? '<div class="numer-kat">' + esc(r.v) + "</div>" : "") + "</div>";
}

// ------------------------------------------------------------------ formati i figurës (si butoni "stretch" te IBO)
var FIGURAT = [
  { id: "auto", m: "PLAYER_DISPLAY_MODE_AUTO_ASPECT_RATIO", t: T("Automatik") },
  { id: "mbush", m: "PLAYER_DISPLAY_MODE_FULL_SCREEN", t: T("Mbush ekranin") },
  { id: "origjinal", m: "PLAYER_DISPLAY_MODE_LETTER_BOX", t: T("Origjinal (me shirita)") }
];
function figura(id) { return FIGURAT.filter(function (f) { return f.id === id; })[0] || FIGURAT[0]; }
function figuraPer(it) { var m = LS.get("figuraK_" + celesListe(), {}); return (it && m[it.k]) || CIL.figura; }
function ndryshoFiguren() {
  if (!S.luan || !L.luan()) return;
  var it = S.luan.it, i = FIGURAT.indexOf(figura(L.figura)), f = FIGURAT[(i + 1) % FIGURAT.length];
  var m = LS.get("figuraK_" + celesListe(), {});
  if (f.id === CIL.figura) delete m[it.k]; else m[it.k] = f.id;
  LS.set("figuraK_" + celesListe(), m);
  L.vendosFiguren(f.id);
  njofto(T("🖼️ Figura: ") + f.t + (S.luan.lloji === "live" ? T("  · ruhet për këtë kanal") : ""), 3000);
}

// ------------------------------------------------------------------ lojtari (AVPlay në TV, <video> në shfletues)
var L = {
  url: "", rect: [0, 0, 1920, 1080], live: true, figura: "auto", onFund: null, provat: 0, pauze: false, kohaMs: 0, gjatesiaMs: 0,
  hap: function (url, opt) {
    opt = opt || {};
    this.ndalo();
    this.url = url; this.live = opt.live !== false; this.onFund = opt.onFund || null; this.provat = opt.provat || 0;
    this.pauze = false; this.kohaMs = opt.fillim || 0; this.gjatesiaMs = 0;
    if (opt.rect) this.rect = opt.rect;
    this.figura = opt.figura || (S.luan ? figuraPer(S.luan.it) : CIL.figura);
    gabimVideo(false); ngarkim(true);
    if (NE_TV) this._hapAV(url, opt.fillim || 0); else this._hapVideo(url, opt.fillim || 0);
  },
  _hapAV: function (url, fillim) {
    var av = webapis.avplay, self = this, id = ++this._nr;
    try {
      av.open(url);
      if (this.live && typeof av.setBufferingParam === "function") {
        try { av.setBufferingParam("PLAYER_BUFFER_FOR_PLAY", "PLAYER_BUFFER_SIZE_IN_SECOND", 5); } catch (e) {}
      }
      av.setListener({
        onbufferingstart: function () { if (id === self._nr) ngarkim(true); },
        onbufferingcomplete: function () { if (id === self._nr) ngarkim(false); },
        oncurrentplaytime: function (ms) { if (id !== self._nr) return; self.kohaMs = ms; ngarkim(false); },
        onstreamcompleted: function () { if (id !== self._nr) return; self.ndalo(); if (self.onFund) self.onFund(); },
        onerror: function (e) { if (id === self._nr) self._gabim(String(e)); },
        onevent: function () {}
      });
      if (!this.kutiaVone()) this._rectAV();
      av.prepareAsync(function () {
        if (id !== self._nr) return;
        try { self.gjatesiaMs = av.getDuration() || 0; } catch (e) {}
        if (fillim > 0) { try { av.seekTo(fillim); } catch (e) {} }
        av.play(); ngarkim(false);
        self._rectAV();
        if (CIL.kutia && !self.ePlote()) setTimeout(function () { if (id === self._nr && !self.ePlote()) self._rectAV(); }, 1200);
      }, function (e) { if (id === self._nr) self._gabim(String(e && e.name || e)); });
    } catch (e) { this._gabim(String(e && e.name || e)); }
  },
  _hapVideo: function (url, fillim) {
    var v = $("#vd"), self = this, id = ++this._nr;
    v.muted = true; v.src = url;
    v.onloadedmetadata = function () { if (id !== self._nr) return; self.gjatesiaMs = isFinite(v.duration) ? v.duration * 1000 : 0; if (fillim) v.currentTime = fillim / 1000; };
    v.onplaying = function () { if (id === self._nr) ngarkim(false); };
    v.onwaiting = function () { if (id === self._nr) ngarkim(true); };
    v.ontimeupdate = function () { if (id === self._nr) self.kohaMs = v.currentTime * 1000; };
    v.onended = function () { if (id !== self._nr) return; self.ndalo(); if (self.onFund) self.onFund(); };
    v.onerror = function () { if (id === self._nr && v.getAttribute("src")) self._gabim("MEDIA_ERR_" + (v.error ? v.error.code : "?")); };
    this._rectVideo();
    var pp = v.play(); if (pp && pp.catch) pp.catch(function () {});   // Chromium < 50: play() s'kthen Promise
  },
  _nr: 0,
  _gabim: function (arsyeja) {
    var self = this, url = this.url, nr = this._nr;
    if (this.provat < 1) {   // prova 2: ndoshta ofruesi ridrejton te një server tjetër
      this.provat++;
      try { if (NE_TV) { webapis.avplay.stop(); webapis.avplay.close(); } } catch (e) {}
      linkuFundit(url).then(function (u) {
        if (nr !== self._nr) return;
        setTimeout(function () { if (nr !== self._nr) return; var opt = { live: self.live, onFund: self.onFund, provat: self.provat, fillim: self.kohaMs, figura: self.figura };
          self.hap(u, opt); self.url = url; }, 1500);
      });
      return;
    }
    ngarkim(false);
    var tekst = T("Nuk po hapet.");
    if (/CONNECTION|NETWORK|TIMEOUT/i.test(arsyeja)) tekst = T("S'u lidh dot me serverin e kanalit.");
    else if (/UNSUPPORTED|FORMAT|CODEC/i.test(arsyeja)) tekst = T("Formati i këtij kanali nuk mbështetet.");
    if (diagnozoGabimin(arsyeja, tekst, nr)) return;   // 🔎 1.8.4: pyet ofruesin dhe shkruaj arsyen e saktë
    gabimVideo(true, "⚠️ " + tekst + T("<small>Mund të jetë offline, ose abonimi po përdoret në një pajisje tjetër. (") + esc(arsyeja).slice(0, 60) + ")</small>");
  },
  ndalo: function () {
    this._nr++;
    ngarkim(false);
    if (NE_TV) { try { webapis.avplay.stop(); } catch (e) {} try { webapis.avplay.close(); } catch (e) {} }
    else { var v = $("#vd"); v.pause(); v.removeAttribute("src"); try { v.load(); } catch (e) {} }
    this.url = "";
  },
  vendosRect: function (r) { this.rect = r; if (NE_TV) this._rectAV(); else this._rectVideo(); },
  vendosFiguren: function (id) {
    this.figura = id;
    if (NE_TV) this._rectAV(); else this._rectVideo();
  },
  ePlote: function () { return this.rect[2] >= 1920 && this.rect[3] >= 1080; },
  // formati i zgjedhur (Automatik / Mbush) vetëm në ekran të plotë; kutia e vogël gjithmonë "Origjinal",
  // sepse "Automatik" i televizorit s'e respekton madhësinë e kutisë dhe del mbi menunë
  metoda: function () {
    if (this.ePlote()) return figura(this.figura).m;
    var kt = CIL.kutia; return kt ? (kt.m ? "PLAYER_DISPLAY_MODE_" + kt.m : "") : "PLAYER_DISPLAY_MODE_LETTER_BOX";
  },
  kutiaVone: function () { return !this.ePlote() && CIL.kutia && CIL.kutia.vone; },
  _rectAV: function () {
    var r = this.rect, o = $("#av");
    o.style.left = r[0] + "px"; o.style.top = r[1] + "px"; o.style.width = r[2] + "px"; o.style.height = r[3] + "px";
    var m = this.metoda();
    if (m) { try { webapis.avplay.setDisplayMethod(m); } catch (e) {} }
    var k = (!this.ePlote() && CIL.kutia ? CIL.kutia.k : CIL.shkalla) || 1;   // disa Samsung 4K (2020) e lexojnë rect-in në 3840x2160 -> ×2
    try { webapis.avplay.setDisplayRect(Math.round(r[0] * k), Math.round(r[1] * k), Math.round(r[2] * k), Math.round(r[3] * k)); } catch (e) {}
  },
  _rectVideo: function () {
    var r = this.rect, v = $("#vd");
    v.style.left = r[0] + "px"; v.style.top = r[1] + "px"; v.style.width = r[2] + "px"; v.style.height = r[3] + "px";
    v.style.objectFit = this.ePlote() && this.figura === "mbush" ? "fill" : "contain";
  },
  ndrysho: function () {
    if (NE_TV) {
      var st = ""; try { st = webapis.avplay.getState(); } catch (e) {}
      if (st === "PLAYING") { webapis.avplay.pause(); this.pauze = true; } else if (st === "PAUSED") { webapis.avplay.play(); this.pauze = false; }
    } else { var v = $("#vd"); if (v.paused) { v.play(); this.pauze = false; } else { v.pause(); this.pauze = true; } }
  },
  kerko: function (ms) {
    ms = Math.max(0, Math.min(ms, (this.gjatesiaMs || 1e12) - 3000));
    this.kohaMs = ms;
    if (NE_TV) { try { webapis.avplay.seekTo(ms); } catch (e) {} } else { $("#vd").currentTime = ms / 1000; }
  },
  gjatesia: function () {
    if (NE_TV) { try { this.gjatesiaMs = webapis.avplay.getDuration() || this.gjatesiaMs; } catch (e) {} }
    return this.gjatesiaMs;
  },
  luan: function () { return !!this.url; }
};
function ngarkim(po) { $("#ngarkim").classList.toggle("fsh", !po); $("#ngarkim").classList.toggle("i-vogel", po && !document.body.classList.contains("plote")); }
// 🔎 1.8.4: kur një kanal/film s'hapet, Snow pyet ofruesin (player_api) për llogarinë dhe shkruan arsyen e saktë:
// e bllokuar / e skaduar / e zënë (X nga Y lidhje) / në rregull (problemi te ky kanal) / serveri s'përgjigjet / TV pa internet.
// Vetëm për listat Xtream (edhe M3U me linqe Xtream); për të tjerat mbetet mesazhi i vjetër. Ora del që ta fotografosh për ofruesin.
function burimiGabimit() {
  var it = S.luan && S.luan.it, b = it ? burimI(it) : S.burim;
  if (b && !(b instanceof Xtream)) b = b.xt || null;
  return b instanceof Xtream && b.host ? b : null;
}
function diagnozoGabimin(kodi, tekst, nr) {
  var b = burimiGabimit(); if (!b) return false;
  var sh = !!(S.luan && S.luan.it && S.luan.it.sh), film = !!(S.luan && S.luan.lloji !== "live");
  var fund = "<small>" + T("Ora ") + oraTani() + " · " + esc(kodi).slice(0, 60) + "</small>";
  function shfaq(ikona, titull, per) {
    if (nr !== L._nr) return;
    gabimVideo(true, ikona + " " + titull + (per ? "<small>" + per + "</small>" : "") + fund);
    if (ikona !== "⚠️") raportoGabimin(ikona, titull, per, kodi);   // ⚠️ = ende po kontrollon
  }
  shfaq("⚠️", tekst, T("Po kontrolloj llogarinë te ofruesi…"));
  if (navigator.onLine === false) { shfaq("📶", T("TV-ja s'ka internet"), T("Kontrollo Wi-Fi-n ose kabllon e rrjetit.")); return true; }
  var u = b.host + "/player_api.php?username=" + encodeURIComponent(b.user) + "&password=" + encodeURIComponent(b.pass);
  merr(u, "json", 8).then(function (d) {
    var ui = d && d.user_info;
    if (!ui || String(ui.auth) !== "1") return shfaq("🔒", sh ? T("Serveri në shtëpi e refuzoi hyrjen") : T("Ofruesi e refuzoi llogarinë"),
      T("Llogaria është bllokuar ose fjalëkalimi s'pranohet më.") + (ui && ui.message ? " (" + esc(String(ui.message)).slice(0, 80) + ")" : ""));
    var st = String(ui.status || "Active"), exp = +ui.exp_date || 0, ak = +ui.active_cons || 0, mx = +ui.max_connections || 0;
    if (/expir/i.test(st) || (exp && exp < tani())) return shfaq("⌛", T("Abonimi ka skaduar"),
      exp ? T("Skadoi më ") + new Date(exp * 1000).toLocaleDateString(GJ === "en" ? "en-GB" : "sq-AL") : "");
    if (/ban/i.test(st)) return shfaq("⛔", T("Llogaria është bllokuar nga ofruesi"), "(Banned)");
    if (!/^active$/i.test(st)) return shfaq("⛔", T("Llogaria nuk është aktive"), "(" + esc(st).slice(0, 30) + ")");
    if (mx && ak >= mx) return shfaq("👥", T("Abonimi është i zënë: ") + ak + T(" nga ") + mx + (GJ === "en" && mx === 1 ? " connection" : T(" lidhje")),
      T("Është i hapur në një pajisje tjetër, ose ofruesi s'e ka liruar ende lidhjen e mëparshme (zakonisht lirohet vetë)."));
    shfaq("📡", film ? T("Llogaria është në rregull, por ky film s'po vjen") : T("Llogaria është në rregull, por ky kanal s'po vjen"),
      T("Aktive · ") + ak + "/" + (mx || "?") + T(" lidhje. Provo një kanal tjetër: nëse s'hapet asnjë, ofruesi po e bllokon përkohësisht ose ka problem në server."));
  }).catch(function (e) {
    function pergjithshem() {
      shfaq("🌐", sh ? T("PC-ja në shtëpi s'po përgjigjet") : T("Serveri i ofruesit s'po përgjigjet"),
        (PN.lidhur && Date.now() - PN.lidhur < 15 * 60000 ? T("Interneti yt punon (paneli u lidh). ") : "") + T("Problemi është te serveri, jo te TV-ja."));
    }
    if (sh) return pergjithshem();
    var gabTV = e && e.message ? " (" + T("TV: ") + esc(e.message).slice(0, 70) + ")" : "";
    shfaq("⚠️", tekst, T("Serveri s'u përgjigj. Po e provoj nga jashtë (Oracle)…"));
    // 🔎 1.8.5: paneli (Oracle) provon vetëm a përgjigjet serveri — pa përdorues/fjalëkalim, s'zë lidhje te ofruesi
    provoNgaJashte(b.host, function (r) {
      if (!r) return pergjithshem();
      if (!r.arrin) return shfaq("🌐", T("Serveri i ofruesit s'përgjigjet as nga jashtë"),
        T("U provua edhe nga Oracle") + " (" + (r.gabim === "dns" ? T("adresa s'u gjet") : r.gabim === "porta" ? T("porta s'pranon lidhje") : T("s'u përgjigj")) + "). " +
        T("Më shumë gjasa serveri ka rënë: s'është problem i internetit tënd. Prit pak ose njofto ofruesin."));
      function linja() {
        shfaq("🚫", T("Linja e shtëpisë s'arrin te serveri i ofruesit"),
          T("Nga jashtë serveri punon (u provua nga Oracle). Ose ISP-ja (interneti i shtëpisë) po e bllokon, ose ofruesi ka bllokuar IP-në e shtëpisë. Me internetin e telefonit duhet të punojë.") + gabTV);
      }
      var m = /^(https?:\/\/)([^\/:?#]+)(.*)$/i.exec(b.host);
      if (!m || !r.ip || m[2] === r.ip) return linja();
      shfaq("⚠️", tekst, T("Serveri punon nga jashtë. Po provoj adresën direkte (IP)…"));
      merr(m[1] + r.ip + m[3] + "/player_api.php?username=" + encodeURIComponent(b.user) + "&password=" + encodeURIComponent(b.pass), "json", 6).then(function (d) {
        if (!(d && d.user_info)) return linja();
        shfaq("🚫", T("Interneti i shtëpisë po e bllokon adresën e ofruesit (DNS)"),
          T("Serveri punon: u arrit nga Oracle dhe nga TV-ja me IP direkte. Zgjidhja: vendos DNS 1.1.1.1 ose 8.8.8.8 te rrjeti i TV-së ose te ruteri."));
      }, linja);
    });
  });
  return true;
}
// ⚠️ 1.8.6: çdo gabim i saktë i dërgohet edhe panelit (administratori e sheh te klienti → Gjendja → Gabimet e fundit).
// Ruhet në radhë (10 të fundit) dhe dërgohet me lidhjen e radhës me panelin: nëse TV-ja s'ka internet, shkon më vonë.
function tekstiThjeshte(h) { var e = document.createElement("div"); e.innerHTML = String(h || ""); return String(e.textContent || "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, ""); }
function raportoGabimin(k, t, d, kodi) {
  var it = S.luan && S.luan.it, l = LS.get("gabimet_dergo", []);
  if (!(l instanceof Array)) l = [];
  l.push({ i: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), k: k, t: tekstiThjeshte(t).slice(0, 120), d: tekstiThjeshte(d).slice(0, 300),
    e: it ? String(it.emri || "").slice(0, 80) : "", lista: String((S.listat[S.aktive] || {}).emri || "").slice(0, 60), kodi: String(kodi || "").slice(0, 60), koha: Date.now() });
  LS.set("gabimet_dergo", l.slice(-10));
  dergoGabimetShpejt();
}
function dergoGabimetShpejt() {
  clearTimeout(PN.gabTimer);
  PN.gabTimer = setTimeout(function () { if (PN.duke) return dergoGabimetShpejt(); PN.gabT = Date.now(); pyetPanelin(); }, Math.max(2000, 30000 - (Date.now() - (PN.gabT || 0))));
}
function provoNgaJashte(host, kthe) {
  if (!PANELI) return kthe(null);
  var hs = adresaHttps(), u = PN.prot === "https" && hs ? hs + "api/ofruesi" : PANELI.replace(/pajisja$/, "ofruesi");
  dergoPanelit(u, 20000, { id: idPajisjes(), celesi: celesiPajisjes(), host: host }, function (x, d) { kthe(d && d.ok ? d : null); }, function () { kthe(null); });
}
function gabimVideo(po, html) {
  var g = $("#gabimV"); g.classList.toggle("fsh", !po); if (po) g.innerHTML = html;
  g.classList.toggle("i-vogel", po && !document.body.classList.contains("plote"));
}
// --- testi i kutisë së vogël (TV që s'e shfaqin videon në kutinë e vogël, p.sh. Samsung 2020)
var PROVAT_KUTIA = [null,
  { m: "LETTER_BOX", k: 2 }, { m: "FULL_SCREEN", k: 2 }, { m: "AUTO_ASPECT_RATIO", k: 2 }, { m: "", k: 2 }, { m: "LETTER_BOX", k: 2, vone: 1 },
  { m: "LETTER_BOX", k: 1 }, { m: "FULL_SCREEN", k: 1 }, { m: "", k: 1 }];
var TK = null;
function provaKutiaNr(kt) { var j = JSON.stringify(kt || null); for (var i = 0; i < PROVAT_KUTIA.length; i++) if (JSON.stringify(PROVAT_KUTIA[i]) === j) return i; return 0; }
function testoKutine() {
  if (!S.live.length) return njofto(T("Hap fillimisht një listë me kanale"));
  var it = (S.luan && S.luan.lloji === "live" && S.luan.it) || kanR(UI.lKan.tani()) || S.live[0];
  TK = { i: provaKutiaNr(CIL.kutia), it: it, para: CIL.kutia };
  F.tab = 0; shfaqEkran("live"); vendosZone("kan");
  provaKutia();
}
function provaKutia() { CIL.kutia = PROVAT_KUTIA[TK.i]; luajLive(TK.it); vizatoTestin(); }
function vizatoTestin() {
  $("#l-info").innerHTML = T("<h2>🧪 Prova ") + (TK.i + 1) + " / " + PROVAT_KUTIA.length + (TK.i ? "" : T(" (si tani)")) + "</h2><div class='kat-e'>" + esc(TK.it.emri) + "</div>" +
    T("<div class='prog'><div class='tit'>A duket figura brenda kutisë lart?</div><div class='per'>Prit 2–3 sekonda pas çdo prove.</div></div>") +
    T("<div class='prog'><div class='ora-p'>▼ prova tjetër · ▲ e mëparshmja</div><div class='tit'>OK = kjo punon (ruhet)</div><div class='per'>Back = anulo</div></div>");
}
function tastTest(k) {
  var n = PROVAT_KUTIA.length;
  if (k === K.POSHTE || k === K.DJATHTAS || k === K.CHDN) { TK.i = (TK.i + 1) % n; provaKutia(); }
  else if (k === K.LART || k === K.MAJTAS || k === K.CHUP) { TK.i = (TK.i + n - 1) % n; provaKutia(); }
  else if (k === K.OK) {
    var nr = TK.i; CIL.kutia = PROVAT_KUTIA[nr]; ruajCil(); TK = null;
    njofto(nr ? T("✅ U ruajt prova ") + (nr + 1) + T(" për kutinë e vogël") : T("✅ Kutia e vogël: si më parë"), 4000); infoKanali(UI.lKan.tani());
  } else if (k === K.PRAPA) {
    var it = TK.it; CIL.kutia = TK.para; TK = null; luajLive(it); infoKanali(UI.lKan.tani()); njofto(T("Testi u anulua"), 2500);
  }
}
function rectKutia() {   // kutia e vogël e videos te "Live" (në koordinata 1920x1080)
  var k = $("#kutia"), sk = $("#skena").getBoundingClientRect(), r = k.getBoundingClientRect(), s = sk.width / 1920;
  if (!r.width || !s) return [1231, 129, 626, 399];
  return [Math.round((r.left - sk.left) / s) + 3, Math.round((r.top - sk.top) / s) + 3, Math.round(r.width / s) - 6, Math.round(r.height / s) - 6];
}

// ------------------------------------------------------------------ fokusi dhe ekranet
var F = { ekran: "live", zona: "kan", tab: 0, prapa: null };
var TABET = ["live", "vod", "ser", "kerko", "cil"];
var UI = {};

function shfaqEkran(e) {
  F.ekran = e;
  if ((e === "vod" || e === "ser") && S.burim && S[e + "Prit"]) setTimeout(function () { sigurojVod(e); }, 0);
  document.querySelectorAll(".ekran").forEach(function (x) { x.classList.remove("shfaq"); });
  var m = $("#m-" + e); if (m) m.classList.add("shfaq");
  var t = e === "serdet" ? "ser" : e;
  document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("zgjedhur", x.dataset.t === t); });
  // videoja në kënd shihet vetëm te "Live"
  if (e !== "live" && L.luan() && S.luan && S.luan.lloji === "live" && !document.body.classList.contains("plote")) { L.ndalo(); S.luan = null; }
  $("#kutia-bosh").style.display = L.luan() ? "none" : "";
}
function vendosZone(z) {
  if (TS && z !== F.zona) { TS = null; var tsd = $("#tastiera"); if (tsd) tsd.classList.add("fsh"); }
  F.zona = z;
  if (z !== "vrend") RV.hap = false;
  if ($("#rendit-btn")) vizatoRendit();
  var zonat = { kat: UI.lKat, kan: UI.lKan, vkat: UI.vKat, vrr: UI.vRr, skat: UI.sKat, srr: UI.sRr, sez: UI.dSez, ep: UI.dEp, klista: UI.kLista, clista: UI.cLista };
  for (var k in zonat) zonat[k].aktivizo(k === z);
  document.querySelectorAll(".tab").forEach(function (x, i) { x.classList.toggle("fokus", z === "tabet" && i === F.tab); });
  $("#k-input").classList.toggle("fokus", z === "kinput");
  ngjVizato();
}
function rivizato() {
  [UI.lKan, UI.vRr, UI.sRr, UI.zLista, UI.kLista].forEach(function (l) { if (l) l.vizato(); });
}

// ---- LIVE
function katPaEmer() {   // kanalet pa kategori të njohur – me tabelë (O(N), jo O(N×kategori): lista të mëdha)
  var ids = {}; S.liveKat.forEach(function (k) { ids[typeof k.id + ":" + k.id] = 1; });
  return function (x) { return !ids.hasOwnProperty(typeof x.kat + ":" + x.kat); };
}
function kategoriteLive() {
  var n = {}, rez = [];
  S.live.forEach(function (x) { n[x.kat] = (n[x.kat] || 0) + 1; });
  if (UDH) rez.push({ id: "udh", emri: katEmri("udh", UDH.emri), n: 1 });   // 🎬 video udhëzuese nga paneli (e para fare)
  rez.push({ id: "*", emri: katEmri("*", T("📺 Të gjitha")), n: S.live.length });
  rez.push({ id: "fav", emri: katEmri("fav", T("⭐ Të preferuarat")), n: S.live.concat(SH.live, SH.filma).filter(function (x) { return S.fav[x.k]; }).length });
  rez.push({ id: "hist", emri: katEmri("hist", T("🕘 Të fundit")) });
  if (SH.live.length) rez.push({ id: "sh", emri: katEmri("sh", (SH.kfg && SH.kfg.emri) || T("🏠 Kanalet e mia")), n: SH.live.length });
  if (SH.filma.length) rez.push({ id: "shf", emri: katEmri("shf", (SH.kfg && SH.kfg.emri_f) || T("🎬 Filmat e mi")), n: SH.filma.length });
  var ng = ngjarjetLive(); if (ng) rez.push({ id: "nd", emri: katEmri("nd", T("🏆 Eventet sportive")), n: ng.length });
  pkIdet().forEach(function (p) { var l = PK[p] ? kanaletPaketes(p) : []; if (l.length) rez.push({ id: "pk_" + p, emri: katEmri("pk_" + p, PK_EMRAT[p] || "📁"), n: l.length }); });
  S.liveKat.forEach(function (k) { if (n[k.id]) rez.push({ id: k.id, emri: k.emri, n: n[k.id] }); });
  var pa = S.live.filter(katPaEmer());
  if (pa.length && S.liveKat.length) rez.push({ id: "_", emri: T("Të tjera"), n: pa.length });
  return rez;
}
function kanaletE(katId) {
  if (katId === "*") return S.live;
  if (katId === "udh") return UDH ? [udhIt()] : [];
  if (katId === "fav") return favLive();
  if (katId === "sh") return SH.live;
  if (katId === "shf") return SH.filma;
  if (katId === "nd") return ngjarjetLive() || [];
  if (/^pk_/.test(katId)) return kanaletPaketes(katId.slice(3));
  if (katId === "hist") { var m = {}; S.live.concat(SH.live).forEach(function (x) { m[x.k] = x; }); return S.hist.map(function (k) { return m[k]; }).filter(Boolean); }
  if (katId === "_") return S.live.filter(katPaEmer());
  return S.live.filter(function (x) { return x.kat === katId; });
}
function zgjidhKatLive(i, ruajFokus) {
  var k = UI.lKat.items[i]; if (!k) return;
  UI.lKat.zgjedhur = i; UI.lKat.vizato();
  var l = kanaletE(k.id);
  UI.lKan.bosh = k.id === "fav" ? T("Ende s'ke të preferuar.<br>Mbaj <b>OK</b> të shtypur mbi një kanal.") : k.id === "hist" ? T("Këtu dalin kanalet që ke parë së fundi.") : k.id === "nd" ? T("Asnjë ndeshje sot e nesër në kanalet e tua.") : T("Bosh");
  var j = 0;
  if (ruajFokus && S.luan && S.luan.lloji === "live") { var p = l.indexOf(S.luan.it); if (p >= 0) j = p; }
  UI.lKan.vendos(l, j);
  $("#l-kan-titull").textContent = k.emri.replace(/^[^\wÀ-ž]+\s*/, "") + " · " + l.length + (k.id === "fav" && l.length > 1 && OKG.kaKeyup ? T(" · Mbaj OK: rendit") : "");
  LS.set("katLive_" + celesListe(), k.id);
  infoKanali(UI.lKan.tani());
}
var epgTimer = null;
function infoKanali(it) {
  if (TK) return vizatoTestin();
  var el = $("#l-info");
  if (!it) { el.innerHTML = ""; return; }
  if (it.nd) { el.innerHTML = infoNgjarje(it); return; }
  if (it.film) { clearTimeout(epgTimer); el.innerHTML = infoFilmShtepie(it); return; }
  var kat = (S.liveKat.filter(function (k) { return k.id === it.kat; })[0] || {}).emri || "";
  var e = epgPer(it), h = "<h2>" + esc(it.num + ". " + it.emri) + "</h2><div class='kat-e'>" + esc(kat) + (S.fav[it.k] ? " · ⭐" : "") + "</div>";
  if (e && e.lista.length) {
    e.lista.slice(0, 2).forEach(function (p, i) {
      h += "<div class='prog'><div class='ora-p'>" + (i === 0 && p.fil <= tani() ? T("TANI · ") : "") + ora(p.fil) + " – " + ora(p.mb) + "</div><div class='tit'>" + esc(p.tit) + "</div>" +
        (p.per ? "<div class='per'>" + esc(p.per) + "</div>" : "") + "</div>";
    });
  } else h += "<div class='prog'><div class='per'>" + (S.epgC[it.k] && !(GX.duke && !GX.n) ? T("S'ka guidë për këtë kanal.") : T("Duke marrë guidën…")) + "</div></div>";
  h += T("<div class='ndihme'>OK: shiko këtu · OK përsëri: ekran i plotë · Mbaj OK: ⭐<div class='ngjyrat'>") + LEGJENDA + "</div></div>";
  el.innerHTML = h;
  clearTimeout(epgTimer);
  var c = S.epgC[it.k];
  if (!epgTaniI(it) && !kaGuideXml(it) && (!c || tani() - c.t > 600)) {
    epgTimer = setTimeout(function () {
      burimI(it).epg(it).then(function (l) { S.epgC[it.k] = { t: tani(), l: l }; }).catch(function () { S.epgC[it.k] = { t: tani(), l: [] }; })
        .then(function () { if (UI.lKan.tani() === it) { infoKanali(it); UI.lKan.vizato(); } if (S.luan && S.luan.it === it) osdLive(false); });
    }, 350);
  }
}
function infoFilmShtepie(it) {
  var p = LS.get("poz_" + celesListe(), {})[it.k] || 0;
  if (!it.gati && it.b && it.ura) epgTimer = setTimeout(function () { it.gati = 1; it.b.api("get_vod_info", "&vod_id=" + it.sid).catch(function () {}); }, 1500);   // PC-ja e përgatit .mp4-n për urën
  if (it.udh) return "<h2>" + esc(it.emri) + "</h2><div class='kat-e'>" + esc(T("📖 Video udhëzuese")) + "</div>" +
    (p ? "<div class='prog'><div class='per'>" + esc(T("Vazhdo nga ") + kohe(p)) + "</div></div>" : "") +
    T("<div class='ndihme'>OK: shiko videon<div class='ngjyrat'>") + LEGJENDA + "</div></div>";
  return "<h2>" + esc(it.emri) + "</h2><div class='kat-e'>" + esc(T("🎬 Film nga shtëpia")) + (S.fav[it.k] ? " · ⭐" : "") + "</div>" +
    (p ? "<div class='prog'><div class='per'>" + esc(T("Vazhdo nga ") + kohe(p)) + "</div></div>" : "") +
    T("<div class='ndihme'>OK: shiko filmin · Mbaj OK: ⭐<div class='ngjyrat'>") + LEGJENDA + "</div></div>";
}
function luajFilmShtepie(it) {
  if (it.udh) return luajVod(it, urlUdhezuesi(), it.emri, it.k);
  luajFilmin(it, SH.filma, SH.filma.indexOf(it), CIL.pasFilmit, null);
}
// ---- 🎬 video udhëzuese (administratori e ngarkon te paneli; vetëm pajisjet e regjistruara e marrin, me shenjën e vet)
var UDH = (function (x) { return x && x.v && x.t ? x : null; })(LS.get("udhezues", null)), UDH_IT = null;
function udhIt() {
  if (!UDH_IT || UDH_IT.k !== "udh_" + UDH.v || UDH_IT.emri !== UDH.emri) UDH_IT = { k: "udh_" + UDH.v, num: 1, emri: UDH.emri, logo: "", kat: "udh", film: true, udh: true };
  return UDH_IT;
}
function urlUdhezuesi() {
  var hs = adresaHttps(), b = PN.prot === "https" && hs ? hs : PANELI.replace(/api\/pajisja$/, "");
  return b + "api/udhezues?id=" + encodeURIComponent(idPajisjes()) + "&v=" + encodeURIComponent(UDH.v) + "&t=" + encodeURIComponent(UDH.t);
}
function iKatGjitha() { var v = UI.lKat.items; for (var i = 0; i < v.length; i++) if (v[i].id === "*") return i; return 0; }
function merrUdhezuesin(d) {
  var x = d.udhezues, r = x && typeof x === "object" && x.v && x.t ?
    { emri: String(x.emri || "").slice(0, 60) || T("🎬 Si përdoret Snow"), v: String(x.v).slice(0, 40), t: String(x.t).slice(0, 80) } : null;
  if (JSON.stringify(r) === JSON.stringify(UDH)) return;
  var ishte = UI.lKat && UI.lKat.items[UI.lKat.zgjedhur] && UI.lKat.items[UI.lKat.zgjedhur].id === "udh";
  UDH = r; LS.set("udhezues", r);
  if (!UI.lKat || !S.live || !S.live.length) return;
  rifreskoKatLive();
  if (ishte) zgjidhKatLive(r ? UI.lKat.zgjedhur : iKatGjitha(), true);   // videoja u hoq/u ndërrua ndërsa ishte e hapur
}
// ------------------------------------------------------------------ 📱 1.9.3: telekomanda nga telefoni
// Vetëm TV-të që administratori i ndez te paneli („Telekomanda nga telefoni”). TV-ja pret komandat te paneli me një pyetje
// që rri e hapur deri 20 s (s'e ngarkon TV-në). Listën dhe kanalin që luan ia dërgon vetëm kur telefoni është i hapur.
// Pa shenjë nga paneli (ose panel i vjetër) asgjë s'ndryshon: s'niset asnjë pyetje.
var TLF = { po: LS.get("tlf", 0) === 1, duke: false, pas: -1, gab: 0, tel: false, timer: null, tani: "", listaV: "", listaKoha: 0, listaId: "", listaGab: 0, dergon: false, forca: false, zeriGab: 0 };
function tlfBaza() { var hs = adresaHttps(); return PN.prot === "https" && hs ? hs : PANELI.replace(/api\/pajisja$/, ""); }
function tlfTrupi(x) { x = x || {}; x.id = idPajisjes(); x.celesi = celesiPajisjes(); return x; }
function merrTlf(d) {
  var po = d.tk === 1;
  if (po !== TLF.po) { TLF.po = po; LS.set("tlf", po ? 1 : 0); }
  if (po) tlfPrit(); else tlfTel(false);
}
function tlfPrit() {
  if (!TLF.po || TLF.duke || !PANELI) return;
  TLF.duke = true;
  dergoPanelit(tlfBaza() + "api/tk/prit", 30000, tlfTrupi({ pas: TLF.pas }), function (x, d) {
    TLF.duke = false;
    if (x.status === 403 || x.status === 404) { TLF.po = false; LS.set("tlf", 0); tlfTel(false); return; }   // u fik te paneli / panel i vjetër
    if (!d.ok) { TLF.gab++; return tlfPas(); }
    TLF.gab = 0;
    if (typeof d.nr === "number" && (TLF.pas < 0 || TLF.pas > d.nr)) TLF.pas = d.nr;
    (d.cmd || []).forEach(function (c) { if (c && c.n > TLF.pas) { TLF.pas = c.n; try { tlfKryej(c); } catch (e) {} } });
    tlfTel(!!d.tel);
    tlfPas();
  }, function () { TLF.duke = false; TLF.gab++; tlfPas(); });
}
function tlfPas() { setTimeout(tlfPrit, TLF.gab ? Math.min(60000, 2000 * TLF.gab) : document.hidden ? 15000 : 30); }
function tlfTel(po) {   // telefoni është i hapur: dërgo ndryshimet çdo 2 s (vetëm kur ndryshon diçka)
  TLF.tel = po && TLF.po;
  if (TLF.tel && !TLF.timer) { TLF.timer = setInterval(function () { tlfGjendja(false); }, 2000); tlfGjendja(false); }
  if (!TLF.tel && TLF.timer) { clearInterval(TLF.timer); TLF.timer = null; }
}
function tlfZeri() { try { var a = window.tizen && tizen.tvaudiocontrol; return a ? { v: a.getVolume(), m: a.isMute() ? 1 : 0 } : null; } catch (e) { return null; } }
function tlfZeriNdrysho(d) {
  try { var a = tizen.tvaudiocontrol; if (d > 0) a.setVolumeUp(); else if (d < 0) a.setVolumeDown(); else a.setMute(!a.isMute()); TLF.zeriGab = 0; }
  catch (e) { TLF.zeriGab = 1; }
}
function tlfTani() {
  var lu = S.luan, it = lu && lu.it, live = !!(lu && lu.lloji === "live" && it && !it.film), e = live ? epgPer(it) : null, t = tani();
  return {
    k: it ? it.k : "", emri: it ? String((live ? it.emri : lu.titull || it.emri) || "").slice(0, 100) : "", num: live ? it.num : "", logo: it ? String(it.logo || "").slice(0, 300) : "",
    lloji: lu ? (live ? "live" : "film") : "", luan: !!(lu && L.luan()), plote: ePlote(), figura: figura(L.figura).t,
    prog: e && e.tani ? { t: String(e.tani.tit || "").slice(0, 120), o: ora(e.tani.fil) + " – " + ora(e.tani.mb), p: Math.round(Math.min(1, Math.max(0, (t - e.tani.fil) / (e.tani.mb - e.tani.fil))) * 100) } : null,
    pastaj: e && e.pastaj ? { t: String(e.pastaj.tit || "").slice(0, 120), o: ora(e.pastaj.fil) } : null,
    ekran: F.ekran, fsh: document.hidden ? 1 : 0, kat: katLiveTani(), zeri: tlfZeri(), z_gab: TLF.zeriGab, fav: it && S.fav ? (S.fav[it.k] ? 1 : 0) : 0,
    ls: S.listat.slice(0, 20).map(function (l) { return String(l.emri || "").slice(0, 40); }), la: S.aktive, lg: tlfNgarkon() ? 1 : 0,
    lgab: TLF.listaGab >= 3 ? 1 : 0, cil: tlfCilesime()
  };
}
function tlfNgarkon() { var f = document.getElementById("fillimi"); return !!(f && !f.classList.contains("fsh")); }
function tlfHash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + "." + s.length; }
function tlfShenja(kats) {   // ndryshon vetëm kur ndryshon diçka që e sheh telefoni
  var L = S.live, f = 0; for (var k in S.fav) if (S.fav.hasOwnProperty(k) && S.fav[k]) f++;
  return [S.aktive, L.length, L.length ? L[0].k + L[L.length - 1].k : "", SH.live.length, SH.filma.length, f, (S.hist || []).slice(0, 60).join(","),
    kats.map(function (k) { return k.id + ":" + (k.n == null ? "" : k.n) + ":" + k.emri; }).join("|")].join("~");
}
var TLF_LC = { sh: "", r: null, live: null, shl: null, shf: null };
function tlfLista() {
  if (!S.burim || !UI.lKat || !S.live) return null;
  var kats = kategoriteLive(), sh = tlfShenja(kats);
  if (TLF_LC.sh === sh && TLF_LC.gati && TLF_LC.live === S.live && TLF_LC.shl === SH.live && TLF_LC.shf === SH.filma) return TLF_LC.r;
  var r = tlfListaNdert(kats);
  TLF_LC.sh = sh; TLF_LC.r = r; TLF_LC.gati = true; TLF_LC.live = S.live; TLF_LC.shl = SH.live; TLF_LC.shf = SH.filma;
  return r;
}
var TLF_MAX_KAN = 20000;   // mbi këtë: lista e pjesshme (kategoritë + të preferuarat/historiku; pjesa tjetër sipas kërkesës)
var TLF_MAXB = 900000, TLF_MAXP = 700000;   // bajt UTF-8 për një dërgim: nginx-i i panelit pranon deri në 1 MB
function tlfB(s) { var n = s.length, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); if (c > 127) n += c > 2047 ? 2 : 1; } return n; }
function tlfKanR(x) { return [x.k, x.num || "", String(x.emri || "").slice(0, 80), String(x.logo || "").slice(0, 300), x.film ? 1 : 0]; }
function tlfListaPjes(kats) {
  var kan = [], ix = {}, kat = [];
  function shto(x) { if (!x || !x.k) return -1; if (ix.hasOwnProperty(x.k)) return ix[x.k]; ix[x.k] = kan.length; kan.push(tlfKanR(x)); return ix[x.k]; }
  kats.forEach(function (k) {
    if (k.id === "udh") return;
    if (k.id === "*") { kat.push({ id: "*", e: k.emri, n: S.live.length }); return; }
    if (/^(fav|hist)$/.test(k.id)) { var l = []; kanaletE(k.id).forEach(function (x) { var i = shto(x.nd ? x.it : x); if (i >= 0) l.push(i); }); kat.push({ id: k.id, e: k.emri, l: l }); return; }
    kat.push({ id: k.id, e: k.emri, n: k.n == null ? 0 : k.n });
  });
  if (S.luan && S.luan.it) shto(S.luan.it);
  var r = { kan: kan, kat: kat, emri: String((S.listat[S.aktive] || {}).emri || "").slice(0, 60), pj: 1, ai: S.aktive };
  if (TLF.listaGab >= 2) kan.forEach(function (x) { x[3] = ""; });
  var js = JSON.stringify(r);
  if (tlfB(js) > TLF_MAXB) { kan.forEach(function (x) { x[3] = ""; }); js = JSON.stringify(r); }
  if (tlfB(js) > TLF_MAXB) {   // shumë të preferuara/historik: vetëm kanali që luan; ato hapen si kategoritë e tjera
    kan.length = 0; ix = {}; if (S.luan && S.luan.it) shto(S.luan.it);
    kat.forEach(function (k) { if (k.l) { k.n = k.l.length; delete k.l; } });
    js = JSON.stringify(r);
  }
  while (tlfB(js) > TLF_MAXB && kat.length > 20) { kat.length = Math.floor(kat.length * 0.8); js = JSON.stringify(r); }
  if (tlfB(js) > TLF_MAXB) { TLF.sHyn = 1; return null; }
  TLF.sHyn = 0; r.v = tlfHash(js);
  return r;
}
function tlfKanL(c) {   // kanalet e një kategorie për telefonin (lista e pjesshme), me faqe
  var nga = Math.max(0, +c.nga || 0), l = c.kat === "*" ? S.live : kanaletE(c.kat).map(function (x) { return x.nd ? x.it : x; });
  var rows = [], i;
  for (i = nga; i < l.length && rows.length < 5000; i++) if (l[i] && l[i].k) rows.push(tlfKanR(l[i]));
  var x = { id: c.id, lloji: "kl", kat: c.kat, nga: nga, n: l.length, ai: S.aktive, rows: rows };
  tlfMadhesiaK(x, rows);
  tlfPergj(x);
}
function tlfMadhesiaK(x, rows) {   // ≤ 800 KB: pa logo nëse duhet, pastaj më pak rreshta
  var js = JSON.stringify(x);
  if (tlfB(js) > TLF_MAXP) { rows.forEach(function (r) { r[3] = ""; }); js = JSON.stringify(x); }
  while (tlfB(js) > TLF_MAXP && rows.length > 50) { rows.length = Math.floor(rows.length * 0.7); js = JSON.stringify(x); }
}
function tlfListaNdert(kats) {
  if (TLF.listaGab || S.live.length + SH.live.length + SH.filma.length > TLF_MAX_KAN) return tlfListaPjes(kats);
  var kan = [], ix = {}, kat = [], grupe = {};
  function shto(x) {
    if (!x || !x.k) return -1;
    if (ix.hasOwnProperty(x.k)) return ix[x.k];
    ix[x.k] = kan.length; kan.push([x.k, x.num || "", String(x.emri || "").slice(0, 80), String(x.logo || "").slice(0, 300), x.film ? 1 : 0]);
    return ix[x.k];
  }
  S.live.forEach(function (x) { var i = shto(x); if (i >= 0) { var g = typeof x.kat + ":" + x.kat; (grupe[g] || (grupe[g] = [])).push(i); } });
  var nGjitha = kan.length, ids = {}; SH.live.forEach(shto); SH.filma.forEach(shto);
  S.liveKat.forEach(function (k) { ids[k.id] = typeof k.id + ":" + k.id; });
  kats.forEach(function (k) {
    if (k.id === "udh") return;
    if (k.id === "*") { kat.push({ id: "*", e: k.emri, a: nGjitha }); return; }
    if (ids.hasOwnProperty(k.id) && /^(fav|hist|sh|shf|nd|_|pk_.*)$/.test(k.id) === false) { kat.push({ id: k.id, e: k.emri, l: grupe[ids[k.id]] || [] }); return; }
    var l = []; kanaletE(k.id).forEach(function (x) { var i = shto(x.nd ? x.it : x); if (i >= 0) l.push(i); });
    kat.push({ id: k.id, e: k.emri, l: l });
  });
  var r = { kan: kan, kat: kat, emri: String((S.listat[S.aktive] || {}).emri || "").slice(0, 60), ai: S.aktive }, js = JSON.stringify(r);
  if (tlfB(js) > TLF_MAXB) { kan.forEach(function (x) { x[3] = ""; }); js = JSON.stringify(r); }   // shumë kanale: pa logo
  if (tlfB(js) > TLF_MAXB) { kan = ix = grupe = r = js = null; return tlfListaPjes(kats); }   // shumë e madhe: e pjesshme
  r.v = tlfHash(js);
  return r;
}
function tlfGjendja(forca) {
  if (!TLF.po) return;
  if (TLF.dergon) { if (forca) TLF.forca = true; return; }
  var t = tlfTani(), js = JSON.stringify(t), trupi = tlfTrupi(), ka = false;
  if (forca || js !== TLF.tani) { trupi.tani = t; ka = true; }
  var lid = tlfNgarkon() ? TLF.listaId : S.aktive + "|" + celesListe() + "|" + (S.live ? S.live.length : 0);
  if (lid !== TLF.listaId && TLF.listaGab) { TLF.listaGab = 0; TLF_LC.gati = false; t = tlfTani(); js = JSON.stringify(t); trupi.tani = t; ka = true; }
  if (forca || Date.now() - TLF.listaKoha > 30000 || lid !== TLF.listaId) {
    TLF.listaKoha = Date.now(); TLF.listaId = lid;
    var l = null; try { if (!tlfNgarkon() && TLF.listaGab < 3) l = tlfLista(); } catch (e) {}
    if (l && (forca || l.v !== TLF.listaV)) { trupi.lista = l; ka = true; }
    else if (!l && TLF.sHyn && !tlfNgarkon() && TLF.listaGab < 3 && TLF.listaV !== "s'hyn") { TLF.listaGab = 3; TLF.listaV = "s'hyn"; t = tlfTani(); js = JSON.stringify(t); trupi.tani = t; ka = true; }
  }
  if (!ka) return;
  TLF.dergon = true;
  dergoPanelit(tlfBaza() + "api/tk/gj", 20000, trupi, function (x, d) {
    TLF.dergon = false;
    if (d.ok) { TLF.tani = js; if (trupi.lista) TLF.listaV = trupi.lista.v; }
    else if (trupi.lista) tlfListaDeshtoi();
    if (TLF.forca) { TLF.forca = false; tlfGjendja(true); }
  }, function () {
    TLF.dergon = false; if (trupi.lista) tlfListaDeshtoi();
    if (TLF.forca) { TLF.forca = false; setTimeout(function () { tlfGjendja(true); }, 2000); }
  });
}
function tlfListaDeshtoi() {   // p.sh. 413 nga nginx: herën tjetër lista e pjesshme / pa logo; pas 3 herësh telefoni tregon gabimin
  TLF.listaGab = (TLF.listaGab || 0) + 1; TLF_LC.gati = false; TLF.listaKoha = Date.now() - 28000; TLF.tani = "";
}
function tlfGjej(k) {
  var l = S.live.concat(SH.live, SH.filma);
  for (var i = 0; i < l.length; i++) if (l[i].k === k) return l[i];
  return null;
}
function tlfEpg(k) {
  var it = tlfGjej(k);
  function dergo(l) {
    var t = tani(), r = (l || []).filter(function (p) { return p.mb > t; }).slice(0, 40).map(function (p) {
      return { d: emerDite(p.fil), o: ora(p.fil) + " – " + ora(p.mb), t: String(p.tit || "").slice(0, 120), p: String(p.per || "").slice(0, 400), n: p.fil <= t ? 1 : 0 };
    });
    dergoPanelit(tlfBaza() + "api/tk/gj", 20000, tlfTrupi({ epg: { k: k, l: r } }), function () {}, function () {});
  }
  if (!it || it.film) return dergo([]);
  var e = epgPer(it);
  if (e && e.lista.length) return dergo(e.lista);
  if (epgTaniI(it) || kaGuideXml(it)) return dergo(e ? e.lista : []);
  burimI(it).epg(it).then(function (l) { S.epgC[it.k] = { t: tani(), l: l }; }).catch(function () { S.epgC[it.k] = { t: tani(), l: [] }; })
    .then(function () { var e2 = epgPer(it); dergo(e2 ? e2.lista : []); });
}
// programi i tanishëm për kanalet që po sheh telefoni: nga guida që TV-ja ka gati; të tjerat merren 2 nga 2 (si kur lëviz listën në TV)
var TLF_PR = { q: [], duke: 0, gati: {}, timer: null };
function tlfPrI(it) {
  var e = epgPer(it);
  if (!e) return null;
  return e.tani ? [String(e.tani.tit || "").slice(0, 90), e.tani.fil, e.tani.mb, e.pastaj ? String(e.pastaj.tit || "").slice(0, 60) : ""] : [];
}
function tlfPr(ks) {
  (ks || []).slice(0, 100).forEach(function (k) {
    var it = tlfGjej(k), c;
    if (!it || it.film) return;
    var r = tlfPrI(it);
    if (r) { TLF_PR.gati[k] = r; return; }
    c = S.epgC[it.k];
    if ((c && tani() - c.t < 600) || epgTaniI(it) || kaGuideXml(it)) { TLF_PR.gati[k] = []; return; }
    if (TLF_PR.q.indexOf(it) < 0 && TLF_PR.q.length < 150) TLF_PR.q.push(it);
  });
  tlfPrPune(); tlfPrDergo();
}
function tlfPrPune() {
  while (TLF_PR.duke < 2 && TLF_PR.q.length) (function (it) {
    var b = burimI(it);
    if (!b || !b.epg) { TLF_PR.gati[it.k] = []; return; }
    TLF_PR.duke++;
    var p; try { p = b.epg(it); } catch (e) { p = null; }
    if (!p || !p.then) { TLF_PR.duke--; TLF_PR.gati[it.k] = []; return; }
    p.then(function (l) { S.epgC[it.k] = { t: tani(), l: l }; }, function () { S.epgC[it.k] = { t: tani(), l: [] }; })
      .then(function () { TLF_PR.duke--; TLF_PR.gati[it.k] = tlfPrI(it) || []; tlfPrDergo(); tlfPrPune(); });
  })(TLF_PR.q.shift());
}
function tlfPrDergo() {
  if (TLF_PR.timer) return;
  TLF_PR.timer = setTimeout(function () {
    TLF_PR.timer = null;
    var g = TLF_PR.gati; TLF_PR.gati = {};
    for (var k in g) if (g.hasOwnProperty(k)) return dergoPanelit(tlfBaza() + "api/tk/gj", 20000, tlfTrupi({ pr: g }), function () {}, function () {});
  }, 600);
}
function tlfFav(k) {
  var it = tlfGjej(k);
  if (!it || it.udh) return;
  ndryshoFav(it);
  rifreskoKatLive();
  if (!ePlote() && F.ekran === "live" && katLiveTani() === "fav" && UI.lKat) zgjidhKatLive(UI.lKat.zgjedhur, true);
  TLF.listaKoha = 0;
}
// 🎬 filmat dhe serialet: telefoni i kërkon kur i hap (kategoritë, një kategori, kërkimi, episodet) – jo të gjitha njëherësh
function tlfPergj(x) { dergoPanelit(tlfBaza() + "api/tk/gj", 30000, tlfTrupi({ pp: x }), function () {}, function () {}); }
function tlfPoz(celes) { var p = LS.get("poz_" + celesListe(), {})[celes] || 0; return p ? kohe(p) : ""; }
function tlfVodR(x) { return [x.k, String(x.emri || "").slice(0, 90), String(x.logo || "").slice(0, 300), x.vl ? String(x.vl).slice(0, 5) : "", x.k.charAt(0) === "v" ? tlfPoz(x.k) : ""]; }
function tlfVodKat(c) {
  var ser = c.l === "ser";
  tlfPergj({ id: c.id, lloji: "kat", l: c.l, kat: kategoriteVod(ser ? S.ser : S.vod, ser ? S.serKat : S.vodKat).map(function (k) { return { id: k.id, e: k.emri, n: k.n }; }) });
}
function tlfMadhesia(x, items) {   // ≤ 800 KB për një përgjigje: pa postera nëse duhet, pastaj më pak rreshta
  var js = JSON.stringify(x);
  if (tlfB(js) > TLF_MAXP) { items.forEach(function (r) { r[2] = ""; }); js = JSON.stringify(x); }
  while (tlfB(js) > TLF_MAXP && items.length > 50) { items.length = Math.floor(items.length * 0.7); js = JSON.stringify(x); }
}
function tlfVodL(c) {
  var ser = c.l === "ser", lista = ser ? S.ser : S.vod;
  var l = c.kat === "*" ? lista : c.kat === "fav" ? lista.filter(function (x) { return S.fav[x.k]; }) : lista.filter(function (x) { return x.kat === c.kat; });
  if (!ser) l = renditVod(l);
  var items = l.slice(0, 3000).map(tlfVodR), x = { id: c.id, lloji: "l", l: c.l, kat: c.kat, n: l.length, items: items };
  tlfMadhesia(x, items);
  tlfPergj(x);
}
function tlfNorm(t) { return String(t || "").toLowerCase().replace(/[ëèéê]/g, "e").replace(/ç/g, "c").replace(/[^a-z0-9]+/g, " "); }
function tlfKerko(c) {
  var fj = tlfNorm(c.q).split(" ").filter(Boolean), vod = [], ser = [];
  function ka(x) { var e = tlfNorm(x.emri); for (var i = 0; i < fj.length; i++) if (e.indexOf(fj[i]) < 0) return false; return fj.length > 0; }
  for (var i = 0; i < S.vod.length && vod.length < 80; i++) if (ka(S.vod[i])) vod.push(tlfVodR(S.vod[i]));
  for (var j = 0; j < S.ser.length && ser.length < 80; j++) if (ka(S.ser[j])) ser.push(tlfVodR(S.ser[j]));
  var x = { id: c.id, lloji: "kerko", q: c.q, vod: vod, ser: ser };
  if (TLF_LC.r && TLF_LC.r.pj) {   // lista e pjesshme: kanalet kërkohen këtu
    var live = [], pare = {}, l = S.live.concat(SH.live, SH.filma);
    for (var m = 0; m < l.length && live.length < 150; m++) if (!pare[l[m].k] && ka(l[m])) { pare[l[m].k] = 1; live.push(tlfKanR(l[m])); }
    x.live = live; x.ai = S.aktive;
    if (tlfB(JSON.stringify(x)) > TLF_MAXP) live.forEach(function (r) { r[3] = ""; });
  }
  tlfPergj(x);
}
function tlfGjejV(k, ser) { var l = ser ? S.ser : S.vod; for (var i = 0; i < l.length; i++) if (l[i].k === k) return l[i]; return null; }
function tlfSerial(c) {
  var it = tlfGjejV(c.k, true);
  if (!it || !S.burim || !S.burim.serial) return tlfPergj({ id: c.id, lloji: "ser", k: c.k, gab: T("Seriali s'u gjet") });
  S.burim.serial(it).then(function (d) {
    var ep = (d && d.episodes) || {}, inf = (d && d.info) || {}, sez = Object.keys(ep).sort(function (a, b) { return a - b; });
    var x = { id: c.id, lloji: "ser", k: c.k, emri: it.emri, logo: it.logo || "", info: [inf.genre, inf.releaseDate || inf.year, inf.rating ? "★ " + inf.rating : ""].filter(Boolean).join(" · "),
      per: String(inf.plot || it.per || "").slice(0, 600), sez: sez.map(function (sz) {
        return { s: sz, ep: ep[sz].slice(0, 300).map(function (e, j) { var i2 = e.info || {}; return [j, e.episode_num || j + 1, String(e.title || "").slice(0, 90), String(i2.duration || "").slice(0, 12), tlfPoz("e" + e.id)]; }) };
      }) };
    tlfPergj(x);
  }).catch(function (e) { tlfPergj({ id: c.id, lloji: "ser", k: c.k, gab: String((e && e.message) || e).slice(0, 120) }); });
}
function tlfLiroEkranin() {   // si te shkoTeKanali: ruan filmin që po luan, del nga ekrani i plotë
  if (DG) mbyllDialog(null);
  if (FD) mbyllFilmin();
  if (GP) mbyllGuiden();
  if (RV.hap) mbyllRendit();
  $("#zap").classList.add("fsh");
  if (S.luan && S.luan.lloji !== "live") {
    ruajPozicionin(); L.ndalo(); S.luan = null;
    if (ePlote()) { document.body.classList.remove("plote"); $("#osd").classList.add("fsh"); }
  }
}
function tlfLuajVod(c) {
  var it = tlfGjejV(c.k, false);
  if (!it) return njofto(T("📱 Filmi s'u gjet në listën e TV-së"), 3000);
  if (TK || TS) return njofto(T("📱 Mbyll fillimisht dritaren në TV"), 3000);
  tlfLiroEkranin();
  if (FD) mbyllFilmin();
  var kl = renditVod(S.vod.filter(function (x) { return x.kat === it.kat; }));
  luajFilmin(it, kl, kl.indexOf(it), CIL.pasFilmit, c.vazhdo === true ? true : c.vazhdo === false ? false : null);
}
function tlfLuajEp(c) {
  var it = tlfGjejV(c.k, true);
  if (!it) return njofto(T("📱 Seriali s'u gjet në listën e TV-së"), 3000);
  if (TK || TS) return njofto(T("📱 Mbyll fillimisht dritaren në TV"), 3000);
  function luaj() {
    if (!S.serTani || S.serTani.it !== it) return;
    var si = -1; UI.dSez.items.forEach(function (x, i) { if (String(x.s) === String(c.s)) si = i; });
    if (si < 0) return;
    UI.dSez.i = si; zgjidhSezonin(si); vendosZone("ep");
    luajEpisod(si, c.e, c.vazhdo === true ? true : c.vazhdo === false ? false : null);
  }
  tlfLiroEkranin();
  if (ePlote() && S.luan && S.luan.lloji === "live") dilPlote();
  if (S.serTani && S.serTani.it === it) { shfaqEkran("serdet"); luaj(); }
  else { var p = hapSerial(it); if (p && p.then) p.then(luaj); }
}
function tlfCilVepro(id) {
  if (document.hidden || DG || TK || TS || GP || RF) return njofto(T("📱 Mbyll fillimisht dritaren në TV"), 3000);
  var rows = rreshtatCilGjitha(), r = null;
  for (var i = 0; i < rows.length; i++) if (rows[i].rid === id) { r = rows[i]; break; }
  if (!r || !r.f || (r.tk !== "cycle" && r.tk !== "open")) return;
  if (F.ekran === "forma" && r.tk !== "cycle" && id !== "add_list" && id !== "edit_list") return njofto(T("📱 Mbyll fillimisht formën në TV"), 3000);
  try { r.f(); } catch (e) { return njofto(T("⚠️ Cilësimi s’u ndryshua"), 3000); }
}
function tlfKryej(c) {
  if (c.c === "gjendja") return tlfGjendja(true);
  if (c.c === "epg") return tlfEpg(c.k);
  if (c.c === "pr") return tlfPr(c.ks);
  if (c.c === "kan_l") { if (S.burim && S.live) tlfKanL(c); return; }
  if (!S.burim && /^(vod_kat|vod_l|kerko|ser)$/.test(c.c)) return tlfPergj({ id: c.id, lloji: "bosh" });
  var lv = /^(vod_kat|vod_l)$/.test(c.c) ? (c.l === "ser" ? "ser" : "vod") : /^(ser|luaj_ep)$/.test(c.c) ? "ser" : c.c === "luaj_v" ? "vod" : c.c === "kerko" ? (!vodGati("vod") ? "vod" : "ser") : "";
  if (lv && S.burim && !vodGati(lv)) return sigurojVod(lv).then(function (ok) { if (ok) tlfKryej(c); else if (c.c !== "luaj_v" && c.c !== "luaj_ep") tlfPergj({ id: c.id, lloji: "bosh" }); });
  if (c.c === "vod_kat") return tlfVodKat(c);
  if (c.c === "vod_l") return tlfVodL(c);
  if (c.c === "kerko") return tlfKerko(c);
  if (c.c === "ser") return tlfSerial(c);
  if (c.c === "fav") { if (S.burim) tlfFav(c.k); return setTimeout(function () { tlfGjendja(false); }, 300); }
  if (c.c === "zeri") { tlfZeriNdrysho(c.d); return setTimeout(function () { tlfGjendja(false); }, 300); }
  if (document.hidden) return;   // aplikacioni s'është në ekran
  if (c.c === "tast") {
    var e = { keyCode: c.kodi, repeat: false, preventDefault: function () {} };
    tasti(e); if (c.kodi === K.OK) tastiLart(e);
  } else if (c.c === "lista") {   // 📋 ndërrimi i listës nga telefoni
    var li = +c.i;
    if (!(li >= 0 && li < S.listat.length)) return;
    if (li === S.aktive && S.burim) return tlfGjendja(true);
    if (DG) mbyllDialog(null);
    if (TK || TS) return njofto(T("📱 Mbyll fillimisht dritaren në TV"), 3000);
    S.aktive = li; LS.set("aktive", li); ngarkoListen();
  } else if (c.c === "cilesim") {
    tlfCilVepro(c.id);
  } else if (F.ekran === "forma" || !S.burim) {
    return njofto(T("📱 Zgjidh fillimisht një listë në TV"), 3000);
  } else if (c.c === "luaj") {
    var it = tlfGjej(c.k);
    if (!it) return njofto(T("📱 Kanali s'u gjet në listën e TV-së"), 3000);
    if (DG) mbyllDialog(null);
    if (TK || TS) return njofto(T("📱 Mbyll fillimisht dritaren në TV"), 3000);
    if (it.film && ePlote() && S.luan && S.luan.lloji === "live") dilPlote();
    shkoTeKanali(it);
  } else if (c.c === "plote") {
    if (!S.luan || !L.luan()) return njofto(T("📱 Zgjidh fillimisht një kanal"), 3000);
    if (DG) mbyllDialog(null);
    if (ePlote()) { if (S.luan.lloji === "live") dilPlote(); }
    else hyrPlote();
  } else if (c.c === "figura") ngjyraFormati();
  else if (c.c === "luaj_v") tlfLuajVod(c);
  else if (c.c === "luaj_ep") tlfLuajEp(c);
  setTimeout(function () { tlfGjendja(false); }, 500);
}

function paFilma(l) { for (var i = 0; i < l.length; i++) if (l[i].film) return l.filter(function (x) { return !x.film; }); return l; }   // CH+/CH− kalon vetëm kanalet
function luajLive(it, lista, plote) {
  if (!it) return;
  if (it.film) return luajFilmShtepie(it);
  S.luan = { lloji: "live", it: it, lista: lista || UI.lKan.items };
  shtoHist(it);
  LS.set("fundit_" + celesListe(), it.k);
  L.hap(burimI(it).urlLive(it), { live: true, rect: plote ? [0, 0, 1920, 1080] : rectKutia() });
  $("#kutia-bosh").style.display = "none";
  if (plote) hyrPlote(); else rivizato();
  if (!S.epgC[it.k]) infoKanaliPaUI(it);
}
function infoKanaliPaUI(it) {
  if (epgTaniI(it) || kaGuideXml(it)) return;
  burimI(it).epg(it).then(function (l) { S.epgC[it.k] = { t: tani(), l: l }; if (S.luan && S.luan.it === it) osdLive(false); }).catch(function () {});
}

// ---- EKRAN I PLOTË
var osdTimer = null;
function hyrPlote() {
  document.body.classList.add("plote");
  vizatoOraPersistente();
  L.vendosRect([0, 0, 1920, 1080]);
  gabimVideo(!$("#gabimV").classList.contains("fsh"), $("#gabimV").innerHTML);
  if (S.luan.lloji === "live") osdLive(true); else osdVod(true);
  F.prapa = F.ekran;
}
function dilPlote() {
  document.body.classList.remove("plote");
  vizatoOraPersistente();
  $("#osd").classList.add("fsh"); $("#zap").classList.add("fsh");
  if (S.luan && S.luan.lloji === "live") {
    L.vendosRect(rectKutia());
    shfaqEkran("live");
    F.tab = 0;
    var p = UI.lKan.items.indexOf(S.luan.it);
    if (p < 0) {   // kanali s'është te buqeta që ke hapur: hap buqetën e vet (ose "Të gjitha")
      var ki = 0;
      UI.lKat.items.forEach(function (k, i) { if (k.id === S.luan.it.kat) ki = i; });
      UI.lKat.i = ki; zgjidhKatLive(ki, true);
    } else { UI.lKan.i = p; UI.lKan.vizato(); }
    vendosZone("kan"); infoKanali(UI.lKan.tani());
  } else if (F.prapa === "live") {   // 🎬 filmi i shtëpisë u hap nga lista Live: kthehu aty
    ruajPozicionin(); L.ndalo(); S.luan = null;
    shfaqEkran("live"); F.tab = 0; $("#kutia-bosh").style.display = "";
    UI.lKan.vizato(); vendosZone("kan"); infoKanali(UI.lKan.tani());
  } else {
    ruajPozicionin(); L.ndalo(); S.luan = null;
    shfaqEkran(F.prapa || "vod"); vendosZone(F.prapa === "serdet" ? "ep" : F.prapa === "kerko" ? "klista" : F.prapa === "ser" ? "srr" : "vrr");
  }
  gabimVideo(!$("#gabimV").classList.contains("fsh"), $("#gabimV").innerHTML);
}
function osdLive(shfaq) {
  if (!S.luan || S.luan.lloji !== "live") return;
  var it = S.luan.it, e = epgPer(it);
  $("#o-num").textContent = it.num; $("#o-num").style.display = "";
  $("#o-logo").outerHTML = logoHtml(it.emri, it.logo, "o-logo").replace('class="o-logo', 'id="o-logo" class="o-logo');
  $("#o-emri").textContent = it.emri + (S.fav[it.k] ? "  ⭐" : "");
  $("#o-tani").textContent = e && e.tani ? ora(e.tani.fil) + " – " + ora(e.tani.mb) + "   " + e.tani.tit : "";
  $("#o-prog").style.width = e && e.tani ? Math.min(100, (tani() - e.tani.fil) / (e.tani.mb - e.tani.fil) * 100) + "%" : "0";
  $("#o-pastaj").textContent = e && e.pastaj ? T("Pastaj ") + ora(e.pastaj.fil) + ":  " + e.pastaj.tit : "";
  $("#o-ndihme").innerHTML = T("▲▼ / CH: kanal tjetër · OK: menuja · ◀: lista · ◀◀: kategoritë · Back: dil<br>") + LEGJENDA.replace(">" + T("Formati") + "<", T(">Figura (") + esc(figura(L.figura).t) + ")<");
  $("#o-ora").textContent = oraTani();
  if (shfaq) { $("#osd").classList.remove("fsh"); clearTimeout(osdTimer); osdTimer = setTimeout(function () { $("#osd").classList.add("fsh"); }, 6000); }
}
function osdVod(shfaq, cak) {
  if (!S.luan) return;
  var d = L.gjatesia(), k = cak != null ? cak : L.kohaMs;
  $("#o-num").style.display = "none";
  $("#o-logo").outerHTML = logoHtml(S.luan.it.emri, S.luan.it.logo, "o-logo").replace('class="o-logo', 'id="o-logo" class="o-logo');
  $("#o-emri").textContent = S.luan.titull || S.luan.it.emri;
  $("#o-tani").textContent = (L.pauze ? "⏸  " : "▶  ") + kohe(k) + (d ? "  /  " + kohe(d) : "") + (cak != null ? "   ⏩" : "");
  $("#o-prog").style.width = d ? Math.min(100, k / d * 100) + "%" : "0";
  $("#o-pastaj").textContent = "";
  $("#o-ndihme").innerHTML = T("OK: pauzë · ◀ ▶: 10 sek · ⏪ ⏩: 1 min · Back: dil<br><span class='ngj'><i class='ng ng-v'></i>/ ▼: figura (") + esc(figura(L.figura).t) + ")</span>";
  $("#o-ora").textContent = oraTani();
  if (shfaq) { $("#osd").classList.remove("fsh"); clearTimeout(osdTimer); if (!L.pauze) osdTimer = setTimeout(function () { $("#osd").classList.add("fsh"); }, 4000); }
}
function zapKanal(d) {
  if (!S.luan || S.luan.lloji !== "live") return;
  var l = paFilma(S.luan.lista && S.luan.lista.length ? S.luan.lista : S.live), i = l.indexOf(S.luan.it);
  if (!l.length) return;
  var it = l[(i + d + l.length) % l.length];
  S.luan = { lloji: "live", it: it, lista: l };
  shtoHist(it); LS.set("fundit_" + celesListe(), it.k);
  L.hap(burimI(it).urlLive(it), { live: true, rect: [0, 0, 1920, 1080] });
  osdLive(true);
  if (!S.epgC[it.k]) infoKanaliPaUI(it);
}
function hapZap() {
  var l = paFilma(S.luan.lista && S.luan.lista.length ? S.luan.lista : S.live);
  $("#zap").classList.remove("fsh"); $("#osd").classList.add("fsh");
  zkMbyll(); ZK.id = katLiveTani();
  $("#z-titull").textContent = T("Kanalet · ") + l.length + T(" · ◀ kategoritë");
  UI.zLista.aktiv = true; UI.zLista.vendos(l, Math.max(0, l.indexOf(S.luan.it)));
}

// ---- 📂 kategoritë te lista e shpejtë (◀ i dytë në ekran të plotë)
var ZK = { fokus: false, id: "" };   // id = kategoria e kanaleve që janë te lista e shpejtë
function zkHapur() { var e = $("#zk"); return !!(e && !e.classList.contains("fsh") && !$("#zap").classList.contains("fsh")); }
function zapKategorite() {   // kategoritë me kanale live (pa videon udhëzuese, filmat e shtëpisë dhe eventet)
  var r = [];
  kategoriteLive().forEach(function (k) {
    if (k.id === "udh" || k.id === "shf" || k.id === "nd") return;
    var n = paFilma(kanaletE(k.id)).length; if (n) r.push({ id: k.id, emri: k.emri, n: n });
  });
  return r;
}
function zkHap() {
  if (!$("#zk")) return;
  var l = zapKategorite(); if (!l.length) return;
  var j = -1; for (var q = 0; q < l.length; q++) if (l[q].id === ZK.id) { j = q; break; }
  $("#zap").classList.add("me-kat"); $("#zk").classList.remove("fsh");
  UI.zKat.zgjedhur = j; UI.zKat.vendos(l, Math.max(0, j));
  ZK.fokus = true; UI.zKat.aktivizo(true); UI.zLista.aktivizo(false);
}
function zkMbyll() {
  ZK.fokus = false; if (!$("#zk")) return;
  $("#zk").classList.add("fsh"); $("#zap").classList.remove("me-kat");
  if (UI.zKat) UI.zKat.aktivizo(false); if (UI.zLista) UI.zLista.aktivizo(true);
}
function zkZgjidh(i) {   // kanalet e kategorisë te lista e shpejtë (kanali që luan s'ndërrohet)
  var k = UI.zKat.items[i]; if (!k) return;
  var l = paFilma(kanaletE(k.id)); if (!l.length) return;
  ZK.id = k.id; UI.zKat.zgjedhur = i; UI.zKat.i = i;
  $("#z-titull").textContent = k.emri.replace(/^[^\wÀ-ž]+\s*/, "") + " · " + l.length + T(" · ◀ kategoritë");
  UI.zLista.vendos(l, Math.max(0, l.indexOf(S.luan.it)));
  ZK.fokus = false; UI.zKat.aktivizo(false); UI.zLista.aktivizo(true);
}
function tastZK(k) {
  if (k === K.LART) UI.zKat.leviz(-1);
  else if (k === K.POSHTE) UI.zKat.leviz(1);
  else if (k === K.CHUP) UI.zKat.faqja(-1); else if (k === K.CHDN) UI.zKat.faqja(1);
  else if (k === K.OK || k === K.DJATHTAS) zkZgjidh(UI.zKat.i);
  else if (k === K.PRAPA) zkMbyll();
}
function zapOkKanal() {   // OK te lista e shpejtë
  var it = UI.zLista.tani(), l = UI.zLista.items, katRe = !!ZK.id && ZK.id !== katLiveTani();
  $("#zap").classList.add("fsh"); zkMbyll();
  if (!it || !S.luan) return osdLive(true);
  if (katRe) {   // nga një kategori tjetër: lista Live (ekrani kryesor) kalon te ajo, dhe ▲▼ / CH vazhdojnë aty
    var ki = -1; for (var q = 0; q < UI.lKat.items.length; q++) if (UI.lKat.items[q].id === ZK.id) { ki = q; break; }
    if (ki >= 0) { UI.lKat.i = ki; zgjidhKatLive(ki); UI.lKat.vizato(); var pz = UI.lKan.items.indexOf(it); if (pz >= 0) { UI.lKan.i = pz; UI.lKan.vizato(); } }
    S.luan.lista = l;
  }
  if (it !== S.luan.it) { S.luan.it = it; zapKanal(0); } else osdLive(true);
}

// ---- VOD / SERIALE
var pozTimer = null;
function ruajPozicionin() {
  if (!S.luan || S.luan.lloji === "live") return;
  var p = LS.get("poz_" + celesListe(), {}), d = L.gjatesia();
  if (L.kohaMs > 60000 && (!d || L.kohaMs < d - 120000)) p[S.luan.celes] = L.kohaMs; else delete p[S.luan.celes];
  var k = Object.keys(p); if (k.length > 200) delete p[k[0]];
  LS.set("poz_" + celesListe(), p);
}
function luajVod(it, url, titull, celes, pas, fillimi) {
  var p = LS.get("poz_" + celesListe(), {})[celes] || 0;
  var nis = function (fillim) {
    if (L.luan() && S.luan && S.luan.lloji === "live") L.ndalo();
    S.luan = { lloji: "vod", it: it, titull: titull, celes: celes, pas: pas };
    L.hap(url, { live: false, fillim: fillim, rect: [0, 0, 1920, 1080], onFund: function () {
      var p2 = LS.get("poz_" + celesListe(), {}); delete p2[celes]; LS.set("poz_" + celesListe(), p2);
      if (pas) { njofto(pas.nj || T("▶ Episodi tjetër"), 4000); pas(); } else dilPlote();
    } });
    hyrPlote();
    clearInterval(pozTimer); pozTimer = setInterval(ruajPozicionin, 15000);
  };
  if (fillimi != null) nis(fillimi === true ? p : 0);   // 📱 zgjedhur nga telefoni
  else if (p) dialog(T("Vazhdo nga ") + kohe(p) + "?", [{ t: T("▶ Vazhdo"), f: function () { nis(p); } }, { t: T("⟲ Nga fillimi"), f: function () { nis(0); } }]);
  else nis(0);
}
var kerkimTimer = null, kerkimCak = null;
function kerkoVod(delta) {
  if (kerkimCak == null) kerkimCak = L.kohaMs;
  kerkimCak = Math.max(0, kerkimCak + delta);
  var d = L.gjatesia(); if (d) kerkimCak = Math.min(kerkimCak, d - 3000);
  osdVod(true, kerkimCak);
  clearTimeout(kerkimTimer);
  kerkimTimer = setTimeout(function () { L.kerko(kerkimCak); kerkimCak = null; osdVod(true); }, 700);
}

function kategoriteVod(lista, kat) {
  var n = {}, rez = [{ id: "*", emri: T("Të gjitha"), n: lista.length }, { id: "fav", emri: T("⭐ Të preferuarat"), n: lista.filter(function (x) { return S.fav[x.k]; }).length }];
  lista.forEach(function (x) { n[x.kat] = (n[x.kat] || 0) + 1; });
  kat.forEach(function (k) { if (n[k.id]) rez.push({ id: k.id, emri: k.emri, n: n[k.id] }); });
  return rez;
}
function zgjidhKatVod(lloji, i) {
  var ser = lloji === "ser", lk = ser ? UI.sKat : UI.vKat, rr = ser ? UI.sRr : UI.vRr, lista = ser ? S.ser : S.vod;
  var k = lk.items[i]; if (!k) return;
  lk.zgjedhur = i; lk.vizato();
  var l = k.id === "*" ? lista : k.id === "fav" ? lista.filter(function (x) { return S.fav[x.k]; }) : lista.filter(function (x) { return x.kat === k.id; });
  if (!ser) { l = renditVod(l); ndertoRendit(); }
  rr.bosh = k.id === "fav" ? T("Ende s'ke të preferuar. Mbaj OK të shtypur mbi një poster.") : (ser ? T("S'ka seriale.") : T("S'ka filma."));
  rr.vendos(l, 0);
  $(ser ? "#s-titull" : "#v-titull").textContent = k.emri + " · " + l.length;
}
function hapSerial(it) {
  $("#fillimi-tekst").textContent = T("Duke hapur serialin…");
  ngarkim(true);
  return S.burim.serial(it).then(function (d) {
    ngarkim(false);
    var ep = (d && d.episodes) || {}, sez = Object.keys(ep).sort(function (a, b) { return a - b; });
    if (!sez.length) return njofto(T("Ky serial s'ka episode."));
    S.serTani = { it: it, info: (d && d.info) || {}, ep: ep, sez: sez };
    shfaqEkran("serdet");
    UI.dSez.vendos(sez.map(function (s) { return { t: T("Sezoni ") + s, v: ep[s].length, s: s }; }), 0);
    UI.dSez.zgjedhur = 0;
    zgjidhSezonin(0);
    vendosZone("ep");
    var inf = S.serTani.info;
    $("#d-info").innerHTML = (it.logo ? '<img src="' + esc(it.logo) + '">' : "") + "<h2>" + esc(it.emri) + "</h2>" +
      "<div class='kat-e'>" + esc([inf.genre, inf.releaseDate || inf.year, inf.rating ? "★ " + inf.rating : ""].filter(Boolean).join(" · ")) + "</div>" +
      "<div class='per'>" + esc(inf.plot || it.per || "") + "</div>";
  }).catch(function (e) { ngarkim(false); dialog(T("Serial-i nuk u hap: ") + esc(e.message), [{ t: "OK" }]); });
}
function zgjidhSezonin(i) {
  var s = UI.dSez.items[i]; if (!s) return;
  UI.dSez.zgjedhur = i; UI.dSez.vizato();
  var poz = LS.get("poz_" + celesListe(), {});
  UI.dEp.vendos(S.serTani.ep[s.s].map(function (e, j) {
    var inf = e.info || {};
    return { t: (e.episode_num || j + 1) + ". " + (e.title || T("Episodi ") + (j + 1)), d: [inf.duration, poz["e" + e.id] ? "⏸ " + kohe(poz["e" + e.id]) : ""].filter(Boolean).join(" · "), e: e, s: s.s };
  }), 0);
  $("#d-titull").textContent = T("Sezoni ") + s.s + " · " + UI.dEp.items.length + (GJ === "en" && UI.dEp.items.length === 1 ? " episode" : T(" episode"));
}
function luajEpisod(sIdx, eIdx, fillimi) {
  var s = UI.dSez.items[sIdx], ser = S.serTani; if (!s) return;
  var ep = ser.ep[s.s][eIdx]; if (!ep) return;
  var pas = function () {
    if (eIdx + 1 < ser.ep[s.s].length) luajEpisod(sIdx, eIdx + 1);
    else if (sIdx + 1 < UI.dSez.items.length) { UI.dSez.i = sIdx + 1; zgjidhSezonin(sIdx + 1); luajEpisod(sIdx + 1, 0); }
    else dilPlote();
  };
  UI.dEp.i = eIdx;
  luajVod(ser.it, S.burim.urlEp(ep), ser.it.emri + " · S" + s.s + " E" + (ep.episode_num || eIdx + 1) + (ep.title ? " · " + ep.title : ""), "e" + ep.id, pas, fillimi);
}


// ------------------------------------------------------------------ 🎬 faqja e filmit (1.9.13)
// OK mbi një film: përshkrimi (ofruesi, ose paneli nga TMDB, shqip/anglisht sipas gjuhës), viti, kohëzgjatja, zhanri, regjia,
// aktorët dhe vlerësimi; pastaj ▶ Shiko / ▶ Vazhdo. „Pas filmit”: Ndalo · Filmi tjetër (i kategorisë) · Përsërite.
var FD = null, FI = {}, FD_NR = 0;
var PAS_EMRAT = { ndalo: "⏹ Ndalo", tjetri: "⏭ Filmi tjetër", perserit: "🔁 Përsërite" };
function pasRendi(v) { var r = ["ndalo", "tjetri", "perserit"]; return r[(r.indexOf(v) + 1) % 3]; }
PN.filma = LS.get("pn_filma", 0) === 1;      // 1: paneli ka çelës TMDB
PN.perkthe = LS.get("pn_filma", 0) >= 1;     // 2: s'ka TMDB, por e përkthen shqip përshkrimin e ofruesit (2026.11.28.5+)
function merrFilma(d) {
  if (!d || !d.hasOwnProperty("filma")) return;   // paneli i vjetër
  var v = d.filma === 1 ? 1 : d.filma === 2 ? 2 : 0;
  if (v !== LS.get("pn_filma", 0)) { LS.set("pn_filma", v); FI = {}; PST.m = {}; }
  PN.filma = v === 1; PN.perkthe = v >= 1;
}
function fdCeles(it) { return it.film ? it.k : "v" + it.sid; }   // it.sh te filmat Xtream = data e shtimit
function fdNdertoDom() {
  if ($("#filmi")) return;
  var st = document.createElement("style");
  st.textContent = "#filmi{position:absolute;left:0;top:0;width:1920px;height:1080px;z-index:15;background:#0b0e14;overflow:hidden}" +
    "#filmi .fd-sfond{position:absolute;left:0;top:0;width:1920px;height:1080px;background-size:cover;background-position:center top;opacity:.32}" +
    "#filmi .fd-hije{position:absolute;left:0;top:0;width:1920px;height:1080px;background:linear-gradient(90deg,#0b0e14 30%,rgba(11, 14, 20, 0.8) 60%,rgba(11, 14, 20, 0.4))}" +
    "#filmi .fd-poster{position:absolute;left:110px;top:150px;width:470px;height:705px;border-radius:22px;overflow:hidden;background:#1c2333;box-shadow:0 20px 60px rgba(0, 0, 0, 0.8);" +
    "display:flex;align-items:center;justify-content:center;font-size:90px;color:#8e97ab}" +
    "#filmi .fd-poster img{width:100%;height:100%;object-fit:cover}" +
    "#filmi .fd-dj{position:absolute;left:660px;top:130px;width:1160px;bottom:80px}" +
    "#filmi h1{margin:0;font-size:60px;line-height:1.15;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    "#filmi .fd-origj{font-size:26px;color:#8e97ab;margin-top:6px}" +
    "#filmi .fd-meta{margin-top:18px;font-size:30px;color:#cfd6e4}" +
    "#filmi .fd-meta b{color:#ffc542}" +
    "#filmi .fd-per{margin-top:24px;font-size:30px;line-height:1.5;color:#e6eaf2;height:225px;overflow:hidden}" +
    "#filmi .fd-per.prit{color:#8e97ab}" +
    "#filmi .fd-kredi{margin-top:18px;font-size:25px;line-height:1.5;color:#aab3c5;max-height:80px;overflow:hidden}" +
    "#filmi .fd-kredi b{color:#e6eaf2;font-weight:600}" +
    "#filmi .fd-kast{margin-top:20px;height:205px;white-space:nowrap;overflow:hidden}" +
    "#filmi .fd-ak{display:inline-block;vertical-align:top;width:141px;margin-right:4px;text-align:center}" +
    "#filmi .fd-akf{width:112px;height:112px;border-radius:50%;margin:0 auto;overflow:hidden;display:flex;align-items:center;justify-content:center;" +
    "font-size:38px;font-weight:700;color:#fff;box-shadow:0 6px 18px rgba(0, 0, 0, 0.6)}" +
    "#filmi .fd-akf img{width:100%;height:100%;object-fit:cover}" +
    "#filmi .fd-ake{margin-top:10px;font-size:19px;line-height:1.2;color:#e6eaf2;white-space:normal;max-height:46px;overflow:hidden;font-weight:600}" +
    "#filmi .fd-akr{margin-top:3px;font-size:18px;line-height:1.2;color:#8e97ab;white-space:normal;max-height:44px;overflow:hidden}" +
    "#filmi .fd-butonat{position:absolute;left:0;bottom:70px;white-space:nowrap}" +
    "#filmi .fd-butonat .buton{display:inline-block;margin-right:22px}" +
    "#filmi .fd-ndihme{position:absolute;left:0;bottom:0;font-size:22px;color:#8e97ab}";
  document.head.appendChild(st);
  var d = document.createElement("div");
  d.id = "filmi"; d.className = "fsh";
  d.innerHTML = "<div class='fd-sfond'></div><div class='fd-hije'></div><div class='fd-poster'></div>" +
    "<div class='fd-dj'><h1></h1><div class='fd-origj'></div><div class='fd-meta'></div><div class='fd-per'></div><div class='fd-kredi'></div><div class='fd-kast'></div>" +
    "<div class='fd-butonat'></div><div class='fd-ndihme'></div></div>";
  ($("#skena") || document.body).appendChild(d);
}
function hapFilmin(it, lista, idx) {
  if (!it) return;
  fdNdertoDom();
  lista = lista && lista.length ? lista : [it];
  FD = { it: it, lista: lista, idx: idx != null && idx >= 0 ? idx : Math.max(0, lista.indexOf(it)), info: FI[it.k] && !FI[it.k].prit ? FI[it.k] : null,
    pas: CIL.pasFilmit, i: 0, nr: ++FD_NR, prapa: F.ekran === "kerko" ? "kerko" : null };
  vizatoFilmin();
  $("#filmi").classList.remove("fsh");
  if (!FD.info) merrInfoFilmi(it);
}
function mbyllFilmin() { FD = null; var e = $("#filmi"); if (e) e.classList.add("fsh"); }
function fdListe(v) { return v && v.length ? String(v.join ? v.join(", ") : v) : ""; }
function merrInfoFilmi(it) {
  var b = burimI(it), k = it.k;
  var pv = !it.film && b && b.vodInfo ? b.vodInfo(it).then(function (d) { return d; }, function () { return null; }) : Promise.resolve(null);
  pv.then(function (pi) {
    var inf = (pi && pi.info && typeof pi.info === "object" && !Array.isArray(pi.info)) ? pi.info : {};
    var bd = inf.backdrop_path, sek = +inf.duration_secs || 0;
    var o = { per: String(inf.plot || inf.description || "").replace(/^\s+|\s+$/g, ""),
      zhanret: inf.genre ? String(inf.genre).split(/\s*[,\/|]\s*/).filter(Boolean).slice(0, 4) : [],
      vit: String(inf.releasedate || inf.release_date || inf.year || "").slice(0, 4), min: sek ? Math.round(sek / 60) : 0,
      regjia: inf.director ? [String(inf.director)] : [], aktoret: inf.cast || inf.actors ? String(inf.cast || inf.actors).split(/\s*,\s*/).filter(Boolean).slice(0, 6) : [],
      vl: inf.rating && +inf.rating ? String(inf.rating).slice(0, 4) : "", poster: String(inf.movie_image || inf.cover_big || ""),
      sfond: String((Array.isArray(bd) ? bd[0] : bd) || ""), tmdb: String(inf.tmdb_id || inf.tmdb || "") };
    if (!/^(19|20)\d\d$/.test(o.vit)) o.vit = "";
    var orig = String(inf.o_name || inf.original_name || inf.originalname || "");
    if (!PANELI || !(PN.filma || (PN.perkthe && GJ !== "en" && o.per))) return { o: o, t: null };
    return new Promise(function (ok) {
      dergoPanelit(tlfBaza() + "api/pajisja/film", 25000, tlfTrupi({ emri: it.emri, vit: o.vit, tmdb: o.tmdb, gj: GJ === "en" ? "en" : "sq",
        orig: orig.slice(0, 200), per_o: o.per.slice(0, 1500), zh_o: o.zhanret }),
        function (x, d) {
          if (d && d.per_p) o.per = d.per_p;                       // përshkrimi i ofruesit, i përkthyer shqip
          if (d && d.zh_p && d.zh_p.length) o.zhanret = d.zh_p;
          ok({ o: o, t: d && d.ok && d.gjet ? d : null });
        }, function () { ok({ o: o, t: null }); });
    });
  }).then(function (r) {
    var o = r.o, t = r.t || {};
    function nj(a, b) { return a && a.length ? a : b; }
    var info = { titulli: t.titulli || "", origj: t.origj && t.origj !== t.titulli ? t.origj : "", vit: t.vit || o.vit, min: t.min || o.min,
      zhanret: nj(t.zhanret, o.zhanret), vl: t.vl ? String(t.vl) : o.vl || it.vl || "", regjia: nj(t.regjia, o.regjia), aktoret: nj(t.aktoret, o.aktoret),
      per: t.per || o.per, poster: t.poster || o.poster, poster2: o.poster, sfond: t.sfond || o.sfond, tmdb: !!r.t,
      kast: t.kast && t.kast.length ? t.kast : null };
    FI[k] = info;
    if (FD && FD.it.k === k) { FD.info = info; vizatoFilmin(); }
  }).catch(function () { if (FD && FD.it.k === k) { FD.info = { per: "" }; vizatoFilmin(); } });
}
function fdButonat() {
  var it = FD.it, p = LS.get("poz_" + celesListe(), {})[fdCeles(it)] || 0, b = [];
  if (p) { b.push({ t: T("▶ Vazhdo nga ") + kohe(p), f: function () { fdShiko(true); } }); b.push({ t: T("⟲ Nga fillimi"), f: function () { fdShiko(false); } }); }
  else b.push({ t: T("▶ Shiko"), f: function () { fdShiko(false); } });
  b.push({ t: T("Pas filmit: ") + T(PAS_EMRAT[FD.pas] || PAS_EMRAT.ndalo), mbetet: 1, f: function () { FD.pas = pasRendi(FD.pas); } });
  b.push({ t: S.fav[it.k] ? T("★ Hiq nga të preferuarat") : T("☆ Shto te të preferuarat"), mbetet: 1, f: function () { ndryshoFav(it); } });
  return b;
}
function vizatoFilmin() {
  if (!FD) return;
  var it = FD.it, inf = FD.info || {}, el = $("#filmi"), prit = !FD.info;
  var sf = inf.sfond || "";
  var pl = [inf.poster, inf.poster2, PST.m[it.k], posterUrl(it.logo)].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  el.querySelector(".fd-sfond").style.backgroundImage = sf ? "url(\"" + sf.replace(/"/g, "%22") + "\")" : "none";
  var pe0 = el.querySelector(".fd-poster"), pk = it.k + "|" + pl.join("|");
  if (pe0._pk !== pk) {   // pa rivizatuar posterin në çdo shtypje butoni
    pe0._pk = pk;
    pe0.innerHTML = pl.length ? "<img src=\"" + esc(pl[0]) + "\" data-r=\"" + esc(pl.slice(1).join("|")) + "\" onerror=\"fdPosterGab(this)\">" : "🎬";
    if (!pl.length && FD.info) posterKerko(it);
  }
  el.querySelector("h1").textContent = inf.titulli || it.emri;
  el.querySelector(".fd-origj").textContent = inf.origj || (inf.titulli && inf.titulli !== it.emri ? it.emri : "");
  var min = +inf.min || 0, kz = min ? (min >= 60 ? Math.floor(min / 60) + T(" orë ") + (min % 60) + T(" min") : min + T(" min")) : "";
  var m = [inf.vit, kz, fdListe(inf.zhanret)].filter(Boolean).map(esc), vl = inf.vl || it.vl;
  if (vl && +vl) m.push("<b>★ " + esc(String(vl)) + "</b>");
  el.querySelector(".fd-meta").innerHTML = m.join(" · ");
  var pe = el.querySelector(".fd-per");
  pe.className = "fd-per" + (prit || !inf.per ? " prit" : "");
  pe.textContent = prit ? T("Duke marrë përshkrimin…") : inf.per || T("S'ka përshkrim për këtë film.");
  var kr = [];
  if (inf.regjia && inf.regjia.length) kr.push(T("Regjia: ") + "<b>" + esc(fdListe(inf.regjia)) + "</b>");
  el.querySelector(".fd-kredi").innerHTML = kr.join("<br>");
  var ks = inf.kast && inf.kast.length ? inf.kast : (inf.aktoret || []).map(function (e) { return { e: e }; });
  var kh = ks.slice(0, 8).map(function (a) {
    var ini = esc(inicialet(a.e)).replace(/'/g, "");
    return "<div class='fd-ak'><div class='fd-akf' style='background:" + ngjyra(a.e) + "'>" +
      (a.f ? "<img src=\"" + esc(a.f) + "\" onerror=\"this.parentNode.textContent='" + ini + "'\">" : ini) + "</div>" +
      "<div class='fd-ake'>" + esc(a.e) + "</div>" + (a.r ? "<div class='fd-akr'>" + esc(T("si ") + a.r) + "</div>" : "") + "</div>";
  }).join("");
  var kc = el.querySelector(".fd-kast");
  if (kc._h !== kh) { kc._h = kh; kc.innerHTML = kh; kc.style.display = kh ? "" : "none"; }
  var b = fdButonat(); if (FD.i >= b.length) FD.i = b.length - 1;
  el.querySelector(".fd-butonat").innerHTML = b.map(function (x, i) { return "<div class='buton" + (i ? " dyte" : "") + (i === FD.i ? " fokus" : "") + "'>" + esc(x.t) + "</div>"; }).join("");
  var nd = esc(T("◀ ▶ zgjidh · OK · ▲▼ lëviz përshkrimin · Back: kthehu")) + (inf.tmdb ? " · " + esc(T("Përshkrimi:")) +
    " <img class='fd-tmdb' src=\"" + TMDB_LOGO + "\" width=\"139\" height=\"18\" style=\"width:139px;height:18px;vertical-align:-2px\" alt=\"TMDB\">" : "");
  var ne = el.querySelector(".fd-ndihme"); if (ne._h !== nd) { ne._h = nd; ne.innerHTML = nd; }
}
function fdPosterGab(img) {   // posteri s'u hap → tjetri (TMDB → ofruesi → lista) → paneli → 🎬
  var r = String(img.getAttribute("data-r") || "").split("|").filter(Boolean);
  if (r.length) { img.setAttribute("data-r", r.slice(1).join("|")); img.src = r[0]; return; }
  var p = img.parentNode; if (p) p.textContent = "🎬";
  if (FD && FD.info) posterKerko(FD.it);
}
function fdVepro() {
  var b = fdButonat()[FD.i]; if (!b) return;
  if (b.mbetet) { b.f(); vizatoFilmin(); return; }
  b.f();
}
function fdShiko(vazhdo) {
  var it = FD.it, lista = FD.lista, idx = FD.idx, pas = FD.pas, prapa = FD.prapa;
  mbyllFilmin();
  if (prapa) F.prapa = prapa;
  luajFilmin(it, lista, idx, pas, vazhdo ? true : false);
  if (prapa) F.prapa = prapa;
}
function luajFilmin(it, lista, idx, pas, fillimi) {
  var url = burimI(it).urlVod(it), tj = null;
  lista = lista || [it];
  if (pas === "tjetri") {
    var j = idx + 1;
    while (j < lista.length && (!lista[j] || lista[j] === it)) j++;
    if (j < lista.length) { var nx = lista[j]; tj = function () { luajFilmin(nx, lista, j, pas, true); }; tj.nj = T("⏭ Filmi tjetër: ") + nx.emri; }
  } else if (pas === "perserit") { tj = function () { luajFilmin(it, lista, idx, pas, false); }; tj.nj = T("🔁 Përsëri: ") + it.emri; }
  luajVod(it, url, it.emri, fdCeles(it), tj, fillimi);
}
function tastFilm(k) {
  var n = fdButonat().length, pe = $("#filmi .fd-per");
  if (k === K.MAJTAS) { FD.i = Math.max(0, FD.i - 1); vizatoFilmin(); }
  else if (k === K.DJATHTAS) { FD.i = Math.min(n - 1, FD.i + 1); vizatoFilmin(); }
  else if (k === K.LART) { if (pe) pe.scrollTop = Math.max(0, pe.scrollTop - 90); }
  else if (k === K.POSHTE) { if (pe) pe.scrollTop = pe.scrollTop + 90; }
  else if (k === K.OK) fdVepro();
  else if (k === K.PP || k === K.PLAY) { FD.i = 0; fdVepro(); }
  else if (k === K.PRAPA || k === K.CANCEL) mbyllFilmin();
}

// ------------------------------------------------------------------ 📡 kanalet 24/7 të serverit Mini IPTV (videot e tua)
// get_epg_tani jep vetëm 2 programe; me video të shkurtra mbarojnë shpejt dhe emri s'dilte më. Për këto kanale merret
// orari i plotë (12 videot e ardhshme) dhe rifreskohet sapo t'i mbeten më pak se 3.
var K247 = { koha: 0, duke: false };
function eshte247(it) { return !!(it && !it.film && /^kanali(-|$)/.test(String(it.epg || ""))); }
function k247Mbeten(it) {
  var m = it.sh ? SH.epgTani : S.epgTani, l = m && m[String(it.sid)], t = tani(), n = 0;
  if (l) for (var i = 0; i < l.length; i++) if (l[i][1] > t) n++;
  return n;
}
function k247Rifresko(forca) {
  if (K247.duke || (!forca && Date.now() - K247.koha < 20000)) return;
  var l = (S.live || []).concat(SH.live || []).filter(eshte247).slice(0, 30);
  if (!l.length) return;
  if (!forca && !l.some(function (it) { return k247Mbeten(it) < 3; })) return;
  K247.duke = true; K247.koha = Date.now();
  var mbetur = l.length, ndr = false;
  l.forEach(function (it) {
    var b = burimI(it);
    if (!b || !b.epg) { if (!--mbetur) mbaro(); return; }
    b.epg(it, 12).then(function (p) {
      if (p && p.length) {
        var m = it.sh ? (SH.epgTani || (SH.epgTani = {})) : (S.epgTani || (S.epgTani = {}));
        m[String(it.sid)] = p.map(function (x) { return [x.fil, x.mb, x.tit]; });
        S.epgC[it.k] = { t: tani(), l: p }; ndr = true;
      }
    }, function () {}).then(function () { if (!--mbetur) mbaro(); });
  });
  function mbaro() { K247.duke = false; if (ndr) { rivizato(); if (F.ekran === "live" && UI.lKan && !ePlote()) infoKanali(UI.lKan.tani()); } }
}
setInterval(function () { if (!document.hidden && S.burim) k247Rifresko(false); }, 30000);

// ---- KËRKO
function kerko(q) {
  q = q.trim().toLowerCase();
  if (q.length < 2) { UI.kLista.bosh = T("Shkruaj të paktën 2 shkronja."); UI.kLista.vendos([], 0); return; }
  var r = [];
  S.live.forEach(function (x) { if (x.emri.toLowerCase().indexOf(q) >= 0) r.push({ t: "📺 " + x.emri, d: T("Kanal · ") + x.num, it: x, l: "live" }); });
  S.vod.forEach(function (x) { if (x.emri.toLowerCase().indexOf(q) >= 0) r.push({ t: "🎬 " + x.emri, d: T("Film"), it: x, l: "vod" }); });
  S.ser.forEach(function (x) { if (x.emri.toLowerCase().indexOf(q) >= 0) r.push({ t: "🎞️ " + x.emri, d: T("Serial"), it: x, l: "ser" }); });
  if (!vodGati("vod") || !vodGati("ser")) r.push({ t: T("🎬 Kërko edhe te filmat dhe serialet"), d: T("OK: ngarkoji (lista është e madhe, mund të zgjasë pak)"), l: "ngarko" });
  UI.kLista.bosh = T("Asgjë me „") + esc(q) + T("“");
  UI.kLista.vendos(r.length > 500 ? r.slice(0, 499).concat(r[r.length - 1].l === "ngarko" ? [r[r.length - 1]] : [r[499]]) : r, 0);
}

// ---- CILËSIMET
function rreshtatCilGjitha() {
  var l = S.listat[S.aktive] || {};
  var rr = [
    { grup: "listat", rid: "tv_id", tk: "read", t: T("📺 ID e këtij TV"), v: idPajisjes(), d: T("Çelësi: ") + celesiPajisjes() + T(" · jepja administratorit"), f: function () { njofto(T("Duke pyetur panelin…")); pyetPanelin(); setTimeout(vizatoCil, 3000); } },
    { grup: "listat", rid: "active_list", tk: "list", t: T("📋 Lista aktive"), v: (l.paneli ? "🔒 " : "") + (l.emri || "—"), f: zgjidhListen },
  ].concat(LEJO_SHTIM ? [
    { grup: "listat", rid: "add_list", tk: "open", t: T("➕ Shto listë të re"), f: function () { hapForme(-1); } },
    { grup: "listat", rid: "edit_list", tk: "open", t: T("✏️ Ndrysho listën aktive"), f: function () { hapForme(S.aktive); } }] : []).concat([
    { grup: "listat", rid: "delete_list", tk: "open", t: T("🗑️ Fshi listën aktive"), f: fshiListen },
    { grup: "listat", rid: "refresh_list", tk: "open", t: T("🔄 Rifresko kanalet"), f: function () { ngarkoListen(); } },
    { grup: "listat", rid: "epg", tk: "open", t: T("📅 Guida (EPG)"), v: tekstGuida(), d: GX.urls.length ? GX.urls.map(emerEpg).join(", ") + (GX.gabim ? " · ⚠️ " + GX.gabim : "") + T(" · OK: rifresko") : (LEJO_SHTIM ? T("Shto linkun te „Ndrysho listën aktive“ (p.sh. AL)") : T("Guidën e cakton administratori te paneli")),
      f: function () { if (!GX.urls.length) return hapForme(S.aktive); njofto(T("Duke shkarkuar guidën…")); nisGuiden(true); vizatoCil(); } },
    { grup: "live", rid: "live_bar_color", tk: "cycle", t: T("🎨 Ngjyra e shiritit të programit"), v: T(ngjyraShirititCil().t), d: T("OK: kalo mes 7 ngjyrave"),
      f: function () { var i = SHIRIT_NGJYRAT.indexOf(ngjyraShirititCil()); CIL.shiritNgjyra = SHIRIT_NGJYRAT[(i + 1) % SHIRIT_NGJYRAT.length].id; ruajCil(); zbatoPamjetLive(true); vizatoCil(); } },
    { grup: "live", rid: "live_bar_width", tk: "cycle", t: T("📏 Trashësia e shiritit të programit"), v: trashesiaShirititCil() + " px", d: T("OK: 5, 8 ose 12 px"),
      f: function () { var i = SHIRIT_TRASHESE.indexOf(trashesiaShirititCil()); CIL.shiritTrashesi = SHIRIT_TRASHESE[(i + 1) % SHIRIT_TRASHESE.length]; ruajCil(); zbatoPamjetLive(true); vizatoCil(); } },
    { grup: "live", rid: "live_font_size", tk: "cycle", t: T("🔎 Madhësia e emrave të kategorive dhe kanaleve"), v: T(madhesiaEmraveLiveCil().t), d: T("OK: normale → të mëdha → shumë të mëdha"),
      f: function () { CIL.madhesiaEmraveLive = (madhesiaEmraveLiveCil().id + 1) % MADHESITE_EMRAVE_LIVE.length; ruajCil(); zbatoPamjetLive(true); vizatoCil(); } },
    { grup: "figura", rid: "live_format", tk: "cycle", t: T("🎚️ Formati i kanaleve live"), v: { auto: T("Automatik"), ts: "TS", m3u8: "HLS" }[CIL.formati], d: T("Nëse kanalet ngecin ose s'hapen, provo formatin tjetër"),
      f: function () { CIL.formati = { auto: "ts", ts: "m3u8", m3u8: "auto" }[CIL.formati]; ruajCil(); vizatoCil(); } },
    { grup: "figura", rid: "picture_format", tk: "cycle", t: T("🖼️ Formati i figurës"), v: figura(CIL.figura).t, d: T("Për të gjitha kanalet. Për një kanal të vetëm: shtyp ▶ kur je në ekran të plotë"),
      f: function () { var i = FIGURAT.indexOf(figura(CIL.figura)); CIL.figura = FIGURAT[(i + 1) % FIGURAT.length].id; ruajCil(); vizatoCil(); } },
    { grup: "figura", rid: "video_box_test", tk: "open", t: T("🧪 Testo kutinë e videos"), samsung: 1, v: CIL.kutia ? T("Prova ") + (provaKutiaNr(CIL.kutia) + 1) : T("Standarde"),
      d: T("Nëse figura s'del te kutia e vogël (zëri po): provo mënyrat një nga një"), f: testoKutine },
    { grup: "figura", rid: "video_scale", tk: "cycle", t: T("📐 Shkalla e videos"), samsung: 1, v: CIL.shkalla == 2 ? "×2" : CIL.shkalla == 1.5 ? "×1.5" : T("Normale"),
      d: T("VETËM nëse video del gabim ose s'duket (Samsung 4K 2020): provo ×2"),
      f: function () { CIL.shkalla = CIL.shkalla == 1 ? 2 : CIL.shkalla == 2 ? 1.5 : 1; ruajCil(); if (NE_TV && L.luan()) L._rectAV(); vizatoCil();
        njofto(T("📐 Shkalla e videos: ") + (CIL.shkalla == 1 ? T("Normale") : "×" + CIL.shkalla) + T(" · kthehu te Live dhe shiko kutinë"), 4000); } },
    { grup: "filma", rid: "after_movie", tk: "cycle", t: T("⏭ Pas mbarimit të filmit"), v: T(PAS_EMRAT[CIL.pasFilmit] || PAS_EMRAT.ndalo),
      d: T("Ndalo: kthehet te filmat · Filmi tjetër: nis vetë filmin pasardhës të kategorisë · Përsërite: e nis përsëri. Mund ta ndryshosh edhe te faqja e filmit"),
      f: function () { CIL.pasFilmit = pasRendi(CIL.pasFilmit); ruajCil(); vizatoCil(); } },
    { grup: "njoftime", rid: "reminders", tk: "open", t: T("⏰ Kujtesat"), v: String(kujtesat().length), d: T("Programet e shënuara me ✓ te guida: kanali hapet vetë kur fillojnë"), f: menaxhoKujtesat },
    { grup: "njoftime", rid: "sports_notifications", tk: "cycle", t: T("🏆 Njoftimet e sportit"), nd: 1, v: ndeshjetNdezur() ? T("Po") : T("Jo"), d: T("Ndeshjet dhe garat e rëndësishme në cep të ekranit, kur e ke kanalin në listë"),
      f: function () { LS.set("ndeshjet_njoftim", !ndeshjetNdezur()); if (!ndeshjetNdezur()) mbyllNdeshjen(); vizatoCil(); } },
    { grup: "filma", rid: "adult_categories", tk: "cycle", t: T("🔞 Kategoritë për të rritur"), v: CIL.fshihTeRritur ? T("Të fshehura") : T("Të dukshme"),
      f: function () { CIL.fshihTeRritur = !CIL.fshihTeRritur; ruajCil(); ngarkoListen(); } },
    { grup: "about", rid: "app_update", tk: "open", t: T("⬇️ Kontrollo për përditësim"), v: VERSIONI + (versioniKeq() ? " · ⚠️ " + versioniKeq() + T(" s'u hap") : ""), f: kontrolloPerditesim },
    { grup: "app", rid: "clock_overlay", tk: "cycle", t: T("🕒 Ora në cep të ekranit"), v: CIL.oraEkrani ? T("Po") : T("Jo"), d: T("Shfaq orën mbi videon kur kanali është në ekran të plotë"), f: function () { CIL.oraEkrani = !CIL.oraEkrani; ruajCil(); vizatoOraPersistente(); vizatoCil(); } },
    { grup: "app", rid: "clock_corner", tk: "cycle", t: T("📍 Cepi i orës"), v: T(oraCepiTani().t), d: T("Zgjidh në cilin nga katër cepat të shfaqet ora"), f: function () { var i = 0, cur = oraCepiTani().id; for (; i < ORA_CEPE.length; i++) if (ORA_CEPE[i].id === cur) break; CIL.oraCepi = ORA_CEPE[(i + 1) % ORA_CEPE.length].id; ruajCil(); vizatoOraPersistente(); vizatoCil(); } },
    { grup: "app", rid: "start_last_channel", tk: "cycle", t: T("▶️ Kur hapet: nis kanalin e fundit"), v: CIL.nisFundit ? T("Po") : T("Jo"), f: function () { CIL.nisFundit = !CIL.nisFundit; ruajCil(); vizatoCil(); } },
    { grup: "app", rid: "language", tk: "open", t: "🌐 Gjuha / Language", v: GJ === "en" ? "English" : "Shqip", d: T("Ndryshon gjuhën e aplikacionit (rihapet)"), f: ndryshoGjuhen },
    { grup: "about", rid: "about", tk: "open", t: T("ℹ️ Rreth aplikacionit"), v: "TMDB", d: T("Përshkrimet, posterat dhe aktorët e filmave vijnë nga TMDB"), f: rrethApp }
  ]);
  if (window.SNOW_ANDROID) rr.splice(rr.length - 1, 0, { grup: "app", rid: "on_screen_keyboard", tk: "cycle", t: T("⌨️ Tastiera në ekran"), v: T(TS_EMRAT[LS.get("tastiera", "auto")] || TS_EMRAT.auto), d: T("Nëse tastiera e Android TV mbyllet vetë, zgjidh Snow"),
    f: function () { var r = ["auto", "snow", "sistemi"]; LS.set("tastiera", r[(r.indexOf(LS.get("tastiera", "auto")) + 1) % 3]); vizatoCil(); } });
  if (ND.m === "fik") rr = rr.filter(function (r) { return !r.nd; });   // administratori i ka fikur për të gjithë
  // Android (ExoPlayer) s'ka nevojë për rregullimet e AVPlay të Samsung-ut
  return window.SNOW_ANDROID ? rr.filter(function (r) { return !r.samsung; }) : rr;
}
var CIL_GRUPE = [
  { id: "listat", t: "📋 Listat dhe guida", d: "ID e TV-së, listat aktive, rifreskimi dhe guida e programeve" },
  { id: "figura", t: "🖼️ Figura dhe video", d: "Formati i kanalit dhe rregullimet e videos" },
  { id: "live", t: "📺 Pamja e listës Live", d: "Shiriti i programit dhe madhësia e shkrimit në listë" },
  { id: "filma", t: "🎬 Filma dhe përmbajtja", d: "Sjellja pas filmit dhe kategoritë për të rritur" },
  { id: "njoftime", t: "🔔 Njoftime dhe kujtesa", d: "Kujtesat e programeve dhe njoftimet sportive" },
  { id: "app", t: "⚙️ Sjellja e aplikacionit", d: "Nisja, ora në ekran, gjuha dhe tastiera" },
  { id: "about", t: "ℹ️ Rreth aplikacionit", d: "Versioni, të dhënat dhe përditësimet" }
];
function tlfCilesime() {
  var rows = [];
  try { rows = rreshtatCilGjitha(); } catch (e) { rows = []; }
  return {
    version: VERSIONI,
    grupe: CIL_GRUPE.map(function (g) { return { id: g.id, t: g.t, d: g.d }; }),
    rreshta: rows.filter(function (r) { return !!r.rid; }).map(function (r) {
      var sensitive = r.rid === "tv_id" || r.rid === "active_list" || r.rid === "epg";
      return { id: r.rid, grup: r.grup, t: String(r.t || "").slice(0, 140), v: String(r.v == null ? "" : r.v).slice(0, 160),
        d: sensitive ? "" : String(r.d || "").slice(0, 220), tk: r.tk || "read" };
    })
  };
}
var CIL_NAV = { kat: "", rootI: 0, poz: {} };
function cilesimGrupi(id) { for (var i = 0; i < CIL_GRUPE.length; i++) if (CIL_GRUPE[i].id === id) return CIL_GRUPE[i]; return null; }
function hapCilGrup(id) {
  if (UI.cLista) CIL_NAV.rootI = UI.cLista.i;
  CIL_NAV.kat = id;
  if (CIL_NAV.poz[id] == null) CIL_NAV.poz[id] = 0;
  vizatoCil();
}
function kthehuCilRoot() {
  if (!CIL_NAV.kat) return false;
  CIL_NAV.poz[CIL_NAV.kat] = UI.cLista.i;
  CIL_NAV.kat = "";
  vizatoCil();
  return true;
}
function fokusoCilesimin(r, i) {
  if (CIL_NAV.kat) CIL_NAV.poz[CIL_NAV.kat] = i;
  else CIL_NAV.rootI = i;
  vizatoCilInfo();
}
function rreshtatCil() {
  var rr = rreshtatCilGjitha();
  if (CIL_NAV.kat) return rr.filter(function (r) { return r.grup === CIL_NAV.kat; });
  return CIL_GRUPE.filter(function (g) {
    for (var i = 0; i < rr.length; i++) if (rr[i].grup === g.id) return true;
    return false;
  }).map(function (g) {
    return { t: T(g.t), d: T(g.d), v: "›", f: function () { hapCilGrup(g.id); } };
  });
}

var TMDB_LOGO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAc4AAAA8CAYAAADvy1oWAAAou0lEQVR42u2deZxV1ZXvf2vfW1Ao0BrUKKLmJemXmBZxAIqpCgqKIDIaoFAwiel05yUxk23a9Ced5OOnE98nnWjSebGTPO222yS2WIWAxeBEVQEFFIMIgm1M0tE4gUMEFFug6t69+o877b3PPtO95946JOf8Ux+Kuvfss88e1lq/9V2b/mnPvX8AYQQDAAjMDCICMwDK/bvwkwr/BoGR/3+Z/z1yl/o50j4PEBEkMwgERun3pcvl78125O9PTB//1vilv0QF19d3tv8VEe7OPZV6P/35odzf9XlyP9fe3rBoPmp03djb8VuAPojC/XM/LP3n9l5K75NAALIX3zVp3rOVtutT2x6dzsC3ZGFc5L+fJQMi11+5fwMQgJSAEASZ/38U/k7m20eUJeAIMx8G0RsAHwHjMDPelBCH2ptm7MIpeM3esuXsLKfa8x0AlhIkRL5f8vNLGV8SDAGCo1+L71993+hn8FGwOALgKEBHJcsjIiWOSonDKUq9sKl57LP4E7s+8uhT00E0lQSNZCnPAWGEZDqPiM5m5mGu8yM/r/LzPNfvQdYrcz0BAcr7ApXmn/k5qS0/5nzO/954/7kPeKzf3utXcX3Vv09Zr5X26N/n7B9re83+Ndtb+LxlfbL07wki8ToDB8F8WAKvC6JDEtjZJ9OPY97Id6sxhtIgiEInAfpDorAdqg9ffAiUXkbxN8X/UDZTtVM5f5dCLxqbJkqdmPvBxc8Vf4/SJi2JRcU9QCwKW0bxZUF5/vzzQHn+0q+N58m93Hk3bW97zw8ntR6u/qa5pgFAadOE8hpIHXzKe8m3u9T/pLx9hhApEUXbmPhcZkwlmJO20I5Se7XxYbzv0nsvtZvVcUC5J2/t6QSAXzPzPiLaC6IDApl9K6Z89GCcF/F+oiEpyVNtixu0/oBuNBaXXmP8kT4Oin+pLsZ5YzfLGTR27XyLwbsZYjtz/z3bZ0x+4Y9xs7zksX3XsKCrwVjMwBkENjYVY34UdwFSl7WiuUKq82BZrwrzjqA4B5b1Indj5T0W37u6zqrrp/p95vvn4veZ6xeZ6xe5rl/KsmzMR204KUaA0a7S5suO8ej4vsI6VPi92r+W9anUzwVjhuqZ+UIQLgQAoaw3g0TmBNa9+BgDD/WnaQ2uuiCyNTnNYCYIVwvJnHRsdJppecH0bODh8SgvS1otIm/LprjnV3AJCGZlshgWe3GQWNvnYnmmUoOWAPj/1V4MBFLLpNWy0/vZ1eJTLd/8e8jmXLzKN04wIz+u/DxfzcL1G0/eFveHQPQhAEulZDClsbin89dgasuS/OXqxpbfxG1BF1IykAKbHqQx3qXFUidjHOr9B0ekxDF/cz//jEAtALcQpb81uWvXgxD8o23TGnpOec/y8acvJM7+AwksZeZ6Yrh6dqYnZos0uY1T23rh5XGa6x9g98SUzcEz8qe+fxTXg9Ly7etxOr7PGTks/B08IldkaY+bZ17aPJ2etf59aiRNMSpsnq5znahnYD6B5tdl+F9p3UuPMOHW/jkX7Kx43hKIuGCZGBaCw0PQ4rFOy6v0w7ScVYvL3DR1S0L9HtYsEdIcwNxdJEXjcdqfHw5Lz2iHMji052d5fbUXhSVtbSkJvtZu2emWosNCVcPtxntIkaBIGiiFgGOxhmU8GRauaslrEQxYxpPF44LqqOY3U+CbKYhfL+rp2ru4p/trH9vWeVFcFncpcv1dsr/JOg+skRfFwlcXTT1iQrrHoU0gNjwMgMCLILFlcveujmnde884FTfMK7ufOGv0xn13CmT+iwifBHO96Ulp812NbKieT75/zEgXwNb3pHlOlvdkrn9avzvWP4/3ZfHEzPlDakCJneuxFjFj5/zR10NL5MqxLhv967E/sGVcah69YaSo+4rqzJn7hCMyqkUIAAZfBcaO9NqXVg9a9/uLK3NaitqWonGiZDkVLQx1c1PeNucbBW1PLe38xV5Rw4fFXQnGpC0GybXFlkj9+9L9IokpSv3+6vPD8LyL7Sj+t/E8pbDKlFt2PDiqmovD2aMGzySic/RFU4uuK5aX+r5K/UnKB1gbBxFdWnjWfTyRoXGTEtaC4Smr40nVhkr9r7yHkkta+HGZZP4upHj+Y1u6frlg8+YL4rLYszb+1Hlg9l9p3hS709DMSq/V9DiV+K42ftX+L35uXj/3/2pi164Zp4yH2f300NGP7/t2Xyb9e2bcSER10DwfdVNU+pvMcaavb6XhTJqs5LlesbJeOb5Pna/G/FPeuxEtdr4vMuctOZ7P9BD18WPMHyV8q39fSTZwzEc4x6N1PVVlO5g5Iy79a1mf1Pao/aRrulDWNzj6lwgLJaeerlv/8j1Y88oFZW+cDo2E3WPkqsYCzZ2GXeMkj5g6Q+/UsBpnNPFOzdI3n59sGic8NM78O5VEy6sa4iNaXtxcItQ4o94OSpul05JndtFU4K2plOaGh2bksGyhfo4AWp6i7G+v2dL9/Tk9PWcO9KLvHnkhGPEz5T36aZw2jUsJbzs8ToZmrQDnEuOxyV2758d907z00acuSWUyzwD4BoDTtU1S88RIi0iQadwpYUo4wqn+nhT5epwwrRdD49TXT1Ou0tZby/tX5w2H1TgZWqKnuf7BEomzj0c4NU6bZsq6xokQGqebZ14yPvRd3BIhEMz8qXRaPpta/+KC8j1Om6UDM0auhhXslpf296VZWopBKx6Pq6WtLXJ2Sztaj1NdlJXBYvXc2GHpOT1OAjOqtnHe0N1dz8BiU+NQPQ21PzVL0eh/h0UW8XagJvyYljcpYRSrRQqnRlPaXM12sxYlcrNs9eenwQB/dRBnf3dNT9ffLHn66UED6XFq2c0WT0bLOVAsam38wfQ4bfNXyWo3IkbQLHsAYMFAe0P3jilx3TRHP753AYTcSYQLXD0x5TnJIzJWHB+aBucdGTHUKx+PE05nQxuv5vppaJy2yJc2/vVNzPn+9fUY1vVYXUeU5zEiceQxHtnw9M1IGAzPUG2PNZIJaGFzfX7AiGQpVpD2fXpkKn/704jFatHx8t+X53EaGp8jdmxkc4XVOKkKGmcUHqckZjVs6e4pW7JqYdEKS5Nl9C29qy6uxkIxbPCxawioV7UWU9tyaJzkpnGiKh4ngdmqcToiFaZFaqBKLpqKs92kG9ym5W/JzkVpMp0Jpjsyb76xdfaOHcMHyuNUtBhjHvh4Mi4aJ5elcapZi8VVaVCKUw83bd51Qdw2zTGP7/sGAWtAdJpXtqn5nPCZ7/6RkYAap8u4p8g1TnKu3z4apyYH+GicCKJxspfGiQAap/+4BFkik34apzUyqK2XRALfSa17+QF0P18faOPMZdUisMYJU+PkYBonV0HjjCqr1un5ummchsdpeE6m5ShT9PGqeCeEZe6aiYvGycE0zsiyakXuxrpGZ1iAVo3NxVM2xgFsGo2pcZIRwTA9TjJlBho3+OTxrfO6u8+q1cKfy6pVxx9CaJyq0ebUOKkSjdOh4fHQTJa+EKtNc+O++xn8bTUcb85Pp8bpltPAxjjTNU7VIQqlcXIVNE6yaZxcucYJu2cdRuNUzUDHeuoRCQqjceqRSbZkD+tRa2v/AoYzxCCgVbxTtx2PvnqOv1QGonI5Tmgcp4vGWUWOM7qsWkTHceoWVeQb5+d61p0JYLYjPhSRxhlpVi3YsXlFqXFymRqnaSmX7s4AYXQqRdvnb906shaLv5pV66dxOiMvXL7GSXaNk8iiwZXm72dnb/jt4Hhsmnt/AfC1OujonJ9OjVPnX92yTaPgOMvTOOPHcSIQx4mac5xuGqdqbLpqnLBwt7n2XS76Mo/AZ5wbGqdhmSpP69RIAmqcRgzbprHFQ+N0etwwNAZPjdOWzQka9be9D06OcsFI1cnriJDytuzCaJxVzKqFyVWZHqdF40QIjZMsGo+62PhpnEoEw3j+PyeZ6Z3b03NhbTVOuGicsEdeKtE4mT21JNYziQr3H35k8JFPDPim2bnvC2BcryW0aNnW6nu2aZwUSuOETeNUPEYzJ4S08eae1W7XONkRydM4UNdseN2Tdc9R0T1rDqhxssd8NMeRXeO0RIKM/cEtB0KNZKrZ0J4apzoe4Klxas+X76fLRXbIvV5jME2grRI8HFrCgGGx5B9OMkPkYVjDg2kAUb2u8flynE+D8GYOe2SQACAZJAhSQnOo9Ni3AOfrtEniVytf20lGzXGyktrNJJYB2BahFnad0/KNjuOUzNEInUJKSBp4jtPQmpzZgGSpwMMg0IVpznQAuKz6odqUIxvRj+MUEM2F588o71GPPPB7iXAxM19MoA8xY0w4jRM2rbUFwN0DtWle2vnUdLD8sTkurJ4Yu2mc4ThODshxcsJxemiclXOcXDnHGTwyQ1gq1r3yhJx7/u3WjfPLV3yi4lTz7+355e8AvL+42VnLh+m1EbOEr3/jymVr46SZ+NWqdVTYsNV6dFY8Wgrgxijad+O29RcxZ6a41b6kkLVq3SuQRNWhZEmUYGdFktLkeo2l/FkhlqB6QpJzv80yhhFwBgNnCsKZknEpgd5j1up0qzhlq8Bjeu5K+8Ys2Nz91YemNt9eC4/TpRantf82Tpu4qZz7NHbvXEiEW8A80dH/MCq62PvzfQM1P6/sfOIDGZZrzMo27hVlnBXO1Ao4rrVfjUo0OqrnXREnTK1aClGrFo7asvCtVUtha9U6ao/b+heetWol68U8JDu/z3d8B6hVC6/+NdsLS8UoONEjy3j4PtYe3I95Ix9zbJwRznq7xunCcaYjDwtWvmm6cZxcBsepjPYRN/eunn3HxGserjhMm8osY3bPFosrx8kBOU5ivHZf46xbw97l2s2PXsAifRmYJyLHz17on73nYik7sy3/4WPbOttXTZ7xQnXHXzBOTReLw189zQ1rAKxp7N7xb8x8gw/H6cg5ADBgVZeynPp3Aoa5zc9gGqcbx0k14zg5Eo6TasZxciCOk2LDcXIQjlNVMxzlDUvfJ4BfyEdffT9mnfvfDo0zmlkfjuPMxGzbDMlxbgfzK14cp7bIiaiKIdDHNc3Eg+OULO8/9TjO8q4VU2e91NY4Y21bU8vX2xtnXEQSUxl8jz/HqWucqjGhaCBDMpnUT2ujcQbnOCs2wnD8cwA958txajkHBADvHYgZetlje68GMMXMwWAvjTPhOBOOU/u+wBqnsl7yOaI/e7M1OSiqsFzphz/HmY7Vxhme44Sgdi+OU9M6wAtv2t42pJIWfmXX6svyWhWsGqeD4xQrBpLjLE7iEBynjOj2bVNnbFnZ2PJpIbMfAdEuP45T0zjJll2O2fM2b26ttscZhuOs9NrU3HyCiH8QjOOEdkrLtO6nh9bctBX8XWcOgvM0Erv2nXCcCcfpp3E6w7vKevE1bDh0dnU2TsVyCsJxxsvjDM9xArLdj+NULLXTIdILKmlfVoplTo7LjeOkt346cW5HORxntKtdOI5TRHz7B6bO/NXKxukNBNwShOO0ZZcXPkfg/1eb8ReM44ziEqCdwTnOovFxYlPzJe/Ucm5e/viTn2BgNLzmZ8JxIuE4K+Q43Wp7g05DRn6zChsnO1gAP45TROZfVHYVskjDcJwM8D+OX5IP13pwnIolK4iWVeiRXGc7308dFkrFmFVQnyfMeZwRZdUSCw7LcTK4KmOivWn69wXRbGacCMBxwl5Bi967YNOmeVG3LZUvgBCW44zi6s+kXg/JcQKgZ2pu1BJu86ulnXCcCccZDcdpWS9zf/dFdLz6vyLdOIlIhOY4ZUrEYeMsHGQdhuMUOXgGTPQg4MVxapbsvJu2t72nnCZ+acdDzcwY5dBMXCw7YtGmtisMx0kRHWQtudCvIThOoqqNifbG5kdYiKsBnPDnOG0VtBgsaGnU7epPp4Ux3AJxnJF4nILPDclxgsE13Tgv27jnRgKNsp6GkXCcCcdZHY7Tul4KkrdGunGyLI2OoOdxCsGx8DhzJffCcZyc72Xm7Eo/jlO1ZCl3wHU5Jvcyspy0buM4iejwTybNeQQoj+OMquQeCZdatR4cJ0tUdUysmjKtm0CfCsRx2s+ljfyUEKF4nFbL2IXjjObKjAnLcQqiAzW1ayEWO7Rnm8ZZRY4zOY/zj+Y8ToTgOC3rJS+MNlRL/honYq5xIpDGqVv8329Y0gPwIUdWLWCteASUeWIKYammCXpoJsyyHZqleuqcxylqQCitbGpeAdCKQBqn06IdNm9L98Lqa+z+Gue07u76yndtsdxb43R6Cv39fH+t5uPonv1nMvM01/NGA9SSTs7jDKFx/omcx2nzrBGgtjcIw7HulZYINU7lewJynIIoHiBnsVZt8PM41bHARKt8OE7FUOLGsAdcf3lHxyIwD9POQ3XRTBiAZLQBwJK2tlR8atUiEMfJ4JqMiSGDjv8fgA6ZGie8Nc5CuyPNrg1Tq1ZFnIYNG1bR3G3s2rEAzFPDcJxg3LZ71viXajU1032ZuSV+1K5xUmiNMzmPMzmPMzjH6VgvGQui3DhlWI4zstJulWceyLAcpzoWUtnsSl+OU7Fks7kSfGG0wmVw00ycHOfrP5s8vwsA2ltbs+VwnFGFaiGkDMtxEqgmY+K+CVe/DeLvAIE4TqNSCeZH4u0ZodqwHOfJN+vKNjKmdu36EnJHcSEEx/nqyXfp/9Y4AjQPLp5YwnEmHKenxhkZx+lYL+cBiBCndFhebjH1PMdJcaocpGdrBeI489d3Jy7ZdMvOB98A6GxPjbMEkS8H8L0grfrME21/Rhl8TEuV9uA4AX5An4x/mhxnkCuV6luRzQz65yAcJ7NmuZ9+ejr1FwD2RLtJqJu4P8fZN+hw4AnUsGHH8NPqebQErmTQpxnyUqeWZNM4lXYw3bRn3th3azormWfD9l5sGmcMOE4+xThOTjjOoByn2j8X8boXL4lq4xSaxhmgNqKUMdk5mYVqoQapVUsONY4eBPizpgXsUjvz0pt3rPnIHRMW+mYnDsnWL7bWdnWtfVnaOJe0taXKqVUbWQhdCuFmPLjVqiVRuzqM7ZOuOryop3udZJ7rUau2WCtUa7fMjoxq45RCUCobvlat4MHHZmzqtdRKto1fIMtm2NdS+9ReqzbLJP6yt2XcilpOyys27rkUREOlVI8uDFKb1K9WLTTPSHp9zlGbWvFUB7JWrVkzNqpatY5NPXytWpMDlr6fK69WrVf/kqM9brVq9dq3ruulWsuXGUBqfPTp/0HP40zFxNkUNksbnhynmfwpgXY/jlO1ZBl8fUCLe7lpSXlwnK/dOWH+dt2Pjket2sDncdY4ei8Z94XgOIvtJuC8qkyb2J3Hye8Q88ze6eN+PgAzc2TR0/bQOBOOM+E4a8Fxausl88jq16p14zizMdk4yziPUxhO2QsvZDaD+bCuVdg4uMLgId8Drr+6bdU5AE0zs8XcOE4A9xXPJFcGyyl1HmeNgxCcxY4wHKeioUR+yHUMz+N8RUhu2NYyoXtgAkE0kuCebZpwnAnH6alxVoHjLL1gEdHGyUBYjjM2l1Ass4AcpzTa397amoXASk+NU5MqeNRXeh/yPOC6LyU+AWYys8XcNE6WvMLisYbmOKuucXqdx1lrj7Ou7s2QHGfh91XxOK2WsQvHqY4Dq5bnpt34n8e5RzI+c/Ld1P/uaZnwzIDNS8L5rtqzTeNMOE4kHGd1OU6lDOX50WXVamufP8cpRZyyaqFpXH4cJ5Fzh2HidsXBtHKcqgUsiK/zadcymyVl48II9PxPJs/fbW7m5XCckWbVhuQ4a5VVW7g6pkw5FpLjLPz+3MjsNiWrNgzHqYcdXThH04MhM0pIalbxmwTM3Tq9Yez2GePvrnUikMUYP0+r3ZtwnAnHOeAcZ/H9nVf9WrVuHGfsatWG4DgtFW5uH7d4I4DDXhynonGCgWvd2vSF7Ws/TITLnRajXTOR4P+wrz1xqVWLoBxnzccEgQ7BzRNx0ThlhEdrhalVC1durgyNE7rGScAIBtZN7tz51uTOXRsmdu2cNZDzkojP0/oj4TgTjjMOHGduxY0oVAvzqO0AHGdN6sQEsPgpf/ZFGI7TJfuTCA/6cZwly4pHfKV39Wzb96RTfL3TsnbnOJm4zWVTCM1xyoiyapkklcFx1nxMMPOgUBwnGCLC1LZsvgBCWI6zYo0Tdo0ThOFEmE2MRyZ37do9uXP37IFxOOmEMxKQcJwJxznQHCcDEH3JeZyqZVUGx2kErNv9OM7SLCMQYZl9MZfLnZqCq8b57E8nLNjvsikkHKfHdUN3dz0RjQjJcQLAseponME5Tic359Q4uTyNU5UFxjLxhkmdux6b2L3ng7X1OEuRgFOF40zO4/TSOBFA4zwVOE4CwK9GXnIv6HmcseI4Ee48TjfP6PkXM13MOOY4j9Nyzl/ue8TiW40qNLmkIXqfVVuzaJyAfMDWlgLHGfY8zkhL7oU8j7OWHCcAHB0kzw96Hqf6Hpjo5cikAsXjDHMepxp2hIsGSCE0TlWDcpzHSZhJMrt7Yufu8bUzZfk1VZ7w1TiT8zgr1ziRnMfpch4n1OxqEB2KKKs2/HmcceE4JYU/j9PtEI9cQg7afTnOkuVZf/S0o9cYJsjyUnjIX+MEixVubRlIjpMEc9w5znR/amQ5HCcgI6/XGk+OE2oG0hlEvHlC9+5ptZmYOJRwnAnHGVOO82A0G6fw0DhjznEKLmicTm0LRgzcjePU5ruklQE4TkXgp+Wql8iSr7Vb1jZ+D/vvnDTvWVePcwA5TpZEcec4ZYrHl8NxgvBK9B6Wi2U8cBynY/wCVA/J7eO6d51b7XfDRIcSjhPG5pBwnPHgOOlQNFIjc9avVi0MjTNXBDwGHieQpbAcJ9i17XdMvObhr+5cdRSEM9w4TsOSnXPT9rb3/HBS6+HzLxp8FRhnsoclpfF7BNcjntpbW7Of2742PMcpo3kvRMhyeI6zpmOCGXPL4zjli1G1oS5TJyVlHNmIfhynELQckg4SkD+iT90kSqsfMw0C5FnENIKJRxDRB5h5AoAP+mucsGitdFZa8n0AZlRV4wS/EheOkwNynJxwnB4aZ+UcJ8eE42TIV9LRLJIkVAPVVhvRURtTChGHjTN3rFgpTBGkVi3Yt+0PgfFJr9qZUGofUmpwK4CfMeN62Go/utaqxQM+7yV0rVoSqUjei2QWRP61M7VaqUQ1GxNzenrOJGSmmcJ/oFq1LCLzOPvT/SKVpdC1ark/u6OzpfG5cu/b2LVjAYi+ycxX+tSqtdVwnT6xc+c1vTMaVlfr/extueKZKzY++bZkDI+2Vq0SRnWr/Wq8bz1MbNR0HYhatWoCWJS1aonA0pTZwtWqlawX85Ds/L4oatXCq38tiT72WrWGDOOzXha/X6R2R7JQaVxjUI4zJgUQBERojpN88z+53Y/jJD3scN3nu9uGAlioJjp4aZwE7L6zYf7zPgkWoTXOqAog6BonAnGcFH2xXNernjNzyjmPE0Rvd0ydujey8Vcmx5lNpSvyznumT3iop7lhLBH9ddDzOFnL8BCfrn40iDoSjjPhOP3mR405zt/g6vOeqX6tWheOM4M4XeE4Tj8t7vaGReuZ+W0vjpN1TaGprn7Qlwiod2gcbhon8QP+TxWe46xGvwblOGsapgX/taoJBuU4iXlNddoDhOE4B4m+SLIEepob/gWgL5vjxqZxkrI4M/Ochg07hlfVqBVyNZBwnAnHGSOOk3llzuGKynELyXGKuOAoxCIsx8kB1noCdfhxnKrlQ4Tb4JUtZnCcWWEvelC4lrS1pcrhOCPFUUJynAyuyZhYtKX7eoCaNE8EwThOybmaxJF5VXkcJSzHCQyJrA1bt4y7E8BzTo3T2Q7Nsq9PNVfzPQ2uP/kwgOMJx5lwnHHhOJESq6PcODXLKQjHGZtLOmPgfhxnENxQsmz34zhBbtyUS43UUv9t/8n4hb5IRDkcZ7RGSTiOsxZZtUu6u4cC/E967UndQ/fgOI+NHDr0kWp5nGE4zkwmE10i1a0kGXyfK8epeQql9ycYLdV8V72TJh1n8CMJx6lHqhKOc6A4TnoVc0Y+EeHGyVlXjdON4xTZ2GTVOi1teHOc5J/9+YOJizoYeNuL47Rmo2nhIbvGCZb3+92/XI6TZTayrNoyOM6qjwmZ4pUMjFAtZVUT9tY4sequsWP7o2xPXX4DDMtxSpGOFOgipl95cZxkPyXmQ1WfoEL8S8JxJhxnHDhOBt9VCrFGs0qmQnOcMhWLrNpc3dGQHCeCZX8SsC6gxqmfZuHJcYKFQLuvZ1UmxxlVVi1zoV9DcZxVGxNL2tpSi7Z0rWdgFlk8/oAcZ3vU7epPp4Ux3AJxnNGr/HKoadnD5onp8/uMas/PfdMv30CgJxKOEwnHObAc52GI+jui3TglZNjzOOOSVQsiGfY8Tg54gggD7QE4Toem4GZJ5Sdp948mLHgtkMdZxnmckR4rFpLjZFm9rFo+96x7AVztzAYMzHE+39HUtD5yw03JqrVaxi4cJyAiza9jEh+2R17I6SmU+m1oLaYoE76cnMcJJOdxDhzHycBtuHrE2xF7nP61aoF416pFII1TdfD9r2Gn928A83GbBRxa4yzcX6ItqIdVznmc1a1V63MeZxVq1S7Z0jV1cU/XbgaWOz03H41Tew90Q1VCx45atcHO46xCnflWp8bp4imUKii9XYspum/G5dvBWJ+cx5mcxzkQ53GC8ArOe/XHRqQykswG6apxxpzjzHmcUXOcuevWS1r7KFcMwZvjNDVOD44zkxWBNs5yNc5IPc4B5DgXb+6ctKSn8zEmbALzWHXPMS1luHkiJYv25x1Tp26pilRQJseZSUencTZ27VgEYFQYjjO/aP5XraaplOLvbBpnwnEmHGfVOU7g72HkNkSycZJA+PM4Y+JxSsjw53GG8MokaGUgjRPQTF67xsmP/rRx7pHggYDwHGdUHqdeqzYYx8kVpvUu3fz4xUt6Or/TurXreRC2ATTTtGydmo43x8nA2yz55qqNvzLP40xnMpEYGVO6ehsA+ldYPAWHxqlznCCI52o1T/fPGvM0gb6dcJwJx1ljjvNhzB11rzkeIym5x0qvudWqLcXUCxonYlM5yMzW8uc4g3vLw48fXX9syBnHiTDEU+OE6emQLXa/Itx7Cc9xSuboKgdJhOI4wXz69T2PTyv800/EY6LzAYxhxmiALmfgvQSX8ysdvJiufblxnAT6YkfztD9UbfxJyUCqZFEjGMfZX1dXkcfZuOXJsynT9x0GfcbjPE5PjpNl9ne1nKt7Wy771piNT45j4Ko4cpx8inGcnHCcPhwnP8/1fdfZxmLk50m71/jTayPGq3IQLLVC4VkLM+h1a/OnTty8Y3UHM5aS8X1wHO3krP2otuNk3clQtUHLqVUbadU7Ry1Kl9q7ped/vwR3F9ol/Gpjwqi16V5bVa+ladaedK1VK+5c0zT15wMz/rxr1Q7OpKa0dPcez+QncZD5xER1kHwxSDTLTN9Cr/HnU6sWzIy6QanHaj1P0yyvzVD6STC/v7xatdA8I+n1OXN+kOKpDmStWnNeRFWr1rGph69Va3LA0vdz5dWq9epfcrTHrVatXvvW6N/jUmABZn7grWpunMJV43ThOEVUSSgVL+4sVAs1CMfJIavEMfGDBFrqOI/Tk+M0sgdBa+8a2/pW0HsuaWtLlaNxRpsc5Jys/pa8bnnbuDH2OI8yWPaePRtQ4zhB96xpmvrFqksFQlAqG0zD0dvNG2R+4mVh8qj6hlwMY0k9POl2HicH4zjv6Wkae6jW03XPzLFvjX78iYWC0rsBHhxnjpNdNE4+xThODsRxUs05Tq9TpMxMpbAcJxFfjzkXHPDf8CrafIBT9TxOSNWtr/w8TuvGmc2sY+bjlXCckuWK8K9l4M7j1LSgoBynReOzcWPOvAI94E1wr1CiPb8bx0l0z5qmqX9V64iHruXE7zxOJSuas1L+40BN2QMzxx6QzH+ZcJwJx1kNjlMI/Cg794JVwTzFCjNsEo7T/frhpNbjBKwvl+Nkxgl5sq8jzD1PRY7TYcnDoqlo4wkWixla1qQaBrJnA5ocJ+5d0zjt0yCqyfgsl+M0LXyHluem3dg0M1eNE3aOE7hrV0vDbwZy2h6Yefl/MPiGhONMOM4oOU4B+kFmzqivBA+xVpQIUtrbTzWOM5dVC03jiorj1C1KsbJcjpOI1/2kufWd8DbBwHGcLInCcpxmtqJKRjiz8eCsJaklPMCoaWnz3HRNV0Dcuaap+Yaajr8yOU497OhSy9X0YFTHBBYuMBjH2ds7fdxn4zB397dcfq8ETyLQGwnHqa8fCccZnuME6JOZeaMCZdBHVV6NXDVOF44TqXhEakX+bYXhOFFGAg1zXwfAfaoGEJTjZPgfIRaVxhldkDb3BGE4zrAaJ0JpnJ4c58tSUtOqGmianmpHCI5T5+ZCVERRjAqbxunFcQJ8KF2XXoAYXQdarugVLC8D0d6E40TCcZbDcYLfEJQam503KnAiYFS1akOfxxk/jTM4xynKcJZ/OKn1OIANrhonLB5C7g+Op2Xf+jI3r1PsPE7n6SCeGidsHJu7ZmTROBnAnUOP9334oWnTegZyGIblOCvWOGHXOOGqcfKedAoNPU1XvIGYXXs/esXBt1NHJlGhlnDCcSYcZ3CO86lsOjumf+7IPaEcrmhmvRHrD3AeZ2wuAYQ9j1OW2X6J/MT24Tg1Swq0Or/plvFawnOc0e4G4c7jDMONOdtNusFt4ekMT+Q5ECatamr+4i9mzfrvAZfaTS3Gh+N0cnNOjZMr1jgL7aAfDBbvTtgydfxLiOn1++bmE0+1jGklQfPBvD85jzM5j9Mnm/kgwJ/PnPfaOFz1vtDZ4VHhKFLTOANwQ9m4JAdxLjkoDMdJZSaO1PXT2kw6HMdZTjYtkEsO+nzvutAcZ7TJQSIsx2lpH6z8F9w4NH+Oc6sA/fPKpuYVcRh+hQIIYTlOcz5pGqcLj+goYO3S/wrHuUcCX+udPq4Tp8i1f8aYtQDWXvrYU9dB4NvM/IGE40w4zuLnwUcA3JaZe+EdFftbEXgW7hqnK8cZr+SganKchet7UxYcA6gjxHmcb/144sK15Yf/Bo7j1DXOgOdxVonjZPC7BPoZsfyLVU3TG+OyaQKl5KCw53G6PX9gjdOD4wR4DxHmbZs+fmzv9PGnzKapbaAfHXP/gZYxH2SIzwC8KTmP80/8PE6i/WD59cy79RdWumlG53ESsQYhqzs/7BZBNibx2lzJPQSzzCv0OAGAWLZBiPm6JWUkJJQq16yqcPPy9txUTyVijzM3IITuWbp5vqqFCwvETD6eKMiBpEjgBQJtBKGrD4PXdjROORbHBV71OFXLOEjFIw2yNz0G63hy9USPscQmCOpkxsZt08f/J/5Irv+ceendAO4evW7/mVzP85l5oSCaJSWGeHlivhW+lHFqWy/8PSIz8cjlc/DwHB0Vv1RPD45sU1eP0/F9LpEhl/lo9o99PLr0L3TPWruv5knDo0KUa6RzMwEPEdKrTswZ+UKU4yqijRM7ALyUL4CuwcdEBGnRFAThD3GYWJLlQRBt1oRqMHJnVUv9eYqDDQfKvV8f1a+tw8nS/SAAKQEhAAmQICB3rggkyX+rLBDAm0uWmACzzN2vUK4OTotOZGQkeh+xYK4yx8mMd4noIAMHSeIQAwcF8Axlxca25ubfnwoLe0oOZkkZRzZiFTjOo8w4CqKjYH6dCPsB2idB+7Y2//FslG7XgbmXHgFwL4B739f9fP1QfmeCJD5fgM6R4BEAzmXmc4houJvGWTLKSolYJldoriNUHL8CkiVAwjLu4cixIOX9SzCc65MybyXnYoeS88sWF/6ZCyqyXvTBjFgUnlOqCqWWuKM+hxMZk8qpT4Aw+HBnJKi4WZoeu+NUEjN3IddwtT9A4jiDXwfhIEMeJtDrLHHoJGE35lx4pFrj6X8AnEZlMOjut2MAAAAASUVORK5CYII=";   // 462×60, logoja zyrtare (pa ndryshime)
function rrethApp() {
  dialog("<b>Snow IPTV</b> " + esc(VERSIONI) + "<br><br><img src=\"" + TMDB_LOGO + "\" width=\"231\" height=\"30\" style=\"width:231px;height:30px\" alt=\"TMDB\"><br><br>" +
    "<small>This product uses the TMDB API but is not endorsed or certified by TMDB.<br>" +
    T("Përshkrimet, posterat dhe aktorët e filmave vijnë nga TMDB (themoviedb.org).") + "</small>", [{ t: T("Mbyll") }]);
}
function infoRrethCil(row) {
  var nga = window.MI_BURIMI && window.MI_BURIMI.nga === "github" ? T("përditësuar nga GitHub") : T("versioni i instaluar");
  var inf = S.burim && S.burim.info && S.burim.info.user_info;
  var h = "<h2>Snow IPTV " + esc(VERSIONI) + "</h2><div style='margin:-6px 0 14px;font-size:20px'>" + esc(nga) + "</div>";
  h += "<div style='background:#1c2333;border-radius:12px;padding:14px 18px;margin:0 0 14px'><b>" + esc(T("Përditësimet")) + "</b><br>" +
    esc(T("Për të kërkuar versionin e fundit, zgjidh „Kontrollo për përditësim“ në këtë nënfaqe.")) + "</div>";
  if (versioniKeq()) { var ars = ""; try { ars = localStorage.getItem("mi_kodi_arsye") || ""; } catch (e) {}
    h += "<div style='margin:-4px 0 14px;font-size:20px;color:#ff9f43;color:var(--theks2)'>⚠️ " + esc(T("Versioni")) + " " + esc(versioniKeq()) + " " + esc(T("s'u hap në këtë pajisje")) + (ars ? " (" + esc(perktheNgarkuesin(ars)) + ")" : "") + ".</div>"; }
  if (inf) {
    var exp = inf.exp_date && +inf.exp_date ? new Date(+inf.exp_date * 1000).toLocaleDateString(GJ === "en" ? "en-GB" : "sq-AL") : T("pa afat");
    h += esc(T("Llogaria")) + ": <b>" + esc(inf.username) + "</b><br>" + esc(T("Statusi")) + ": <b>" + esc(inf.status || "") + "</b><br>" + esc(T("Skadon")) + ": <b>" + esc(exp) + "</b><br>" + esc(T("Lidhje njëkohësisht")) + ": <b>" + esc(inf.max_connections || "?") + "</b><br>";
  }
  h += "<div style='background:#1c2333;border-radius:12px;padding:14px 18px;margin:0 0 14px'>📺 ID e TV-së: <b style='font-size:30px;letter-spacing:1px'>" + esc(idPajisjes()) +
    "</b><br>Çelësi: <b style='font-size:26px'>" + esc(celesiPajisjes()) + "</b><br>" + esc(T("Paneli")) + ": " +
    (PN.lidhur ? esc(T("✅ i lidhur")) + (PN.emri ? " · <b>" + esc(PN.emri) + "</b>" : "") + (PN.prot === "https" ? esc(T(" · 🔒 HTTPS")) : adresaHttps() && PN.httpsGab ? esc(T(" · HTTP (HTTPS s'u lidh)")) : "") : PN.gabimi ? "⚠️ " + esc(PN.gabimi) : esc(T("duke u lidhur…"))) + "</div>";
  h += esc(T("Kanale")) + ": <b>" + S.live.length + "</b> · " + esc(T("Filma")) + ": <b>" + (S.vodPrit ? "–" : S.vod.length) + "</b> · " + esc(T("Seriale")) + ": <b>" + (S.serPrit ? "–" : S.ser.length) + "</b>";
  if (GX.urls.length) h += "<br>" + esc(T("Guida")) + ": <b>" + esc(tekstGuida()) + "</b>" + (GX.koha ? " · " + ora(GX.koha) : "");
  if (row) h += "<hr><h3>" + esc(row.t) + "</h3>" + (row.d ? "<div>" + esc(row.d) + "</div>" : "");
  return h;
}
function vizatoCilInfo() {
  var panel = $("#c-info"), row = UI.cLista && UI.cLista.tani(), grup = CIL_NAV.kat && cilesimGrupi(CIL_NAV.kat), h = "";
  if (!CIL_NAV.kat) {
    h = "<h2>" + esc(row ? row.t : T("⚙️ Cilësimet")) + "</h2>" + (row && row.d ? "<div>" + esc(row.d) + "</div>" : "") +
      "<div style='margin-top:24px;padding:16px 18px;background:#1c2333;border-radius:12px'>" + esc(T("Zgjidh kategorinë dhe shtyp OK. Back kthehet te skedat.")) + "</div>";
  } else if (CIL_NAV.kat === "about") {
    h = infoRrethCil(row);
  } else {
    h = "<h2>" + esc(T(grup ? grup.t : "⚙️ Cilësimet")) + "</h2>" + (grup ? "<div style='margin-bottom:20px;color:#8e97ab;color:var(--zbehte)'>" + esc(T(grup.d)) + "</div>" : "");
    if (row) {
      h += "<div style='padding:16px 18px;background:#1c2333;border-radius:12px'><b style='color:#eef1f7;color:var(--tekst)'>" + esc(row.t) + "</b>";
      if (row.v != null) h += "<div style='margin-top:10px;font-size:28px;color:#33b5f0;color:var(--theks)'>" + esc(row.v) + "</div>";
      if (row.d) h += "<div style='margin-top:12px'>" + esc(row.d) + "</div>";
      h += "</div>";
    }
    h += "<div style='margin-top:24px;color:#8e97ab;color:var(--zbehte)'>" + esc(T("Shtyp Back për t’u kthyer te kategoritë.")) + "</div>";
  }
  panel.innerHTML = h;
}
function vizatoCil() {
  var rr = rreshtatCil(), i = CIL_NAV.kat ? (CIL_NAV.poz[CIL_NAV.kat] || 0) : CIL_NAV.rootI;
  i = Math.max(0, Math.min(i, rr.length - 1));
  if (CIL_NAV.kat) CIL_NAV.poz[CIL_NAV.kat] = i; else CIL_NAV.rootI = i;
  UI.cLista.vendos(rr, i);
  var grup = CIL_NAV.kat && cilesimGrupi(CIL_NAV.kat);
  $("#c-titull").textContent = grup ? T(grup.t) : T("⚙️ Cilësimet");
  vizatoCilInfo();
}
// ------------------------------------------------------------------ butonat me ngjyra (🔴 listat · 🟢 guida · 🟡 formati · 🔵 grupet)
var LEGJENDA = "<span class='ngj'><i class='ng ng-k'></i>" + T("Listat") + "</span><span class='ngj'><i class='ng ng-j'></i>" + T("Guida") + "</span>" +
  "<span class='ngj'><i class='ng ng-v'></i>" + T("Formati") + "</span><span class='ngj'><i class='ng ng-b'></i>" + T("Grupet") + "</span>";
function ePlote() { return document.body.classList.contains("plote"); }
function veprimNgjyre(k) {
  if (F.ekran === "forma" && !ePlote()) return;   // duke plotësuar formularin: mos e prish
  if (k === K.KUQ) return ngjyraListat();
  if (k === K.JESHIL) return hapGuiden();
  if (k === K.VERDHE) return ngjyraFormati();
  if (k === K.BLU) return ngjyraGrupet();
}
// ---- butonat me ngjyra në ekran (1.9.2): për telekomandat pa butona me ngjyra
var NGJ = { i: 1, para: "kan" };   // i: 0 🔴 · 1 🟢 · 2 🟡 · 3 🔵 ; para: zona ku ishe
var NGJ_K = [403, 404, 405, 406];
function ngjVizato() {
  var b = document.body;
  for (var j = 0; j < 4; j++) b.classList.toggle("ngjf" + j, F.zona === "ngj" && NGJ.i === j);
}
function ngjHap() {
  if (paNgjEkran()) return;   // Samsung/TVIP: butonat me ngjyra në ekran janë vetëm udhëzim (përdoren butonat e telekomandës)
  if (F.ekran !== "live" || F.zona === "ngj") return;
  NGJ.para = F.zona === "kat" ? "kat" : "kan"; NGJ.i = 1;   // gjithmonë nis te 🟢 Guida
  vendosZone("ngj");
  njofto(T("◀ ▶ zgjidh butonin · OK: hape · ▲ / Back: kthehu"), 3500);
}
function ngjMbyll() { vendosZone(NGJ.para); }
function ngjShtyp(j) {   // si të ishte shtypur butoni me ngjyrë nga vendi ku ishe (guida = kanali i zgjedhur)
  var k = NGJ_K[j]; if (!k) return;
  F.zona = NGJ.para;
  veprimNgjyre(k);
  if (F.zona === NGJ.para && F.ekran === "live" && !ePlote()) F.zona = "ngj";   // veprimi s'e ndërroi zonën: mbetet te butonat
  else if (F.zona === NGJ.para) vendosZone(F.zona);
  ngjVizato();
}
function tastNgj(k) {
  if (k === K.MAJTAS) { if (NGJ.i > 0) { NGJ.i--; ngjVizato(); } }
  else if (k === K.DJATHTAS) { if (NGJ.i < 3) { NGJ.i++; ngjVizato(); } }
  else if (k === K.OK) ngjShtyp(NGJ.i);
  else if (k === K.LART || k === K.PRAPA || k === K.INFO) ngjMbyll();
}
function ngjyraFormati() {
  if (!S.luan || !L.luan()) return njofto(T("🟡 Formati: hap fillimisht një kanal ose film"));
  ndryshoFiguren();
  if (ePlote()) { if (S.luan.lloji === "live") osdLive(true); else osdVod(true); }
  else njofto(T("🖼️ Figura: ") + figura(L.figura).t + T(" · duket në ekran të plotë"), 3000);
}
function ngjyraGrupet() {
  if (ePlote()) {
    if (S.luan && S.luan.lloji === "live") { dilPlote(); vendosZone("kat"); }
    else njofto(T("🔵 Grupet: dil fillimisht nga filmi (Back)"));
    return;
  }
  if (F.ekran === "live") return vendosZone(F.zona === "kat" ? "kan" : "kat");
  if (F.ekran === "vod") return vendosZone(F.zona === "vkat" ? "vrr" : "vkat");
  if (F.ekran === "ser") return vendosZone(F.zona === "skat" ? "srr" : "skat");
  F.tab = 0; shfaqEkran("live"); vendosZone("kat");
}
function ngjyraListat() {
  var b = S.listat.slice(0, 7).map(function (l, i) {
    return { t: (i === S.aktive ? "✔ " : "") + (l.paneli ? "🔒 " : "") + l.emri, f: function () {
      if (i === S.aktive) return;
      if (ePlote()) { L.ndalo(); S.luan = null; dilPlote(); }
      S.aktive = i; LS.set("aktive", i); ngarkoListen();
    } };
  });
  if (LEJO_SHTIM) b.push({ t: T("➕ Shto listë të re"), f: function () { if (ePlote()) { L.ndalo(); S.luan = null; dilPlote(); } hapForme(-1); } });
  if (!b.length) return hapForme(-1);
  dialog(T("📋 Zgjidh playlistën"), b, true);
  DG.i = Math.max(0, Math.min(S.aktive, b.length - 1)); vizatoDialog();
}

// ------------------------------------------------------------------ 🟢 guida e plotë (programet + përshkrimi i plotë)
var GP = null, DITET = [T("E diel"), T("E hënë"), T("E martë"), T("E mërkurë"), T("E enjte"), T("E premte"), T("E shtunë")];
function emerDite(t) {
  var d = new Date(t * 1000), s = new Date(); s.setHours(0, 0, 0, 0);
  var n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - s) / 864e5);
  if (n === 0) return T("Sot"); if (n === 1) return T("Nesër"); if (n === -1) return T("Dje");
  return DITET[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1);
}
function kohezgjatje(s) {
  s = Math.max(0, Math.round(s / 60)); var o = Math.floor(s / 60), m = s % 60;
  return o ? o + T(" orë") + (m ? " " + m + " min" : "") : m + " min";
}
function programetPlote(it) {
  var t = tani(), k = GX.harta[it.k], p = k && GX.prog[k], l = null, burim = "";
  if (p && p.length) { l = p.map(function (x) { return { fil: x[0], mb: x[1], tit: x[2], per: x[3], kat: x[4] || "" }; }); burim = T("Guida (EPG) e listës"); }
  else if (S.epgP && S.epgP[it.k] && S.epgP[it.k].l.length) { l = S.epgP[it.k].l; burim = T("Guida nga ofruesi"); }
  else if (epgTaniI(it)) { l = epgTaniI(it).map(function (x) { return { fil: x[0], mb: x[1], tit: x[2] }; }); burim = T("Guida nga serveri"); }
  else if (S.epgC[it.k] && S.epgC[it.k].l.length) { l = S.epgC[it.k].l; burim = T("Guida nga ofruesi"); }
  if (!l) return null;
  l = l.filter(function (x) { return x.mb > t; });
  return l.length ? { l: l, burim: burim, xml: !!(p && p.length) } : null;
}
function hapGuiden() {
  var plote = ePlote(), it = null, lista = null;
  if (plote) {
    if (!S.luan || S.luan.lloji !== "live") return njofto(T("🟢 Guida është për kanalet live"));
    it = S.luan.it; lista = S.luan.lista && S.luan.lista.length ? S.luan.lista : S.live;
  } else if (F.ekran === "live" && UI.lKan && UI.lKan.items.length) {
    it = kanR(F.zona === "kan" ? UI.lKan.tani() : (S.luan && S.luan.lloji === "live" ? S.luan.it : UI.lKan.tani()));
    lista = UI.lKan.items.indexOf(it) >= 0 ? UI.lKan.items : S.live;
  } else if (S.luan && S.luan.lloji === "live") { it = S.luan.it; lista = S.luan.lista || S.live; }
  else return njofto(T("🟢 Guida: shko te Live dhe zgjidh një kanal"));
  if (!it) return;
  $("#zap").classList.add("fsh"); $("#osd").classList.add("fsh");
  GP = { it: it, lista: lista, plote: plote, i: 0, s: 0 };
  $("#gp").classList.remove("fsh");
  ngarkoGuidenPlote(); vizatoGuidenPlote();
}
function mbyllGuiden() {
  if (!GP) return;
  var plote = GP.plote; GP = null;
  $("#gp").classList.add("fsh");
  if (plote && ePlote() && S.luan && S.luan.lloji === "live") osdLive(true);
}
function ngarkoGuidenPlote() {
  var it = GP.it, pp = programetPlote(it);
  if (pp && pp.xml) return;   // guida XML i ka të gjitha
  if (!burimI(it) || !burimI(it).epg) return;
  S.epgP = S.epgP || {};
  var c = S.epgP[it.k]; if (c && tani() - c.t < 1800) return;
  GP.duke = true;
  burimI(it).epg(it, 40).then(function (l) { S.epgP[it.k] = { t: tani(), l: l || [] }; if (l && l.length) S.epgC[it.k] = { t: tani(), l: l.slice(0, 4) }; })
    .catch(function () { S.epgP[it.k] = { t: tani(), l: [] }; })
    .then(function () { if (GP && GP.it === it) { GP.duke = false; vizatoGuidenPlote(); } });
}
function vizatoGuidenPlote() {
  if (!GP) return;
  var it = GP.it, pp = programetPlote(it), l = pp ? pp.l : [], t = tani();
  GP.n = l.length; GP.i = Math.max(0, Math.min(GP.i, l.length - 1));
  $("#gp-logo").outerHTML = logoHtml(it.emri, it.logo, "o-logo").replace('class="o-logo', 'id="gp-logo" class="o-logo');
  $("#gp-emri").textContent = it.num + ". " + it.emri;
  $("#gp-burimi").textContent = pp ? pp.burim + " · " + l.length + (l.length === 1 ? T(" program") : T(" programe")) : "";
  $("#gp-ora").textContent = oraTani();
  // lista: dritare që mban të dukshëm programin e zgjedhur (titujt e ditëve zënë vend)
  var H = 790, rr = function (s) { var h = 0, out = [], dita = null; for (var j = s; j < l.length; j++) {
    var d = emerDite(l[j].fil), shto = (d !== dita ? 50 : 0) + 72; if (h + shto > H && j > s) break;
    h += shto; out.push({ j: j, dita: d !== dita ? d : null }); dita = d; } return out; };
  if (GP.i < GP.s) GP.s = GP.i;
  var dr = rr(GP.s); while (dr.length && dr[dr.length - 1].j < GP.i) { GP.s++; dr = rr(GP.s); }
  var h = "", kjS = kujtesatSet();
  if (!l.length) h = "<div class='gp-bosh'>" + (GP.duke ? T("Duke marrë guidën…") : T("S'ka guidë për këtë kanal.<br><br>Shto guidën te lista: Cilësimet → 📅 Guida (p.sh. <b>AL</b>).")) + "</div>";
  dr.forEach(function (r) {
    var p = l[r.j], eTani = p.fil <= t;
    if (r.dita) h += "<div class='gp-dita'>" + esc(r.dita) + "</div>";
    h += "<div class='gp-rr" + (eTani ? " tani" : "") + (r.j === GP.i ? " fokus" : "") + "'><div class='gp-o'>" + (eTani ? T("TANI") : ora(p.fil)) + "</div><div class='gp-t'>" + esc(p.tit) + "</div>" +
      (!eTani && kjS[idKujtese(it, p)] ? "<div style='flex:none;margin-left:12px;font-size:26px;font-weight:700;color:" + (r.j === GP.i ? "#0a7d2c" : "#3ddc84") + "'>✓ ⏰</div>" : "") + "</div>";
  });
  $("#gp-lista").innerHTML = h;
  var d = "", p = l[GP.i];
  if (p) {
    var eT = p.fil <= t, pct = Math.min(100, Math.max(0, (t - p.fil) / (p.mb - p.fil) * 100));
    d = "<h2>" + esc(p.tit) + "</h2><div class='gp-kur'>" + esc(emerDite(p.fil)) + " · " + ora(p.fil) + " – " + ora(p.mb) + " · " + kohezgjatje(p.mb - p.fil) + "</div>";
    d += eT ? T("<span class='gp-etiketa tani'>TANI · mbaron pas ") + kohezgjatje(p.mb - t) + "</span>" : T("<span class='gp-etiketa'>Fillon pas ") + kohezgjatje(p.fil - t) + "</span>";
    if (!eT) d += kjS[idKujtese(it, p)] ? "<span class='gp-etiketa' style='background:#1f7a3a;color:#fff;font-weight:700'>" + T("✓ ⏰ Kalon vetë te ky kanal në ") + ora(p.fil) + "</span>"
      : "<span class='gp-etiketa'>" + T("OK: ✓ kalo vetë te ky kanal kur fillon") + "</span>";
    if (p.kat) d += "<span class='gp-etiketa'>" + esc(p.kat) + "</span>";
    if (eT) d += "<div class='o-shirit'><i style='width:" + pct.toFixed(0) + "%'></i></div>";
    d += p.per ? "<div class='gp-per'>" + esc(p.per) + "</div>" : "<div class='gp-per bosh'>" + (GP.duke ? T("Duke marrë përshkrimin…") : T("S'ka përshkrim për këtë program.")) + "</div>";
  }
  $("#gp-det").innerHTML = d;
  $("#gp-ndihme").innerHTML = p && p.fil > t ? T("▲▼ programet · ◀ ▶ kanali tjetër · OK: ✓ / hiq kujtesën · <i class='ng ng-j'></i>/ Back: mbyll")
    : T("▲▼ programet · ◀ ▶ kanali tjetër · OK: shiko kanalin · <i class='ng ng-j'></i>/ Back: mbyll");
}
function tastGuida(k) {
  if (k === K.LART || k === K.POSHTE || k === K.CHUP || k === K.CHDN || k === K.PGUP || k === K.PGDN) {
    var d = k === K.LART ? -1 : k === K.POSHTE ? 1 : (k === K.CHUP || k === K.PGUP) ? -7 : 7;
    GP.i = Math.max(0, Math.min((GP.n || 1) - 1, GP.i + d)); return vizatoGuidenPlote();
  }
  if (k === K.MAJTAS || k === K.DJATHTAS) {
    var l = GP.lista || [], i = l.indexOf(GP.it); if (!l.length) return;
    GP.it = l[(i + (k === K.DJATHTAS ? 1 : -1) + l.length) % l.length]; GP.i = 0; GP.s = 0; GP.duke = false;
    ngarkoGuidenPlote(); return vizatoGuidenPlote();
  }
  if (k === K.OK) {
    var ppK = programetPlote(GP.it), pK = ppK && ppK.l[GP.i];
    if (pK && pK.fil > tani()) { ndryshoKujtesen(GP.it, pK); return vizatoGuidenPlote(); }   // program që s'ka filluar: ✓ kujtesë
    var it = GP.it, plote = GP.plote, lista = GP.lista; mbyllGuiden();
    if (plote && ePlote()) { if (it !== S.luan.it) { S.luan.it = it; S.luan.lista = lista; zapKanal(0); } else osdLive(true); return; }
    if (F.ekran === "live" && UI.lKan) { var p = UI.lKan.items.indexOf(it); if (p >= 0) { UI.lKan.i = p; UI.lKan.vizato(); vendosZone("kan"); } infoKanali(it); }
    if (!(S.luan && S.luan.it === it && L.luan())) luajLive(it, lista, false);
    return;
  }
  if (k === K.PRAPA || k === K.JESHIL || k === K.INFO) return mbyllGuiden();
  if (k === K.KUQ || k === K.VERDHE || k === K.BLU) { mbyllGuiden(); return veprimNgjyre(k); }
}
// ------------------------------------------------------------------ ⏰ kujtesat: ✓ te guida → kur fillon programi, kanali hapet vetë
// Ruhen në pajisje (edhe kur aplikacioni rihapet). 10 sekonda para kalimit del pyetja "Shko tani / Jo, qëndro".
var KJ = null;
function kujtesat() { var l = LS.get("kujtesat", []); return Array.isArray(l) ? l : []; }
function idKujtese(it, p) { return celesListe() + "|" + it.k + "|" + Math.round(p.fil); }
function kujtesatSet() { var o = {}; kujtesat().forEach(function (r) { o[r.id] = 1; }); return o; }
function ndryshoKujtesen(it, p) {
  var l = kujtesat(), id = idKujtese(it, p), para = l.length;
  l = l.filter(function (r) { return r.id !== id; });
  if (l.length !== para) { LS.set("kujtesat", l); njofto(T("⏰ Kujtesa u hoq"), 2500); return; }
  l.push({ id: id, lista: celesListe(), k: it.k, emri: it.emri, num: it.num, fil: p.fil, mb: p.mb, tit: p.tit });
  l.sort(function (a, b) { return a.fil - b.fil; });
  LS.set("kujtesat", l.slice(0, 50));
  njofto(T("✓ ⏰ Në ") + ora(p.fil) + T(" kalon vetë te ") + it.emri, 4000);
}
function kontrolloKujtesat() {
  if (document.hidden) return;
  var l = kujtesat(); if (!l.length) return;
  var t = tani(), aktive = l.filter(function (r) { return r && t < r.mb && t <= r.fil + 600; });   // programi mbaroi / TV-ja ishte fikur: hiqet
  if (aktive.length !== l.length) LS.set("kujtesat", aktive);
  if (KJ || DG || TS || TK || F.ekran === "forma" || !S.burim || !S.live || !S.live.length) return;   // pret derisa të mbyllet çfarë ke hapur
  var r = aktive.filter(function (x) { return t >= x.fil - 10; })[0]; if (!r) return;
  LS.set("kujtesat", aktive.filter(function (x) { return x.id !== r.id; }));
  nisKujtesen(r);
}
function nisKujtesen(r) {
  if (r.lista !== celesListe()) return njofto("⏰ " + r.tit + " · " + r.emri + T(" (në një listë tjetër)"), 8000);
  var it = null; S.live.forEach(function (x) { if (!it && x.k === r.k) it = x; });
  if (!it) return njofto("⏰ " + r.tit + T(" · kanali s'u gjet te lista"), 8000);
  if (S.luan && S.luan.lloji === "live" && S.luan.it === it && L.luan()) return njofto(T("⏰ Po fillon: ") + r.tit, 6000);
  KJ = { r: r, it: it, s: 10 };
  var tekst = function () { return "⏰ <b>" + esc(r.tit) + "</b><br>" + esc(it.num + ". " + it.emri) + "<br><br>" + T("Kalon vetë pas ") + KJ.s + T(" sekondash") ; };
  dialog(tekst(), [{ t: T("▶ Shko tani"), f: function () { var k = KJ; mbaroKJ(); if (k) shkoTeKanali(k.it); } }, { t: T("✖ Jo, qëndro këtu"), f: mbaroKJ }]);
  KJ.dg = DG;
  KJ.timer = setInterval(function () {
    if (!KJ) return;
    if (DG !== KJ.dg) return mbaroKJ();   // dialogu u mbyll me Back
    KJ.s--;
    if (KJ.s <= 0) return mbyllDialog(0);
    $("#dg-tekst").innerHTML = tekst();
  }, 1000);
}
function mbaroKJ() { if (KJ && KJ.timer) clearInterval(KJ.timer); KJ = null; }
function shkoTeKanali(it) {
  if (GP) mbyllGuiden();
  if (RV.hap) mbyllRendit();
  $("#zap").classList.add("fsh");
  if (S.luan && S.luan.lloji !== "live") {   // po shihje film/episod: ruhet pozicioni (vazhdon më vonë nga aty)
    ruajPozicionin(); L.ndalo(); S.luan = null;
    if (ePlote()) { document.body.classList.remove("plote"); $("#osd").classList.add("fsh"); }
  }
  if (ePlote() && S.luan && S.luan.lloji === "live") { S.luan.it = it; S.luan.lista = S.live; zapKanal(0); return; }
  F.tab = 0; shfaqEkran("live");
  var p = UI.lKan.items.indexOf(it);
  if (p >= 0) { UI.lKan.i = p; UI.lKan.vizato(); infoKanali(it); }
  vendosZone("kan");
  luajLive(it, p >= 0 ? UI.lKan.items : S.live, true);
}
function menaxhoKujtesat() {
  var l = kujtesat();
  if (!l.length) return njofto(T("⏰ S'ke kujtesa. Te guida (🟢) zgjidh një program që s'ka filluar dhe shtyp OK."), 5000);
  var b = l.slice(0, 8).map(function (r) {
    return { t: "🗑️ " + emerDite(r.fil) + " " + ora(r.fil) + " · " + r.tit + " · " + r.emri, f: function () {
      LS.set("kujtesat", kujtesat().filter(function (x) { return x.id !== r.id; })); njofto(T("⏰ Kujtesa u hoq"), 2500); vizatoCil(); } };
  });
  b.push({ t: T("Mbyll") });
  dialog(T("⏰ Kujtesat (OK mbi njërën për ta hequr)"), b, true);
}
setInterval(kontrolloKujtesat, 5000);
document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(kontrolloKujtesat, 3000); });

// ------------------------------------------------------------------ ⚽ njoftimet e ndeshjeve: kuti e vogël në cep, videoja s'ndalet
// Paneli dërgon ndeshjet e rëndësishme bashkë me kanalet AL/IT që i japin; njoftimi del vetëm kur klienti e ka kanalin në listë.
// Mesazhet e administratorit s'kanë lidhje me këtë (vazhdojnë si më parë).
var ND = { lista: [], m: "te_dyja", kan: null, ref: null, nisja: Date.now(), hapja: false, el: null, it: null, timer: 0 };
function ndeshjetNdezur() { return LS.get("ndeshjet_njoftim", true) !== false; }
function merrNdeshjet(d) {
  if (!d || !d.hasOwnProperty("ndeshjet")) return;   // paneli i vjetër
  var para = ND.lista.map(function (x) { return x.id; }).join(",");
  ND.lista = Array.isArray(d.ndeshjet) ? d.ndeshjet : []; ND.m = d.ndeshjet_m || "te_dyja"; ND.kan = null;
  if (ND.m === "fik") mbyllNdeshjen();
  if (para !== ND.lista.map(function (x) { return x.id; }).join(",")) rifreskoKatLive();   // 🏆 kategoria e ngjarjeve
}
// 🏠 1.8.3+: „Kanalet e mia” – kanalet e serverit familjar (PC-ja në shtëpi, përmes urës Oracle) si kategori më vete te Live.
// Vetëm te klientët që administratori i shënon te paneli. Lista e ofruesit s'preket (as numrat, as „Të gjitha”).
// Kur PC-ja e shtëpisë është e fikur, kategoria s'shfaqet; provohet përsëri çdo 10 minuta.
// LAN: kur administratori ka shkruar adresën e PC-së në shtëpi (p.sh. http://192.168.1.10:8000), TV-ja provon fillimisht atë
// (3 sekonda); nëse s'përgjigjet (TV s'është në shtëpi / PC-ja ndërroi IP), përdor urën Oracle si më parë.
var SH = { kfg: LS.get("shtepia", null), live: [], filma: [], epgTani: null, nr: 0, menyra: "" };
function shKfgOk(c) { return !!(c && typeof c === "object" && /^https?:\/\/[^\s\/]+/i.test(String(c.host || "")) && c.user && c.pass); }
function merrShtepine(d) {
  if (!d || !d.hasOwnProperty("shtepia")) return;   // paneli i vjetër
  var x = d.shtepia, c = shKfgOk(x) ? { host: String(x.host).replace(/\/+$/, ""), user: String(x.user), pass: String(x.pass), emri: String(x.emri || "").slice(0, 40),
    lan: /^https?:\/\/[^\s\/?#]+$/i.test(String(x.lan || "").replace(/\/+$/, "")) ? String(x.lan).replace(/\/+$/, "") : "", emri_f: String(x.emri_f || "").slice(0, 40) } : null;
  if (JSON.stringify(c) === JSON.stringify(shKfgOk(SH.kfg) ? SH.kfg : null)) return;
  SH.kfg = c; LS.set("shtepia", c);
  if (SH.live.length) rifreskoKatLive();   // p.sh. admini ndryshoi vetëm emrin e kategorisë
  ngarkoShtepine();
}
function ngarkoShtepine() {
  var nr = ++SH.nr, c = SH.kfg;
  function hiq() { SH.menyra = ""; if (SH.live.length || SH.filma.length) { SH.live = []; SH.filma = []; SH.epgTani = null; rifreskoKatLive(); } }
  if (!shKfgOk(c)) return hiq();
  if (!S.burim) return;   // ngarkohet pasi të hapet lista
  var lan = c.lan ? merr(c.lan + "/player_api.php?username=" + encodeURIComponent(c.user) + "&password=" + encodeURIComponent(c.pass), "json", 3)
    .then(function (d) { return !!(d && d.user_info && String(d.user_info.auth) === "1"); }).catch(function () { return false; }) : Promise.resolve(false);
  var b = null, ura = false;
  lan.then(function (ne) {
    if (nr !== SH.nr) throw new Error("vjeter");
    ura = !ne; b = new Xtream(ne ? c.lan : c.host, c.user, c.pass);
    return b.hyr();
  }).then(function () { return Promise.all([b.api("get_live_streams"), b.api("get_vod_streams").catch(function () { return []; })]); }).then(function (r) {
    if (nr !== SH.nr) return;
    SH.menyra = ura ? "ura" : "lan";
    var l = [], f = [];
    (Array.isArray(r[0]) ? r[0] : []).forEach(function (x, i) {
      if (!x || x.stream_id == null) return;
      l.push({ k: "h" + x.stream_id, sid: x.stream_id, num: +x.num || i + 1, emri: x.name || "", logo: x.stream_icon || "", kat: "sh", epg: x.epg_channel_id || "", sh: true, b: b });
    });
    (Array.isArray(r[1]) ? r[1] : []).forEach(function (x, i) {
      if (!x || x.stream_id == null) return;
      f.push({ k: "hv" + x.stream_id, sid: x.stream_id, num: i + 1, emri: x.name || x.title || "", logo: x.stream_icon || "", kat: "shf", ext: x.container_extension || "mp4", sh: true, film: true, ura: ura, b: b });
    });
    var gjurma = function (v) { return JSON.stringify(v.map(function (x) { return [x.k, x.emri, x.logo, x.num, x.ext, x.b && x.b.host]; })); };
    if (gjurma(l) !== gjurma(SH.live) || gjurma(f) !== gjurma(SH.filma)) {
      SH.live = l; SH.filma = f; rifreskoKatLive();
      var kz = UI.lKat && UI.lKat.items[UI.lKat.zgjedhur];
      if (kz && (kz.id === "sh" || kz.id === "shf")) zgjidhKatLive(UI.lKat.zgjedhur, true);
    }
    b.epgTani().then(function (m) { if (nr === SH.nr && m) { SH.epgTani = m; rivizato(); } k247Rifresko(true); });
  }).catch(function (e) { if (nr === SH.nr) hiq(); });
}
setInterval(function () { if (!document.hidden && S.burim && shKfgOk(SH.kfg)) ngarkoShtepine(); }, 10 * 60000);
function rifreskoKatLive() {
  if (!UI.lKat || !S.live || !S.live.length) return;
  var v = UI.lKat.items, idI = v[UI.lKat.i] && v[UI.lKat.i].id, idZ = v[UI.lKat.zgjedhur] && v[UI.lKat.zgjedhur].id, r = kategoriteLive();
  UI.lKat.items = r;
  r.forEach(function (k, j) { if (k.id === idI) UI.lKat.i = j; if (k.id === idZ) UI.lKat.zgjedhur = j; });
  if (UI.lKat.i >= r.length) UI.lKat.i = Math.max(0, r.length - 1);
  UI.lKat.vizato();
}
// ---- 📡 kategoritë „Tring” / „DigitAlb” (vetëm te klientët që zgjedh administratori) dhe 🖼 logot nga paneli
// Paneli dërgon emrat e kanaleve të çdo pakete (si epgNorm: „AL| Tring Sport 1 FHD” = „Tring Sport 1 HD”). Kategoritë e ofruesit
// s'preken; kur një kanal është disa herë (HD, FHD, backup…), del vetëm një herë.
// Logot: e administratorit → e guidës (kur ekziston) → e ofruesit → inicialet; kur njëra s'hapet, provohet tjetra.
var PK = { t: null, d: null, rev: 0, cache: {}, logo: LS.get("logot", null), logoDuke: false };
var PK_EMRAT = { t: "📡 Tring", d: "📡 DigitAlb" };
function pkBashkesi(l) { if (!Array.isArray(l)) return null; var s = {}; l.forEach(function (c) { s[String(c)] = 1; }); return s; }
function pkVendos(p) {   // t, d dhe kategoritë e reja (c1, c2…)
  (PK.ids || []).forEach(function (k) { PK[k] = null; });
  PK.t = PK.d = null; PK.ids = [];
  if (p) for (var k in p) if (p.hasOwnProperty(k) && /^(t|d|c\d{1,3})$/.test(k)) { PK[k] = pkBashkesi(p[k]); PK.ids.push(k); }
  PK.rev++; PK.cache = {};
}
// ---- 🗂 kategoritë nga paneli: emri, „vetëm logo”, fjalët kyçe dhe kategoritë e reja (radha)
var KATK = LS.get("kat", null) || { ui: {}, r: [] };
function katUi(id) { return (KATK.ui && KATK.ui[id]) || {}; }
function katEmri(id, def) { var e = katUi(id).e; return e ? String(e) : def; }
function pkIdet() { return ["t", "d"].concat((KATK.r || []).filter(function (x) { return /^c\d{1,3}$/.test(x); })); }
function merrKat(d) {
  if (!d || !d.hasOwnProperty("kat")) return;   // paneli i vjetër
  var k = d.kat && typeof d.kat === "object" ? d.kat : { ui: {}, r: [] };
  if (JSON.stringify(k) === JSON.stringify(LS.get("kat", null) || { ui: {}, r: [] })) return;
  LS.set("kat", k); KATK = { ui: k.ui || {}, r: k.r || [] }; PK.rev++; PK.cache = {};
  rifreskoKatLive();
}
function pkPaThekse(t) { return String(t || "").toLowerCase().replace(/ë/g, "e").replace(/ç/g, "c"); }
function pkFjalet(p) {   // fjalët kyçe të paketës (me presje) → listë
  var u = katUi("pk_" + p);
  return { fj: String(u.fj || "").split(",").map(function (x) { return pkPaThekse(x).replace(/^\s+|\s+$/g, ""); }).filter(Boolean), jo: pkBashkesi(u.jo) || {} };
}
pkVendos(LS.get("paketat", null));
function merrPaketat(d) {
  if (!d || !d.hasOwnProperty("paketat")) return;   // paneli i vjetër
  var p = d.paketat && typeof d.paketat === "object" ? d.paketat : null;
  if (JSON.stringify(p) === JSON.stringify(LS.get("paketat", null))) return;
  LS.set("paketat", p); pkVendos(p);
  rifreskoKatLive();
}
function pkCelesi(it) { return it.nk !== undefined ? it.nk : (it.nk = epgNorm(it.emri)); }
function pkPiket(e) {   // cili nga kopjet e të njëjtit kanal mbahet: HD > FHD > pa shenjë > SD > 4K > backup
  e = String(e || "").toUpperCase();
  if (/\b(BACKUP|BK|RAW)\b|\(B\)/.test(e)) return 0;
  if (/\b(UHD|4K)\b/.test(e)) return 1;
  if (/\bSD\b/.test(e)) return 2;
  if (/\b(FHD|1080P?)\b/.test(e)) return 4;
  if (/\b(HD|720P?)\b/.test(e)) return 5;
  return 3;
}
function kanaletPaketes(p) {
  var set = PK[p]; if (!set || !S.live) return [];
  var c = PK.cache[p]; if (c && c.ref === S.live && c.rev === PK.rev) return c.l;
  var me = {}, rendi = [], f = pkFjalet(p);
  S.live.forEach(function (it) {
    var k = pkCelesi(it); if (!k) return;
    if (!set[k]) {   // jo me dorë: hyn vetëm kur emri ka një nga fjalët kyçe (dhe administratori s'e ka hequr)
      if (!f.fj.length || f.jo[k]) return;
      var e = pkPaThekse(it.emri), ok = false;
      for (var i = 0; i < f.fj.length && !ok; i++) ok = e.indexOf(f.fj[i]) >= 0;
      if (!ok) return;
    }
    var x = me[k], pp = pkPiket(it.emri);
    if (!x) { me[k] = { it: it, p: pp }; rendi.push(k); } else if (pp > x.p) { x.it = it; x.p = pp; }
  });
  var l = rendi.map(function (k) { return me[k].it; });
  PK.cache[p] = { ref: S.live, rev: PK.rev, l: l };
  return l;
}
function pkBaza() { return String(PANELI || "").replace(/api\/pajisja$/, ""); }
function pkLogoUrl(c) {   // logo e administratorit sipas çelësit („++pkt”, „++kfav”…)
  var z = (PK.logo && PK.logo.z) || {}, u = z[c];
  return u ? (/^logot\//.test(u) ? pkBaza() + u : String(u)) : "";
}
function pkLogoKat(p) { return pkLogoUrl("++pk" + p); }   // logoja e kategorisë së paketës (Tring, DigitAlb, të rejat)
function aplikoLogot() {
  if (!S.live) return;
  var z = (PK.logo && PK.logo.z) || {}, a = (PK.logo && PK.logo.a) || {}, b = pkBaza();
  S.live.forEach(function (it) {
    if (it.lo === undefined) it.lo = it.logo || "";   // logoja e ofruesit
    var k = pkCelesi(it), u = z[k], l = [];
    if (u) l.push(/^logot\//.test(u) ? b + u : u);
    if (a[k]) l.push(a[k]);
    if (it.lo) l.push(it.lo);
    it.logo = l[0] || "";
    for (var i = 0; i + 1 < l.length; i++) if (l[i + 1] !== l[i] && !LOGO_RES[l[i]]) LOGO_RES[l[i]] = l[i + 1];
  });
}
function merrLogot(d) {
  if (!d || !d.hasOwnProperty("logot_v")) return;   // paneli i vjetër
  var v = d.logot_v || "";
  if (v === ((PK.logo && PK.logo.v) || "")) return;
  if (!v) { PK.logo = null; LS.set("logot", null); aplikoLogot(); ND.ng = null; rivizato(); if (UI.lKat) UI.lKat.vizato(); return; }
  if (PK.logoDuke) return;
  PK.logoDuke = true;
  var x = new XMLHttpRequest();
  x.open("GET", pkBaza() + "api/logot", true);
  x.timeout = 30000;
  x.onload = function () {
    PK.logoDuke = false;
    var r = null; try { r = JSON.parse(x.responseText); } catch (e) {}
    if (!r || x.status !== 200) return;
    PK.logo = { v: r.v || v, z: r.z || {}, a: r.a || {} };
    LS.set("logot", PK.logo);
    aplikoLogot(); ND.ng = null; rivizato(); if (UI.lKat) UI.lKat.vizato();   // edhe logot e kategorive (📡)
    if (UI.lKan && F.ekran === "live") infoKanali(UI.lKan.tani());
  };
  x.onerror = x.ontimeout = function () { PK.logoDuke = false; };
  x.send();
}
function hartoNdeshjet() {   // ndeshja (indeksi) -> kanali i parë i listës së klientit, sipas ID-së së guidës ose emrit
  if (ND.kan && ND.ref === S.live) return ND.kan;
  var kan = {}, ids = {}, emrat = {};
  ND.lista.forEach(function (n, j) {
    (n.k || []).forEach(function (x) {
      if (x.i) { var a = String(x.i).toLowerCase(); (ids[a] = ids[a] || []).push(j); }
      var e = epgNorm(x.e); if (e) (emrat[e] = emrat[e] || []).push(j);
    });
  });
  (S.live || []).forEach(function (it) {
    var l = (it.epg && ids[String(it.epg).toLowerCase()]) || emrat[epgNorm(it.emri)];
    if (l) l.forEach(function (j) { if (!kan[j]) kan[j] = it; });
  });
  ND.kan = kan; ND.ref = S.live;
  return kan;
}
function kutiaNdeshjes() {
  if (ND.el) return ND.el;
  var d = document.createElement("div");
  d.id = "ndeshja";
  d.style.cssText = "position:absolute;top:36px;right:44px;width:600px;z-index:22;background:rgba(8,12,20,0.93);border:3px solid #3ddc84;" +
    "border-radius:18px;padding:18px 24px;font-size:25px;line-height:1.4;color:#fff;box-shadow:0 10px 40px rgba(0,0,0,0.7);display:none";
  ($("#skena") || document.body).appendChild(d);
  ND.el = d;
  return d;
}
function shfaqNdeshjen(html, it, ms) {
  var d = kutiaNdeshjes(); d.innerHTML = html; d.style.display = "block"; ND.it = it;
  clearTimeout(ND.timer); ND.timer = setTimeout(mbyllNdeshjen, ms || 12000);
}
function mbyllNdeshjen() { clearTimeout(ND.timer); ND.it = null; if (ND.el) ND.el.style.display = "none"; }
function kontrolloNdeshjet() {
  if (document.hidden || ND.it || !ND.lista.length || ND.m === "fik" || !ndeshjetNdezur()) return;
  if (KJ || DG || TS || TK || GP || F.ekran === "forma" || !S.burim || !S.live || !S.live.length) return;   // pret derisa të mbyllet çfarë ke hapur
  if (!$("#fillimi").classList.contains("fsh") || (document.activeElement && document.activeElement.tagName === "INPUT")) return;
  var t = tani(), kan = hartoNdeshjet(), pare = LS.get("ndeshjet_pare", []), i, n, it;
  if (!Array.isArray(pare)) pare = [];
  if (ND.m !== "hapja") {   // 5 minuta para fillimit (ose deri 10 minuta pasi ka filluar), një herë për ndeshje
    for (i = 0; i < ND.lista.length; i++) {
      n = ND.lista[i]; it = kan[i];
      if (!it || t < n.f - 300 || t > n.f + 600 || pare.indexOf(n.id) >= 0) continue;
      pare.push(n.id); LS.set("ndeshjet_pare", pare.slice(-100));
      if (S.luan && S.luan.lloji === "live" && S.luan.it === it && L.luan()) continue;   // po e shikon tashmë
      ND.hapja = true;
      shfaqNdeshjen("<div style='font-size:22px;color:#3ddc84;font-weight:700'>" + esc(n.s || "⚽") + " " + (t >= n.f ? T("Ka filluar · ") : T("Fillon në ")) + ora(n.f) + " · " + esc(T(n.g || "")) + "</div>" +
        "<div style='font-size:30px;font-weight:800;margin:6px 0'>" + esc(n.t) + "</div>" +
        "<div>📺 " + esc(it.num + ". " + it.emri) + "</div>" +
        "<div style='margin-top:10px;font-size:21px;color:#9aa4b8'>" + T("OK: shiko · Back: mbyll") + "</div>", it, 12000);
      return;
    }
  }
  if (!ND.hapja) {   // kur hapet aplikacioni (një herë): ndeshjet e sotme; me „vetëm kur fillon”: vetëm ato që po luhen tani
    ND.hapja = true;
    if (Date.now() - ND.nisja > 5 * 60000) return;
    var sot = new Date().toDateString(), r = [], vetemLive = ND.m === "fillimi";
    ND.lista.forEach(function (x, j) {
      if (!kan[j] || x.m <= t) return;
      if (S.luan && S.luan.lloji === "live" && S.luan.it === kan[j]) return;   // po e shikon tashmë
      var live = t >= x.f;   // po luhet, edhe nëse ka nisur dje (ato që fillojnë së shpejti i njofton kutia e fillimit)
      if (vetemLive ? live : (live || new Date(x.f * 1000).toDateString() === sot)) r.push(j);
    });
    if (!r.length) return;
    var teGjithaFut = r.every(function (j) { return !ND.lista[j].s || ND.lista[j].s === "⚽"; });
    var h = "<div style='font-size:24px;color:#3ddc84;font-weight:800;margin-bottom:4px'>" + (vetemLive ? T("🔴 Po luhet tani") : teGjithaFut ? T("⚽ Ndeshjet e sotme") : T("🏆 Sporti sot në TV")) + "</div>";
    r.slice(0, 4).forEach(function (j) {
      var x = ND.lista[j];
      h += "<div style='margin:8px 0 0'><b>" + (t >= x.f ? "<span style='color:#ff4d4d'>● LIVE</span>" : ora(x.f)) + "</b> " + (teGjithaFut ? "" : esc(x.s || "⚽") + " ") + esc(x.t) +
        "<div style='font-size:21px;color:#c8d0e0'>📺 " + esc(kan[j].num + ". " + kan[j].emri) + "</div></div>";
    });
    if (r.length > 4) h += "<div style='font-size:21px;color:#9aa4b8;margin-top:6px'>+" + (r.length - 4) + T(" të tjera") + "</div>";
    h += "<div style='margin-top:10px;font-size:21px;color:#9aa4b8'>" + (r.length > 1 ? T("OK: shiko të parën · Back: mbyll") : T("OK: shiko · Back: mbyll")) + "</div>";
    shfaqNdeshjen(h, kan[r[0]], 14000);
  }
}
setInterval(kontrolloNdeshjet, 5000);

// ---- 🏆 kategoria „Eventet sportive” te Live: ndeshjet e sotme/nesërme me kanalin e klientit, në çdo kohë.
// OK: po luhet → hapet kanali · s'ka filluar → ⏰ kujtesë (si te guida: kur fillon, kalon vetë te kanali).
function kanR(it) { return it && it.nd ? it.it : it; }
function ngjarjetLive() {
  if (!ND.lista.length || !S.live || !S.live.length) return null;   // edhe me njoftimet e fikura nga administratori (lista vjen vetëm kur ka)
  if (ND.ng && ND.ngRef === ND.lista && ND.ngLive === S.live && ND.ngT > tani() - 60) return ND.ng;
  var kan = hartoNdeshjet(), t = tani(), r = [];
  ND.lista.forEach(function (n, j) {
    var it = kan[j];
    if (it && n.m > t) r.push({ nd: n, it: it, k: "nd|" + n.id, num: it.num, emri: it.emri, logo: it.logo, kat: "nd" });
  });
  r.sort(function (a, b) { return a.nd.f - b.nd.f; });
  ND.ng = r; ND.ngRef = ND.lista; ND.ngLive = S.live; ND.ngT = tani();
  return r;
}
function ditaNgjarjes(f) {
  var d = new Date(f * 1000), s = new Date(); s.setHours(0, 0, 0, 0); var x = new Date(d.getTime()); x.setHours(0, 0, 0, 0);
  var n = Math.round((x - s) / 864e5);
  return n === 0 ? T("Sot") : n === 1 ? T("Nesër") : n === -1 ? T("Dje") : "";
}
function kaKujtese(x) { return !!kujtesatSet()[idKujtese(x.it, { fil: x.nd.f })]; }
function rreshtNgjarje(x, fokus, zgj) {
  var n = x.nd, live = tani() >= n.f, kj = !live && kaKujtese(x);
  return '<div class="rresht' + (fokus ? " fokus" : "") + (zgj ? " zgjedhur" : "") + '">' +
    '<div class="nr" style="width:84px;font-size:23px">' + (live ? "" : ora(n.f)) + "</div>" + logoHtml(x.it.emri, x.it.logo, "logo-v") +
    '<div class="tekst"><div class="emri">' + esc((n.s || "⚽") + " " + n.t) + '</div><div class="dyte">' + esc((ditaNgjarjes(n.f) ? ditaNgjarjes(n.f) + " · " : "") + T(n.g || "") + " · " + x.it.num + ". " + x.it.emri) + "</div></div>" +
    (live ? '<div class="live-shenje">● LIVE</div>' : "") + (kj ? '<div class="yll">⏰</div>' : "") + "</div>";
}
function infoNgjarje(x) {
  var n = x.nd, live = tani() >= n.f, kj = !live && kaKujtese(x);
  return "<h2>" + esc((n.s || "⚽") + " " + n.t) + "</h2><div class='kat-e'>" + esc(T(n.g || "")) + "</div>" +
    "<div class='prog'><div class='ora-p'>" + (live ? T("● LIVE · filloi në ") + ora(n.f) : esc(ditaNgjarjes(n.f)) + " " + ora(n.f)) + "</div>" +
    "<div class='tit'>📺 " + esc(x.it.num + ". " + x.it.emri) + "</div>" +
    "<div class='per'>" + (live ? T("OK: shiko tani") : kj ? T("⏰ Kujtesa është vendosur: kur të fillojë, kalon vetë te kanali. OK: hiqe") : T("OK: ⏰ më kujto kur të fillojë (kalon vetë te kanali)")) + "</div></div>";
}
function okNgjarje(x) {
  var n = x.nd, it = x.it;
  if (tani() >= n.f - 300) {   // po luhet (ose fillon pas pak): hape kanalin; OK i dytë: ekran i plotë
    if (S.luan && S.luan.it === it && L.luan()) return hyrPlote();
    return luajLive(it, S.live, false);
  }
  ndryshoKujtesen(it, { fil: n.f, mb: n.m, tit: (n.s || "⚽") + " " + n.t });
  UI.lKan.vizato(); infoKanali(x);
}

function zgjidhListen() {
  if (S.listat.length) return ngjyraListat();
  dialog(T("Cilën listë do të hapësh?"), S.listat.slice(0, 5).map(function (l, i) {
    return { t: (i === S.aktive ? "✔ " : "") + (l.paneli ? "🔒 " : "") + l.emri, f: function () { S.aktive = i; LS.set("aktive", i); ngarkoListen(); } };
  }));
}
function fshiListen() {
  var l = S.listat[S.aktive]; if (!l) return;
  if (l.paneli) return njofto(T("🔒 Këtë listë e menaxhon administratori"), 3500);
  dialog(T("Ta fshij listën „") + esc(l.emri) + T("“?"), [{ t: T("🗑️ Po, fshije"), f: function () {
    S.listat.splice(S.aktive, 1); S.aktive = 0; LS.set("listat", S.listat); LS.set("aktive", 0);
    if (S.listat.length) ngarkoListen(); else hapForme(-1);
  } }, { t: T("Jo") }]);
}

// ---- FORMA (shto/ndrysho listë)
var FM = { idx: -1, lloji: "xtream", fokus: 0 };
function hapForme(idx) {
  if (idx >= 0 && S.listat[idx] && S.listat[idx].paneli) return njofto(T("🔒 Këtë listë e menaxhon administratori"), 3500);
  if (!LEJO_SHTIM) {
    if (S.listat.length) return njofto(T("🔒 Listat i cakton administratori"), 3500);
    return hapPritjen();
  }
  FM.pritje = false; document.body.classList.remove("pritje");
  FM.idx = idx;
  var l = idx >= 0 ? S.listat[idx] : null;
  FM.lloji = l ? l.lloji : "xtream";
  $("#f-titull").textContent = l ? T("Ndrysho listën") : (S.listat.length ? T("Shto listë të re") : T("Mirë se erdhe! Shto listën e parë"));
  $("#f-emri").value = l ? l.emri : (S.listat.length ? "" : T("Abonimi"));
  $("#f-host").value = l && l.host || ""; $("#f-user").value = l && l.user || ""; $("#f-pass").value = l && l.pass || ""; $("#f-m3u").value = l && l.m3u || "";
  $("#f-epg").value = l && l.epg || "";
  $("#f-gabim").textContent = "";
  $("#f-id").innerHTML = PANELI ? T("📺 ID e këtij TV: <b>") + esc(idPajisjes()) + T("</b> · Çelësi: <b>") + esc(celesiPajisjes()) + "</b>" +
    (S.listat.length ? "" : T("<br><small>Nëse administratori ta dërgon listën, ajo hapet vetë këtu.</small>")) : "";
  $("#fillimi").classList.add("fsh");
  shfaqEkran("forma"); vendosZone("forma");
  FM.fokus = l ? 0 : 2; vizatoForme();
}
function hapPritjen() {   // TV pa listë: ID + çelësi, pret që administratori t'i caktojë listën
  FM.pritje = true; FM.idx = -1; FM.fokus = 0;
  document.body.classList.add("pritje");
  $("#f-titull").textContent = T("Mirë se erdhe në Snow IPTV!");
  $("#f-gabim").textContent = "";
  $("#f-id").innerHTML = T("📺 ID e këtij TV: <b>") + esc(idPajisjes()) + T("</b> · Çelësi: <b>") + esc(celesiPajisjes()) + "</b>" +
    T("<br><small>Jepja këto administratorit. Sapo të ta caktojë listën, ajo hapet vetë këtu.</small>");
  $("#fillimi").classList.add("fsh");
  shfaqEkran("forma"); vendosZone("forma");
  vizatoForme();
}
function fushatForme() {
  if (FM.pritje) return ["gjuha"];
  var f = ["emri", "lloji"].concat(FM.lloji === "xtream" ? ["host", "user", "pass"] : ["m3u"]).concat(["epg", "ruaj", "anulo"]);
  if (!S.listat.length && FM.idx < 0) { f.pop(); f.push("gjuha"); }   // lista e parë: pa "Anulo", me 🌐
  return f;
}
function vizatoForme() {
  var f = fushatForme(), z = f[FM.fokus];
  $("#f-lloji").textContent = FM.lloji === "xtream" ? T("◀  Xtream Codes (server + përdorues + fjalëkalim)  ▶") : T("◀  Link M3U  ▶");
  document.querySelectorAll("#m-forma .fusha").forEach(function (el) {
    var k = el.dataset.f;
    el.style.display = FM.pritje || (el.classList.contains("x") && FM.lloji !== "xtream") || (el.classList.contains("m") && FM.lloji !== "m3u") ? "none" : "";
    el.classList.toggle("fokus", k === z);
  });
  var bg = $("#m-forma .buton[data-f='gjuha']"); if (bg) bg.textContent = GJ === "en" ? "🌐 Shqip" : "🌐 English";
  document.querySelectorAll("#m-forma .buton").forEach(function (el) {
    el.style.display = f.indexOf(el.dataset.f) >= 0 ? "" : "none";
    el.classList.toggle("fokus", el.dataset.f === z);
  });
}
function ndajLinkun(t) {   // "http://host:port/get.php?username=U&password=P&type=..." -> {host, user, pass}
  try {
    var m = t.match(/^(https?:\/\/[^\/?#]+)/i), u = t.match(/[?&]username=([^&]+)/i), p = t.match(/[?&]password=([^&]+)/i);
    if (m && u && p) return { host: m[1], user: decodeURIComponent(u[1]), pass: decodeURIComponent(p[1]) };
  } catch (e) {}
  return null;
}
function ruajForme() {
  if (FM.pritje || !LEJO_SHTIM) return;
  var l = { emri: $("#f-emri").value.trim() || T("Lista"), lloji: FM.lloji };
  var epg = $("#f-epg").value.trim(); if (epg) l.epg = epg.slice(0, 1000);
  if (FM.lloji === "xtream") {
    var host = $("#f-host").value.trim(), nd = ndajLinkun(host);
    if (nd) { host = nd.host; $("#f-user").value = nd.user; $("#f-pass").value = nd.pass; }
    if (host && !/^https?:\/\//i.test(host)) host = "http://" + host;
    host = host.replace(/\/(player_api\.php|get\.php|c)?\/?(\?.*)?$/i, "").replace(/\/+$/, "");
    l.host = host; l.user = $("#f-user").value.trim(); l.pass = $("#f-pass").value.trim();
    if (!l.host || !l.user || !l.pass) { $("#f-gabim").textContent = T("Plotëso serverin, përdoruesin dhe fjalëkalimin."); return; }
  } else {
    var m = $("#f-m3u").value.trim();
    if (m && !/^https?:\/\//i.test(m)) m = "http://" + m;
    var nd2 = ndajLinkun(m);
    if (nd2 && /get\.php/i.test(m)) { l.lloji = "xtream"; l.host = nd2.host; l.user = nd2.user; l.pass = nd2.pass; njofto(T("Linku u kthye në Xtream (me guidë, filma e seriale)")); }
    else { l.m3u = m; if (!m) { $("#f-gabim").textContent = T("Shkruaj linkun M3U."); return; } }
  }
  $("#f-gabim").textContent = T("Duke u lidhur…");
  var b = l.lloji === "xtream" ? new Xtream(l.host, l.user, l.pass) : new M3U(l.m3u);
  b.hyr().then(function () {
    if (FM.idx >= 0) S.listat[FM.idx] = l; else { S.listat.push(l); FM.idx = S.listat.length - 1; }
    S.aktive = FM.idx; LS.set("listat", S.listat); LS.set("aktive", S.aktive);
    ngarkoListen();
  }).catch(function (e) { $("#f-gabim").textContent = "⚠️ " + e.message; });
}

// ------------------------------------------------------------------ ngarkimi i listës
function ngarkoListen() {
  var l = S.listat[S.aktive];
  if (!l) return hapForme(-1);
  FM.pritje = false; document.body.classList.remove("pritje");
  L.ndalo(); S.luan = null; document.body.classList.remove("plote");
  $("#fillimi").classList.remove("fsh"); $("#fillimi-tekst").textContent = T("Duke ngarkuar „") + l.emri + T("“…");
  $("#lista-emri").textContent = l.emri;
  S.burim = l.lloji === "xtream" ? new Xtream(l.host, l.user, l.pass) : new M3U(l.m3u);
  S.epgC = {}; S.epgP = {}; S.epgTani = null; S.vodPrit = S.serPrit = false; S.vod = []; S.ser = []; VG.nr++; VG.vod = VG.ser = null;
  GX.nr++; GX.prog = {}; GX.harta = {}; GX.n = 0; GX.urls = []; GX.duke = false; GX.gjendja = "";
  ngarkoFav();
  S.burim.hyr().then(function () { return S.burim.ngarko(); }).then(function (D) {
    if (CIL.fshihTeRritur) {
      var ter = function (kat) { var s = {}; kat.forEach(function (k) { if (TE_RRITUR.test(k.emri)) s[k.id] = 1; }); return s; };
      var a = ter(D.liveKat), b = ter(D.vodKat), c = ter(D.serKat);
      D.liveKat = D.liveKat.filter(function (k) { return !a[k.id]; }); D.live = D.live.filter(function (x) { return !a[x.kat] && !TE_RRITUR.test(x.emri); });
      D.vodKat = D.vodKat.filter(function (k) { return !b[k.id]; }); D.vod = D.vod.filter(function (x) { return !b[x.kat]; });
      D.serKat = D.serKat.filter(function (k) { return !c[k.id]; }); D.ser = D.ser.filter(function (x) { return !c[x.kat]; });
    }
    for (var k in D) S[k] = D[k];
    aplikoLogot();
    $("#fillimi").classList.add("fsh");
    nisUI();
    nisGuiden(false);
    S.burim.epgTani().then(function (m) { if (m) { S.epgTani = m; rivizato(); infoKanali(UI.lKan.tani()); } k247Rifresko(true); });
    SH.live = []; SH.filma = []; SH.epgTani = null; ngarkoShtepine();   // 🏠 kanalet e shtëpisë (nëse administratori t'i ka dhënë)
    var sk = skadimiListes(); if (sk && sk.skadon !== PN.skRaport) setTimeout(pyetPanelin, 2500);   // paneli mëson datën e skadimit
  }).catch(function (e) {
    $("#fillimi").classList.add("fsh");
    dialog(T("⚠️ Lista „") + esc(l.emri) + T("“ nuk u ngarkua.<br><small>") + esc(e.message) + "</small>",
      [{ t: T("↻ Provo përsëri"), f: ngarkoListen }].concat(LEJO_SHTIM && !l.paneli ? [{ t: T("⚙️ Ndrysho listën"), f: function () { hapForme(S.aktive); } }] : [])
        .concat(S.listat.length > 1 ? [{ t: T("📋 Listë tjetër"), f: zgjidhListen }] : []));
  });
}
// filmat/serialet e Xtream ngarkohen herën e parë që duhen (skeda, kërkimi, telefoni)
var VG = { vod: null, ser: null, nr: 0 };
function vodGati(lloji) { return !S.burim || !S[lloji + "Prit"]; }
function sigurojVod(lloji) {
  if (vodGati(lloji)) return Promise.resolve(true);
  if (VG[lloji]) return VG[lloji];
  var nr = VG.nr, ser = lloji === "ser";
  ngarkim(true); njofto(ser ? T("🎞️ Duke ngarkuar serialet…") : T("🎬 Duke ngarkuar filmat…"), 120000);
  VG[lloji] = S.burim.ngarkoVod(lloji).then(function (l) {
    if (nr !== VG.nr) return false;
    var kat = S[lloji + "Kat"];
    if (CIL.fshihTeRritur) { var b = {}; kat.forEach(function (k) { if (TE_RRITUR.test(k.emri)) b[k.id] = 1; }); l = l.filter(function (x) { return !b[x.kat]; }); }
    S[lloji] = l; S[lloji + "Prit"] = false; VG[lloji] = null; l = null;
    ngarkim(false); $("#njoftim").classList.add("fsh");
    var lk = ser ? UI.sKat : UI.vKat, zona = F.zona;
    lk.vendos(kategoriteVod(S[lloji], kat), 0); zgjidhKatVod(lloji, 0);
    if (zona === (ser ? "skat" : "vkat") || zona === (ser ? "srr" : "vrr")) vendosZone(zona);
    if (F.ekran === "kerko" && $("#k-input").value.trim().length >= 2) kerko($("#k-input").value);
    return true;
  }).catch(function (e) {
    if (nr !== VG.nr) return false;
    VG[lloji] = null; ngarkim(false);
    njofto((ser ? T("⚠️ Serialet s'u ngarkuan: ") : T("⚠️ Filmat s'u ngarkuan: ")) + ((e && e.message) || e), 5000);
    return false;
  });
  return VG[lloji];
}
function nisUI() {
  UI.lKat.vendos(kategoriteLive(), 0);
  var katRuajtur = LS.get("katLive_" + celesListe(), "*"), ki = 0;
  UI.lKat.items.forEach(function (k, i) { if (k.id === katRuajtur) ki = i; });
  UI.lKat.i = ki; zgjidhKatLive(ki);
  UI.vKat.vendos(kategoriteVod(S.vod, S.vodKat), 0); zgjidhKatVod("vod", 0);
  UI.sKat.vendos(kategoriteVod(S.ser, S.serKat), 0); zgjidhKatVod("ser", 0);
  vizatoCil();
  var tabi = S.live.length ? "live" : (S.vod.length || S.vodPrit) ? "vod" : "ser";
  shfaqEkran(tabi); F.tab = TABET.indexOf(tabi);
  vendosZone(tabi === "live" ? "kan" : tabi === "vod" ? "vrr" : "srr");
  // kanali i fundit
  var f = LS.get("fundit_" + celesListe(), null);
  if (f && tabi === "live") {
    var p = UI.lKan.items.findIndex(function (x) { return x.k === f; });
    if (p < 0) { UI.lKat.i = iKatGjitha(); zgjidhKatLive(UI.lKat.i); p = UI.lKan.items.findIndex(function (x) { return x.k === f; }); }
    if (p >= 0) { UI.lKan.i = p; UI.lKan.vizato(); infoKanali(UI.lKan.tani()); if (CIL.nisFundit) luajLive(UI.lKan.tani(), UI.lKan.items, false); }
  }
}

// ------------------------------------------------------------------ dialog, njoftim, ora
var DG = null;
function dialog(tekst, butonat, vertikal) {
  DG = { b: butonat && butonat.length ? butonat : [{ t: "OK" }], i: 0 };
  if (vertikal) $("#dg-butonat").classList.add("vertikal"); else $("#dg-butonat").classList.remove("vertikal");
  $("#dg-tekst").innerHTML = tekst;
  vizatoDialog();
  $("#dialog").classList.remove("fsh");
}
function vizatoDialog() {
  $("#dg-butonat").innerHTML = DG.b.map(function (b, i) { return '<div class="buton' + (i ? " dyte" : "") + (i === DG.i ? " fokus" : "") + '">' + esc(b.t) + "</div>"; }).join("");
}
function mbyllDialog(i) {
  var b = DG && i != null ? DG.b[i] : null;
  DG = null; $("#dialog").classList.add("fsh");
  if (b && b.f) b.f();
  if (MQ.length) setTimeout(shfaqMesazhet, 400);
}
var njTimer = null;
function njofto(t, ms) { var n = $("#njoftim"); n.textContent = t; n.classList.remove("fsh"); clearTimeout(njTimer); njTimer = setTimeout(function () { n.classList.add("fsh"); }, ms || 2500); }
function oraTani() { var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
function vizatoOraPersistente() {
  var e = $("#ora-persistente"); if (!e) return;
  var ce = oraCepiTani().id;
  var cepe = ["djathtas-lart", "majtas-lart", "djathtas-poshte", "majtas-poshte"];
  for (var i = 0; i < cepe.length; i++) e.classList.remove("ora-cep-" + cepe[i]);
  e.classList.add("ora-cep-" + ce);
  var shfaq = !!(CIL && CIL.oraEkrani && document.body.classList.contains("plote") && S.luan);
  if (shfaq) { e.textContent = oraTani(); document.body.classList.add("ora-aktiv"); }
  else document.body.classList.remove("ora-aktiv");
}
setInterval(function () { $("#ora").textContent = oraTani(); if (!$("#osd").classList.contains("fsh")) $("#o-ora").textContent = oraTani(); vizatoOraPersistente(); if (GP) vizatoGuidenPlote(); }, 15000);
setInterval(function () {   // OSD-ja rifreskohet ndërsa duket
  if ($("#osd").classList.contains("fsh") || !S.luan || kerkimCak != null) return;
  if (S.luan.lloji === "live") osdLive(false); else osdVod(false);
}, 1000);
setInterval(function () { if (S.burim && !document.hidden) S.burim.epgTani().then(function (m) { if (m) { S.epgTani = m; rivizato(); } K247.koha = 0; k247Rifresko(true); }); }, 5 * 60000);
setInterval(function () { if (S.burim && !document.hidden && GX.urls.length && !GX.duke && tani() - GX.koha > 6 * 3600) nisGuiden(true); }, 10 * 60000);

// ------------------------------------------------------------------ numrat (shko te kanali me numër)
var NR = { t: "", timer: null };
function shtypNumer(d) {
  if (!S.live.length) return;
  NR.t = (NR.t + d).slice(-4);
  $("#numri").textContent = NR.t; $("#numri").classList.remove("fsh");
  clearTimeout(NR.timer);
  NR.timer = setTimeout(function () {
    var n = +NR.t; NR.t = ""; $("#numri").classList.add("fsh");
    var it = S.live.filter(function (x) { return x.num === n; })[0];
    if (!it) return njofto(T("S'ka kanal me numrin ") + n);
    if (document.body.classList.contains("plote")) { S.luan.lista = S.live; S.luan.it = it; zapKanal(0); return; }
    shfaqEkran("live"); F.tab = 0; UI.lKat.i = iKatGjitha(); zgjidhKatLive(UI.lKat.i);
    UI.lKan.i = S.live.indexOf(it); UI.lKan.vizato(); vendosZone("kan"); infoKanali(it);
    luajLive(it, S.live, false);
  }, 1500);
}

// ------------------------------------------------------------------ telekomanda
var K = { MAJTAS: 37, LART: 38, DJATHTAS: 39, POSHTE: 40, OK: 13, PRAPA: 10009, CHUP: 427, CHDN: 428, PP: 10252, PLAY: 415, PAUZE: 19, STOP: 413,
  FF: 417, RW: 412, KUQ: 403, JESHIL: 404, VERDHE: 405, BLU: 406, INFO: 457, DONE: 65376, CANCEL: 65385, PGUP: 33, PGDN: 34 };
function regjistroTastet() {
  if (!window.tizen || !tizen.tvinputdevice) return;
  ["ChannelUp", "ChannelDown", "MediaPlayPause", "MediaPlay", "MediaPause", "MediaStop", "MediaFastForward", "MediaRewind",
    "ColorF0Red", "ColorF1Green", "ColorF2Yellow", "ColorF3Blue", "Info", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
    .forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) {} });
}
function dilNgaApp() {
  dialog(T("Të dalësh nga Snow IPTV?"), [{ t: T("Po, dil"), f: function () {
    L.ndalo();
    try { tizen.application.getCurrentApplication().exit(); } catch (e) { njofto(T("(në shfletues s'mund të dalë)")); }
  } }, { t: T("Jo") }]);
}

// OK i mbajtur gjatë = ⭐ (vetëm kur televizori dërgon edhe "keyup")
var OKG = { kaKeyup: false, timer: null, gjate: false };

// ------------------------------------------------------------------ Filmat: renditja (dropdown)
var RV = { hap: false, i: 0 };
var RV_LLOJET = [
  { id: "data", sh: "Më të rejat", t: "📅 Sipas datës (më të rejat)" },
  { id: "alfa", sh: "A–Z", t: "🔤 Sipas alfabetit (A–Z)" },
  { id: "vl", sh: "Vlerësimi", t: "⭐ Sipas vlerësimit" }
];
function renditjaVod() { var m = LS.get("rendit_vod", "data"); return RV_LLOJET.some(function (x) { return x.id === m; }) ? m : "data"; }
function renditVod(l) {
  var m = renditjaVod(), v = l.map(function (x, i) { return { x: x, i: i }; }), f;
  if (m === "alfa") {
    // alfabeti shqip: Ç pas C, Ë pas E (edhe kur pajisja s'ka rregullat e shqipes) – "\uffff" renditet pas çdo shkronje
    v.forEach(function (o) { o.c = String(o.x.emri || "").toLowerCase().replace(/ç/g, "c\uffff").replace(/ë/g, "e\uffff"); });
    var col = null; try { col = new Intl.Collator("sq", { numeric: true, sensitivity: "base" }); } catch (e) {}
    f = col ? function (a, b) { return col.compare(a.c, b.c) || a.i - b.i; }
            : function (a, b) { return a.c < b.c ? -1 : a.c > b.c ? 1 : a.i - b.i; };
  } else if (m === "vl") {
    var nr = function (x) { var n = parseFloat(x.vl); return isNaN(n) ? -1 : n; };
    f = function (a, b) { return nr(b.x) - nr(a.x) || a.i - b.i; };
  } else f = function (a, b) { return (b.x.sh || 0) - (a.x.sh || 0) || a.i - b.i; };   // pa datë (M3U): rendi i listës
  v.sort(f);   // a.i e mban renditjen të qëndrueshme edhe në Chromium të vjetër
  return v.map(function (o) { return o.x; });
}
function ndertoRendit() {
  if ($("#rendit-btn")) return;
  var st = document.createElement("style");
  st.textContent = "#m-vod .rrjete-kol{position:relative}#v-titull{padding-right:330px}" +
    "#rendit-btn{position:absolute;right:20px;top:10px;font-size:22px;padding:8px 18px;border-radius:10px;background:#1e2638;color:#e8ecf4;border:3px solid transparent;white-space:nowrap;cursor:pointer;z-index:6}" +
    "#rendit-btn.fokus{background:#4fc3f7;color:#000;border-color:#fff}" +
    "#rendit-menu{position:absolute;right:20px;top:62px;min-width:400px;background:#121826;border:3px solid #2c3550;border-radius:14px;padding:8px;box-shadow:0 10px 40px rgba(0, 0, 0, 0.8);z-index:7}" +
    "#rendit-menu.fsh{display:none}.rm-r{font-size:24px;padding:12px 18px;border-radius:10px;color:#e8ecf4;white-space:nowrap;cursor:pointer;border:3px solid transparent}" +
    ".rm-r.zgjedhur{color:#4fc3f7}.rm-r.fokus{background:#4fc3f7;color:#000;border-color:#fff}";
  document.head.appendChild(st);
  var k = $("#m-vod .rrjete-kol");
  var b = document.createElement("div"); b.id = "rendit-btn"; k.appendChild(b);
  var m = document.createElement("div"); m.id = "rendit-menu"; m.className = "fsh"; k.appendChild(m);
  vizatoRendit();
}
function vizatoRendit() {
  var b = $("#rendit-btn"); if (!b) return;
  var m = renditjaVod(), a = RV_LLOJET.filter(function (x) { return x.id === m; })[0];
  b.textContent = "⇅ " + T("Rendit") + ": " + T(a.sh) + " ▾";
  b.classList.toggle("fokus", F.zona === "vrend" && !RV.hap);
  var mn = $("#rendit-menu");
  mn.innerHTML = RV_LLOJET.map(function (x, i) {
    return "<div class='rm-r" + (x.id === m ? " zgjedhur" : "") + (RV.hap && i === RV.i ? " fokus" : "") + "' data-rv='" + i + "'>" + esc(T(x.t)) + (x.id === m ? " ✓" : "") + "</div>";
  }).join("");
  mn.classList.toggle("fsh", !RV.hap);
}
function hapRendit() { var m = renditjaVod(); RV.i = 0; RV_LLOJET.forEach(function (x, i) { if (x.id === m) RV.i = i; }); RV.hap = true; vizatoRendit(); }
function mbyllRendit() { RV.hap = false; vizatoRendit(); }
function zgjidhRendit(i) {
  var x = RV_LLOJET[i]; if (!x) return;
  RV.hap = false; LS.set("rendit_vod", x.id);
  if (UI.vKat.items.length) zgjidhKatVod("vod", UI.vKat.zgjedhur >= 0 ? UI.vKat.zgjedhur : 0);
  vizatoRendit();
}
function tastRendit(k) {
  if (RV.hap) {
    if (k === K.LART) { RV.i = Math.max(0, RV.i - 1); vizatoRendit(); }
    else if (k === K.POSHTE) { RV.i = Math.min(RV_LLOJET.length - 1, RV.i + 1); vizatoRendit(); }
    else if (k === K.OK) zgjidhRendit(RV.i);
    else if (k === K.PRAPA || k === K.MAJTAS || k === K.DJATHTAS) mbyllRendit();
    return;
  }
  if (k === K.OK) hapRendit();
  else if (k === K.POSHTE) { if (UI.vRr.items.length) vendosZone("vrr"); }
  else if (k === K.LART) vendosZone("tabet");
  else if (k === K.MAJTAS || k === K.PRAPA) vendosZone("vkat");
}

// ------------------------------------------------------------------ tastiera Snow (Android TV pa ekran me prekje)
var TS = null;   // { inp, sht (0/1), shenja (0/1), r, c }
var TS_EMRAT = { auto: "Automatike", snow: "Snow (me shigjeta)", sistemi: "E sistemit" };
function tastieraJone() {
  if (!window.SNOW_ANDROID) return false;
  var m = LS.get("tastiera", "auto");
  if (m === "snow") return true; if (m === "sistemi") return false;
  return !(navigator.maxTouchPoints > 0);   // Android TV: pa ekran me prekje
}
function hapFushen(inp) {   // OK mbi një kuti teksti
  if (!inp) return;
  if (tastieraJone()) return hapTastieren(inp);
  inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {}
}
var TS_SHKRONJA = [["1","2","3","4","5","6","7","8","9","0"], ["q","w","e","r","t","y","u","i","o","p"], ["a","s","d","f","g","h","j","k","l","ë"],
  ["⇧","z","x","c","v","b","n","m","ç","⌫"], ["?123","␣",".","/",":","✔"]];
var TS_SHENJA = [["1","2","3","4","5","6","7","8","9","0"], ["@","#","&","_","-","+","=","%","!","?"], [";",",","'","\"","(",")","*","$","~","|"],
  ["<",">","[","]","{","}","\\","^","`","⌫"], ["abc","␣",".","/",":","✔"]];
var TS_GJERESI = { "?123": 2, "abc": 2, "␣": 3, "✔": 2 };
function tsRreshtat() { return TS.shenja ? TS_SHENJA : TS_SHKRONJA; }
function tsQendra(r, c) { var x = 0, rr = tsRreshtat()[r]; for (var i = 0; i < c; i++) x += TS_GJERESI[rr[i]] || 1; return x + (TS_GJERESI[rr[c]] || 1) / 2; }
function tsEtiketa(t) { return t === "␣" ? "␣" : (TS.sht && t.length === 1 ? t.toUpperCase() : t); }
function hapTastieren(inp) {
  if (!$("#tastiera")) {
    var st = document.createElement("style");
    st.textContent = "#tastiera{position:absolute;left:990px;top:110px;width:884px;padding:16px 20px 12px;background:#121826;border:3px solid #2c3550;border-radius:18px;box-shadow:0 10px 40px rgba(0, 0, 0, 0.8);z-index:60;box-sizing:border-box}" +
      "#tastiera.fsh{display:none}#ts-vlera{font-size:28px;background:#0b0f19;border-radius:10px;padding:8px 16px;margin-bottom:10px;min-height:40px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}" +
      "#ts-etiketa{font-size:18px;color:#8b93a7;margin:0 0 4px 4px}#ts-vlera i{display:inline-block;width:3px;height:30px;background:#4fc3f7;vertical-align:middle;margin-left:2px}" +
      ".ts-r{height:66px;margin-bottom:8px;white-space:nowrap}.ts-t{display:inline-block;vertical-align:top;height:66px;line-height:60px;margin-right:8px;text-align:center;font-size:28px;font-weight:600;" +
      "background:#1e2638;border-radius:10px;color:#e8ecf4;border:3px solid transparent;box-sizing:border-box}.ts-t.fokus{background:#4fc3f7;color:#000;border-color:#fff}" +
      ".ts-t.aktiv{color:#4fc3f7}.ts-t.fokus.aktiv{color:#000}#ts-ndihme{font-size:20px;color:#8b93a7;margin-top:4px;text-align:center}";
    document.head.appendChild(st);
    var d = document.createElement("div"); d.id = "tastiera"; d.className = "fsh"; $("#skena").appendChild(d);
    d.addEventListener("click", function (e) { var b = e.target.closest ? e.target.closest("[data-ts]") : null; if (!b || !TS) return; var p = b.getAttribute("data-ts").split(","); TS.r = +p[0]; TS.c = +p[1]; tsShtyp(); });
  }
  var a = document.activeElement; if (a && a.tagName === "INPUT") a.blur();
  TS = { inp: inp, sht: 0, shenja: 0, r: 1, c: 0 };
  var tsd = $("#tastiera"); tsd.style.left = inp.id === "k-input" ? "990px" : "518px"; tsd.style.top = inp.id === "k-input" ? "110px" : "500px";
  tsd.classList.remove("fsh"); vizatoTastieren();
}
function vizatoTastieren() {
  if (!TS) return;
  var fu = TS.inp.closest ? TS.inp.closest(".fusha") : null, lb = fu && fu.querySelector("label");
  var rr = tsRreshtat(), h = (lb ? '<div id="ts-etiketa">' + esc(lb.textContent) + "</div>" : "") + '<div id="ts-vlera">' + esc(TS.inp.value) + "<i></i></div>", nj = 84;   // 1 njësi = 84px (76 + 8)
  for (var r = 0; r < rr.length; r++) {
    h += '<div class="ts-r">';
    for (var c = 0; c < rr[r].length; c++) {
      var t = rr[r][c], w = (TS_GJERESI[t] || 1) * nj - 8;
      h += '<div class="ts-t' + (r === TS.r && c === TS.c ? " fokus" : "") + (t === "⇧" && TS.sht ? " aktiv" : "") + '" data-ts="' + r + "," + c + '" style="width:' + w + 'px">' + esc(tsEtiketa(t)) + "</div>";
    }
    h += "</div>";
  }
  $("#tastiera").innerHTML = h + '<div id="ts-ndihme">' + T("▲▼◀▶ zgjidh · OK shkruaj · Back mbyll") + "</div>";
}
function tsNdrysho(v) {
  TS.inp.value = v;
  try { TS.inp.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) { try { var ev = document.createEvent("Event"); ev.initEvent("input", true, true); TS.inp.dispatchEvent(ev); } catch (e2) {} }
}
function tsShtyp() {
  var t = tsRreshtat()[TS.r][TS.c], v = TS.inp.value;
  if (t === "⌫") tsNdrysho(v.slice(0, -1));
  else if (t === "⇧") TS.sht = TS.sht ? 0 : 1;
  else if (t === "?123" || t === "abc") { TS.shenja = TS.shenja ? 0 : 1; TS.c = Math.min(TS.c, tsRreshtat()[TS.r].length - 1); }
  else if (t === "✔") return mbyllTastieren(true);
  else tsNdrysho(v + (t === "␣" ? " " : tsEtiketa(t)));
  vizatoTastieren();
}
function mbyllTastieren(perfundo) {
  if (!TS) return;
  var inp = TS.inp; TS = null; $("#tastiera").classList.add("fsh");
  if (inp.id === "k-input") { kerko(inp.value); if (perfundo && UI.kLista.items.length) vendosZone("klista"); }
  else if (F.ekran === "forma") { if (perfundo) FM.fokus = Math.min(FM.fokus + 1, fushatForme().length - 1); vizatoForme(); }
}
function tastTastiere(k) {
  var rr = tsRreshtat();
  if (k === K.MAJTAS) TS.c = TS.c > 0 ? TS.c - 1 : rr[TS.r].length - 1;
  else if (k === K.DJATHTAS) TS.c = TS.c < rr[TS.r].length - 1 ? TS.c + 1 : 0;
  else if (k === K.LART || k === K.POSHTE) {
    var r2 = TS.r + (k === K.LART ? -1 : 1); if (r2 < 0 || r2 >= rr.length) return;
    var x = tsQendra(TS.r, TS.c), mir = 0, dist = 1e9;
    for (var c = 0; c < rr[r2].length; c++) { var d = Math.abs(tsQendra(r2, c) - x); if (d < dist - 0.01) { dist = d; mir = c; } }
    TS.r = r2; TS.c = mir;
  }
  else if (k === K.OK) return tsShtyp();
  else if (k >= 48 && k <= 57) { tsNdrysho(TS.inp.value + String(k - 48)); }
  else if (k === K.PRAPA || k === K.CANCEL) return mbyllTastieren(false);
  else if (k === K.DONE) return mbyllTastieren(true);
  else return;
  vizatoTastieren();
}

function tasti(e) {
  var k = e.keyCode;
  if (!NE_TV) {   // prova në shfletues me tastierë
    if (k === 27 || (k === 8 && document.activeElement.tagName !== "INPUT")) k = K.PRAPA;
    else if (k === 32 && document.activeElement.tagName !== "INPUT") k = K.PP;
    else if ((k === 70 || k === 89) && document.activeElement.tagName !== "INPUT") k = K.VERDHE;
    else if (k === 82 && document.activeElement.tagName !== "INPUT") k = K.KUQ;
    else if (k === 71 && document.activeElement.tagName !== "INPUT") k = K.JESHIL;
    else if (k === 66 && document.activeElement.tagName !== "INPUT") k = K.BLU;
    else if (k === K.PGUP) k = K.CHUP; else if (k === K.PGDN) k = K.CHDN;
  }
  // duke shkruar në një kuti teksti
  if (document.activeElement && document.activeElement.tagName === "INPUT") {
    if (k === K.DONE || k === K.OK || k === K.CANCEL || k === K.PRAPA || k === K.LART || k === K.POSHTE) {
      e.preventDefault();
      var inp = document.activeElement; inp.blur();
      if (inp.id === "k-input") { kerko(inp.value); if (k === K.POSHTE || k === K.DONE || k === K.OK) { if (UI.kLista.items.length) vendosZone("klista"); } }
      else if (F.ekran === "forma" && k !== K.CANCEL && k !== K.PRAPA) { FM.fokus = Math.min(FM.fokus + (k === K.LART ? -1 : 1), fushatForme().length - 1); FM.fokus = Math.max(0, FM.fokus); vizatoForme(); }
    }
    return;
  }
  e.preventDefault();
  if (ND.it && !DG && !TS && !TK && !GP && (k === K.OK || k === K.PRAPA)) {   // ⚽ njoftimi i ndeshjes: OK = shko te kanali, Back = mbyll
    if (!e.repeat) { var ndIt = ND.it; mbyllNdeshjen(); if (k === K.OK) shkoTeKanali(ndIt); }
    return;
  }
  if (TS) { tastTastiere(k); return; }
  if (TK) { if (!e.repeat || k !== K.OK) tastTest(k); return; }
  if (GP && !DG) { if (!e.repeat || k !== K.OK) tastGuida(k); return; }
  if (RF && !DG) { if (rfMund()) { if (!e.repeat || k !== K.OK) tastRF(k); return; } RF = null; }   // ↕ duke renditur të preferuarat
  if (k >= 48 && k <= 57 && !DG && F.ekran !== "forma" && (F.ekran === "live" || document.body.classList.contains("plote")) && !(S.luan && S.luan.lloji !== "live" && document.body.classList.contains("plote"))) return shtypNumer(String(k - 48));
  if (DG) {
    if (k === K.MAJTAS || k === K.LART) { DG.i = Math.max(0, DG.i - 1); vizatoDialog(); }
    else if (k === K.DJATHTAS || k === K.POSHTE) { DG.i = Math.min(DG.b.length - 1, DG.i + 1); vizatoDialog(); }
    else if (k === K.OK) { if (!e.repeat && !OKG.timer) mbyllDialog(DG.i); }   // OK ende i mbajtur (nga "Mbaj OK") s'zgjedh gjë
    else if (k === K.PRAPA) mbyllDialog(null);
    return;
  }
  if (FD) { if (!e.repeat || k !== K.OK) tastFilm(k); return; }   // 🎬 faqja e filmit
  if (k === K.OK && OKG.kaKeyup && okGjateLejohet()) {
    if (e.repeat || OKG.timer) return;
    OKG.gjate = false;
    OKG.timer = setTimeout(function () { OKG.gjate = true; veprimGjate(); }, 700);
    return;
  }
  veprim(k);
}
function okGjateLejohet() {
  if (GP || TK) return false;
  if (document.body.classList.contains("plote")) return S.luan && S.luan.lloji === "live" && $("#zap").classList.contains("fsh");
  return (F.ekran === "live" && F.zona === "kan") || (F.ekran === "vod" && F.zona === "vrr") || (F.ekran === "ser" && F.zona === "srr");
}
function veprimGjate() {
  if (document.body.classList.contains("plote")) { ndryshoFav(S.luan.it); osdLive(true); return; }
  var l = F.zona === "kan" ? UI.lKan : F.zona === "vrr" ? UI.vRr : UI.sRr;
  if (F.zona === "kan" && katLiveTani() === "fav" && l.tani()) return menuFav(l.tani());   // te të preferuarat: rendit / hiq
  ndryshoFav(l.tani());
  if (F.zona === "kan") { infoKanali(l.tani()); UI.lKat.items = kategoriteLive(); UI.lKat.vizato(); }
}
function tastiLart(e) {
  if (e.keyCode !== K.OK) return;
  if (!OKG.kaKeyup) { OKG.kaKeyup = true; return; }
  if (OKG.timer) { clearTimeout(OKG.timer); OKG.timer = null; if (!OKG.gjate) veprim(K.OK); }
}

function veprim(k) {
  var plote = document.body.classList.contains("plote");
  if (k === K.KUQ || k === K.JESHIL || k === K.VERDHE || k === K.BLU) return veprimNgjyre(k);
  if (plote) return tastPlote(k);
  if (k === K.CHUP || k === K.CHDN) {   // 📄 te lista Live: CH− faqja poshtë, CH+ faqja lart (kanali që luan s'ndërrohet)
    if (F.ekran === "live" && UI.lKan.items.length) { if (F.zona !== "kan") vendosZone("kan"); UI.lKan.faqja(k === K.CHDN ? 1 : -1); }
    return;
  }
  if (k === K.PP || k === K.PLAY) { if (F.ekran === "live" && S.luan && S.luan.lloji === "live") hyrPlote(); return; }
  if (k === K.STOP) { if (L.luan()) { L.ndalo(); S.luan = null; $("#kutia-bosh").style.display = ""; rivizato(); } return; }
  if (F.zona === "tabet") return tastTabet(k);
  switch (F.ekran) {
    case "live": return tastLive(k);
    case "vod": return tastVod(k, "vod");
    case "ser": return tastVod(k, "ser");
    case "serdet": return tastSerdet(k);
    case "kerko": return tastKerko(k);
    case "cil": return tastCil(k);
    case "forma": return tastForme(k);
  }
}
function tastTabet(k) {
  if (k === K.MAJTAS && F.tab > 0) { F.tab--; kaloTab(); }
  else if (k === K.DJATHTAS && F.tab < TABET.length - 1) { F.tab++; kaloTab(); }
  else if (k === K.POSHTE || k === K.OK) vendosZone({ live: "kan", vod: "vrr", ser: "srr", kerko: "kinput", cil: "clista" }[TABET[F.tab]]);
  else if (k === K.PRAPA) dilNgaApp();
}
function kaloTab() { shfaqEkran(TABET[F.tab]); vendosZone("tabet"); if (TABET[F.tab] === "cil") vizatoCil(); }
function tastLive(k) {
  if (F.zona === "ngj") return tastNgj(k);   // 🔴🟢🟡🔵 në ekran
  if (F.zona === "kat") {
    if (k === K.LART) { if (!UI.lKat.leviz(-1)) vendosZone("tabet"); }
    else if (k === K.POSHTE) { if (!UI.lKat.leviz(1)) ngjHap(); }
    else if (k === K.INFO) ngjHap();
    else if (k === K.CHUP || k === K.PGUP) UI.lKat.leviz(-8);
    else if (k === K.OK || k === K.DJATHTAS) { zgjidhKatLive(UI.lKat.i); if (UI.lKan.items.length) vendosZone("kan"); }
    else if (k === K.PRAPA) { if (!teKanaliQeLuan()) dilNgaApp(); }
  } else if (F.zona === "kan") {
    if (k === K.LART) { if (!UI.lKan.leviz(-1)) vendosZone("tabet"); }
    else if (k === K.POSHTE) { if (!UI.lKan.leviz(1)) { if (paNgjEkran()) UI.lKan.leviz(-UI.lKan.i); else ngjHap(); } }   // Samsung/TVIP: nga fundi → te kanali i parë
    else if (k === K.MAJTAS) { vendosZone("kat"); }
    else if (k === K.DJATHTAS) UI.lKan.leviz(UI.lKan.dukshme() - 1);
    else if (k === K.OK) {
      var it = UI.lKan.tani(); if (!it) return;
      if (it.nd) return okNgjarje(it);
      if (it.film) return luajFilmShtepie(it);   // 🎬 filmat e shtëpisë hapen menjëherë në ekran të plotë
      if (S.luan && S.luan.it === it && L.luan()) hyrPlote(); else luajLive(it, UI.lKan.items, false);
    } else if (k === K.PRAPA) { if (!teKanaliQeLuan()) dilNgaApp(); }
    else if (k === K.INFO) ngjHap();   // ≡ MENU / INFO: butonat me ngjyra në ekran
  }
}
// Back te lista Live: nëse je larg kanalit që po luan (tjetër rresht, tjetër kategori ose te kategoritë),
// Back i parë të kthen te ai kanal; Back i dytë punon si më parë (pyet "Të dalësh?").
function teKanaliQeLuan() {
  if (!S.luan || S.luan.lloji !== "live" || !S.luan.it) return false;
  var it = S.luan.it, l = UI.lKan, p = l.items.indexOf(it);
  if (F.zona === "kan" && p >= 0 && p === l.i) return false;
  if (p < 0) {   // kanali s'është te kategoria e hapur: hap kategorinë e vet (ose të parën, "Të gjitha")
    var ki = -1, kat = UI.lKat.items;
    for (var i = 0; i < kat.length; i++) if (kat[i].id === it.kat) { ki = i; break; }
    if (ki < 0 || kanaletE(kat[ki].id).indexOf(it) < 0) { var kg = iKatGjitha(); ki = kat.length && kanaletE(kat[kg].id).indexOf(it) >= 0 ? kg : -1; }
    if (ki < 0) return false;
    UI.lKat.i = ki; zgjidhKatLive(ki, true);
    if (UI.lKan.items.indexOf(it) < 0) return false;
  } else { l.i = p; l.vizato(); }
  vendosZone("kan"); infoKanali(UI.lKan.tani());
  return true;
}
function tastVod(k, lloji) {
  var ser = lloji === "ser", lk = ser ? UI.sKat : UI.vKat, rr = ser ? UI.sRr : UI.vRr, zk = ser ? "skat" : "vkat", zr = ser ? "srr" : "vrr";
  if (!ser && F.zona === "vrend") return tastRendit(k);
  if (F.zona === zk) {
    if (k === K.LART) { if (!lk.leviz(-1)) vendosZone("tabet"); }
    else if (k === K.POSHTE) lk.leviz(1);
    else if (k === K.OK || k === K.DJATHTAS) { zgjidhKatVod(lloji, lk.i); if (rr.items.length) vendosZone(zr); }
    else if (k === K.PRAPA) dilNgaApp();
  } else {
    if (k === K.LART) { if (!rr.leviz(-rr.kol)) vendosZone(ser ? "tabet" : "vrend"); }
    else if (k === K.POSHTE) rr.leviz(rr.kol);
    else if (k === K.MAJTAS) { if (!rr.leviz(-1)) vendosZone(zk); }
    else if (k === K.DJATHTAS) rr.leviz(1);
    else if (k === K.OK) { var it = rr.tani(); if (!it) return; if (ser) hapSerial(it); else hapFilmin(it, rr.items, rr.i); }
    else if (k === K.PRAPA) vendosZone(zk);
  }
}
function tastSerdet(k) {
  if (F.zona === "sez") {
    if (k === K.LART) UI.dSez.leviz(-1); else if (k === K.POSHTE) UI.dSez.leviz(1);
    else if (k === K.OK || k === K.DJATHTAS) { zgjidhSezonin(UI.dSez.i); vendosZone("ep"); }
    else if (k === K.PRAPA) { shfaqEkran("ser"); vendosZone("srr"); }
  } else {
    if (k === K.LART) UI.dEp.leviz(-1); else if (k === K.POSHTE) UI.dEp.leviz(1);
    else if (k === K.MAJTAS) vendosZone("sez");
    else if (k === K.OK) luajEpisod(UI.dSez.zgjedhur, UI.dEp.i);
    else if (k === K.PRAPA) { shfaqEkran("ser"); vendosZone("srr"); }
  }
}
function tastKerko(k) {
  if (F.zona === "kinput") {
    if (k === K.OK) { hapFushen($("#k-input")); }
    else if (k === K.LART) vendosZone("tabet");
    else if (k === K.POSHTE) { if (UI.kLista.items.length) vendosZone("klista"); }
    else if (k === K.PRAPA) vendosZone("tabet");
  } else {
    if (k === K.LART) { if (!UI.kLista.leviz(-1)) vendosZone("kinput"); }
    else if (k === K.POSHTE) UI.kLista.leviz(1);
    else if (k === K.PRAPA) vendosZone("kinput");
    else if (k === K.OK) {
      var r = UI.kLista.tani(); if (!r) return;
      if (r.l === "live") { S.luan = null; luajLive(r.it, S.live, true); F.prapa = "kerko"; }
      else if (r.l === "ngarko") { sigurojVod("vod").then(function () { return sigurojVod("ser"); }); }
      else if (r.l === "vod") { var vl = UI.kLista.items.filter(function (x) { return x.l === "vod"; }).map(function (x) { return x.it; }); hapFilmin(r.it, vl, vl.indexOf(r.it)); }
      else hapSerial(r.it);
    }
  }
}
function tastCil(k) {
  if (k === K.LART) { if (!UI.cLista.leviz(-1)) vendosZone("tabet"); }
  else if (k === K.POSHTE) UI.cLista.leviz(1);
  else if (k === K.OK) { var r = UI.cLista.tani(); if (r && r.f) r.f(); }
  else if (k === K.PRAPA) { if (!kthehuCilRoot()) vendosZone("tabet"); }
}
function tastForme(k) {
  var f = fushatForme(), z = f[FM.fokus];
  if (k === K.LART) FM.fokus = Math.max(0, (z === "ruaj" || z === "anulo" || z === "gjuha" ? f.indexOf("ruaj") : FM.fokus) - 1);
  else if (k === K.POSHTE) { if (z !== "ruaj" && z !== "anulo" && z !== "gjuha") FM.fokus = Math.min(f.indexOf("ruaj"), FM.fokus + 1); }
  else if (k === K.MAJTAS || k === K.DJATHTAS) {
    if (z === "lloji") FM.lloji = FM.lloji === "xtream" ? "m3u" : "xtream";
    else if (z === "ruaj" && k === K.DJATHTAS && f.indexOf("anulo") >= 0) FM.fokus = f.indexOf("anulo");
    else if (z === "ruaj" && k === K.DJATHTAS && f.indexOf("gjuha") >= 0) FM.fokus = f.indexOf("gjuha");
    else if ((z === "anulo" || z === "gjuha") && k === K.MAJTAS && f.indexOf("ruaj") >= 0) FM.fokus = f.indexOf("ruaj");
  }
  else if (k === K.OK) {
    if (z === "lloji") FM.lloji = FM.lloji === "xtream" ? "m3u" : "xtream";
    else if (z === "ruaj") return ruajForme();
    else if (z === "anulo") return mbyllForme();
    else if (z === "gjuha") return ndryshoGjuhen();
    else hapFushen($("#f-" + z));
  }
  else if (k === K.PRAPA) return mbyllForme();
  vizatoForme();
}
function mbyllForme() {
  if (!S.listat.length) return dilNgaApp();
  if (S.burim) { shfaqEkran("cil"); F.tab = 4; vendosZone("clista"); vizatoCil(); } else ngarkoListen();
}
function tastPlote(k) {
  var live = S.luan && S.luan.lloji === "live";
  if (!$("#zap").classList.contains("fsh")) {   // lista e kanaleve mbi video
    if (zkHapur() && ZK.fokus) return tastZK(k);   // 📂 kategoritë
    if (k === K.MAJTAS) return zkHap();            // ◀ i dytë: kategoritë
    if (k === K.LART) UI.zLista.leviz(-1);
    else if (k === K.POSHTE) UI.zLista.leviz(1);
    else if (k === K.CHUP) UI.zLista.faqja(-1); else if (k === K.CHDN) UI.zLista.faqja(1);
    else if (k === K.OK) zapOkKanal();
    else if (k === K.PRAPA || k === K.DJATHTAS) { $("#zap").classList.add("fsh"); zkMbyll(); }
    return;
  }
  if (live) {
    if (k === K.LART || k === K.CHUP) zapKanal(1);
    else if (k === K.POSHTE || k === K.CHDN) zapKanal(-1);
    else if (k === K.OK) dilPlote();       // OK: si Back, kanali në kutinë e vogël + buqetat + kanalet
    else if (k === K.MAJTAS) hapZap();     // ◀: lista e shpejtë mbi video
    else if (k === K.DJATHTAS) { ndryshoFiguren(); osdLive(true); }
    else if (k === K.INFO) { if ($("#osd").classList.contains("fsh")) osdLive(true); else $("#osd").classList.add("fsh"); }
    else if (k === K.PRAPA) dilPlote();
    else if (k === K.STOP) { L.ndalo(); S.luan = null; dilPlote(); }
    else if (k === K.PP || k === K.PAUZE || k === K.PLAY) { L.ndrysho(); njofto(L.pauze ? T("⏸ Pauzë") : T("▶ Vazhdon")); }
    else if (!$("#gabimV").classList.contains("fsh") && k === K.OK) zapKanal(0);
  } else {
    if (k === K.OK || k === K.PP || k === K.PLAY || k === K.PAUZE) { L.ndrysho(); osdVod(true); }
    else if (k === K.MAJTAS) kerkoVod(-10000);
    else if (k === K.DJATHTAS) kerkoVod(10000);
    else if (k === K.RW) kerkoVod(-60000);
    else if (k === K.FF) kerkoVod(60000);
    else if (k === K.POSHTE) { ndryshoFiguren(); osdVod(true); }
    else if (k === K.LART || k === K.INFO) osdVod(true);
    else if (k === K.PRAPA || k === K.STOP) dilPlote();
  }
}

// ------------------------------------------------------------------ nisja
function shkallezo() {
  var W = window.innerWidth, H = window.innerHeight, s = Math.min(W / 1920, H / 1080), sk = $("#skena");
  sk.style.transform = "scale(" + s + ")";
  sk.style.left = Math.max(0, Math.round((W - 1920 * s) / 2)) + "px";   // në ekrane më të gjera (telefon) ekrani rri në mes
  sk.style.top = Math.max(0, Math.round((H - 1080 * s) / 2)) + "px";
}

// ------------------------------------------------------------------ prekja (telefon / tablet). Në TV s'ka asnjë efekt.
// Prekje = zgjidh + OK (si telekomanda) · prekje e gjatë = ⭐ · gishti lart/poshtë = lëviz listën
// Ekran i plotë: prekje = info (filma: info, pastaj pauzë) · ▲▼ me gisht = kanal tjetër · ◀ = lista e shpejtë · ▶ = figura
var PR = { aktiv: false, x0: 0, y0: 0, x: 0, y: 0, cak: null, lp: null, hapa: 0, timerGjate: null, gjate: false, levizi: false, fling: null, hist: [] };
function shkallaSkenes() { var r = $("#skena").getBoundingClientRect(); return r.width / 1920 || 1; }
function ePlote() { return document.body.classList.contains("plote"); }
function listaPrekjes(el) {
  var harta = { "l-kat": "kat", "l-kan": "kan", "v-kat": "vkat", "v-rrjet": "vrr", "s-kat": "skat", "s-rrjet": "srr", "d-sez": "sez", "d-ep": "ep", "k-lista": "klista", "c-lista": "clista", "z-lista": "zap", "zk-lista": "zkat" };
  var obj = { kat: UI.lKat, kan: UI.lKan, vkat: UI.vKat, vrr: UI.vRr, skat: UI.sKat, srr: UI.sRr, sez: UI.dSez, ep: UI.dEp, klista: UI.kLista, clista: UI.cLista, zap: UI.zLista, zkat: UI.zKat };
  for (var e = el; e && e !== document.body && e.nodeType === 1; e = e.parentNode) if (e.id && harta[e.id] && obj[harta[e.id]]) return { zona: harta[e.id], l: obj[harta[e.id]], el: e };
  return null;
}
function indeksiPrekjes(lp, cak) {
  var l = lp.l;
  for (var e = cak; e && e !== lp.el; e = e.parentNode) {
    if (e.parentNode === l.inner) {
      if (!l.items.length) return -1;
      var i = (l.kol ? l.top * l.kol : l.top) + Array.prototype.indexOf.call(l.inner.children, e);
      return i >= 0 && i < l.items.length ? i : -1;
    }
  }
  return -1;
}
Lista.prototype.rrotullo = function (d) {   // lëviz faqen me gisht; zgjedhja ndjek faqen vetëm kur del jashtë saj
  var v = this.dukshme(), kol = this.kol || 1, n = Math.ceil(this.items.length / kol);
  var top = Math.max(0, Math.min(this.top + d, Math.max(0, n - v)));
  if (top === this.top) return false;
  this.top = top;
  var rr = Math.floor(this.i / kol), i0 = this.i;
  if (rr < top) this.i = Math.min(this.items.length - 1, top * kol + this.i % kol);
  else if (rr >= top + v) this.i = Math.min(this.items.length - 1, (top + v - 1) * kol + this.i % kol);
  this.vizato();
  if (this.i !== i0) this.onFocus(this.tani(), this.i);
  return true;
};
function listaLevizet() { return PR.lp && (!ePlote() || PR.lp.zona === "zap" || PR.lp.zona === "zkat"); }
// Kur lista rivizatohet, rreshti nën gisht zëvendësohet dhe shfletuesi vazhdon t'i dërgojë lëvizjet
// te elementi i hequr (që s'arrijnë më te document). Prandaj i dëgjojmë edhe te vetë elementi i prekur.
var PR_CAK = null;
function prDegjo(el) {
  if (PR_CAK === el) return;
  prHiq();
  if (!el || !el.addEventListener) return;
  PR_CAK = el;
  el.addEventListener("touchmove", prCakLeviz, { passive: false });
  el.addEventListener("touchend", prCakMbaron, { passive: false });
  el.addEventListener("touchcancel", prCakAnulo, { passive: true });
}
function prHiq() {
  if (!PR_CAK) return;
  PR_CAK.removeEventListener("touchmove", prCakLeviz, { passive: false });
  PR_CAK.removeEventListener("touchend", prCakMbaron, { passive: false });
  PR_CAK.removeEventListener("touchcancel", prCakAnulo, { passive: true });
  PR_CAK = null;
}
function prCakLeviz(e) { e.__snow = 1; prekjaLeviz(e); }
function prCakMbaron(e) { e.__snow = 1; prekjaMbaron(e); prHiq(); }
function prCakAnulo(e) { e.__snow = 1; prekjaAnulohet(); prHiq(); }
function prekjaAnulohet() { PR.aktiv = false; clearTimeout(PR.timerGjate); }
function prekjaFillon(e) {
  if (e.touches && e.touches.length === 1) prDegjo(e.target);
  if (!e.touches || e.touches.length !== 1) { PR.aktiv = false; clearTimeout(PR.timerGjate); return; }
  var t = e.touches[0];
  clearInterval(PR.fling); PR.fling = null;
  PR.aktiv = true; PR.x0 = PR.x = t.clientX; PR.y0 = PR.y = t.clientY; PR.cak = e.target; PR.levizi = false; PR.gjate = false; PR.hapa = 0;
  PR.hist = [[Date.now(), PR.y]];
  PR.lp = DG ? null : listaPrekjes(e.target);
  clearTimeout(PR.timerGjate);
  PR.timerGjate = setTimeout(function () { if (PR.aktiv && !PR.levizi) { PR.gjate = true; prekjeGjate(); } }, 650);
}
function prekjaLeviz(e) {
  if (e.__snowU) return; e.__snowU = 1;   // e trajtuar një herë (te elementi ose te document)
  if (!PR.aktiv || !e.touches || !e.touches.length) return;
  var t = e.touches[0]; PR.x = t.clientX; PR.y = t.clientY;
  var dx = PR.x - PR.x0, dy = PR.y - PR.y0;
  if (!PR.levizi && Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
  if (!PR.levizi) { PR.levizi = true; clearTimeout(PR.timerGjate); }
  PR.hist.push([Date.now(), PR.y]); if (PR.hist.length > 6) PR.hist.shift();
  if (listaLevizet()) {
    var hapa = Math.trunc(-dy / (PR.lp.l.h * shkallaSkenes()));   // gishti lart → më poshtë në listë
    if (hapa !== PR.hapa) { PR.lp.l.rrotullo(hapa - PR.hapa); PR.hapa = hapa; }
  }
  if (e.cancelable) e.preventDefault();
}
function prekjaMbaron(e) {
  if (e.__snowU) return; e.__snowU = 1;
  if (!PR.aktiv) return;
  PR.aktiv = false; clearTimeout(PR.timerGjate);
  var cak = PR.cak, input = !!(cak && (cak.tagName === "INPUT" || cak.tagName === "TEXTAREA"));
  if (PR.gjate) { if (e.cancelable) e.preventDefault(); return; }
  if (PR.levizi) {
    if (listaLevizet()) flingu(); else if (ePlote()) rreshqitjePlote(PR.x - PR.x0, PR.y - PR.y0);
    if (e.cancelable) e.preventDefault();
    return;
  }
  if (input) { prekInput(cak); return; }   // tastiera hapet vetë
  if (e.cancelable) e.preventDefault();
  var a = document.activeElement; if (a && a.tagName === "INPUT") a.blur();
  try { prekje(cak); } catch (x) { if (window.console) console.error(x); }
}
function flingu() {
  var h = PR.hist; if (h.length < 2) return;
  var a = h[0], b = h[h.length - 1], dt = b[0] - a[0];
  if (dt <= 0 || Date.now() - b[0] > 120) return;   // gishti ndaloi para se ta lëshonte
  var v = (b[1] - a[1]) / dt; if (Math.abs(v) < 0.5) return;
  var l = PR.lp.l, shpejt = -v * 16 / (l.h * shkallaSkenes()), mbetja = 0;
  PR.fling = setInterval(function () {
    mbetja += shpejt; var n = Math.trunc(mbetja);
    if (n) { mbetja -= n; if (!l.rrotullo(n)) { clearInterval(PR.fling); PR.fling = null; return; } }
    shpejt *= 0.94; if (Math.abs(shpejt) < 0.05) { clearInterval(PR.fling); PR.fling = null; }
  }, 16);
}
function zgjidhNePrekje(lp, j) {
  if (F.zona !== lp.zona) vendosZone(lp.zona);
  var l = lp.l, ndryshoi = l.i !== j;
  l.i = j; l.vizato();
  if (ndryshoi) l.onFocus(l.tani(), j);
}
function prekje(cak) {
  if (!cak || !cak.closest) return;
  if (TS) { var tb = cak.closest("[data-ts]"); if (tb) { var tp = tb.getAttribute("data-ts").split(","); TS.r = +tp[0]; TS.c = +tp[1]; tsShtyp(); } return; }
  if (DG) {   // butonat e dialogut
    var b = cak.closest("#dg-butonat .buton");
    if (b) { var bi = Array.prototype.indexOf.call(b.parentNode.children, b); DG.i = bi; vizatoDialog(); mbyllDialog(bi); }
    return;
  }
  if (FD) {   // 🎬 faqja e filmit: butonat
    var fb = cak.closest("#filmi .fd-butonat .buton");
    if (fb) { FD.i = Array.prototype.indexOf.call(fb.parentNode.children, fb); fdVepro(); }
    return;
  }
  if (RF) {   // ↕ duke renditur: prek një rresht = kanali shkon aty · prek po atë (ose jashtë listës) = ruaj
    if (rfMund()) { var lr = listaPrekjes(cak), jr = lr && lr.zona === "kan" ? indeksiPrekjes(lr, cak) : -1;
      if (jr >= 0 && jr !== rfIndeksi()) rfVendos(jr); else rfMbaro(); return; }
    RF = null;
  }
  if (ePlote()) {
    if (!$("#zap").classList.contains("fsh")) {   // lista e shpejtë mbi video
      var lz = listaPrekjes(cak);
      if (lz && lz.zona === "zap") { var zi = indeksiPrekjes(lz, cak); if (zi >= 0) { if (ZK.fokus) { ZK.fokus = false; UI.zKat.aktivizo(false); UI.zLista.aktivizo(true); } UI.zLista.i = zi; UI.zLista.vizato(); veprim(K.OK); } }
      else if (lz && lz.zona === "zkat") { var zki = indeksiPrekjes(lz, cak); if (zki >= 0) zkZgjidh(zki); }
      else if (cak.closest("#z-titull")) { if (zkHapur()) zkMbyll(); else zkHap(); }   // prek titullin: kategoritë
      else { $("#zap").classList.add("fsh"); zkMbyll(); }
      return;
    }
    if (S.luan && S.luan.lloji === "live") veprim(K.INFO);
    else veprim($("#osd").classList.contains("fsh") ? K.INFO : K.OK);
    return;
  }
  var tab = cak.closest(".tab");
  if (tab) {
    if (F.ekran === "forma" || !S.burim) return;
    var ti = TABET.indexOf(tab.dataset.t); if (ti < 0) return;
    F.tab = ti; kaloTab(); tastTabet(K.OK);
    return;
  }
  if (F.ekran === "forma") {
    var fu = cak.closest("#m-forma .fusha, #m-forma .buton");
    if (fu) { var fi = fushatForme().indexOf(fu.dataset.f); if (fi >= 0) { FM.fokus = fi; vizatoForme(); tastForme(K.OK); } }
    return;
  }
  if (cak.closest("#kutia")) {   // kutia e vogël: si OK i dytë → ekran i plotë
    if (F.ekran === "live" && S.luan && S.luan.lloji === "live" && L.luan()) hyrPlote();
    return;
  }
  var rvr = cak.closest(".rm-r");
  if (rvr) { zgjidhRendit(+rvr.getAttribute("data-rv")); vendosZone("vrend"); return; }
  if (cak.closest("#rendit-btn")) { vendosZone("vrend"); if (RV.hap) mbyllRendit(); else hapRendit(); return; }
  if (cak.closest("#k-input")) { vendosZone("kinput"); return; }
  var ngb = cak.closest("#l-info .ngjyrat .ngj");
  if (ngb && paNgjEkran()) return;
  if (ngb && F.ekran === "live") { var nbi = Array.prototype.indexOf.call(ngb.parentNode.children, ngb); if (nbi >= 0 && nbi < 4) veprimNgjyre(NGJ_K[nbi]); return; }
  var lp = listaPrekjes(cak);
  if (lp && lp.zona !== "zap") {
    var j = indeksiPrekjes(lp, cak); if (j < 0) return;
    zgjidhNePrekje(lp, j);
    veprim(K.OK);
  }
}
function prekjeGjate() {
  if (DG || RF) return;
  if (ePlote()) { if ($("#zap").classList.contains("fsh") && okGjateLejohet()) veprimGjate(); return; }
  var lp = PR.lp; if (!lp || lp.zona === "zap") return;
  var j = indeksiPrekjes(lp, PR.cak); if (j < 0) return;
  zgjidhNePrekje(lp, j);
  if (okGjateLejohet()) { veprimGjate(); try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {} }
}
function prekInput(inp) {
  if (inp.id === "k-input") { vendosZone("kinput"); return; }
  if (F.ekran === "forma" && inp.closest) {
    var fu = inp.closest(".fusha"); if (!fu) return;
    var fi = fushatForme().indexOf(fu.dataset.f); if (fi >= 0) { FM.fokus = fi; vizatoForme(); }
  }
}
function rreshqitjePlote(dx, dy) {
  var ax = Math.abs(dx), ay = Math.abs(dy);
  if ((ax < 50 && ay < 50) || !$("#zap").classList.contains("fsh")) return;
  if (ay > ax) veprim(dy < 0 ? K.LART : K.POSHTE);   // live: kanali tjetër / i mëparshmi · film: info / figura
  else veprim(dx < 0 ? K.MAJTAS : K.DJATHTAS);        // live: lista e shpejtë / figura · film: −10 s / +10 s
}
function nis() {
  perktheDOM(); dergoGjuhen();
  if (window.SNOW_ANDROID) {   // Android: videoja (ExoPlayer) luan poshtë faqes; <object> i Samsung-ut zëvendësohet me div bosh
    var avO = $("#av");
    if (avO && avO.tagName === "OBJECT") { var avD = document.createElement("div"); avD.id = "av"; avO.parentNode.replaceChild(avD, avO); }
  }
  if (!NE_TV) document.body.classList.add("shfletues");
  else { var vd = $("#vd"); if (vd) vd.parentNode.removeChild(vd); }   // në TV videoja luan POSHTË faqes: asgjë e errët s'duhet ta mbulojë
  shkallezo(); window.addEventListener("resize", shkallezo);
  regjistroTastet();
  UI.lKat = new Lista($("#l-kat"), { h: 64, render: rreshtKat, onFocus: function () {} });
  UI.lKan = new Lista($("#l-kan"), { h: 76, faqe: true, render: rreshtKanal, onFocus: function (it) { infoKanali(it); } });
  UI.vKat = new Lista($("#v-kat"), { h: 64, render: rreshtKat });
  UI.sKat = new Lista($("#s-kat"), { h: 64, render: rreshtKat });
  UI.vRr = new Rrjet($("#v-rrjet"), { h: 420, w: 250, kol: 5, render: karte });
  UI.sRr = new Rrjet($("#s-rrjet"), { h: 420, w: 250, kol: 5, render: karte });
  UI.dSez = new Lista($("#d-sez"), { h: 64, render: rreshtThjeshte });
  UI.dEp = new Lista($("#d-ep"), { h: 76, render: rreshtThjeshte });
  UI.kLista = new Lista($("#k-lista"), { h: 76, render: rreshtThjeshte, bosh: T("Shkruaj diçka për të kërkuar.") });
  UI.cLista = new Lista($("#c-lista"), { h: 76, render: rreshtThjeshte, onFocus: fokusoCilesimin });
  UI.zLista = new Lista($("#z-lista"), { h: 76, faqe: true, render: rreshtKanal });
  (function () { var z = $("#zap"); if (!z || $("#zk")) return;
    var d = document.createElement("div"); d.id = "zk"; d.className = "kat fsh";
    d.innerHTML = '<div class="kol-titull">' + esc(T("Kategoritë")) + '</div><div id="zk-lista" class="vl"></div>';
    z.parentNode.insertBefore(d, z.nextSibling); })();
  UI.zKat = new Lista($("#zk-lista"), { h: 64, render: rreshtKat });
  zbatoPamjetLive(true);   // rikthen ngjyrën, trashësinë dhe madhësitë e ruajtura në këtë pajisje
  document.addEventListener("keydown", tasti);
  document.addEventListener("keyup", tastiLart);
  document.addEventListener("touchstart", prekjaFillon, { passive: true });
  document.addEventListener("touchmove", prekjaLeviz, { passive: false });
  document.addEventListener("touchend", prekjaMbaron, { passive: false });
  document.addEventListener("touchcancel", function () { prekjaAnulohet(); prHiq(); }, { passive: true });
  $("#k-input").addEventListener("input", function () { clearTimeout(kerkimTimer2); kerkimTimer2 = setTimeout(function () { kerko($("#k-input").value); }, 400); });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && window.MI_PERDITESIM_GATI && window.MI_PERDITESIM_GATI()) {   // u shkarkua version i ri ndërsa ishe jashtë
      location.reload(); return;
    }
    if (!document.hidden) setTimeout(pyetPanelin, 1500);
    if (document.hidden) {
      if (S.luan && L.luan()) { if (S.luan.lloji !== "live") ruajPozicionin();
        S.pezull = { luan: S.luan, url: L.url, koha: L.kohaMs, onFund: L.onFund, plote: document.body.classList.contains("plote") }; L.ndalo(); }
    } else if (S.pezull) {
      var p = S.pezull; S.pezull = null; S.luan = p.luan;
      setTimeout(function () {   // TV-ja ka nevojë për një çast pasi kthehesh
        L.hap(p.url, { live: p.luan.lloji === "live", fillim: p.luan.lloji === "live" ? 0 : p.koha, onFund: p.onFund, rect: p.plote ? [0, 0, 1920, 1080] : rectKutia() });
      }, 500);
    }
  });
  $("#ora").textContent = oraTani();
  if (S.listat.length) ngarkoListen(); else { hapForme(-1); if (LS.get("gjuha", null) === null) setTimeout(zgjidhGjuhenFillim, 400); }
  setTimeout(pyetPanelin, 1500);
  if (TLF.po) setTimeout(tlfPrit, 2500);   // 📱 telekomanda nga telefoni (vetëm kur paneli e ka ndezur për këtë TV)
  setInterval(function () { if (!document.hidden) pyetPanelin(); }, 5 * 60000);
  setInterval(function () {   // paneli mëson se ç'po shikon TV-ja: pas 8 s në të njëjtin kanal/film (jo gjatë zapping-ut), pastaj çdo 2 min
    if (document.hidden) return;
    var k = celesShehje(shehTani());
    if (k !== PN.shehK) { PN.shehK = k; PN.shehKoha = Date.now(); return; }
    if (k !== PN.shehRaport ? Date.now() - PN.shehKoha >= 7500 : (k && Date.now() - PN.dergua >= 2 * 60000)) pyetPanelin();
  }, 4000);
  setInterval(function () { if (!document.hidden && !S.listat.length && F.ekran === "forma") pyetPanelin(); }, 20000);   // TV i ri: pret listën nga administratori
  var m = window.MI_GATI ? window.MI_GATI() : null;   // ngarkuesit: "u hap pa gabime"
  if (m) setTimeout(function () { njofto(perktheNgarkuesin(m), 7000); }, 2500);
}
function versioniKeq() { try { return localStorage.getItem("mi_kodi_keq") || ""; } catch (e) { return ""; } }
function kontrolloPerditesim() {
  if (!window.MI_KONTROLLO) return njofto(T("Përditësimet s'janë aktive në këtë version"));
  try { localStorage.removeItem("mi_kodi_keq"); } catch (e) {}   // provo përsëri edhe versionin që s'u hap herën e kaluar
  njofto(T("Duke kontrolluar në GitHub…"), 10000);
  window.MI_KONTROLLO(function (ok, info) {
    if (ok) dialog(T("⬇️ U shkarkua versioni i ri <b>") + esc(info) + T("</b>.<br>Ta hap tani?"), [{ t: T("Po, rihape"), f: function () { L.ndalo(); location.reload(); } }, { t: T("Më vonë") }]);
    else njofto("ℹ️ " + perktheNgarkuesin(info), 4000);
  });
}
var kerkimTimer2 = null;
if (document.readyState === "complete") nis(); else window.addEventListener("load", nis);
