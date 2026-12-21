// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDVkYYIdYCSd8BNrxRO_OFyMLwR1PeTPHQ",
  authDomain: "decorate-my-tree-b5d66.firebaseapp.com",
  databaseURL: "https://decorate-my-tree-b5d66-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "decorate-my-tree-b5d66",
  storageBucket: "decorate-my-tree-b5d66.firebasestorage.app",
  messagingSenderId: "830306615634",
  appId: "1:830306615634:web:d132c55a9879adcf007a8b",
  measurementId: "G-CKGKEY7QS8"
};

const treeArea = document.getElementById("treeArea");
const ornaments = document.getElementById("ornaments");
const giftCount = document.getElementById("giftCount");
const writeBox = document.getElementById("writeBox");
const readBox = document.getElementById("readBox");
const form = document.getElementById("giftForm");
const nameInput = document.getElementById("nameInput");
const messageInput = document.getElementById("messageInput");
const hint = document.getElementById("hint");
const messageList = document.getElementById("messageList");

let placing = false;
let gifts = [];
let chosenSpot = { x: 50, y: 50 };
let firebaseReady = false;
let databaseRef = null;

// Firebase is loaded dynamically only when real config values are supplied.
async function connectFirebase() {
  if (Object.values(firebaseConfig).some(v => v.startsWith("PASTE_"))) return;
  try {
    const appModule = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
    const dbModule = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js");
    const app = appModule.initializeApp(firebaseConfig);
    const db = dbModule.getDatabase(app);
    databaseRef = dbModule.ref(db, "gifts");
    dbModule.onValue(databaseRef, snapshot => {
      gifts = snapshot.exists() ? Object.values(snapshot.val()) : [];
      renderGifts();
    });
    window.firebaseModules = dbModule;
    firebaseReady = true;
  } catch (error) {
    console.error("Firebase connection failed:", error);
    hint.textContent = "Firebase isn't connected yet. Local preview is working.";
  }
}
connectFirebase();

document.getElementById("hangButton").addEventListener("click", () => {
  placing = true;
  hint.textContent = "Now tap a spot on the tree to place your gift!";
  treeArea.classList.add("placing");
});
treeArea.addEventListener("click", event => {
  if (!placing) return;
  const rect = treeArea.getBoundingClientRect();
  chosenSpot = {
    x: Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100)),
    y: Math.max(12, Math.min(82, ((event.clientY - rect.top) / rect.height) * 100))
  };
  placing = false;
  treeArea.classList.remove("placing");
  writeBox.showModal();
});

document.getElementById("cancelWrite").addEventListener("click", () => writeBox.close());
form.addEventListener("submit", async event => {
  event.preventDefault();
  const gift = {
    id: crypto.randomUUID(),
    name: nameInput.value.trim(),
    message: messageInput.value.trim(),
    picture: form.querySelector('input[name="gift"]:checked').value,
    x: Math.round(chosenSpot.x),
    y: Math.round(chosenSpot.y),
    createdAt: Date.now()
  };
  if (!gift.name || !gift.message) return;
  if (firebaseReady) {
    try {
      await window.firebaseModules.push(databaseRef, gift);
    } catch (error) {
      alert("Couldn't save to Firebase. Check your database rules and connection.");
      return;
    }
  } else {
    gifts.push(gift);
    renderGifts();
  }
  form.reset();
  writeBox.close();
  hint.textContent = firebaseReady ? "Gift added! It is live for everyone visiting." : "Gift added to this preview. Connect Firebase to share it across devices.";
});

function renderGifts() {
  ornaments.innerHTML = "";
  messageList.innerHTML = "";
  giftCount.textContent = `${gifts.length} ${gifts.length === 1 ? "gift" : "gifts"}`;
  if (!gifts.length) messageList.innerHTML = '<p class="empty">The tree is waiting for its first gift.</p>';
  gifts.forEach(gift => {
    const ornament = document.createElement("button");
    ornament.className = "ornament";
    ornament.textContent = gift.picture || "🎁";
    ornament.style.left = `${gift.x}%`;
    ornament.style.top = `${gift.y}%`;
    ornament.title = `Gift from ${gift.name}`;
    ornament.setAttribute("aria-label", `Read gift from ${gift.name}`);
    ornament.addEventListener("click", event => {
      event.stopPropagation();
      showGift(gift);
    });
    ornaments.appendChild(ornament);

    const note = document.createElement("article");
    note.className = "note";
    note.innerHTML = `<span class="emoji">${escapeHTML(gift.picture || "🎁")}</span><strong></strong><p></p>`;
    note.querySelector("strong").textContent = `From ${gift.name}`;
    note.querySelector("p").textContent = gift.message;
    messageList.appendChild(note);
  });
}
function showGift(gift) {
  document.getElementById("readGift").textContent = gift.picture || "🎁";
  document.getElementById("readName").textContent = `A gift from ${gift.name}`;
  document.getElementById("readMessage").textContent = gift.message;
  readBox.showModal();
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
document.getElementById("closeRead").addEventListener("click", () => readBox.close());
document.getElementById("readDone").addEventListener("click", () => readBox.close());
