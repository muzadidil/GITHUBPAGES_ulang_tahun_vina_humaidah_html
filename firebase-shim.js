/*
 * Birthday card for Vina Humaidah: connects the card's note storage to Cloud Firestore.
 *
 * The card (app.js) was exported from a runtime that provides `window.claude` with a tiny
 * database and user API. This file provides the same API on top of Firebase, so every
 * message guests write on the card is saved in Firestore (collection "notes", one document
 * per guest) and shows up for everyone who opens the card.
 *
 * The values in FIREBASE_CONFIG are public identifiers, not secrets. What protects the data
 * is firestore.rules: anyone can read the messages, but each guest can only write their own.
 */
(function () {
  "use strict";

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyBC9voqtGZAhdlQo_pRF1oaZwBjDlw7mXA",
    authDomain: "ulang-tahun-vina-humaidah.firebaseapp.com",
    projectId: "ulang-tahun-vina-humaidah",
    appId: "1:1001167604974:web:642357efa2c14a4cd1b7ff"
  };
  var SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  var NAME_KEY = "vina.card.name.v1";
  var ASKED_KEY = "vina.card.asked.v1";
  var NAME_MAX = 40;

  var names = new Map(); // guest id -> display name, learned from the notes themselves
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };

  // ---- lazy start: load the SDK and sign the guest in anonymously -------------------------
  var ready = null;
  function start() {
    if (ready) return ready;
    ready = Promise.all([
      import(SDK + "firebase-app.js"),
      import(SDK + "firebase-auth.js"),
      import(SDK + "firebase-firestore.js")
    ]).then(function (m) {
      var app = m[0].initializeApp(FIREBASE_CONFIG);
      var auth = m[1].getAuth(app);
      var fs = m[2];
      var db = fs.initializeFirestore(app, { experimentalForceLongPolling: true });
      return new Promise(function (resolve, reject) {
        var off = m[1].onAuthStateChanged(auth, function (u) {
          if (u) { off(); resolve({ uid: u.uid, db: db, fs: fs }); }
        }, reject);
        m[1].signInAnonymously(auth).catch(reject);
      });
    });
    ready.catch(function () { ready = null; });
    return ready;
  }

  // Firestore error codes look like "permission-denied"; the card expects "permission_denied".
  function fail(e) {
    var code = String((e && e.code) || "").replace(/^[a-z]+\//, "").replace(/-/g, "_");
    if (code === "resource_exhausted") code = "quota_exceeded";
    var out = new Error((e && e.message) || code);
    out.code = code;
    return out;
  }
  var clean = function (o) { return JSON.parse(JSON.stringify(o)); };

  // ---- db: just the three shapes the card uses -------------------------------------------
  var db = {
    collection: function (name) {
      return {
        onSnapshot: function (next, onError) {
          var unsub = function () {};
          var closed = false;
          start().then(function (c) {
            if (closed) return;
            unsub = c.fs.onSnapshot(c.fs.collection(c.db, name), function (snap) {
              snap.docs.forEach(function (d) {
                var n = d.data().name;
                if (typeof n === "string" && n.trim()) names.set(d.id, n.trim());
                else names.delete(d.id);
              });
              next({
                metadata: snap.metadata,
                docChanges: function () {
                  return snap.docChanges().map(function (ch) {
                    return { type: ch.type, doc: { id: ch.doc.id, data: function () { return ch.doc.data(); } } };
                  });
                }
              });
            }, function (e) { if (onError) onError(fail(e)); });
          }, function (e) { if (onError) onError(fail(e)); });
          return function () { closed = true; unsub(); };
        }
      };
    },
    doc: function (path) {
      if (path === "card/config") { // the runtime's per-card settings; not used here
        return {
          get: function () { return Promise.resolve({ exists: false, data: function () { return undefined; } }); },
          set: function () { return Promise.resolve(); },
          delete: function () { return Promise.resolve(); }
        };
      }
      var ref = function (c) { return c.fs.doc(c.db, path); };
      return {
        get: function () {
          return start().then(function (c) { return c.fs.getDoc(ref(c)); }).then(function (d) {
            return { exists: d.exists(), data: function () { return d.data(); } };
          }, function (e) { throw fail(e); });
        },
        set: function (data) {
          var body = clean(data);
          var mine = (lsGet(NAME_KEY) || "").trim() || names.get(path.split("/")[1]) || "";
          if (mine) body.name = mine.slice(0, NAME_MAX);
          return start().then(function (c) { return c.fs.setDoc(ref(c), body); }).catch(function (e) { throw fail(e); });
        },
        delete: function () {
          return start().then(function (c) { return c.fs.deleteDoc(ref(c)); }).catch(function (e) { throw fail(e); });
        }
      };
    }
  };

  // ---- user: every guest is an anonymous signer; nobody is an owner/editor in the page ----
  var user = {
    id: function () { return start().then(function (c) { return c.uid; }); },
    can: function () { return Promise.resolve(true); },
    isOwner: function () { return Promise.resolve(false); },
    canEdit: function () { return Promise.resolve(false); },
    profiles: function (ids) {
      var out = {};
      (ids || []).forEach(function (id) { out[id] = { name: names.get(id) || "" }; });
      return Promise.resolve(out);
    }
  };

  window.claude = {
    use: function (what) {
      if (what === "db") return start().then(function () { return db; });
      if (what === "user") return Promise.resolve(user);
      return Promise.reject(new Error("unsupported: " + what));
    }
  };

  // ---- ask for the guest's name once, right before they first sign ------------------------
  function askName() {
    return new Promise(function (done) {
      var wrap = document.createElement("div");
      wrap.setAttribute("role", "dialog");
      wrap.setAttribute("aria-modal", "true");
      wrap.setAttribute("aria-labelledby", "who-title");
      wrap.style.cssText = "position:fixed;inset:0;z-index:40;display:grid;place-items:center;padding:16px;background:rgba(6,5,12,.6)";
      wrap.innerHTML =
        '<section style="width:min(420px,100%);box-sizing:border-box;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:22px;box-shadow:0 20px 70px rgba(0,0,0,.7)">' +
        '<h2 id="who-title" style="font:400 24px/1.1 var(--display);color:var(--gold);letter-spacing:.05em;margin:0 0 10px">Who is signing?</h2>' +
        '<p style="margin:0 0 14px;color:var(--muted)">Your name appears when someone points at your note on the card.</p>' +
        '<input id="who-name" maxlength="' + NAME_MAX + '" autocomplete="name" placeholder="Your name" style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:var(--cream);font:inherit;font-size:16px;-webkit-user-select:text;user-select:text">' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap">' +
        '<button id="who-skip" class="sec" type="button">Stay anonymous</button>' +
        '<button id="who-ok" class="cta" type="button" style="font-size:15px;padding:12px 22px 11px">Continue</button>' +
        '</div></section>';
      document.body.appendChild(wrap);
      var input = wrap.querySelector("#who-name");
      input.value = lsGet(NAME_KEY) || "";
      function finish(save) {
        if (save) {
          var v = input.value.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
          if (v) lsSet(NAME_KEY, v);
        }
        lsSet(ASKED_KEY, "1");
        wrap.remove();
        done();
      }
      wrap.querySelector("#who-ok").onclick = function () { finish(true); };
      wrap.querySelector("#who-skip").onclick = function () { finish(false); };
      input.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") finish(true);
        else if (e.key === "Escape") finish(false);
      });
      setTimeout(function () { input.focus(); }, 30);
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("#b-sign");
    if (!b || lsGet(ASKED_KEY)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    askName().then(function () { b.click(); });
  }, true);
})();
