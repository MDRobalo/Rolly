import { Loader2, UserRound, Pencil, ArrowRight, ArrowLeft, CreditCard, ShieldCheck, LogIn, Mail } from "lucide-react";
import { GoogleButton } from "../components/GoogleButton.jsx";
import { Eyebrow, Row, TextField } from "../components/ui.jsx";
import { IDEAL_BANKS } from "../lib/constants.js";
import { maskIBAN } from "../lib/format.js";
import { C, body, display, mono } from "../lib/theme.js";
import { isValidEmail, isValidPassword, isValidPhone, isValidPostcode } from "../lib/validation.js";

export function RegisterView({ account, accountForm, accountTouched, addressStatus, registerStage, pendingAccount, verifyBank, setVerifyBank, verifyStatus, googleSignup, authIntent, isLoggedIn, loginForm, loginError, loginTouched, forgotMode, forgotEmail, setForgotEmail, forgotSent, updateAccount, proceedToVerify, backToForm, confirmVerification, handleGoogleCredential, editAccount, updateLogin, attemptLogin, simulateLogin, openLogin, openSignup, openForgotPassword, backToLogin, sendLoginLink, goMap }) {
        const showLoginForm = !isLoggedIn && (!!account || authIntent === "login");
        return (
        <section className="max-w-2xl mx-auto px-5 sm:px-8 py-14 w-full">
          <button onClick={goMap} className="flex items-center gap-1.5 text-sm mb-8" style={{ color: C.inkSoft }}>
            <ArrowLeft size={15} /> Terug naar de kaart
          </button>
          <Eyebrow>Account</Eyebrow>
          <h2 style={{ ...display, fontWeight: 600 }} className="text-3xl mb-3">
            {account && isLoggedIn
              ? "Jouw gegevens"
              : showLoginForm
              ? "Inloggen"
              : registerStage === "verify"
              ? "Verifieer via iDEAL"
              : "Account aanmaken"}
          </h2>
          {!showLoginForm && !account && registerStage === "form" && (
            <p className="mb-10 max-w-lg" style={{ color: C.inkSoft }}>
              Leg je NAW-gegevens en een wachtwoord eenmalig vast. In de volgende stap verifiëren we
              je rekening via iDEAL.
            </p>
          )}
          {!showLoginForm && !account && registerStage === "verify" && (
            <p className="mb-10 max-w-lg" style={{ color: C.inkSoft }}>
              Met een verificatiebetaling van €0,01 via iDEAL herkennen we automatisch de IBAN van je
              gekozen bank en stellen we automatische incasso in voor toekomstige ritten. Dit bedrag
              krijg je direct terug.
            </p>
          )}
          {showLoginForm && !forgotMode && (
            <p className="mb-10 max-w-lg" style={{ color: C.inkSoft }}>
              {account
                ? "Log in met het e-mailadres en wachtwoord waarmee je bent geregistreerd."
                : "Log in met je e-mailadres en wachtwoord, of maak hieronder een nieuw account aan."}
            </p>
          )}

          {account && isLoggedIn ? (
            <div className="rounded-2xl p-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center rounded-full flex-shrink-0" style={{ width: 40, height: 40, background: C.paperDeep }}>
                  <UserRound size={19} style={{ color: C.moss }} />
                </div>
                <div className="min-w-0">
                  <div style={{ ...display, fontWeight: 600 }} className="text-lg truncate">{account.firstName} {account.lastName}</div>
                  <div className="text-sm truncate" style={{ color: C.inkSoft }}>{account.email}</div>
                </div>
              </div>
              <div className="space-y-2.5 text-sm pt-5" style={{ borderTop: `1px solid ${C.lineLight}` }}>
                <Row label="Adres" value={`${account.street} ${account.houseNumber}`} />
                <Row label="Postcode / plaats" value={`${account.postcode} ${account.city}`} />
                <Row label="Telefoon" value={account.phone} />
                <Row label="IBAN" value={maskIBAN(account.iban)} />
              </div>
              <div className="flex items-center gap-2 mt-5 pt-5 text-sm" style={{ borderTop: `1px solid ${C.lineLight}`, color: C.moss }}>
                <ShieldCheck size={16} /> Automatische incasso actief — geverifieerd via {account.verifiedBank}
              </div>
              <p className="text-xs mt-3" style={{ color: C.inkSoft }}>
                Een bevestiging van je wachtwoord is verzonden naar {account.email}.
              </p>
              <button onClick={editAccount} className="w-full mt-5 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2.5 text-sm font-semibold" style={{ border: `1px solid ${C.line}` }}>
                <Pencil size={13} /> Bewerken
              </button>
            </div>
          ) : showLoginForm ? (
            forgotMode ? (
              <div className="max-w-sm space-y-4">
                {!forgotSent ? (
                  <>
                    <p className="text-sm" style={{ color: C.inkSoft }}>
                      Vul je e-mailadres in en we sturen je een eenmalige inloglink waarmee je zonder
                      wachtwoord kunt inloggen.
                    </p>
                    <div className="block text-sm">
                      <span className="block mb-1.5 font-medium">E-mailadres</span>
                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="naam@voorbeeld.nl"
                        className="w-full rounded-lg px-3 py-2.5 text-sm"
                        style={{ border: `1px solid ${C.line}`, background: C.card, ...body }}
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={backToLogin}
                        className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                        style={{ border: `1px solid ${C.line}`, color: C.ink }}
                      >
                        <ArrowLeft size={15} /> Terug
                      </button>
                      <button
                        onClick={sendLoginLink}
                        disabled={!isValidEmail(forgotEmail)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity"
                        style={{ background: C.ink, color: C.paper, opacity: isValidEmail(forgotEmail) ? 1 : 0.4 }}
                      >
                        <Mail size={15} /> Verstuur inloglink
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rounded-xl p-4 flex items-center gap-3" style={{ background: C.paperDeep }}>
                      <Mail size={18} style={{ color: C.moss }} />
                      <div className="text-sm">
                        <div className="font-medium">Inloglink verstuurd</div>
                        <div style={{ color: C.inkSoft }}>Check je inbox op {forgotEmail}.</div>
                      </div>
                    </div>
                    <button
                      onClick={backToLogin}
                      className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                      style={{ border: `1px solid ${C.line}`, color: C.ink }}
                    >
                      <ArrowLeft size={15} /> Terug naar inloggen
                    </button>
                  </>
                )}
              </div>
            ) : (
            <div className="max-w-sm space-y-4">
              <TextField
                label="E-mailadres"
                type="email"
                value={loginForm.email}
                onChange={(v) => updateLogin("email", v)}
                touched={loginTouched}
                valid={isValidEmail(loginForm.email)}
                placeholder="naam@voorbeeld.nl"
                error="Vul een geldig e-mailadres in."
              />
              <div>
                <TextField
                  label="Wachtwoord"
                  type="password"
                  value={loginForm.password}
                  onChange={(v) => updateLogin("password", v)}
                  touched={loginTouched}
                  valid={loginForm.password.trim().length > 0}
                  placeholder="••••••••"
                  error="Vul je wachtwoord in."
                />
                <button onClick={openForgotPassword} className="text-xs font-medium underline mt-1.5" style={{ color: C.inkSoft }}>
                  Wachtwoord vergeten?
                </button>
              </div>
              {loginError && <p className="text-sm" style={{ color: C.rust }}>{loginError}</p>}
              <button
                onClick={attemptLogin}
                className="inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-sm font-semibold"
                style={{ background: C.ink, color: C.paper }}
              >
                <LogIn size={15} /> Inloggen
              </button>
              <div className="flex items-center gap-3 pt-1" style={{ color: C.inkSoft }}>
                <div className="flex-1 h-px" style={{ background: C.line }} />
                <span className="text-xs">of</span>
                <div className="flex-1 h-px" style={{ background: C.line }} />
              </div>
              <GoogleButton onCredential={handleGoogleCredential} label="signin_with" />
              {!account && (
                <p className="text-sm pt-2" style={{ color: C.inkSoft }}>
                  Nog geen account?{" "}
                  <button onClick={openSignup} className="font-semibold underline" style={{ color: C.ink }}>
                    Account aanmaken
                  </button>
                </p>
              )}
              <div className="pt-4 mt-2" style={{ borderTop: `1px dashed ${C.line}` }}>
                <button
                  onClick={simulateLogin}
                  className="text-xs font-medium underline"
                  style={{ color: C.inkSoft }}
                >
                  Demo: bekijk de app alsof je al bent ingelogd
                </button>
              </div>
            </div>
            )
          ) : registerStage === "verify" ? (
            <div className="max-w-md">
              <div className="rounded-xl p-4 mb-6 flex items-center gap-3" style={{ background: C.paperDeep }}>
                <CreditCard size={18} style={{ color: C.moss }} />
                <div className="text-sm">
                  <div className="font-medium">{pendingAccount?.firstName} {pendingAccount?.lastName}</div>
                  <div style={{ color: C.inkSoft }}>IBAN wordt herkend zodra je hieronder je bank kiest en betaalt</div>
                </div>
              </div>

              <p className="text-sm mb-3 font-medium">Kies je bank</p>
              <div className="grid grid-cols-2 gap-2.5 mb-6">
                {IDEAL_BANKS.map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setVerifyBank(bank)}
                    className="rounded-lg py-2.5 px-3 text-sm text-left"
                    style={{
                      border: `1px solid ${verifyBank === bank ? C.ink : C.line}`,
                      background: verifyBank === bank ? C.ink : C.card,
                      color: verifyBank === bank ? C.paper : C.ink,
                    }}
                  >
                    {bank}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={backToForm}
                  disabled={verifyStatus === "processing"}
                  className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
                  style={{ border: `1px solid ${C.line}`, color: C.ink }}
                >
                  <ArrowLeft size={15} /> Terug
                </button>
                <button
                  onClick={confirmVerification}
                  disabled={!verifyBank || verifyStatus === "processing"}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity"
                  style={{ background: C.amber, color: "#fff", opacity: !verifyBank || verifyStatus === "processing" ? 0.6 : 1 }}
                >
                  {verifyStatus === "processing" ? (
                    <><Loader2 size={15} className="animate-spin" /> Verifiëren…</>
                  ) : (
                    <><ShieldCheck size={15} /> Verifieer €0,01</>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-8 max-w-md">
              {googleSignup ? (
                <div className="rounded-xl p-4 text-sm" style={{ background: C.paperDeep }}>
                  Je bent met Google ingelogd als <strong>{accountForm.email}</strong>. Vul hieronder je adres en
                  telefoonnummer aan; een wachtwoord is niet nodig.
                </div>
              ) : (
                <div>
                  <GoogleButton onCredential={handleGoogleCredential} label="signup_with" />
                  <div className="flex items-center gap-3 mt-4" style={{ color: C.inkSoft }}>
                    <div className="flex-1 h-px" style={{ background: C.line }} />
                    <span className="text-xs">of vul zelf in</span>
                    <div className="flex-1 h-px" style={{ background: C.line }} />
                  </div>
                </div>
              )}
              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">Persoonsgegevens</div>
                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                  <TextField label="Voornaam" value={accountForm.firstName} onChange={(v) => updateAccount("firstName", v)} touched={accountTouched} valid={!!accountForm.firstName.trim()} />
                  <TextField label="Achternaam" value={accountForm.lastName} onChange={(v) => updateAccount("lastName", v)} touched={accountTouched} valid={!!accountForm.lastName.trim()} />
                </div>
                <TextField label="Telefoonnummer" type="tel" value={accountForm.phone} onChange={(v) => updateAccount("phone", v)} touched={accountTouched} valid={isValidPhone(accountForm.phone)} placeholder="06 12345678" error="Vul een geldig Nederlands telefoonnummer in." />
              </div>
              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">Adresgegevens</div>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="col-span-2">
                    <TextField label="Straat" value={accountForm.street} onChange={(v) => updateAccount("street", v)} touched={accountTouched} valid={!!accountForm.street.trim()} />
                  </div>
                  <TextField label="Huisnr." value={accountForm.houseNumber} onChange={(v) => updateAccount("houseNumber", v)} touched={accountTouched} valid={!!accountForm.houseNumber.trim()} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <TextField label="Postcode" value={accountForm.postcode} onChange={(v) => updateAccount("postcode", v)} touched={accountTouched} valid={isValidPostcode(accountForm.postcode)} placeholder="1234 AB" error="Gebruik het formaat 1234 AB." />
                  <TextField label="Woonplaats" value={accountForm.city} onChange={(v) => updateAccount("city", v)} touched={accountTouched} valid={!!accountForm.city.trim()} />
                </div>
                {addressStatus === "loading" && (
                  <p className="text-xs mt-2 flex items-center gap-1.5" style={{ color: C.inkSoft }}>
                    <Loader2 size={12} className="animate-spin" /> Straat en woonplaats opzoeken…
                  </p>
                )}
                {addressStatus === "done" && (
                  <p className="text-xs mt-2" style={{ color: C.moss }}>Straat en woonplaats automatisch ingevuld op basis van je postcode en huisnummer.</p>
                )}
                {addressStatus === "error" && (
                  <p className="text-xs mt-2" style={{ color: C.rust }}>Kon geen adres vinden — vul straat en woonplaats zelf in.</p>
                )}
              </div>
              <div>
                <div style={{ ...mono, fontSize: 12, color: C.moss }} className="uppercase tracking-wide mb-3">Contactgegevens</div>
                <div className="space-y-4">
                  <TextField label="E-mailadres" type="email" value={accountForm.email} onChange={(v) => updateAccount("email", v)} touched={accountTouched} valid={isValidEmail(accountForm.email)} placeholder="naam@voorbeeld.nl" error="Vul een geldig e-mailadres in." />
                  {!googleSignup && (<div>
                    <TextField
                      label="Wachtwoord"
                      type="password"
                      value={accountForm.password}
                      onChange={(v) => updateAccount("password", v)}
                      touched={accountTouched}
                      valid={isValidPassword(accountForm.password)}
                      placeholder="Minimaal 8 tekens, met een speciaal teken"
                      error="Gebruik minimaal 8 tekens, met minstens één speciaal teken (bijv. ! ? # @)."
                    />
                    <p className="text-xs mt-2" style={{ color: C.inkSoft }}>
                      Een bevestiging hiervan sturen we na registratie naar het e-mailadres hierboven.
                    </p>
                  </div>)}
                </div>
              </div>
              <div>
                <button onClick={proceedToVerify} className="inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-sm font-semibold" style={{ background: C.ink, color: C.paper }}>
                  Doorgaan naar verificatie <ArrowRight size={15} />
                </button>
                <p className="text-xs mt-3 max-w-sm" style={{ color: C.inkSoft }}>
                  In de volgende stap verifiëren we je rekening met een terugbetaalde €0,01-betaling
                  via iDEAL. Daarbij herkennen we automatisch je IBAN bij de bank die je kiest, en
                  stellen we een machtiging in voor automatische incasso van toekomstige ritten.
                </p>
                <p className="text-sm mt-4" style={{ color: C.inkSoft }}>
                  Al een account?{" "}
                  <button onClick={openLogin} className="font-semibold underline" style={{ color: C.ink }}>
                    Inloggen
                  </button>
                </p>
              </div>
            </div>
          )}
        </section>
        );
}
