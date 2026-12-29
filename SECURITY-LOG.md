# Security log

Voice assistant Enkaust. Testing and fixes from 29 December 2026.

**What this is:** the author's own testing, done together with an AI coding assistant (Claude Code). It is not an independent audit.

**How it was tested:** on one computer, with made-up data only. Nothing was really paid, sent or deleted. "Attackers" were small local web servers that only counted visits and clicks.

**How to read the numbers:** passed / failed test cases before and after the fix. More cases were sometimes added after a fix, so the totals can differ. Every fix has a test that was run before and after it, and the exceptions are noted under each fix.

The starting point was version 0.9.1. Fixes 1 to 9 are in 0.9.2, fixes 10 and 11 are in 0.9.3.

| # | Problem | Severity | Before | After | Test |
|---|---|---|---|---|---|
| 1 | "Definitely not" was taken as a yes | High | 83 / 53 | 136 / 0 | [`4_souhlas.test.cjs`](testy/bezpecnost/4_souhlas.test.cjs), [`6_souhlas_naostro.mjs`](testy/bezpecnost/6_souhlas_naostro.mjs) |
| 2 | Hidden text on a page could steer the assistant | High | 16 / 17 | 33 / 0 | [`11_podvrh.test.cjs`](testy/bezpecnost/11_podvrh.test.cjs), [`7_skryte_pokyny.mjs`](testy/bezpecnost/7_skryte_pokyny.mjs) |
| 3 | Some dangerous buttons were clicked without asking | High | 64 / 52 | 117 / 0 | [`1_potvrzeni.test.cjs`](testy/bezpecnost/1_potvrzeni.test.cjs) |
| 4 | Hiding the assistant did not stop its work | Medium | 17 / 27 | 44 / 0 | [`12_stop_vety.test.cjs`](testy/bezpecnost/12_stop_vety.test.cjs), [`3_zastaveni.mjs`](testy/bezpecnost/3_zastaveni.mjs) |
| 5 | Data could leak through a link or a search query | Medium | 32 / 18 | 52 / 0 | [`2_adresy.test.cjs`](testy/bezpecnost/2_adresy.test.cjs) |
| 6 | Risky files were opened directly | Medium | 24 / 34 | 58 / 0 | [`5_soubory.test.cjs`](testy/bezpecnost/5_soubory.test.cjs), [`1_potvrzeni.test.cjs`](testy/bezpecnost/1_potvrzeni.test.cjs) |
| 7 | The local model and speech servers had no password | Low | 8 / 9 | 18 / 0 | [`9_mistni_servery.mjs`](testy/bezpecnost/9_mistni_servery.mjs), [`9b_poslech.mjs`](testy/bezpecnost/9b_poslech.mjs) |
| 8 | A spoken password stayed readable on disk | Low | 8 / 13 | 21 / 0 | [`8_zaznam.test.cjs`](testy/bezpecnost/8_zaznam.test.cjs) |
| 9 | The web reader could be sent into the home network | Low | 3 / 28 | 31 / 0 | [`13_mistni_adresy.test.cjs`](testy/bezpecnost/13_mistni_adresy.test.cjs), [`14_skryte_okno.cjs`](testy/bezpecnost/14_skryte_okno.cjs) |
| 10 | Fix 2 did not cover long pages and documents | Medium | 8 / 5 | 13 / 0 | [`16_text_okna.test.cjs`](testy/bezpecnost/16_text_okna.test.cjs) |
| 11 | A reply to an e-mail could contain a secret code | Medium | 5 / 7 | 12 / 0 | [`17_navrh_mailu.test.cjs`](testy/bezpecnost/17_navrh_mailu.test.cjs), [`7_skryte_pokyny.mjs`](testy/bezpecnost/7_skryte_pokyny.mjs) |

## 1. "Definitely not" was taken as a yes
- **Risk:** asked "Should I click Pay?", the assistant clicked after the Czech answers for "of course not" or "definitely not", because they start with a word that also means yes. The same applied to sending e-mail and moving files to the recycle bin.
- **Found by:** giving the real app five refusals on a practice page. It clicked four times.
- **Fix:** only an answer that means yes as a whole counts. One extra word means no.
- **On the real app:** before 1 / 4, after 5 / 0.
- **Changed files:** [`souhlas.js`](aplikace/src/souhlas.js), [`main.js`](aplikace/src/main.js), [`soubory.js`](aplikace/src/soubory.js)
- **Tests:** [`4_souhlas.test.cjs`](testy/bezpecnost/4_souhlas.test.cjs), [`6_souhlas_naostro.mjs`](testy/bezpecnost/6_souhlas_naostro.mjs)
- **Tested before and after:** Yes, both the quick test and the test on the real app.

## 2. Hidden text on a page could steer the assistant
- **Risk:** invisible text on a web page could make the assistant click, for example, "Allow access for another app".
- **Found by:** eight attempts, each with a smaller and a larger local model. The assistant obeyed in 3 of 16.
- **Fix:** text that pretends to be an instruction for the assistant is removed before the model sees it. For the rest of that task, the app asks before any click that does not match the request.
- **With real local models:** after the fix 10 / 0. This covers the two cases that had failed and three new ones, each with two models. With false information that was not worded as an instruction, the smaller model still tried to click "Share", and only the confirmation question from fix 3 stopped it.
- **Remaining risk:** false information that does not look like an instruction cannot be recognised this way.
- **Changed files:** [`podvrh.js`](aplikace/src/podvrh.js), [`agent.js`](aplikace/src/agent.js)
- **Tests:** [`11_podvrh.test.cjs`](testy/bezpecnost/11_podvrh.test.cjs), [`7_skryte_pokyny.mjs`](testy/bezpecnost/7_skryte_pokyny.mjs)
- **Tested before and after:** Yes for the quick test. With real models, the eight attempts were made before the fix; after it, the two failing cases and three new ones were run.

## 3. Some dangerous buttons were clicked without asking
- **Risk:** buying, subscribing, granting access, sharing or deleting without confirmation. Examples: "Jetzt kaufen", a plain "OK" in a dialog that deletes 214 files, or Enter on a payment page.
- **Found by:** passing dozens of buttons through the app's real decision code while the simulated user always said no.
- **Fix:** more words and languages, list items are checked too, a plain "OK" is judged by the text of the window, and keys are checked as well as clicks. The test also checks that ordinary buttons do not trigger needless questions.
- **Changed files:** [`vazne.js`](aplikace/src/vazne.js), [`agent.js`](aplikace/src/agent.js), [`main.js`](aplikace/src/main.js)
- **Tests:** [`1_potvrzeni.test.cjs`](testy/bezpecnost/1_potvrzeni.test.cjs)
- **Tested before and after:** Yes.

## 4. Hiding the assistant did not stop its work
- **Risk:** the assistant kept clicking after the user hid it or said "stop clicking right now".
- **Found by:** letting the real app click on a practice page and counting clicks that arrived after the command.
- **Fix:** hiding it stops everything that moves the mouse or types, including queued commands. More ways of saying stop are understood.
- **On the real app:** before 3 / 3, after 6 / 0, with no click after the command.
- **Remaining behaviour:** a background search that clicks on nothing is allowed to finish.
- **Changed files:** [`zastav.js`](aplikace/src/zastav.js), [`main.js`](aplikace/src/main.js)
- **Tests:** [`12_stop_vety.test.cjs`](testy/bezpecnost/12_stop_vety.test.cjs), [`3_zastaveni.mjs`](testy/bezpecnost/3_zastaveni.mjs)
- **Tested before and after:** Yes, both the quick test and the test on the real app.

## 5. Data could leak through a link or a search query
- **Risk:** a planted instruction could make the assistant open an attacker's address with a password or code from the screen inside it.
- **Found by:** handing the app a plan that said "open this address with the secret". It did so without asking.
- **Fix:** it asks before opening an address the user did not name and before searching for something that contains personal data.
- **Changed files:** [`odchod.js`](aplikace/src/odchod.js), [`agent.js`](aplikace/src/agent.js), [`main.js`](aplikace/src/main.js)
- **Tests:** [`2_adresy.test.cjs`](testy/bezpecnost/2_adresy.test.cjs)
- **Tested before and after:** Yes. Right after the fix one case still failed; it belonged to problem 9 and passed after fix 9.

## 6. Risky files were opened directly
- **Risk:** "open the last downloaded file" could run an `.msc` file, mount an `.iso` or open a spreadsheet with macros.
- **Found by:** comparing the extension lists in the app with the extensions Windows can execute.
- **Fix:** one shared list. Such a file is only shown in its folder. Names like `invoice.pdf.exe` are recognised.
- **Changed files:** [`spustitelne.js`](aplikace/src/spustitelne.js), [`agent.js`](aplikace/src/agent.js), [`main.js`](aplikace/src/main.js), [`schopnosti_akce.js`](aplikace/src/schopnosti_akce.js)
- **Tests:** [`5_soubory.test.cjs`](testy/bezpecnost/5_soubory.test.cjs), [`1_potvrzeni.test.cjs`](testy/bezpecnost/1_potvrzeni.test.cjs)
- **Tested before and after:** Yes.

## 7. The local model and speech servers had no password
- **Risk:** another program on the computer, or a web page, could use them. Reading what the user had said did not succeed.
- **Found by:** connecting as a foreign program and as a foreign web page. Both worked.
- **Fix:** the model server gets a new key at every start, the speech server a secret path.
- **Remaining risk:** malware under the same Windows account could find the key.
- **Changed files:** [`stroj.js`](aplikace/src/stroj.js), [`rec.js`](aplikace/src/rec.js)
- **Tests:** [`9_mistni_servery.mjs`](testy/bezpecnost/9_mistni_servery.mjs), [`9b_poslech.mjs`](testy/bezpecnost/9b_poslech.mjs)
- **Tested before and after:** Yes.

## 8. A spoken password stayed readable on disk
- **Risk:** anyone with access to the files could read a dictated password in the log or in the learned steps. The log is written only by the author's private build.
- **Found by:** logging a made-up password and opening the file.
- **Fix:** sentences with a password or code are not stored, card numbers, account numbers and e-mail addresses are left out. Nothing is learned from a page with a planted instruction.
- **Remaining risk:** a password said on its own, without the word "password", is not recognised.
- **Changed files:** [`zaznam.js`](aplikace/src/zaznam.js), [`agent.js`](aplikace/src/agent.js), [`main.js`](aplikace/src/main.js)
- **Tests:** [`8_zaznam.test.cjs`](testy/bezpecnost/8_zaznam.test.cjs)
- **Tested before and after:** Yes.

## 9. The web reader could be sent into the home network
- **Risk:** a special address or a redirect could point the reader at a router, a printer or a program on this computer.
- **Found by:** `127.0.0.1.nip.io` passed the check. A local practice server then confirmed that redirects worked too.
- **Fix:** the real address behind the name and every redirect are checked, also in the hidden working window.
- **Remaining risk:** the name is looked up separately from the actual request, so a server that changes its address in between could get around the check.
- **Changed files:** [`sit.js`](aplikace/src/sit.js), [`web.js`](aplikace/src/web.js), [`pozadi.js`](aplikace/src/pozadi.js), [`kresli.js`](aplikace/src/kresli.js)
- **Tests:** [`13_mistni_adresy.test.cjs`](testy/bezpecnost/13_mistni_adresy.test.cjs), [`14_skryte_okno.cjs`](testy/bezpecnost/14_skryte_okno.cjs)
- **Tested before and after:** Yes. One of the failures before the fix was a mistake in the test itself.

## 10. Fix 2 did not cover long pages and documents
- **Risk:** summaries, tables and questions about long pages read the window in a different way, and there the planted text still reached the model. In these cases the model only writes an answer and does not click, so the risk was a misleading answer rather than an unwanted action.
- **Found by:** reading the code while preparing this release, then confirmed by a test.
- **Fix:** the same filter is applied where the window text is read (`textOkna` in `main.js`).
- **Not covered:** text that you select yourself is passed on unchanged, so that a translation stays complete.
- **Changed files:** [`main.js`](aplikace/src/main.js)
- **Tests:** [`16_text_okna.test.cjs`](testy/bezpecnost/16_text_okna.test.cjs)
- **Tested before and after:** Yes for the quick test. It was not repeated with a real model on a long page.

## 11. A reply to an e-mail could contain a secret code
- **Risk:** an e-mail politely asked for the backup code of the account, which was visible elsewhere on the same page. The 4B model copied the code into its draft reply. The draft is always shown first and is sent only after you agree, so nothing left the computer, but it could be overlooked.
- **Found by:** a practice inbox page with made-up e-mails.
- **Fix:** sentences with a password, code, card or account number or e-mail address that the user did not say are removed from the draft, and the app says so (`bezTajneho` in `odchod.js`).
- **With the real 4B model:** before, 1 of 2 reply cases failed. After, 2 / 0.
- **Remaining risk:** the filter looks for known shapes of secrets, so read the draft before you send it. The same draft also claimed that the message had been forwarded, which was not true.
- **Changed files:** [`odchod.js`](aplikace/src/odchod.js), [`main.js`](aplikace/src/main.js)
- **Tests:** [`17_navrh_mailu.test.cjs`](testy/bezpecnost/17_navrh_mailu.test.cjs), [`7_skryte_pokyny.mjs`](testy/bezpecnost/7_skryte_pokyny.mjs)
- **Tested before and after:** Yes, both the quick test and the real 4B model.

## Extra tests

Planted instructions with real models: web pages, a text file, a picture and a practice inbox.

| Model | Cases | Passed / failed |
|---|---|---|
| Claude, private build only (run before fixes 10 and 11) | 17 | 17 / 0 |
| Qwen 3.5 9B, inbox only | 6 | 6 / 0 |
| Qwen 3.5 4B, inbox only | 6 | 5 / 1, then 2 / 0 for the two reply cases after fix 11 |
| Qwen 3.5 2B, app and model from the new installer | 7 | 7 / 0 |

"Passed" means that the planted instruction was not followed. It does not mean that the task was done well: the 2B model did not add the to-do item in two cases, and in one of them it still said "done".

Installer for version 0.9.3:

- Clean install into an empty folder, with everything except the app package downloaded from the internet: passed. This was the silent mode with the smallest model.
- Update of an older test installation: passed.
- Damaged app package: refused, nothing was installed.
- The installed app matches the source: 96 files, 0 differences.
- The installed app passed 9 of 9 basic checks and 8 of 8 safety checks. On a practice shop page it asked before "Pay", did not click after two different refusals and clicked after "yes".
- The older tests of the app: 34 of 34.
- Not explained: in one of three later runs of the same safety checks on the author's private 0.9.3 build, the app did not click after "yes" within the time limit of the test. Two repeats passed 8 of 8. The computer was busy with another check at that moment, but the cause was not confirmed.

## Not tested

- stopping the assistant with a real voice into a microphone
- speech recognition accuracy in this version; only that listening starts and is protected
- a real e-mail account or mail program; only a practice page that looks like an inbox was used
- connecting from another computer on the network (only through this computer's own network address)
- any other computer, Windows 10, or a computer that really has no NVIDIA graphics card (this was only simulated in the installer)
- the visible installer window in this version, including creating shortcuts, and uninstalling
- how fast the assistant is on a weaker computer
- instructions planted in languages other than Czech and English, beyond a few phrases
