const STORAGE_KEY = "latinGreekFlashcards";
class FlashcardsApp {
  constructor() {
    this.decks = [];
    this.currentDeckIndex = 0;
    this.cardOrder = [];
    this.currentCardIndex = 0;
    this.cardSideFront = true;
    this.sidebarVisible = true;

    this.deckListEl = document.getElementById("deckList");
    this.cardListEl = document.getElementById("cardList");
    this.statusLabelEl = document.getElementById("statusLabel");
    this.cardDisplayEl = document.getElementById("cardDisplay");
    this.cardImageEl = document.getElementById("cardImage");
    this.cardTextEl = document.getElementById("cardText");
    this.sidebarToggleBtn = document.getElementById("sidebarToggleBtn");
    this.sidebarEl = document.getElementById("sidebar");
    this.mobileMenuBtn = document.getElementById("mobileMenuBtn");
    this.sidebarBackdrop = document.getElementById("sidebarBackdrop");
    this.imageInputEl = document.getElementById("imageInput");
    this.importDeckInput = document.getElementById("importDeckInput");
    this.cardSurfaceEl = document.querySelector(".card-surface");
    this.lastCardSurfaceSize = null;
    this.sidebarLabels = ["Ocultar painel lateral", "Mostrar painel lateral"];
    this.swipeStartX = null;
    this.swipeActive = false;
    this.swipeHandled = false;

    this.bindEvents();
    this.loadFromStorage();
    this.renderDecks();
    this.renderCardList();
    this.renderCard();
    this._applySidebarVisibility();
  }

  bindEvents() {
    this.deckListEl.addEventListener("click", (event) => {
      const li = event.target.closest("li");
      if (!li) return;
      const index = Number(li.dataset.index);
      if (Number.isInteger(index)) {
        this.selectDeck(index);
      }
    });

    this.cardListEl.addEventListener("click", (event) => {
      const li = event.target.closest("li");
      if (!li || !this.cardOrder.length) return;
      const deckIndex = Number(li.dataset.index);
      const orderPosition = this.cardOrder.indexOf(deckIndex);
      if (orderPosition !== -1) {
        this.currentCardIndex = orderPosition;
        this.cardSideFront = true;
        this.renderCard();
        this.renderCardList();
      }
    });

    document.getElementById("newDeckBtn").addEventListener("click", () => this.handleNewDeck());
    document.getElementById("renameDeckBtn").addEventListener("click", () => this.renameCurrentDeck());
    document.getElementById("deleteDeckBtn").addEventListener("click", () => this.deleteCurrentDeck());
    document.getElementById("addCardBtn").addEventListener("click", () => this.handleAddCard());
    document.getElementById("renameCardBtn").addEventListener("click", () => this.renameCurrentCard());
    document.getElementById("deleteCardBtn").addEventListener("click", () => this.deleteCurrentCard());
    document.getElementById("shuffleBtn").addEventListener("click", () => this.shuffleCards());
    document.getElementById("saveBtn").addEventListener("click", () => this.saveDeck());
    this.sidebarToggleBtn.addEventListener("click", () => this.toggleSidebar());
    this.cardDisplayEl.addEventListener("click", () => {
      if (this.swipeHandled) {
        this.swipeHandled = false;
        return;
      }
      this.flipCard();
    });
    this.cardDisplayEl.addEventListener("pointerdown", (event) => this._onPointerStart(event));
    this.cardDisplayEl.addEventListener("pointerup", (event) => this._onPointerEnd(event));
    this.cardDisplayEl.addEventListener("pointerleave", () => this._resetSwipe());
    this.cardDisplayEl.addEventListener("pointercancel", () => this._resetSwipe());

    this.imageInputEl.addEventListener("change", (event) => this.handleImageSelection(event));
    document.getElementById("exportDeckBtn").addEventListener("click", () => this.exportCurrentDeck());
    document.getElementById("importDeckBtn").addEventListener("click", () => this.importDeck());
    if (this.importDeckInput) {
      this.importDeckInput.addEventListener("change", (event) => this.handleDeckImport(event));
    }
    if (this.mobileMenuBtn) {
      this.mobileMenuBtn.addEventListener("click", () => this._toggleMobileMenu());
    }
    if (this.sidebarBackdrop) {
      this.sidebarBackdrop.addEventListener("click", () => this._hideMobileMenu());
    }

    window.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        this.moveCard(-1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        this.moveCard(1);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) {
        this._hideMobileMenu();
      }
    });
  }

  loadFromStorage() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.decks = JSON.parse(stored);
      }
    } catch (error) {
      console.warn("Não foi possível carregar os dados salvos.", error);
      this.decks = [];
    }

    if (!this.decks.length) {
      this.decks = [this.createDeckObject("Novo deck")];
    }

    if (this.currentDeckIndex >= this.decks.length) {
      this.currentDeckIndex = 0;
    }

    this.resetCardOrder();
  }

  persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.decks));
  }

  createDeckObject(name) {
    return {
      name: name.trim() || "Deck sem nome",
      cards: [],
    };
  }

  handleNewDeck() {
    const name = prompt("Nome do novo deck:", "Novo deck");
    if (!name) return;
    this.decks.push(this.createDeckObject(name));
    this.currentDeckIndex = this.decks.length - 1;
    this.resetCardOrder();
    this.persist();
    this.renderDecks();
    this.renderCardList();
    this.renderCard();
  }

  renameCurrentDeck() {
    const deck = this.currentDeck;
    if (!deck) return;
    const name = prompt("Novo nome do deck:", deck.name);
    if (!name) return;
    deck.name = name.trim() || deck.name;
    this.persist();
    this.renderDecks();
    this.renderCard();
  }

  deleteCurrentDeck() {
    if (!this.currentDeck) return;
    if (!confirm(`Remover o deck “${this.currentDeck.name}”?`)) return;
    this.decks.splice(this.currentDeckIndex, 1);
    if (!this.decks.length) {
      this.decks.push(this.createDeckObject("Novo deck"));
      this.currentDeckIndex = 0;
    } else {
      this.currentDeckIndex = Math.min(this.currentDeckIndex, this.decks.length - 1);
    }
    this.resetCardOrder();
    this.persist();
    this.renderDecks();
    this.renderCardList();
    this.renderCard();
  }

  handleAddCard() {
    if (!this.currentDeck) {
      alert("Crie ou selecione um deck antes de adicionar cartas.");
      return;
    }
    this.imageInputEl.click();
  }

  handleImageSelection(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !this.currentDeck) return;
    const title = prompt("Título/verso da carta:", "");
    if (!title) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const card = {
        title: title.trim() || "Carta sem título",
        image: reader.result,
      };
      this.currentDeck.cards.push(card);
      this.cardSideFront = true;
      this.resetCardOrder();
      this.currentCardIndex = this.cardOrder.length - 1;
      this.persist();
      this.renderDecks();
      this.renderCardList();
      this.renderCard();
    };
    reader.readAsDataURL(file);
  }

  renameCurrentCard() {
    const deck = this.currentDeck;
    if (!deck || !deck.cards.length) return;
    const actual = this.cardOrder[this.currentCardIndex] ?? 0;
    const card = deck.cards[actual];
    const name = prompt("Novo título/verso da carta:", card.title);
    if (!name) return;
    card.title = name.trim() || card.title;
    this.persist();
    this.renderCard();
    this.renderCardList();
  }

  deleteCurrentCard() {
    const deck = this.currentDeck;
    if (!deck || !deck.cards.length) return;
    const actual = this.cardOrder[this.currentCardIndex] ?? 0;
    if (!confirm(`Excluir a carta “${deck.cards[actual].title}”?`)) return;
    deck.cards.splice(actual, 1);
    this.resetCardOrder();
    this.currentCardIndex = Math.max(0, this.currentCardIndex - 1);
    this.cardSideFront = true;
    this.persist();
    this.renderCardList();
    this.renderCard();
  }

  shuffleCards() {
    if (!this.currentDeck || !this.currentDeck.cards.length) return;
    this.cardOrder = this.cardOrder.slice();
    for (let i = this.cardOrder.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cardOrder[i], this.cardOrder[j]] = [this.cardOrder[j], this.cardOrder[i]];
    }
    this.currentCardIndex = 0;
    this.cardSideFront = true;
    this.renderCardList();
    this.renderCard();
  }

  exportCurrentDeck() {
    const deck = this.currentDeck;
    if (!deck || !deck.cards.length) {
      alert("Selecione um deck com cartas para exportar.");
      return;
    }
    const data = {
      name: deck.name,
      cards: deck.cards.map((card) => ({ title: card.title, image: card.image })),
    };
    const json = JSON.stringify(data, null, 2);
    this._downloadJson(json, `${deck.name.replace(/[^a-zA-Z0-9_-]/g, "_") || "deck"}.json`);
  }

  importDeck() {
    if (!this.importDeckInput) return;
    this.importDeckInput.value = "";
    this.importDeckInput.click();
  }

  handleDeckImport(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        let content = reader.result;
        if (typeof content !== "string") {
          throw new Error("File could not be read as text.");
        }
        content = content.replace(/^\uFEFF/, "").trim();
        if (!content) {
          throw new Error("File is empty.");
        }
        let parsed;
        try {
          parsed = JSON.parse(content);
        } catch (err) {
          throw new Error(`JSON parse error: ${err.message}`);
        }
        const decks = this._normalizeImportedDecks(parsed);
        if (!decks.length) {
          alert("Nenhum deck válido encontrado no arquivo.");
          return;
        }
        decks.forEach((deckInfo) => this._addImportedDeck(deckInfo));
        this.persist();
        this.renderDecks();
        this.renderCardList();
        this.renderCard();
        alert(`Importados ${decks.length} deck(s).`);
      } catch (error) {
        console.warn(error);
      console.warn(error);
      alert(`Não foi possível ler o arquivo (${error.message}). Verifique se é um JSON válido.`);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  _normalizeImportedDecks(parsed) {
    if (!parsed) return [];
    const items = Array.isArray(parsed) ? parsed : parsed.decks ? parsed.decks : [parsed];
    return items
      .filter(
        (deck) =>
          deck &&
          typeof deck.name === "string" &&
          Array.isArray(deck.cards) &&
          deck.cards.every(
            (card) => card && typeof card.title === "string" && typeof card.image === "string"
          )
      )
      .map((deck) => ({
        name: deck.name.trim() || "Deck importado",
        cards: deck.cards.map((card) => ({
          title: card.title.trim() || "Carta sem título",
          image: card.image,
        })),
      }));
  }

  _addImportedDeck(deckInfo) {
    const name = this._ensureUniqueDeckName(deckInfo.name);
    const newDeck = {
      name,
      cards: deckInfo.cards.map((card) => ({ title: card.title, image: card.image })),
    };
    this.decks.push(newDeck);
    this.currentDeckIndex = this.decks.length - 1;
    this.resetCardOrder();
  }

  _ensureUniqueDeckName(candidate) {
    const safe = (candidate || "Deck").trim();
    let name = safe;
    let suffix = 1;
    while (this.decks.some((deck) => deck.name === name)) {
      name = `${safe}-${suffix}`;
      suffix += 1;
    }
    return name;
  }

  _downloadJson(payload, filename) {
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  saveDeck() {
    this.persist();
    alert("Deck salvo com sucesso.");
  }

  toggleSidebar() {
    this.sidebarVisible = !this.sidebarVisible;
    this.sidebarEl?.classList.toggle("collapsed", !this.sidebarVisible);
    this._applySidebarVisibility();
  }

  _applySidebarVisibility() {
    if (!this.sidebarToggleBtn) return;
    const [visibleLabel, hiddenLabel] = this.sidebarLabels;
    this.sidebarToggleBtn.textContent = this.sidebarVisible ? visibleLabel : hiddenLabel;
  }

  moveCard(offset) {
    if (!this.currentDeck || !this.cardOrder.length) return;
    const max = this.cardOrder.length;
    this.currentCardIndex = (this.currentCardIndex + offset + max) % max;
    this.cardSideFront = true;
    this.renderCardList();
    this.renderCard();
  }

  flipCard() {
    if (!this.currentDeck || !this.cardOrder.length) return;
    this.cardSideFront = !this.cardSideFront;
    this.renderCard();
  }

  renderDecks() {
    this.deckListEl.innerHTML = "";
    this.decks.forEach((deck, index) => {
      const li = document.createElement("li");
      li.textContent = deck.name;
      li.dataset.index = String(index);
      if (index === this.currentDeckIndex) {
        li.classList.add("active");
      }
      this.deckListEl.appendChild(li);
    });
  }

  renderCardList() {
    this.cardListEl.innerHTML = "";
    const deck = this.currentDeck;
    if (!deck) return;
    deck.cards.forEach((card, index) => {
      const li = document.createElement("li");
      li.textContent = `${String(index + 1).padStart(2, "0")} · ${card.title}`;
      li.dataset.index = String(index);
      const orderPosition = this.cardOrder.indexOf(index);
      if (orderPosition === this.currentCardIndex) {
        li.classList.add("active");
      }
      this.cardListEl.appendChild(li);
    });
  }

  renderCard() {
    const deck = this.currentDeck;
    if (!deck || !deck.cards.length) {
      this.statusLabelEl.textContent = "Adicione cartas ao deck para começar";
      this.cardImageEl.classList.remove("visible");
      this.cardImageEl.removeAttribute("src");
      this._setTitleText("Adicione cartas ao deck para começar");
      this.cardTextEl.classList.remove("hidden");
      this._resetCardSurfaceSize();
      return;
    }

    const cardIndex = this.cardOrder[this.currentCardIndex] ?? 0;
    const card = deck.cards[cardIndex];
    const showFront = this.cardSideFront;
    this.cardSideFront = showFront;
    this.statusLabelEl.textContent = `${deck.name} · carta ${this.currentCardIndex + 1} de ${this.cardOrder.length}`;
    if (showFront) {
      this._resetCardSurfaceSize();
      this.cardTextEl.classList.add("hidden");
      this.cardImageEl.onload = () => this._captureCardSurfaceSize();
      this.cardImageEl.src = card.image;
      this.cardImageEl.classList.add("visible");
      if (this.cardImageEl.complete) {
        this._captureCardSurfaceSize();
      }
    } else {
      this.cardImageEl.classList.remove("visible");
      this.cardImageEl.removeAttribute("src");
      this.cardTextEl.classList.remove("hidden");
      this._setTitleText(card.title);
    }
  }

  resetCardOrder() {
    const deck = this.currentDeck;
    this.cardOrder = deck ? deck.cards.map((_, idx) => idx) : [];
    this.currentCardIndex = 0;
    this.cardSideFront = true;
  }

  _setTitleText(raw) {
    const text = (raw ?? "").trim();
    this.cardTextEl.textContent = text || "";
    const words = text ? text.split(/\s+/) : [];
    const singleWord = words.length === 1 && words[0] !== "";
    this.cardTextEl.classList.toggle("single-word", singleWord);
    this.cardTextEl.classList.toggle("multi-word", words.length > 1);
  }

  _resetCardSurfaceSize() {
    if (!this.cardSurfaceEl) return;
    this.cardSurfaceEl.style.removeProperty("width");
    this.cardSurfaceEl.style.removeProperty("height");
    this.lastCardSurfaceSize = null;
  }

  _captureCardSurfaceSize() {
    if (!this.cardSurfaceEl) return;
    window.requestAnimationFrame(() => {
      const rect = this.cardSurfaceEl.getBoundingClientRect();
      if (rect.width && rect.height) {
        this.lastCardSurfaceSize = { width: rect.width, height: rect.height };
        this.cardSurfaceEl.style.width = `${rect.width}px`;
        this.cardSurfaceEl.style.height = `${rect.height}px`;
      }
    });
  }

  _onPointerStart(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    this.swipeStartX = event.clientX;
    this.swipeActive = true;
  }

  _onPointerEnd(event) {
    if (!this.swipeActive || this.swipeStartX === null) return;
    const deltaX = event.clientX - this.swipeStartX;
    const threshold = 40;
    const moved = Math.abs(deltaX) >= threshold;
    if (moved) {
      this.moveCard(deltaX < 0 ? 1 : -1);
    }
    this.swipeHandled = moved;
    this._resetSwipe();
  }

  _resetSwipe() {
    this.swipeActive = false;
    this.swipeStartX = null;
  }

  _toggleMobileMenu() {
    if (!this.sidebarEl) return;
    const isVisible = this.sidebarEl.classList.contains("visible");
    if (isVisible) {
      this._hideMobileMenu();
    } else {
      this._showMobileMenu();
    }
  }

  _showMobileMenu() {
    if (!this.sidebarEl) return;
    this.sidebarEl.classList.add("visible");
    this.sidebarBackdrop?.classList.add("visible");
    document.body.classList.add("menu-open");
    this.sidebarVisible = true;
    this.sidebarEl.classList.remove("collapsed");
    this._applySidebarVisibility();
  }

  _hideMobileMenu() {
    if (!this.sidebarEl) return;
    this.sidebarEl.classList.remove("visible");
    this.sidebarBackdrop?.classList.remove("visible");
    document.body.classList.remove("menu-open");
    this.sidebarVisible = false;
    this.sidebarEl.classList.add("collapsed");
    this._applySidebarVisibility();
  }

  selectDeck(index) {
    if (index < 0 || index >= this.decks.length) return;
    this.currentDeckIndex = index;
    this.resetCardOrder();
    this.renderDecks();
    this.renderCardList();
    this.renderCard();
  }

  get currentDeck() {
    return this.decks[this.currentDeckIndex];
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new FlashcardsApp();
});
