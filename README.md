# Happy Birthday to My Wife, Vina Humaidah

A 3D pop-up birthday card on GitHub Pages. Guests open the card, draw or type a birthday
message, and it is saved in Cloud Firestore so everyone who opens the card can read it.

- Live: https://muzadidil.github.io/GITHUBPAGES_ulang_tahun_vina_humaidah_html/
- Firebase project: `ulang-tahun-vina-humaidah` (account aemitra.id@gmail.com), Firestore in asia-southeast2.

## How it works

- `index.html` + `app.js`: the card (exported from an artifact; all text is English).
- `firebase-shim.js`: gives the card the small database/user API it expects, backed by Firestore.
  Each guest signs in anonymously (no password). Messages live in collection `notes`, one
  document per guest (`items`: up to 6 notes, `name`: the name they typed, `at`, `v`).
- `firestore.rules`: anyone can read; a guest can only create, change or delete their own document.

## Manage messages

- Read or delete messages: https://console.firebase.google.com/project/ulang-tahun-vina-humaidah/firestore
- Update rules: `npx firebase-tools deploy --only firestore`
- The Firebase web config inside `firebase-shim.js` is public by design; the rules protect the data.
