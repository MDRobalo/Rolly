import { useState, useEffect, useRef } from "react";
import { GoogleMapCanvas } from "./components/GoogleMapCanvas.jsx";
import { decodeJwt, fetchAddress, reverseGeocode, searchPlaces } from "./lib/api.js";
import { MAP_CENTER, NEARBY_RADIUS, PINS, TYPES, ageOverlapsBand } from "./lib/constants.js";
import { calcCost } from "./lib/format.js";
import { distanceMeters, mapsDirectionsUrl } from "./lib/geo.js";
import { generateIBAN } from "./lib/iban.js";
import { C, GLOBAL_STYLE, body } from "./lib/theme.js";
import { isValidEmail, isValidPassword, isValidPhone, isValidPostcode } from "./lib/validation.js";
import { Header } from "./views/Header.jsx";
import { MapSearchBar } from "./components/map/MapSearchBar.jsx";
import { MapControls } from "./components/map/MapControls.jsx";
import { NearbyCard } from "./components/map/NearbyCard.jsx";
import { PickToast } from "./components/map/PickToast.jsx";
import { NearbyChip } from "./components/map/NearbyChip.jsx";
import { PinSheet } from "./components/map/PinSheet.jsx";
import { ReservationBar } from "./components/map/ReservationBar.jsx";
import { HelpDialog } from "./components/HelpDialog.jsx";
import { ReturnPhotoDialog } from "./components/ReturnPhotoDialog.jsx";
import { RESERVE_SECONDS } from "./lib/pricing.js";
import { ProfileView } from "./views/ProfileView.jsx";
import { SettingsView } from "./views/SettingsView.jsx";
import { GuideView } from "./views/GuideView.jsx";
import { backendEnabled, backendLogin, backendLogout, backendDeleteAccount, backendTrips, backendReports, backendSaveTrip, backendSaveReport, tripFromServer } from "./lib/backend.js";
import { RidingView } from "./views/RidingView.jsx";
import { PaymentView } from "./views/PaymentView.jsx";
import { ReceiptView } from "./views/ReceiptView.jsx";
import { TripsView } from "./views/TripsView.jsx";
import { AboutView } from "./views/AboutView.jsx";
import { RegisterView } from "./views/RegisterView.jsx";

export default function RollyGo() {
  const [view, setView] = useState("map"); // map | riding | payment | receipt | trips | register
  const [navOpen, setNavOpen] = useState(false);

  const [selectedPin, setSelectedPin] = useState(null);
  const [userPos, setUserPos] = useState(null); // { lat, lng } | null
  const [locStatus, setLocStatus] = useState("idle"); // idle | loading | ok | denied | unavailable
  const [mapFocus, setMapFocus] = useState(null); // { lat, lng, zoom, marker, label, nonce }
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchState, setSearchState] = useState("idle"); // idle | loading | done | error
  const [searchOpen, setSearchOpen] = useState(false);
  const [pickMode, setPickMode] = useState(false); // tik op de kaart om je locatie te zetten
  const [nearbyOpen, setNearbyOpen] = useState(false); // kaartje met wagens in de buurt
  const placesTokenRef = useRef(null);
  const skipSearchRef = useRef(""); // label van net gekozen plek: niet opnieuw zoeken
  const [locIsTest, setLocIsTest] = useState(false); // positie komt van een testlocatie
  const [locMsg, setLocMsg] = useState(""); // korte melding bij het locatie-icoon
  const [pinAddresses, setPinAddresses] = useState({}); // pinId -> adres | null (niet gevonden)
  const [sheetStage, setSheetStage] = useState("details"); // details | generating | code
  const [unlockCode, setUnlockCode] = useState(null);
  const [codeSeconds, setCodeSeconds] = useState(0);
  const [ageFilter, setAgeFilter] = useState("all"); // all | baby | child

  const [activeRide, setActiveRide] = useState(null); // { pinId, type, startedAt }
  const [elapsed, setElapsed] = useState(0);
  const [riding, setRiding] = useState(false);
  const [, setChargeStatus] = useState("idle"); // idle | processing

  const [trips, setTrips] = useState([]);
  const [reservation, setReservation] = useState(null); // { pinId, type, endsAt }
  const [reserveLeft, setReserveLeft] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [reports, setReports] = useState([]);
  const [returnPhotoOpen, setReturnPhotoOpen] = useState(false);
  const [synced, setSynced] = useState(false); // true zodra er een serversessie is
  const [syncMsg, setSyncMsg] = useState("");
  const [lastTrip, setLastTrip] = useState(null);
  const [showAllTrips, setShowAllTrips] = useState(false);

  const [account, setAccount] = useState(null);
  const [accountForm, setAccountForm] = useState({
    firstName: "", lastName: "", street: "", houseNumber: "", postcode: "", city: "", email: "", phone: "", password: "",
  });
  const [accountTouched, setAccountTouched] = useState(false);
  const [addressStatus, setAddressStatus] = useState("idle"); // idle | loading | done | error
  const [registerStage, setRegisterStage] = useState("form"); // form | verify
  const [pendingAccount, setPendingAccount] = useState(null);
  const [verifyBank, setVerifyBank] = useState(null);
  const [verifyStatus, setVerifyStatus] = useState("idle"); // idle | processing
  const [googleSignup, setGoogleSignup] = useState(false); // formulier is deels ingevuld via Google
  const [authIntent, setAuthIntent] = useState("signup"); // login | signup — which screen to show when there's no session

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginTouched, setLoginTouched] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    if (!riding) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [riding]);

  useEffect(() => {
    if (sheetStage !== "code" || codeSeconds <= 0) return;
    const id = setInterval(() => setCodeSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [sheetStage, codeSeconds]);

  // Auto-fill straat + woonplaats via the real PDOK Locatieserver address API
  // once postcode and huisnummer look complete. Debounced so it only fires
  // after the person pauses typing, and fails gracefully to manual entry.
  useEffect(() => {
    if (!isValidPostcode(accountForm.postcode) || !accountForm.houseNumber.trim()) {
      setAddressStatus("idle");
      return;
    }
    let cancelled = false;
    setAddressStatus("loading");
    const timer = setTimeout(() => {
      fetchAddress(accountForm.postcode, accountForm.houseNumber)
        .then(({ street, city }) => {
          if (cancelled) return;
          setAccountForm((f) => ({ ...f, street: street || f.street, city: city || f.city }));
          setAddressStatus("done");
        })
        .catch(() => {
          if (cancelled) return;
          setAddressStatus("error");
        });
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [accountForm.postcode, accountForm.houseNumber]);

  const activeType = activeRide ? TYPES[activeRide.type] : null;
  const liveCost = activeType ? calcCost(activeType, elapsed) : 0;
  const filteredPins = PINS.filter((p) => ageFilter === "all" || ageOverlapsBand(TYPES[p.type].age, ageFilter));

  // Kaart naar een positie en meteen de beschikbare wagens in de buurt in beeld brengen.
  function focusAround(here) {
    const near = filteredPins
      .filter((p) => !p.busy && distanceMeters(here, p.position) <= NEARBY_RADIUS)
      .map((p) => p.position);
    setMapFocus({ lat: here.lat, lng: here.lng, zoom: 16, points: near, marker: false, nonce: Date.now() });
  }

  function openSheet(pin) {
    setSelectedPin(pin);
    setSheetStage("details");
    setUnlockCode(null);
  }
  function closeSheet() {
    setSelectedPin(null);
    setSheetStage("details");
    setUnlockCode(null);
  }

  function requestLocation(focusAfter = false) {
    setLocMsg("");
    // Bekende positie: meteen erheen, daarna eventueel verversen.
    if (focusAfter === true && userPos) {
      focusAround(userPos);
    }
    if (!navigator.geolocation) {
      setLocStatus("unavailable");
      if (focusAfter === true) setLocMsg("Je browser ondersteunt geen locatie.");
      return;
    }
    setLocStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(here);
        setLocStatus("ok");
        setLocIsTest(false);
        if (focusAfter === true) focusAround(here);
      },
      (err) => {
        const code = err && err.code;
        setLocStatus(code === 1 ? "denied" : "unavailable");
        if (focusAfter === true) {
          setLocMsg(
            code === 1
              ? "Locatietoegang is geblokkeerd. Klik op het slotje in de adresbalk, zet Locatie op Toestaan en probeer het opnieuw."
              : code === 3
              ? "Je locatie bepalen duurde te lang. Probeer het opnieuw."
              : "Je locatie is nu niet beschikbaar. Controleer of locatieservices aan staan."
          );
        }
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
    );
  }

  // Testlocatie: handig om de app te proberen zonder locatietoegang te geven.
  function applyTestLocation(pos, refocus = true) {
    const here = pos || { lat: MAP_CENTER.lat, lng: MAP_CENTER.lng };
    setUserPos(here);
    setLocStatus("ok");
    setLocIsTest(true);
    setLocMsg("");
    if (refocus) focusAround(here);
  }

  // Locatiemelding verdwijnt vanzelf.
  useEffect(() => {
    if (!locMsg) return;
    const t = setTimeout(() => setLocMsg(""), 8000);
    return () => clearTimeout(t);
  }, [locMsg]);

  // Zoekbalk: adres of plaats zoeken (met korte vertraging tijdens het typen).
  useEffect(() => {
    const q = searchQuery.trim();
    if (searchQuery === skipSearchRef.current) { setSearchState("idle"); return; }
    if (q.length < 3) { setSearchResults([]); setSearchState("idle"); return; }
    setSearchState("loading");
    let cancelled = false;
    const t = setTimeout(() => {
      (async () => {
        if (!placesTokenRef.current && window.google && window.google.maps && window.google.maps.importLibrary) {
          try {
            const { AutocompleteSessionToken } = await window.google.maps.importLibrary("places");
            placesTokenRef.current = new AutocompleteSessionToken();
          } catch { /* geen token is ook prima */ }
        }
        return searchPlaces(q, placesTokenRef.current || undefined);
      })()
        .then((r) => { if (!cancelled) { setSearchResults(r); setSearchState("done"); } })
        .catch(() => { if (!cancelled) { setSearchResults([]); setSearchState("error"); } });
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
  }, [searchQuery]);

  async function pickPlace(place) {
    skipSearchRef.current = place.label;
    setSearchQuery(place.label);
    setSearchOpen(false);
    setSelectedPin(null);
    let { lat, lng } = place;
    if (place.prediction) {
      try {
        const gp = place.prediction.toPlace();
        await gp.fetchFields({ fields: ["location"] });
        lat = gp.location.lat();
        lng = gp.location.lng();
      } catch {
        setSearchState("error");
        return;
      }
      placesTokenRef.current = null; // nieuwe zoeksessie
    }
    setMapFocus({ lat, lng, zoom: 17, marker: true, label: place.label, nonce: Date.now() });
  }
  function clearSearch() {
    setSearchQuery("");
    setSearchResults([]);
    setSearchState("idle");
    setMapFocus((f) => (f ? { ...f, marker: false, nonce: Date.now() } : f));
  }

  // Bij het aantikken van een pin: adres opzoeken en (eenmalig) locatie vragen.
  useEffect(() => {
    if (!selectedPin) return;
    const id = selectedPin.id;
    if (pinAddresses[id] !== undefined) return;
    let cancelled = false;
    reverseGeocode(selectedPin.position.lat, selectedPin.position.lng)
      .then((addr) => !cancelled && setPinAddresses((m) => ({ ...m, [id]: addr })))
      .catch(() => !cancelled && setPinAddresses((m) => ({ ...m, [id]: null })));
    return () => { cancelled = true; };
  }, [selectedPin && selectedPin.id]);

  function generateCode() {
    if (!selectedPin) return;
    setSheetStage("generating");
    setTimeout(() => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setUnlockCode(code);
      setCodeSeconds(120);
      setSheetStage("code");
    }, 900);
  }

  // Reservering: een wagen 10 minuten vasthouden (gratis).
  useEffect(() => {
    if (!reservation) { setReserveLeft(0); return; }
    const tick = () => {
      const left = Math.max(0, Math.round((reservation.endsAt - Date.now()) / 1000));
      setReserveLeft(left);
      if (left <= 0) setReservation(null);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [reservation]);

  // Meldingen: met serversessie krijgt de melding het nummer van de server.
  async function submitReport(r) {
    if (!synced) {
      setReports((list) => [r, ...list]);
      return r;
    }
    const res = await backendSaveReport({ category: r.category, message: r.text, context: r.context, photo: r.photo || undefined });
    const saved = res.ok ? { ...r, id: res.id, reporter: res.reporter || r.reporter, photo: null } : r;
    if (!res.ok) setSyncMsg("Je melding is alleen lokaal bewaard: " + (res.error || "onbekende fout"));
    setReports((list) => [saved, ...list]);
    return saved;
  }

  function reservePin(pin) {
    setReservation({ pinId: pin.id, type: pin.type, endsAt: Date.now() + RESERVE_SECONDS * 1000 });
  }
  function cancelReservation() {
    setReservation(null);
  }

  function confirmUnlocked() {
    if (!selectedPin) return;
    setReservation(null);
    setActiveRide({ pinId: selectedPin.id, type: selectedPin.type, startedAt: new Date().toISOString() });
    setElapsed(0);
    setRiding(true);
    setSelectedPin(null);
    setSheetStage("details");
    setUnlockCode(null);
    setView("riding");
  }

  const [returnCheck, setReturnCheck] = useState(null); // { distance, withinZone } | null

  function endRide(photo) {
    setReturnPhotoOpen(false);
    setRiding(false);
    setChargeStatus("processing");
    setReturnCheck(null);
    setView("payment");

    const rideElapsed = elapsed;
    const rideAccount = account;
    const rideActiveRide = activeRide;

    // Step 1: check whether the stroller was returned near its pickup spot.
    setTimeout(() => {
      const distance = Math.round(Math.random() * 60);
      const withinZone = distance <= 25;
      setReturnCheck({ distance, withinZone });

      // Step 2: automatic incasso — no confirmation needed from the customer.
      setTimeout(() => {
        const type = TYPES[rideActiveRide.type];
        const cost = calcCost(type, rideElapsed);
        const trip = {
          code: "RIT-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
          typeName: type.name,
          duration: rideElapsed,
          cost,
          iban: rideAccount.iban,
          returnDistance: distance,
          returnedAtPickup: withinZone,
          endedAt: new Date().toISOString(),
          photo: photo || null,
        };
        setTrips((t) => [trip, ...t]);
        setLastTrip(trip);
        if (synced && photo) {
          backendSaveTrip({
            wagonType: rideActiveRide.type,
            startedAt: rideActiveRide.startedAt,
            endedAt: trip.endedAt,
            costCents: Math.round(cost * 100),
            photo,
          }).then((r) => {
            if (r.ok) setTrips((t) => t.map((x) => (x.code === trip.code ? { ...x, serverId: r.id } : x)));
            else setSyncMsg("Je rit is niet op de server opgeslagen: " + (r.error || "onbekende fout"));
          });
        }
        setActiveRide(null);
        setElapsed(0);
        setChargeStatus("idle");
        setReturnCheck(null);
        setView("receipt");
      }, 1400);
    }, 1200);
  }

  const accountValid =
    accountForm.firstName.trim() && accountForm.lastName.trim() && accountForm.street.trim() &&
    accountForm.houseNumber.trim() && isValidPostcode(accountForm.postcode) && accountForm.city.trim() &&
    isValidEmail(accountForm.email) && isValidPhone(accountForm.phone) && (googleSignup || isValidPassword(accountForm.password));

  function updateAccount(field, value) {
    setAccountForm((f) => ({ ...f, [field]: value }));
  }
  function proceedToVerify() {
    setAccountTouched(true);
    if (!accountValid) return;
    setPendingAccount({ ...accountForm });
    setVerifyBank(null);
    setRegisterStage("verify");
  }
  function backToForm() {
    setRegisterStage("form");
    setPendingAccount(null);
  }
  function confirmVerification() {
    if (!verifyBank || verifyStatus === "processing") return;
    setVerifyStatus("processing");
    setTimeout(() => {
      const iban = generateIBAN(verifyBank);
      setAccount({ ...pendingAccount, iban, ibanVerified: true, verifiedBank: verifyBank, provider: googleSignup ? "google" : "password" });
      setGoogleSignup(false);
      setIsLoggedIn(true);
      setPendingAccount(null);
      setVerifyBank(null);
      setVerifyStatus("idle");
      setRegisterStage("form");
    }, 1400);
  }
  // Met backend: het Google-token wordt op de server gecontroleerd; daarna halen we ritten en meldingen op.
  async function syncFromServer(credential) {
    const r = await backendLogin(credential);
    if (!r.ok) {
      setSynced(false);
      setSyncMsg(r.error || "Synchroniseren met de server mislukt.");
      return;
    }
    setSynced(true);
    setSyncMsg("");
    const [t, rep] = await Promise.all([backendTrips(), backendReports()]);
    if (t.ok) {
      const names = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v.name]));
      setTrips((local) => {
        const known = new Set(local.map((x) => x.serverId).filter(Boolean));
        return [...local, ...t.trips.filter((x) => !known.has(x.id)).map((x) => tripFromServer(x, names))];
      });
    }
    if (rep.ok) {
      setReports((local) => {
        const known = new Set(local.map((x) => x.id));
        return [...local, ...rep.reports.filter((x) => !known.has(x.id)).map((x) => ({ id: x.id, category: x.category, context: x.context, text: x.message, reporter: { name: x.reporter_name || "", email: x.reporter_email || "" }, at: x.created_at }))];
      });
    }
  }

  function handleGoogleCredential(credential) {
    const info = decodeJwt(credential);
    if (!info || !info.email) {
      setLoginError("Inloggen met Google is mislukt. Probeer het opnieuw.");
      return;
    }
    if (backendEnabled) syncFromServer(credential);
    if (account && account.email.trim().toLowerCase() === info.email.toLowerCase()) {
      setIsLoggedIn(true);
      setLoginError("");
      goMap();
      return;
    }
    // Nieuwe klant: gegevens van Google overnemen, rest nog invullen + iDEAL-verificatie
    setGoogleSignup(true);
    setAccountForm((f) => ({
      ...f,
      firstName: info.given_name || f.firstName,
      lastName: info.family_name || f.lastName,
      email: info.email,
      password: "",
    }));
    setAccountTouched(false);
    setRegisterStage("form");
    setAuthIntent("signup");
    setLoginError("");
    setView("register");
  }
  function editAccount() {
    setAccount(null);
    setAccountTouched(false);
    setIsLoggedIn(false);
    setGoogleSignup(false);
    setRegisterStage("form");
  }

  function updateLogin(field, value) {
    setLoginForm((f) => ({ ...f, [field]: value }));
    setLoginError("");
  }
  function attemptLogin() {
    setLoginTouched(true);
    if (!loginForm.email.trim() || !loginForm.password.trim()) {
      setLoginError("Vul zowel je e-mailadres als je wachtwoord in.");
      return;
    }
    if (!isValidEmail(loginForm.email)) {
      setLoginError("Vul een geldig e-mailadres in.");
      return;
    }
    if (!account) {
      setLoginError("Er is nog geen account met dit e-mailadres.");
      return;
    }
    const emailMatches = loginForm.email.trim().toLowerCase() === account.email.trim().toLowerCase();
    const passwordMatches = loginForm.password === account.password;
    if (!emailMatches || !passwordMatches) {
      setLoginError("E-mailadres of wachtwoord is onjuist.");
      return;
    }
    setIsLoggedIn(true);
    setLoginForm({ email: "", password: "" });
    setLoginError("");
    setLoginTouched(false);
    goMap(); // na inloggen direct naar de kaart
  }
  function logout() {
    if (synced) backendLogout();
    setSynced(false);
    setGoogleSignup(false);
    setIsLoggedIn(false);
    setLoginForm({ email: "", password: "" });
    setReservation(null);
    goMap(); // na uitloggen terug naar de kaart
  }

  // Account verwijderen: eerst op de server (als je daar bent ingelogd), daarna alles lokaal wissen.
  async function deleteAccount() {
    if (riding) return { ok: false, error: "Beëindig eerst je rit." };
    if (synced) {
      const r = await backendDeleteAccount();
      if (!r.ok) return { ok: false, error: r.error || "Verwijderen op de server is niet gelukt." };
    }
    setAccount(null);
    setAccountForm({ firstName: "", lastName: "", street: "", houseNumber: "", postcode: "", city: "", email: "", phone: "", password: "" });
    setAccountTouched(false);
    setPendingAccount(null);
    setTrips([]);
    setReports([]);
    setLastTrip(null);
    setReservation(null);
    setSynced(false);
    setGoogleSignup(false);
    setIsLoggedIn(false);
    setLoginForm({ email: "", password: "" });
    goMap();
    setSyncMsg("Je account en alle bijbehorende gegevens zijn verwijderd.");
    return { ok: true };
  }

  // Demo-only helper: instantly signs in with a sample account so the
  // logged-in state of the app can be previewed without the full
  // registration + iDEAL verification flow.
  function simulateLogin() {
    const demoAccount = {
      firstName: "Eva",
      lastName: "de Vries",
      street: "Coolsingel",
      houseNumber: "40",
      postcode: "3011 AD",
      city: "Rotterdam",
      email: "eva.devries@voorbeeld.nl",
      phone: "0612345678",
      password: "Demo#2026",
      iban: generateIBAN("ING"),
      ibanVerified: true,
      verifiedBank: "ING",
    };
    setAccount(demoAccount);
    setIsLoggedIn(true);
    setLoginForm({ email: "", password: "" });
    setLoginError("");
    setLoginTouched(false);
    goMap();
  }

  function openLogin() {
    setAuthIntent("login");
    setLoginError("");
    setLoginTouched(false);
    setForgotMode(false);
    setForgotSent(false);
    setView("register");
  }
  function openSignup() {
    setAuthIntent("signup");
    setRegisterStage("form");
    setForgotMode(false);
    setForgotSent(false);
    setView("register");
  }
  function openForgotPassword() {
    setForgotEmail(loginForm.email);
    setForgotSent(false);
    setForgotMode(true);
  }
  function backToLogin() {
    setForgotMode(false);
    setForgotSent(false);
  }
  function sendLoginLink() {
    if (!isValidEmail(forgotEmail)) return;
    setForgotSent(true);
  }

  function goMap() {
    setSelectedPin(null);
    setSheetStage("details");
    setUnlockCode(null);
    setView("map");
  }

  const availablePins = filteredPins.filter((p) => !p.busy);
  const nearestInfo = userPos && availablePins.length
    ? availablePins.map((p) => ({ pin: p, d: distanceMeters(userPos, p.position) })).sort((a, b) => a.d - b.d)[0]
    : null;
  const nearbyCount = userPos ? availablePins.filter((p) => distanceMeters(userPos, p.position) <= NEARBY_RADIUS).length : 0;

  return (
    <div style={{ ...body, background: C.paper, color: C.ink, minHeight: "100vh" }} className="flex flex-col">
      <style>{GLOBAL_STYLE}</style>

      {/* ---------------- Header ---------------- */}
      <Header setView={setView} navOpen={navOpen} setNavOpen={setNavOpen} trips={trips} isLoggedIn={isLoggedIn} openLogin={openLogin} openSignup={openSignup} goMap={goMap} />

      {/* ---------------- MAP ---------------- */}
      {view === "map" && (
        <div className="relative flex-1" style={{ height: "calc(100vh - 64px)" }}>
          <div className="absolute inset-0" style={{ zIndex: 0 }}>
            <GoogleMapCanvas
              pins={filteredPins}
              onPinClick={openSheet}
              userPos={userPos}
              focus={mapFocus}
              pickMode={pickMode}
              onPickLocation={(pos) => { setPickMode(false); applyTestLocation(pos, true); }}
              userDraggable={locIsTest}
              onUserDrag={(pos) => applyTestLocation(pos, false)}
            />
          </div>

          {/* search bar overlay */}
          <MapSearchBar ageFilter={ageFilter} setAgeFilter={setAgeFilter} userPos={userPos} mapFocus={mapFocus} searchQuery={searchQuery} setSearchQuery={setSearchQuery} searchResults={searchResults} searchState={searchState} searchOpen={searchOpen} setSearchOpen={setSearchOpen} locIsTest={locIsTest} applyTestLocation={applyTestLocation} pickPlace={pickPlace} clearSearch={clearSearch} />

          {/* locate-me button — links naast de zoomknoppen (rechtsonder) */}
          <MapControls userPos={userPos} locStatus={locStatus} pickMode={pickMode} setPickMode={setPickMode} setNearbyOpen={setNearbyOpen} locMsg={locMsg} requestLocation={requestLocation} applyTestLocation={applyTestLocation} />

          {/* wagens in de buurt: opent via de teller linksonder */}
          <NearbyCard selectedPin={selectedPin} userPos={userPos} pickMode={pickMode} setPickMode={setPickMode} nearbyOpen={nearbyOpen} setNearbyOpen={setNearbyOpen} locIsTest={locIsTest} locMsg={locMsg} openSheet={openSheet} requestLocation={requestLocation} nearestInfo={nearestInfo} nearbyCount={nearbyCount} />

          {/* melding tijdens "kies op kaart" */}
          <PickToast pickMode={pickMode} setPickMode={setPickMode} />

          {/* aantal beschikbare wagens — tik voor de dichtstbijzijnde wagen en navigatie */}
          <NearbyChip nearbyOpen={nearbyOpen} setNearbyOpen={setNearbyOpen} filteredPins={filteredPins} />

          {/* reservering */}
          <ReservationBar
            reservation={selectedPin ? null : reservation}
            reserveLeft={reserveLeft}
            typeName={reservation ? TYPES[reservation.type].name : ""}
            openSheet={() => openSheet(PINS.find((p) => p.id === reservation.pinId))}
            cancelReservation={cancelReservation}
            navUrl={reservation ? mapsDirectionsUrl(PINS.find((p) => p.id === reservation.pinId), userPos) : ""}
          />

          {/* bottom sheet */}
          <PinSheet selectedPin={selectedPin} userPos={userPos} locStatus={locStatus} locIsTest={locIsTest} pinAddresses={pinAddresses} sheetStage={sheetStage} unlockCode={unlockCode} codeSeconds={codeSeconds} account={account} isLoggedIn={isLoggedIn} closeSheet={closeSheet} requestLocation={requestLocation} applyTestLocation={applyTestLocation} generateCode={generateCode} confirmUnlocked={confirmUnlocked} openLogin={openLogin} openSignup={openSignup} reservation={reservation} reserveLeft={reserveLeft} reservePin={reservePin} cancelReservation={cancelReservation} openHelp={() => setHelpOpen(true)} />
        </div>
      )}

      {/* ---------------- RIDING ---------------- */}
      {view === "riding" && activeRide && (
        <RidingView elapsed={elapsed} activeType={activeType} liveCost={liveCost} endRide={() => setReturnPhotoOpen(true)} openHelp={() => setHelpOpen(true)} />
      )}

      {/* ---------------- PAYMENT (automatische afhandeling) ---------------- */}
      {view === "payment" && activeRide && account && (
        <PaymentView elapsed={elapsed} account={account} activeType={activeType} returnCheck={returnCheck} />
      )}

      {/* ---------------- RECEIPT ---------------- */}
      {view === "receipt" && lastTrip && (
        <ReceiptView setView={setView} lastTrip={lastTrip} goMap={goMap} />
      )}

      {/* ---------------- TRIPS ---------------- */}
      {view === "trips" && (
        <TripsView synced={synced} reports={reports} trips={trips} showAllTrips={showAllTrips} setShowAllTrips={setShowAllTrips} account={account} isLoggedIn={isLoggedIn} openLogin={openLogin} openSignup={openSignup} goMap={goMap} />
      )}

      {/* ---------------- PROFIEL / INSTELLINGEN / HANDLEIDING ---------------- */}
      {view === "profile" && isLoggedIn && (
        <ProfileView account={account} trips={trips} synced={synced} setView={setView} goMap={goMap} logout={logout} />
      )}
      {view === "settings" && isLoggedIn && (
        <SettingsView account={account} synced={synced} riding={riding} setView={setView} deleteAccount={deleteAccount} />
      )}
      {view === "guide" && <GuideView goMap={goMap} setView={setView} isLoggedIn={isLoggedIn} />}

      {/* ---------------- OVER ROLLY ---------------- */}
      {view === "about" && (
        <AboutView goMap={goMap} setView={setView} />
      )}

      {/* ---------------- REGISTER / ACCOUNT ---------------- */}
      {view === "register" && <RegisterView account={account} accountForm={accountForm} accountTouched={accountTouched} addressStatus={addressStatus} registerStage={registerStage} pendingAccount={pendingAccount} verifyBank={verifyBank} setVerifyBank={setVerifyBank} verifyStatus={verifyStatus} googleSignup={googleSignup} authIntent={authIntent} isLoggedIn={isLoggedIn} loginForm={loginForm} loginError={loginError} loginTouched={loginTouched} forgotMode={forgotMode} forgotEmail={forgotEmail} setForgotEmail={setForgotEmail} forgotSent={forgotSent} updateAccount={updateAccount} proceedToVerify={proceedToVerify} backToForm={backToForm} confirmVerification={confirmVerification} handleGoogleCredential={handleGoogleCredential} editAccount={editAccount} updateLogin={updateLogin} attemptLogin={attemptLogin} simulateLogin={simulateLogin} openLogin={openLogin} openSignup={openSignup} openForgotPassword={openForgotPassword} backToLogin={backToLogin} sendLoginLink={sendLoginLink} goMap={goMap} />}

      {syncMsg && (
        <div
          role="status"
          data-testid="sync-msg"
          className="fixed left-3 right-3 bottom-3 mx-auto max-w-lg rounded-xl px-4 py-3 text-sm flex items-start justify-between gap-3"
          style={{ background: C.ink, color: C.paper, zIndex: 60 }}
        >
          <span>{syncMsg}</span>
          <button onClick={() => setSyncMsg("")} aria-label="Melding sluiten" className="underline shrink-0">Sluiten</button>
        </div>
      )}

      {/* ---------------- Dialogen ---------------- */}
      {returnPhotoOpen && activeType && (
        <ReturnPhotoDialog typeName={activeType.name} onCancel={() => setReturnPhotoOpen(false)} onConfirm={endRide} />
      )}
      {helpOpen && (
        <HelpDialog
          reporter={isLoggedIn && account ? { name: `${account.firstName || ""} ${account.lastName || ""}`.trim(), email: account.email } : null}
          synced={synced}
          onLogin={() => { setHelpOpen(false); openLogin(); }}
          context={
            selectedPin
              ? `${TYPES[selectedPin.type].name}${pinAddresses[selectedPin.id] ? ", " + pinAddresses[selectedPin.id] : ""}`
              : activeType
              ? `${activeType.name} (huidige rit)`
              : null
          }
          onClose={() => setHelpOpen(false)}
          onSubmit={submitReport}
        />
      )}
    </div>
  );
}
