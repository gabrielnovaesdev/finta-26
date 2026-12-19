/* LOGIC SYSTEM - FINTA 26 CHARACTER CREATOR */

// 1. CONFIGURAÇÕES E ESTADO DO AVATAR
const CATEGORIES = [
    { id: 'body', label: 'Pinturas', folder: 'body', prefix: 'body', count: 10 },
    { id: 'hair', label: 'Cabelos', folder: 'hair', prefix: 'hair', count: 10 },
    { id: 'eyes', label: 'Óculos', folder: 'eyes', prefix: 'eyes', count: 10 },
    { id: 'mouth', label: 'Bocas', folder: 'mouth', prefix: 'mouth', count: 10 },
    { id: 'clothes', label: 'Camisas', folder: 'clothes', prefix: 'clothes', count: 10 },
    { id: 'shoes', label: 'Chuteiras', folder: 'shoes', prefix: 'shoes', count: 10 }
];

let avatarState = {
    nome: "HERO",
    wings: 0,
    body: 1,
    hair: 1,
    hairColor: "#ffd700",
    eyes: 1,
    mouth: 1,
    clothes: 1,
    shoes: 1,
    hat: 0,
    createdAt: "",
    updatedAt: ""
};

let activeCategoryIndex = 0;
let isEditMode = false;
let activeView = "front"; // Vista do avatar: 'front', 'side', 'back'

// 2. ELEMENTOS DO DOM
const DOM = {
    // Telas
    screenLoading: document.getElementById('screen-loading'),
    screenMenu: document.getElementById('screen-menu'),
    screenCreator: document.getElementById('screen-creator'),
    screenSaves: document.getElementById('screen-saves'),
    
    // SFX
    sfxClick: document.getElementById('sfx-click'),
    sfxSuccess: document.getElementById('sfx-success'),
    sfxRandom: document.getElementById('sfx-random'),
    sfxReset: document.getElementById('sfx-reset'),
    
    // Loading
    loadingBar: document.getElementById('loading-bar'),
    loadingStatus: document.getElementById('loading-status'),
    
    // Botões de Navegação
    btnNewCharacter: document.getElementById('btn-new-character'),
    btnContinue: document.getElementById('btn-continue'),
    btnBackToMenu: document.getElementById('btn-back-to-menu'),
    btnSaveCharacter: document.getElementById('btn-save-character'),
    
    // Editor UI
    charNameInput: document.getElementById('char-name-input'),
    categoriesTabs: document.getElementById('categories-tabs'),
    categoryTitle: document.getElementById('category-title'),
    itemCounter: document.getElementById('item-counter'),
    itemsGrid: document.getElementById('items-grid'),
    hairColorPickerContainer: document.getElementById('hair-color-picker-container'),
    customColorInput: document.getElementById('hair-color-custom'),
    
    // Setas
    btnPrevItem: document.getElementById('btn-prev-item'),
    btnNextItem: document.getElementById('btn-next-item'),
    
    // Ações Rápidas
    btnRandomize: document.getElementById('btn-randomize'),
    btnReset: document.getElementById('btn-reset'),
    btnScreenshot: document.getElementById('btn-screenshot'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    
    // Slide de abas
    btnSlideLeft: document.getElementById('btn-slide-left'),
    btnSlideRight: document.getElementById('btn-slide-right'),

    // Camadas de Preview
    charPreview: document.getElementById('char-preview'),
    showroomParticles: document.getElementById('showroom-particles'),
    previewZoom: document.getElementById('preview-zoom'),
    
    // Saves Gallery
    saveCard: document.getElementById('save-card'),
    emptySaves: document.getElementById('empty-saves'),
    saveAvatarContainer: document.getElementById('save-avatar-container'),
    saveCharName: document.getElementById('save-char-name'),
    saveCreatedAt: document.getElementById('save-created-at'),
    saveUpdatedAt: document.getElementById('save-updated-at'),
    btnEditSave: document.getElementById('btn-edit-save'),
    btnDeleteSave: document.getElementById('btn-delete-save'),
    btnSavesBack: document.getElementById('btn-saves-back'),
    btnCreateFirst: document.getElementById('btn-create-first'),
    
    // Modal JSON
    jsonModal: document.getElementById('json-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalDesc: document.getElementById('modal-desc'),
    jsonTextarea: document.getElementById('json-textarea'),
    btnModalAction: document.getElementById('btn-modal-action'),
    btnModalClose: document.getElementById('btn-modal-close'),
    modalAlert: document.getElementById('modal-alert')
};

// 3. EXECUÇÃO DE SFX
function playSFX(audioElement) {
    if (audioElement) {
        audioElement.currentTime = 0;
        audioElement.play().catch(e => console.log("Audio play blocked by browser policies"));
    }
}

// 4. SISTEMA DE TRANSIÇÃO DE TELAS (FADE EFECTS)
function showScreen(screenToShow) {
    document.querySelectorAll('.screen').forEach(s => {
        s.classList.remove('active');
    });
    setTimeout(() => {
        screenToShow.classList.add('active');
    }, 50);
}

// 5. CARREGAMENTO INICIAL
window.addEventListener('DOMContentLoaded', () => {
    // Introdução da temporada
    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 15) + 5;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => {
                showScreen(DOM.screenMenu);
                checkExistingSave();
            }, 300);
        }
        DOM.loadingBar.style.width = `${progress}%`;
        DOM.loadingStatus.innerText = `PREPARANDO A ARENA ${progress}%`;
    }, 120);
});

const SAVE_KEY = 'finta26.character';
// Import an existing local profile once, without overwriting either version.
function migrateProfile() {
    if (localStorage.getItem(SAVE_KEY) !== null || localStorage.getItem('finta26.migrated')) return;
    const previous = localStorage.getItem('exponential_character');
    if (previous) localStorage.setItem(SAVE_KEY, previous);
    localStorage.setItem('finta26.migrated', '1');
}
migrateProfile();

// Checa se há saves locais
function checkExistingSave() {
    const savedData = localStorage.getItem(SAVE_KEY);
    DOM.btnContinue.disabled = !savedData;
    document.getElementById('load-label').textContent = savedData ? 'CARREGAR SALVO' : 'SEM JOGADOR SALVO';
    if (savedData) {
        DOM.btnContinue.classList.remove('locked');
        return true;
    } else {
        DOM.btnContinue.classList.add('locked');
        return false;
    }
}

// 6. EVENTOS DE MENU
DOM.btnNewCharacter.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    isEditMode = false;
    resetAvatarState();
    openCreator();
});

DOM.btnContinue.addEventListener('click', () => {
    if (checkExistingSave()) {
        playSFX(DOM.sfxClick);
        openSaveGallery();
    }
});

DOM.btnSavesBack.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    showScreen(DOM.screenMenu);
    checkExistingSave();
});

DOM.btnCreateFirst.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    isEditMode = false;
    resetAvatarState();
    openCreator();
});

// 7. ABERTURA E CONFIGURAÇÃO DA CABINE DE CUSTOMIZAÇÃO
function openCreator() {
    activeCategoryIndex = 0;
    DOM.charNameInput.value = avatarState.nome;
    renderCategoriesTabs();
    selectCategory(0);
    updateAvatarPreview();
    showScreen(DOM.screenCreator);
    
    // Zoom reset
    if (DOM.previewZoom) {
        DOM.previewZoom.value = "1.0";
    }
    if (DOM.charPreview) {
        DOM.charPreview.style.scale = "1.0";
        DOM.charPreview.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
    
    // Inicialização do showroom tecnológico v3.0
    initShowroomParticles();
    initShowroomParallax();
}

function resetAvatarState() {
    avatarState = {
        nome: "HERO",
        wings: 0,
        body: 1,
        hair: 1,
        hairColor: "#ffd700",
        eyes: 1,
        mouth: 1,
        clothes: 1,
        shoes: 1,
        hat: 0,
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0]
    };
    activeView = "front";
    updateViewSelectorUI();
    DOM.charNameInput.value = "HERO";
}

function updateViewSelectorUI() {
    document.querySelectorAll('.btn-view').forEach(btn => {
        if (btn.getAttribute('data-view') === activeView) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// 8. CRIAÇÃO DE TABS E SELEÇÃO DE CATEGORIAS
function renderCategoriesTabs() {
    DOM.categoriesTabs.innerHTML = '';
    CATEGORIES.forEach((cat, index) => {
        const btn = document.createElement('button');
        btn.className = `tab-btn ${index === activeCategoryIndex ? 'active' : ''}`;
        btn.innerText = cat.label.toUpperCase();
        btn.addEventListener('click', () => {
            playSFX(DOM.sfxClick);
            selectCategory(index);
        });
        DOM.categoriesTabs.appendChild(btn);
    });
}

function selectCategory(index) {
    activeCategoryIndex = index;
    DOM.itemsGrid.parentElement.scrollTop = 0;
    
    // Atualiza classes ativas nas abas
    document.querySelectorAll('.tab-btn').forEach((btn, idx) => {
        if (idx === index) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    const category = CATEGORIES[index];
    DOM.categoryTitle.innerText = category.label;
    
    // Se for cabelo, mostra seletor de cor
    if (category.id === 'hair') {
        DOM.hairColorPickerContainer.style.display = 'block';
        updateColorPickerUI();
    } else {
        DOM.hairColorPickerContainer.style.display = 'none';
    }

    renderItemsGrid(category);
    updateItemCounter(category);
}

function updateItemCounter(category) {
    DOM.itemCounter.innerText = avatarState[category.id] + ' / ' + category.count;
}

// Renderiza os cards de itens da categoria ativa
function renderItemsGrid(category) {
    DOM.itemsGrid.innerHTML = '';
    DOM.itemsGrid.dataset.category = category.id;
    const equippedIndex = avatarState[category.id];

    const SELECTIONS_NAMES = ["Brasil", "Argentina", "França", "Portugal", "Inglaterra", "Espanha", "Uruguai", "Croácia", "Estados Unidos", "México"];
    const SHOE_COLORS = ["Ouro", "Clássica", "Rosa Neon", "Verde Limão", "Azul Elétrico", "Laranja Neon", "Prata", "Roxo", "Branco", "Vermelho"];
    const names = {
        hair: ['Raio','Franja','Crista','Raspado','Rebelde','Topete','Ondas','Volume','Curtina','Moicano'],
        eyes: ['Solar','Carbono','Pop','Ácido','Oceano','Fogo','Gelo','Violeta','Polar','Rubi'],
        mouth: ['Sorriso','Confiante','Surpresa','Foco','Garra','Calma','Festa','Desafio','Onda','Grito']
    };

    // Adiciona o card "Nenhum" para permitir desequipar
    const noneCard = document.createElement('button');
    noneCard.className = `item-card ${equippedIndex === 0 ? 'equipped' : ''}`;
    
    const noneIcon = document.createElement('div');
    noneIcon.className = 'none-icon';
    noneIcon.innerHTML = '✕';
    noneCard.appendChild(noneIcon);

    const noneLabel = document.createElement('span');
    noneLabel.className = 'item-card-label';
    noneLabel.innerText = "NENHUM";
    noneCard.appendChild(noneLabel);
    
    noneCard.addEventListener('click', () => {
        playSFX(DOM.sfxClick);
        equipItem(category.id, 0); // 0 significa desequipado
    });
    noneCard.setAttribute('aria-pressed', equippedIndex === 0);
    DOM.itemsGrid.appendChild(noneCard);

    for (let i = 1; i <= category.count; i++) {
        const card = document.createElement('button');
        card.className = `item-card ${i === equippedIndex ? 'equipped' : ''}`;
        
        const item = Kit.canvas({...avatarState, [category.id]:i}, 'front', category.id, 256);
        card.appendChild(item);

        // Adiciona uma legenda com o nome do país ou estilo
        const label = document.createElement('span');
        label.className = 'item-card-label';
        label.innerText = (names[category.id] || (category.id === 'shoes' ? SHOE_COLORS : SELECTIONS_NAMES))[i-1];
        card.appendChild(label);
        
        // Clique para equipar o item
        card.addEventListener('click', () => {
            playSFX(DOM.sfxClick);
            equipItem(category.id, i);
        });

        card.setAttribute('aria-pressed', equippedIndex === i);
        DOM.itemsGrid.appendChild(card);
    }
}

function equipItem(categoryId, index) {
    const focused = DOM.itemsGrid.contains(document.activeElement);
    avatarState[categoryId] = index;
    updateAvatarPreview();
    
    const category = CATEGORIES[activeCategoryIndex];
    updateItemCounter(category);
    
    // Re-renderiza para atualizar classes 'equipped'
    renderItemsGrid(category);
    if (focused) DOM.itemsGrid.querySelector('.equipped')?.focus({preventScroll:true});
}

// 9. ATUALIZAÇÃO VISUAL DO AVATAR EM TEMPO REAL
function updateAvatarPreview() {
    // Nome do Avatar
    avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";

    DOM.charPreview.replaceChildren(Kit.canvas(avatarState, activeView));
    if (CATEGORIES[activeCategoryIndex].id === 'hair') {
        DOM.itemsGrid.querySelectorAll('canvas').forEach((card,i) => {
            card.replaceWith(Kit.canvas({...avatarState,hair:i+1}, 'front', 'hair', 256));
        });
    }
}

// Escuta mudanças de nome em tempo real
DOM.charNameInput.addEventListener('input', () => {
    avatarState.nome = DOM.charNameInput.value.trim().toUpperCase();
});

// 10. CONFIGURAÇÃO DA COR DO CABELO
function updateColorPickerUI() {
    DOM.customColorInput.value = avatarState.hairColor;
    
    document.querySelectorAll('.color-dot').forEach(dot => {
        if (dot.getAttribute('data-color').toLowerCase() === avatarState.hairColor.toLowerCase()) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
}

// Cliques nos presets de cores
document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', (e) => {
        playSFX(DOM.sfxClick);
        const color = e.target.getAttribute('data-color');
        avatarState.hairColor = color;
        updateAvatarPreview();
        updateColorPickerUI();
    });
});

// Mudança na cor personalizada
DOM.customColorInput.addEventListener('input', (e) => {
    const color = e.target.value;
    avatarState.hairColor = color;
    updateAvatarPreview();
    
    // Remove classe ativa de presets que não batem com a cor customizada
    document.querySelectorAll('.color-dot').forEach(dot => {
        if (dot.getAttribute('data-color').toLowerCase() === color.toLowerCase()) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
});

// 11. CONTROLE DE NAVEGAÇÃO POR SETAS (NEXT / PREV ITEM)
function cycleItem(step) {
    playSFX(DOM.sfxClick);
    const {id, count} = CATEGORIES[activeCategoryIndex];
    equipItem(id, (avatarState[id] + step + count + 1) % (count + 1));
}

DOM.btnPrevItem.addEventListener('click', () => cycleItem(-1));
DOM.btnNextItem.addEventListener('click', () => cycleItem(1));

// 12. AÇÕES RÁPIDAS: RANDOMIZAR, RESETAR, SCREENSHOT
DOM.btnRandomize.addEventListener('click', () => {
    playSFX(DOM.sfxRandom);
    
    // Cores neon harmônicas para sorteio
    const neonColors = ['#ffd700', '#00ffcc', '#0055ff', '#00ff00', '#ff3366', '#ff007f', '#ffffff'];
    
    // Sorteia incluindo a possibilidade de desequipado (0) para maior compatibilidade
    avatarState.wings = 0; // Removido do sistema
    avatarState.body = Math.floor(Math.random() * CATEGORIES.find(c=>c.id==='body').count) + 1; // Corpo sempre ativo
    avatarState.hair = Math.floor(Math.random() * 11);
    avatarState.eyes = Math.floor(Math.random() * (CATEGORIES.find(c=>c.id==='eyes').count + 1));
    avatarState.mouth = Math.floor(Math.random() * (CATEGORIES.find(c=>c.id==='mouth').count + 1));
    avatarState.clothes = Math.floor(Math.random() * (CATEGORIES.find(c=>c.id==='clothes').count + 1));
    avatarState.shoes = Math.floor(Math.random() * (CATEGORIES.find(c=>c.id==='shoes').count + 1));
    avatarState.hat = 0; // Removido do sistema
    avatarState.hairColor = neonColors[Math.floor(Math.random() * neonColors.length)];
    
    updateAvatarPreview();
    if (CATEGORIES[activeCategoryIndex].id === 'hair') {
        updateColorPickerUI();
    }
    selectCategory(activeCategoryIndex); // Recarrega tab ativa
});

DOM.btnReset.addEventListener('click', () => {
    playSFX(DOM.sfxReset);
    resetAvatarState();
    updateAvatarPreview();
    selectCategory(activeCategoryIndex);
});

// SCREENSHOT DA CABINE USANDO HTML5 CANVAS
DOM.btnScreenshot.addEventListener('click', () => {
    playSFX(DOM.sfxSuccess);
    
    const link = document.createElement('a');
    link.download = avatarState.nome + '_avatar.png';
    link.href = Kit.canvas(avatarState, activeView, 'all', 1024).toDataURL();
    link.click();
});

// 13. SALVAMENTO E EXCLUSÃO DO LOCALSTORAGE
DOM.btnSaveCharacter.addEventListener('click', () => {
    playSFX(DOM.sfxSuccess);
    
    avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";
    avatarState.updatedAt = new Date().toISOString().split('T')[0];
    
    if (!isEditMode) {
        avatarState.createdAt = new Date().toISOString().split('T')[0];
    }
    
    localStorage.setItem(SAVE_KEY, JSON.stringify(avatarState));
    
    openSaveGallery();
});

function openSaveGallery() {
    const savedData = localStorage.getItem(SAVE_KEY);
    if (savedData) {
        avatarState = JSON.parse(savedData);
        
        DOM.saveCard.style.display = 'flex';
        DOM.emptySaves.style.display = 'none';
        
        DOM.saveCharName.innerText = avatarState.nome;
        DOM.saveCreatedAt.innerText = avatarState.createdAt;
        DOM.saveUpdatedAt.innerText = avatarState.updatedAt;
        
        // Desenha o mini preview no save card
        renderMiniAvatar(DOM.saveAvatarContainer, avatarState);
    } else {
        DOM.saveCard.style.display = 'none';
        DOM.emptySaves.style.display = 'block';
    }
    showScreen(DOM.screenSaves);
}

function renderMiniAvatar(container, state) {
    container.replaceChildren(Kit.canvas(state));
}

DOM.btnEditSave.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    isEditMode = true;
    openCreator();
});

DOM.btnDeleteSave.addEventListener('click', () => {
    if (confirm("ATENÇÃO: Deseja realmente excluir este registro de avatar permanentemente dos servidores?")) {
        playSFX(DOM.sfxReset);
        localStorage.removeItem(SAVE_KEY);
        openSaveGallery();
    }
});

DOM.btnBackToMenu.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    showScreen(DOM.screenMenu);
    checkExistingSave();
});

// 14. IMPORTAÇÃO E EXPORTAÇÃO JSON
DOM.btnExportJson.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    
    avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";
    avatarState.updatedAt = new Date().toISOString().split('T')[0];
    
    const jsonStr = JSON.stringify(avatarState, null, 2);
    DOM.jsonTextarea.value = jsonStr;
    
    DOM.modalTitle.innerText = "EXPORTAR DADOS DO AVATAR";
    DOM.modalDesc.innerText = "Copie o código JSON abaixo para compartilhar ou salvar externamente:";
    DOM.btnModalAction.innerText = "COPIAR CÓDIGO";
    
    DOM.modalAlert.style.display = 'none';
    DOM.jsonModal.classList.add('active');
});

DOM.btnImportJson.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    
    DOM.jsonTextarea.value = '';
    DOM.modalTitle.innerText = "IMPORTAR DADOS DO AVATAR";
    DOM.modalDesc.innerText = "Cole o código JSON do personagem abaixo e clique em 'CARREGAR DADOS':";
    DOM.btnModalAction.innerText = "CARREGAR DADOS";
    
    DOM.modalAlert.style.display = 'none';
    DOM.jsonModal.classList.add('active');
});

DOM.btnModalClose.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    DOM.jsonModal.classList.remove('active');
});

DOM.btnModalAction.addEventListener('click', () => {
    const action = DOM.btnModalAction.innerText;
    
    if (action === "COPIAR CÓDIGO") {
        // EXPORT COPY ACTION
        DOM.jsonTextarea.select();
        navigator.clipboard.writeText(DOM.jsonTextarea.value)
            .then(() => {
                DOM.modalAlert.innerText = "CÓDIGO COPIADO COM SUCESSO!";
                DOM.modalAlert.style.display = 'block';
                playSFX(DOM.sfxSuccess);
                setTimeout(() => {
                    DOM.jsonModal.classList.remove('active');
                }, 1000);
            })
            .catch(err => {
                alert("Falha ao copiar: " + err);
            });
    } else {
        // IMPORT LOAD ACTION
        try {
            const rawJson = DOM.jsonTextarea.value.trim();
            if (!rawJson) return;
            
            const imported = JSON.parse(rawJson);
            
            // Validação mínima de campos (wings e hat removidos das abas, aceita sem eles)
            const required = ['body', 'hair', 'eyes', 'mouth', 'clothes', 'shoes'];
            let isValid = true;
            
            required.forEach(field => {
                if (typeof imported[field] === 'undefined' || isNaN(imported[field])) {
                    isValid = false;
                }
            });
            
            if (!isValid) {
                alert("ERRO: Esquema JSON inválido. Verifique se todas as chaves de customização estão presentes.");
                return;
            }
            
            // Carrega dados para o estado ativo
            avatarState = {
                nome: (imported.nome || "HERO").toUpperCase(),
                wings: 0, // Força a ser 0
                body: Math.max(0, Math.min(10, parseInt(imported.body))),
                hair: Math.max(0, Math.min(10, parseInt(imported.hair))),
                hairColor: imported.hairColor || "#ffffff",
                eyes: Math.max(0, Math.min(10, parseInt(imported.eyes))),
                mouth: Math.max(0, Math.min(10, parseInt(imported.mouth))),
                clothes: Math.max(0, Math.min(10, parseInt(imported.clothes))),
                shoes: Math.max(0, Math.min(10, parseInt(imported.shoes))),
                hat: 0, // Força a ser 0
                createdAt: imported.createdAt || new Date().toISOString().split('T')[0],
                updatedAt: new Date().toISOString().split('T')[0]
            };
            
            DOM.charNameInput.value = avatarState.nome;
            updateAvatarPreview();
            
            DOM.modalAlert.innerText = "AVATAR IMPORTADO COM SUCESSO!";
            DOM.modalAlert.style.display = 'block';
            playSFX(DOM.sfxSuccess);
            
            setTimeout(() => {
                DOM.jsonModal.classList.remove('active');
                selectCategory(activeCategoryIndex); // Atualiza grid
            }, 1000);
            
        } catch (e) {
            alert("ERRO: O texto fornecido não é um JSON válido. Exemplo esperado:\n{\n  \"body\": 1,\n  \"hair\": 2,\n  ...\n}");
        }
    }
});

// 15. ROTATION VIEW AND CATEGORY SLIDER LISTENERS
document.querySelectorAll('.btn-view').forEach(btn => {
    btn.addEventListener('click', (e) => {
        playSFX(DOM.sfxClick);
        activeView = e.currentTarget.getAttribute('data-view');
        updateViewSelectorUI();
        updateAvatarPreview();
    });
});

DOM.btnSlideLeft.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    DOM.categoriesTabs.scrollBy({ left: -120, behavior: 'smooth' });
});

DOM.btnSlideRight.addEventListener('click', () => {
    playSFX(DOM.sfxClick);
    DOM.categoriesTabs.scrollBy({ left: 120, behavior: 'smooth' });
});

// 16. SHOWROOM PARTICLES, PARALLAX & ZOOM CONTROLLERS v3.0
if (DOM.previewZoom) {
    DOM.previewZoom.addEventListener('input', (e) => {
        if (DOM.charPreview) {
            DOM.charPreview.style.scale = e.target.value;
        }
    });
}

function initShowroomParticles() {
    const container = DOM.showroomParticles;
    if (!container) return;
    container.innerHTML = '';
    const count = 15;
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.className = 'showroom-particle';
        p.style.left = `${Math.random() * 100}%`;
        p.style.animationDelay = `${Math.random() * 8}s`;
        p.style.setProperty('--drift', `${(Math.random() * 60) - 30}px`);
        const size = Math.random() * 4 + 2;
        p.style.width = `${size}px`;
        p.style.height = `${size}px`;
        container.appendChild(p);
    }
}

function initShowroomParallax() {
    const container = document.querySelector('.character-preview-container');
    if (!container || reducedMotion.matches || container.dataset.parallaxInitialized) return;
    container.dataset.parallaxInitialized = "true";
    
    container.addEventListener('mousemove', (e) => {
        const rect = container.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        const rotX = -(y / (rect.height / 2)) * 12;
        const rotY = (x / (rect.width / 2)) * 12;
        
        const preview = document.getElementById('char-preview');
        if (preview) {
            preview.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
        }
    });
    
    container.addEventListener('mouseleave', () => {
        const preview = document.getElementById('char-preview');
        if (preview) {
            preview.style.transform = `rotateX(0deg) rotateY(0deg)`;
        }
    });
}

// -------------------------------------------------------------------------
// 17. FINTA 26 - HEAD SOCCER 2D GAME MODE
// -------------------------------------------------------------------------

// 17b. REAL-TIME RETRO CHIPTUNE SYNTH SYSTEM (AudioSynth)
const AudioSynth = {
    ctx: null,

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },

    playKick() {
        try {
            this.init();
            if (!this.ctx) return;
            const ctx = this.ctx;
            if (ctx.state === 'suspended') ctx.resume();

            const time = ctx.currentTime;
            
            // Kick chiptune: oscillator pitch sweep + low impact noise filter
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            // Pitch sweep: fast decay from 280Hz down to 40Hz for bass impact
            osc.frequency.setValueAtTime(280, time);
            osc.frequency.exponentialRampToValueAtTime(40, time + 0.15);
            osc.type = 'triangle';
            
            // Gain envelope: fast punchy decay
            gain.gain.setValueAtTime(0.8, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
            
            osc.start(time);
            osc.stop(time + 0.16);

            // Add retro chiptune white noise filter for soccer ball kick texture
            const bufferSize = ctx.sampleRate * 0.08; // 80ms
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            
            const noise = ctx.createBufferSource();
            noise.buffer = buffer;
            
            const noiseFilter = ctx.createBiquadFilter();
            noiseFilter.type = 'lowpass';
            noiseFilter.frequency.value = 350; // lowpass filtered noise
            
            const noiseGain = ctx.createGain();
            noiseGain.gain.setValueAtTime(0.4, time);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
            
            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(ctx.destination);
            
            noise.start(time);
            noise.stop(time + 0.07);
        } catch (e) {
            console.error("AudioSynth playKick failed:", e);
        }
    },

    playGoalSFX() {
        try {
            this.init();
            if (!this.ctx) return;
            const ctx = this.ctx;
            if (ctx.state === 'suspended') ctx.resume();

            const time = ctx.currentTime;
            
            // Crescendo melody (C4, E4, G4, C5) detuned in retro square waves
            const playNote = (freq, startTime, duration, vol = 0.2) => {
                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc1.type = 'square';
                osc2.type = 'sawtooth';
                
                osc1.frequency.value = freq;
                osc2.frequency.value = freq * 1.015; // detune for fat sound
                
                gain.gain.setValueAtTime(vol, startTime);
                gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
                
                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(ctx.destination);
                
                osc1.start(startTime);
                osc2.start(startTime);
                osc1.stop(startTime + duration);
                osc2.stop(startTime + duration);
            };

            // Goal celebration melody sequence (Triumphant 8-bit fanfare)
            playNote(261.63, time, 0.14, 0.25); // C4
            playNote(329.63, time + 0.11, 0.14, 0.25); // E4
            playNote(392.00, time + 0.22, 0.14, 0.25); // G4
            playNote(523.25, time + 0.33, 0.45, 0.4);  // C5 (Goal horn burst!)
            
            // High-pitched retro whistle sweep
            const oscWhistle = ctx.createOscillator();
            const whistleGain = ctx.createGain();
            oscWhistle.type = 'sine';
            oscWhistle.frequency.setValueAtTime(650, time + 0.33);
            oscWhistle.frequency.linearRampToValueAtTime(1300, time + 0.65);
            
            whistleGain.gain.setValueAtTime(0.12, time + 0.33);
            whistleGain.gain.exponentialRampToValueAtTime(0.001, time + 0.65);
            
            oscWhistle.connect(whistleGain);
            whistleGain.connect(ctx.destination);
            
            oscWhistle.start(time + 0.33);
            oscWhistle.stop(time + 0.65);
        } catch (e) {
            console.error("AudioSynth playGoalSFX failed:", e);
        }
    }
};

let gameCanvas = document.getElementById('game-canvas');
let gameCtx = gameCanvas ? gameCanvas.getContext('2d') : null;
let gameLoopId = null;
const PHYSICS_STEP_MS = 1000 / 60;
let lastFrameTime = null;
let physicsRemainder = 0;
let gameCountdownInterval = null;
let matchTimerInterval = null;
let isGameCountdown = false;
let isGoalScored = false;
let goalTimeout;
const BOT_LEVELS = {
    easy:   { speed: 2.9, jumpChance: 0.035, kickChance: 0.14, anticipation: 0 },
    normal: { speed: 3.7, jumpChance: 0.08,  kickChance: 0.35, anticipation: 0 },
    hard:   { speed: 4.2, jumpChance: 0.12,  kickChance: 0.55, anticipation: 6 }
};

let keys = {};

// Game Constants
const GAME_WIDTH = 1120;
const GAME_HEIGHT = 630;
const PITCH_GROUND_Y = 540;
const GOAL_WIDTH = 70;
const GOAL_HEIGHT = 175;
const GOAL_Y = PITCH_GROUND_Y - GOAL_HEIGHT; // Y = 365

// Placar de Sessão / Vitórias Acumuladas
let sessionWins = {
    player: 0,
    bot: 0
};

// Mapas do Jogo com Diferentes Cenários e Plataformas
let maps = [
    {
        name: "Luzes da Cidade",
        bgStyle: "neon",
        platforms: []
    },
    {
        name: "Porto Rubro",
        bgStyle: "industrial",
        platforms: [
            { x: 150, y: 330, width: 160, height: 14 },
            { x: GAME_WIDTH - 310, y: 330, width: 160, height: 14 }
        ]
    },
    {
        name: "Costa Solar",
        bgStyle: "sky",
        platforms: [
            { x: 300, y: 320, width: 140, height: 14, vx: 2, minX: 200, maxX: 500 },
            { x: 700, y: 320, width: 140, height: 14, vx: -2, minX: 600, maxX: 900 }
        ]
    }
];
let currentMapIndex = 0;

// Efeitos Visuais Extras
let cameraShakeTime = 0;
let ballTrail = [];
let jumpParticles = [];
let steamParticles = [];
let soccerState = {
    active: false,
    countdown: 3,
    timer: 90,
    playerScore: 0,
    botScore: 0,
    playerName: "JOGADOR",
    botName: "RIVAL",
    difficulty: 'normal', // Nível de dificuldade da IA do Bot
    ball: {
        x: 480,
        y: 100,
        vx: 0,
        vy: 0,
        radius: 16,
        elasticity: 0.80, // Quique altíssimo
        gravity: 0.18,    // Ainda mais leve
        angle: 0
    },
    charGravity: 0.65,    // Gravidade dos personagens (pulo mais firme)
    player: {
        x: 150,
        y: PITCH_GROUND_Y - 95,
        vx: 0,
        vy: 0,
        width: 95,
        height: 95,
        isGrounded: false,
        facing: 1, // 1 = right, -1 = left
        isKicking: false,
        kickTimer: 0,
        celebrateTimer: 0
    },
    bot: {
        x: GAME_WIDTH - 150 - 95,
        y: PITCH_GROUND_Y - 95,
        vx: 0,
        vy: 0,
        width: 95,
        height: 95,
        isGrounded: false,
        facing: -1,
        isKicking: false,
        kickTimer: 0,
        celebrateTimer: 0
    }
};

// Touch state for mobile controller support
let touchInput = {
    left: false,
    right: false
};

function clearGameInput() {
    keys = {};
    touchInput.left = touchInput.right = false;
}

window.addEventListener('blur', clearGameInput);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearGameInput();
});

// Keyboard inputs binding
window.addEventListener('keydown', (e) => {
    if (soccerState.active) {
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
            e.preventDefault();
        }
        if (e.repeat && !keys[e.code]) return;
        keys[e.code] = true;
        
        // Quick keyboard kick trigger
        if (e.code === 'Space' || e.code === 'KeyJ') {
            triggerKick('player');
        }
    }
});

window.addEventListener('keyup', (e) => {
    delete keys[e.code];
});

// Touch controls binding
function bindTouchControls() {
    const btnLeft = document.getElementById('btn-move-left');
    const btnRight = document.getElementById('btn-move-right');
    const btnJump = document.getElementById('btn-jump');
    const btnKick = document.getElementById('btn-kick');

    if (btnLeft) {
        btnLeft.addEventListener('touchcancel', () => { touchInput.left = false; });
        btnLeft.addEventListener('touchstart', (e) => { e.preventDefault(); touchInput.left = true; });
        btnLeft.addEventListener('touchend', (e) => { e.preventDefault(); touchInput.left = false; });
    }
    if (btnRight) {
        btnRight.addEventListener('touchcancel', () => { touchInput.right = false; });
        btnRight.addEventListener('touchstart', (e) => { e.preventDefault(); touchInput.right = true; });
        btnRight.addEventListener('touchend', (e) => { e.preventDefault(); touchInput.right = false; });
    }
    if (btnJump) {
        btnJump.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (!isGoalScored && !isGameCountdown && soccerState.player.isGrounded) {
                soccerState.player.vy = -6.8; // Reduced jump height, keeping floaty gravity
                soccerState.player.isGrounded = false;
                triggerJumpDust(soccerState.player);
            }
        });
    }
    if (btnKick) {
        btnKick.addEventListener('touchstart', (e) => {
            e.preventDefault();
            triggerKick('player');
        });
    }
}

// Preloader for sprite sheets (None-option compatible)
// Generate a random visual setup for the bot
function generateRandomBotState() {
    return {
        nome: "RIVAL",
        wings: 0, // Removido
        body: Math.floor(Math.random() * 10) + 1,
        hair: Math.floor(Math.random() * 11), 
        hairColor: ['#ffd700', '#00ffcc', '#0055ff', '#00ff00', '#ff3366', '#ffffff'][Math.floor(Math.random() * 6)],
        eyes: Math.random() < 0.15 ? 0 : Math.floor(Math.random() * 10) + 1,
        mouth: Math.random() < 0.1 ? 0 : Math.floor(Math.random() * 10) + 1,
        clothes: Math.random() < 0.1 ? 0 : Math.floor(Math.random() * 10) + 1,
        shoes: Math.random() < 0.1 ? 0 : Math.floor(Math.random() * 10) + 1,
        hat: 0 // Removido
    };
}

// Init Game Mode
async function startHeadSoccerGame() {
    playSFX(DOM.sfxClick);
    
    // Sorteio aleatório de mapas antes da partida
    currentMapIndex = Math.floor(Math.random() * maps.length);
    
    // UI Screen Reset
    const screenGame = document.getElementById('screen-game');
    showScreen(screenGame);
    window.scrollTo(0, 0);
    
    // Load state
    soccerState.playerName = avatarState.nome || "HERO";
    
    // Setup Bot
    const botSetup = generateRandomBotState();
    soccerState.botName = botSetup.nome || "RIVAL";
    
    let diffLabel = "NORMAL";
    if (soccerState.difficulty === 'easy') diffLabel = "FÁCIL";
    if (soccerState.difficulty === 'hard') diffLabel = "DIFÍCIL";
    
    document.getElementById('game-player-name').innerText = soccerState.playerName.toUpperCase();
    document.getElementById('game-bot-name').innerText = `${soccerState.botName.toUpperCase()} [${diffLabel}]`;
    
    soccerState.player.look = {...avatarState};
    if (botSetup.clothes === avatarState.clothes) botSetup.clothes = avatarState.clothes === 3 ? 1 : 3;
    soccerState.bot.look = botSetup;
    document.getElementById('venue').textContent = maps[currentMapIndex].name;

    // Tempo da partida personalizável
    const timeSelect = document.getElementById('game-time-select');
    const selectedTimer = timeSelect ? parseInt(timeSelect.value) : 90;
    
    // Reset Scores, Timers & Session Wins display
    soccerState.playerScore = 0;
    soccerState.botScore = 0;
    soccerState.timer = selectedTimer;
    
    document.getElementById('game-player-score').innerText = "0";
    document.getElementById('game-bot-score').innerText = "0";
    document.getElementById('game-timer').innerText = selectedTimer;
    document.getElementById('win-count-player').innerText = sessionWins.player;
    document.getElementById('win-count-bot').innerText = sessionWins.bot;
    document.getElementById('game-result-screen').style.display = 'none';
    
    // Limpar rastros e partículas
    ballTrail = [];
    jumpParticles = [];
    steamParticles = [];
    
    resetPositions();
    clearGameInput();
    soccerState.active = true;
    
    startCountdown();
}

function cancelRoundTimers() {
    clearTimeout(goalTimeout);
    cameraShakeTime = 0;
    clearInterval(gameCountdownInterval);
    clearInterval(matchTimerInterval);
    isGameCountdown = isGoalScored = false;
    document.getElementById('game-goal-banner').classList.remove('active');
    document.getElementById('game-countdown').classList.remove('active');
}

function startCountdown(restart = false) {
    lastFrameTime = null;
    physicsRemainder = 0;
    soccerState.countdown = restart ? 0 : 3;
    isGameCountdown = true;
    
    const countDiv = document.getElementById('game-countdown');
    countDiv.innerText = restart ? "GO!" : "3";
    countDiv.classList.add('active');
    
    if (gameCountdownInterval) clearInterval(gameCountdownInterval);
    gameCountdownInterval = setInterval(() => {
        soccerState.countdown--;
        playSFX(DOM.sfxClick);
        
        if (soccerState.countdown === 0) {
            countDiv.innerText = "GO!";
        } else if (soccerState.countdown < 0) {
            clearInterval(gameCountdownInterval);
            countDiv.classList.remove('active');
            isGameCountdown = false;
            
            // Start the actual game clock
            startGameClock();
        } else {
            countDiv.innerText = soccerState.countdown;
        }
    }, restart ? 600 : 1000);
    
    // Boot up loop if not running
    if (!gameLoopId) {
        gameLoopId = requestAnimationFrame(gameLoop);
    }
}

function startGameClock() {
    if (matchTimerInterval) clearInterval(matchTimerInterval);
    matchTimerInterval = setInterval(() => {
        if (!isGameCountdown && !isGoalScored && soccerState.active) {
            soccerState.timer--;
            document.getElementById('game-timer').innerText = soccerState.timer;
            
            if (soccerState.timer <= 0) {
                endGameMatch();
            }
        }
    }, 1000);
}

function endGameMatch() {
    soccerState.active = false;
    clearGameInput();
    clearInterval(matchTimerInterval);
    if (gameLoopId) {
        cancelAnimationFrame(gameLoopId);
        gameLoopId = null;
    }
    
    drawSoccerScene();
    const resultScreen = document.getElementById('game-result-screen');
    const resultTitle = document.getElementById('result-title');
    const resultDesc = document.getElementById('result-desc');
    
    resultDesc.textContent = soccerState.playerScore + "  ×  " + soccerState.botScore;
    resultScreen.style.display = 'flex';
    const podium = document.getElementById('podium');
    const tied = soccerState.playerScore === soccerState.botScore;
    const winner = soccerState.playerScore > soccerState.botScore ? soccerState.player : soccerState.bot;
    podium.replaceChildren();
    if (!tied) {
        podium.append(Kit.canvas(winner.look, 'front', 'all', 512, {cheer:1}));
    }
    document.getElementById('winner-name').textContent = tied ? '' :
        winner === soccerState.player ? soccerState.playerName : soccerState.botName;
    
    if (soccerState.playerScore > soccerState.botScore) {
        resultTitle.innerText = "VITÓRIA!";
        resultTitle.className = "win";
        playSFX(DOM.sfxSuccess);
        
        // Adiciona vitória ao jogador
        sessionWins.player++;
        document.getElementById('win-count-player').innerText = sessionWins.player;
    } else if (soccerState.playerScore < soccerState.botScore) {
        resultTitle.innerText = "DERROTA";
        resultTitle.className = "lose";
        playSFX(DOM.sfxReset);
        
        // Adiciona vitória ao bot
        sessionWins.bot++;
        document.getElementById('win-count-bot').innerText = sessionWins.bot;
    } else {
        resultTitle.innerText = "EMPATE!";
        resultTitle.className = "";
        playSFX(DOM.sfxRandom);
    }
}

function resetPositions() {
    ballTrail = [];
    soccerState.ball.angle = 0;
    for (const character of [soccerState.player, soccerState.bot]) {
        character.isKicking = false;
        character.kickTimer = 0;
        character.impact = null;
        character.isGrounded = true;
    }
    // Reset positions symmetrical for 960 GAME_WIDTH
    soccerState.player.x = 150;
    soccerState.player.y = PITCH_GROUND_Y - soccerState.player.height;
    soccerState.player.vx = 0;
    soccerState.player.vy = 0;
    soccerState.player.facing = 1;
    soccerState.player.celebrateTimer = 0;
    
    soccerState.bot.x = GAME_WIDTH - 150 - soccerState.bot.width;
    soccerState.bot.y = PITCH_GROUND_Y - soccerState.bot.height;
    soccerState.bot.vx = 0;
    soccerState.bot.vy = 0;
    soccerState.bot.facing = -1;
    soccerState.bot.celebrateTimer = 0;
    
    // Put ball at center sky (480 for 960 GAME_WIDTH)
    soccerState.ball.x = GAME_WIDTH / 2;
    soccerState.ball.y = 100;
    soccerState.ball.vx = 0;
    soccerState.ball.vy = 0;
}

function triggerKick(charType) {
    const char = soccerState[charType];
    if (!isGoalScored && !isGameCountdown && !char.isKicking) {
        char.isKicking = true;
        char.kickTimer = 8; // kick stays active for 8 frames
        
        // Chutar correndo dá um pequeno impulso (dash) na direção do chute!
        if (Math.abs(char.vx) > 0) {
            char.vx += char.facing * 3.2; // Aumentado para 3.2
        }
        
        // Som retro de chute chiptune forte
        AudioSynth.playKick();
    }
}

function triggerJumpDust(char) {
    const pCount = 5;
    for (let i = 0; i < pCount; i++) {
        jumpParticles.push({
            x: char.x + char.width / 2 + (Math.random() * 40 - 20),
            y: char.y + char.height - 4,
            vx: (Math.random() * 2 - 1) * 1.5,
            vy: -Math.random() * 1.0 - 0.4,
            radius: Math.random() * 3 + 2,
            alpha: 0.8,
            color: currentMapIndex === 0 ? '#00ffcc' : (currentMapIndex === 1 ? '#ffaa00' : '#ffffff')
        });
    }
}

// Detecção e Resolução de Colisão com Plataformas
function resolveCharacterPlatforms(char) {
    const map = maps[currentMapIndex];
    if (!map || !map.platforms) {
        char.currentPlatform = null;
        return;
    }
    
    let onAnyPlatform = false;
    char.currentPlatform = null;
    for (let platform of map.platforms) {
        const charBottom = char.y + char.height;
        const charPrevBottom = charBottom - char.vy;
        
        // Colisão horizontal básica (Centro do jogador cruzando a plataforma)
        const charCenterX = char.x + char.width / 2;
        if (charCenterX >= platform.x - 10 && charCenterX <= platform.x + platform.width + 10) {
            // Detecção de pouso vertical (Cruzar o topo da plataforma vindo de cima)
            if (charPrevBottom <= platform.y + 6 && charBottom >= platform.y && char.vy >= 0) {
                char.y = platform.y - char.height;
                char.vy = 0;
                char.isGrounded = true;
                onAnyPlatform = true;
                char.currentPlatform = platform;
                break;
            }
            // Se já estiver estável sobre a plataforma
            if (Math.abs(charBottom - platform.y) < 1.5 && char.vy === 0) {
                char.isGrounded = true;
                onAnyPlatform = true;
                char.currentPlatform = platform;
                break;
            }
        }
    }
    
    // Queda ao correr para fora de uma plataforma (se não estiver na grama)
    if (char.y < PITCH_GROUND_Y - char.height) {
        if (!onAnyPlatform && char.vy === 0 && char.isGrounded) {
            char.isGrounded = false;
        }
    }
    
    // Drag character se estiver em plataforma móvel
    if (char.isGrounded && char.currentPlatform && char.currentPlatform.vx) {
        char.x += char.currentPlatform.vx;
    }
}

function resolveBallPlatformCollision(ball) {
    const map = maps[currentMapIndex];
    if (!map || !map.platforms) return;
    
    for (let platform of map.platforms) {
        // Encontrar ponto mais próximo na caixa AABB da plataforma
        const closestX = Math.max(platform.x, Math.min(ball.x, platform.x + platform.width));
        const closestY = Math.max(platform.y, Math.min(ball.y, platform.y + platform.height));
        
        const dx = ball.x - closestX;
        const dy = ball.y - closestY;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist < ball.radius && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            
            // Empurrar a bola para fora
            ball.x = closestX + nx * ball.radius;
            ball.y = closestY + ny * ball.radius;
            
            // Inverter e ricochetear com elasticidade
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
                if (ny <= -0.7) {
                    // Colisão pelo topo: velocidade horizontal (vx) NÃO sofre redução por colisão/elasticidade
                    ball.vx = ball.vx + (platform.vx ? platform.vx * 0.6 : 0);
                    ball.vy = -ball.vy * ball.elasticity;
                } else {
                    // Colisões laterais/inferiores usam reflexão completa com elasticidade
                    ball.vx = (ball.vx - 2 * dot * nx) * ball.elasticity + (platform.vx ? platform.vx * 0.6 : 0);
                    ball.vy = (ball.vy - 2 * dot * ny) * ball.elasticity;
                }
            }
            
            // Garantir velocidade horizontal mínima apenas se estiver sobre a plataforma e quase parado
            if (ny <= -0.7 && Math.abs(ball.vx) < 0.6) {
                if (ball.vx === 0) {
                    ball.vx = Math.random() < 0.5 ? 0.6 : -0.6;
                } else {
                    ball.vx = ball.vx > 0 ? 0.6 : -0.6;
                }
            }
        }
    }
}

// Resolução de colisão entre os dois jogadores (física para que não se atravessem)
function resolvePlayerBotCollision() {
    const p = soccerState.player;
    const b = soccerState.bot;
    
    // Dimensões do colisor com pequena margem interna nos ombros para um toque mais suave
    const pMinX = p.x + 8;
    const pMaxX = p.x + p.width - 8;
    const pMinY = p.y;
    const pMaxY = p.y + p.height;
    
    const bMinX = b.x + 8;
    const bMaxX = b.x + b.width - 8;
    const bMinY = b.y;
    const bMaxY = b.y + b.height;
    
    const overlapX = Math.min(pMaxX, bMaxX) - Math.max(pMinX, bMinX);
    const overlapY = Math.min(pMaxY, bMaxY) - Math.max(pMinY, bMinY);
    
    if (overlapX > 0 && overlapY > 0) {
        // Resolve colisão empurrando no eixo de menor penetração
        if (overlapX < overlapY) {
            const push = overlapX / 2;
            if (p.x + p.width / 2 < b.x + b.width / 2) {
                p.x -= push;
                b.x += push;
            } else {
                p.x += push;
                b.x -= push;
            }
        } else {
            const push = overlapY;
            if (p.y + p.height / 2 < b.y + b.height / 2) {
                p.y -= push;
                p.vy = 0;
                p.isGrounded = true;
            } else {
                b.y -= push;
                b.vy = 0;
                b.isGrounded = true;
            }
        }
    }
    
    // Limites de tela (os personagens agora podem entrar livremente dentro dos gols!)
    if (p.x < 10) p.x = 10;
    if (p.x > GAME_WIDTH - 10 - p.width) p.x = GAME_WIDTH - 10 - p.width;
    if (b.x < 10) b.x = 10;
    if (b.x > GAME_WIDTH - 10 - b.width) b.x = GAME_WIDTH - 10 - b.width;
}

// Movimento das plataformas móveis
function updatePlatforms() {
    const map = maps[currentMapIndex];
    if (!map || !map.platforms) return;
    map.platforms.forEach(plat => {
        if (plat.vx) {
            plat.x += plat.vx;
            if (plat.x < plat.minX || plat.x > plat.maxX - plat.width) {
                plat.vx *= -1;
            }
        }
    });
}

// 2D Physics and update engine
function updatePhysics() {
    if (isGameCountdown || !soccerState.active) return;
    
    updatePlatforms();
    
    // --- 1. KEYBOARD / TOUCH INPUT FOR PLAYER ---
    let moveVx = 0;
    if (!isGoalScored && (keys['KeyA'] || keys['ArrowLeft'] || touchInput.left)) {
        moveVx = -4.6; // Aumentado de 3.8
        soccerState.player.facing = -1;
    } else if (!isGoalScored && (keys['KeyD'] || keys['ArrowRight'] || touchInput.right)) {
        moveVx = 4.6; // Aumentado de 3.8
        soccerState.player.facing = 1;
    }
    soccerState.player.vx = moveVx;
    
    if (!isGoalScored && (keys['KeyW'] || keys['ArrowUp'] || keys['KeyI']) && soccerState.player.isGrounded) {
        soccerState.player.vy = -6.8; // Reduced jump height, keeping floaty gravity
        soccerState.player.isGrounded = false;
        triggerJumpDust(soccerState.player);
    }
    
    // --- 2. ADVANCED BOT AI ENGINE ---
    const bot = soccerState.bot;
    const ball = soccerState.ball;
    
    const level = BOT_LEVELS[soccerState.difficulty];
    
    // Determine distance to ball
    const distToBallX = ball.x - (bot.x + bot.width / 2);
    
    // Anticipate only while chasing. Aim at the actual ball within kicking range.
    const target = distToBallX + (Math.abs(distToBallX) > 100 ? ball.vx * level.anticipation : 0);
    bot.vx = 0;
    if (!isGoalScored && Math.abs(target) > 25) {
        bot.facing = Math.sign(target);
        bot.vx = bot.facing * level.speed;
    }

    // Jump if ball is coming high towards the bot
    if (!isGoalScored && Math.abs(target) < 120 && ball.y < bot.y - 10 && Math.random() < level.jumpChance && bot.isGrounded) {
        bot.vy = -6.8; // Reduced jump height, keeping floaty gravity
        bot.isGrounded = false;
        triggerJumpDust(bot);
    }
    
    // Trigger kick automatically when close to the ball
    const botKickX = bot.x + bot.width / 2 + bot.facing * 45;
    const botKickY = bot.y + 70;
    const bdx = ball.x - botKickX;
    const bdy = ball.y - botKickY;
    const bdist = Math.sqrt(bdx*bdx + bdy*bdy);
    if (!isGoalScored && bdist < 65 && Math.random() < level.kickChance) {
        triggerKick('bot');
    }
    
    // Defend boundaries: don't cross own goal line fully
    if (!isGoalScored && bot.x > GAME_WIDTH - GOAL_WIDTH - 40) {
        bot.vx = -4.2;
        bot.facing = -1;
    }
    // Limit restriction removed to let characters enter goals freely!
    
    // --- 3. MOVEMENT INTEGRATION & GRAVITY ---
    // Player - Floatier jump (slower fall)
    const playerGravity = soccerState.player.isGrounded ? soccerState.charGravity : 0.22;
    soccerState.player.vy += playerGravity;
    soccerState.player.y += soccerState.player.vy;
    
    resolveCharacterPlatforms(soccerState.player);
    
    if (soccerState.player.y >= PITCH_GROUND_Y - soccerState.player.height) {
        soccerState.player.y = PITCH_GROUND_Y - soccerState.player.height;
        soccerState.player.vy = 0;
        soccerState.player.isGrounded = true;
    }
    
    soccerState.player.x += soccerState.player.vx;
    if (soccerState.player.x < 10) soccerState.player.x = 10;
    if (soccerState.player.x > GAME_WIDTH - 10 - soccerState.player.width) {
        soccerState.player.x = GAME_WIDTH - 10 - soccerState.player.width;
    }
    
    // Bot - Floatier jump (slower fall)
    const botGravity = bot.isGrounded ? soccerState.charGravity : 0.22;
    bot.vy += botGravity;
    bot.y += bot.vy;
    
    resolveCharacterPlatforms(bot);
    
    if (bot.y >= PITCH_GROUND_Y - bot.height) {
        bot.y = PITCH_GROUND_Y - bot.height;
        bot.vy = 0;
        bot.isGrounded = true;
    }
    
    bot.x += bot.vx;
    if (bot.x < 10) bot.x = 10;
    if (bot.x > GAME_WIDTH - 10 - bot.width) {
        bot.x = GAME_WIDTH - 10 - bot.width;
    }

    // Resolve character-to-character physics collision
    resolvePlayerBotCollision();
    
    // Kick timers countdown
    if (soccerState.player.isKicking) {
        soccerState.player.kickTimer--;
        if (soccerState.player.kickTimer <= 0) soccerState.player.isKicking = false;
    }
    if (bot.isKicking) {
        bot.kickTimer--;
        if (bot.kickTimer <= 0) bot.isKicking = false;
    }
    
    for (const char of [soccerState.player, bot]) {
        if (char.impact && --char.impact.ticks <= 0) char.impact = null;
    }

    // Celebrate / Disappointment Timers
    if (soccerState.player.celebrateTimer > 0) {
        soccerState.player.celebrateTimer--;
        // Jumps of joy!
        if (soccerState.player.isGrounded && Math.random() < 0.15) {
            soccerState.player.vy = -7.5;
            soccerState.player.isGrounded = false;
            triggerJumpDust(soccerState.player);
        }
    } else if (soccerState.player.celebrateTimer < 0) {
        soccerState.player.celebrateTimer++;
    }
    
    if (bot.celebrateTimer > 0) {
        bot.celebrateTimer--;
        // Jumps of joy!
        if (bot.isGrounded && Math.random() < 0.15) {
            bot.vy = -7.5;
            bot.isGrounded = false;
            triggerJumpDust(bot);
        }
    } else if (bot.celebrateTimer < 0) {
        bot.celebrateTimer++;
    }
    
    // Keep the ball in the net throughout the celebration.
    if (isGoalScored) {
        if (cameraShakeTime > 0) cameraShakeTime--;
        return;
    }

    // --- 4. BALL PHYSICS & COLLISIONS ---
    ball.angle = ((ball.angle || 0) + ball.vx / ball.radius) % (2*Math.PI);
    ball.vy += ball.gravity;
    ball.vx *= 0.992;
    ball.vy *= 0.995;
    
    // No minimum speed globally anymore (it is handled directly inside platforms and goal collisions to prevent stuck ball)
    
    // Cap ball speed to prevent tunneling
    const MAX_BALL_SPEED = 125; // Aumentado levemente para chutes mais fortes
    const ballSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    if (ballSpeed > MAX_BALL_SPEED) {
        const scale = MAX_BALL_SPEED / ballSpeed;
        ball.vx *= scale;
        ball.vy *= scale;
    }
    
    ball.x += ball.vx;
    ball.y += ball.vy;
    
    // Ball Platform Collision Check
    resolveBallPlatformCollision(ball);
    
    // Ground bouncing
    if (ball.y + ball.radius >= PITCH_GROUND_Y) {
        ball.y = PITCH_GROUND_Y - ball.radius;
        ball.vy = -ball.vy * ball.elasticity;
        ball.vx *= 0.97; // roll friction
    }
    
    // Ceiling
    if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius;
        ball.vy = -ball.vy * ball.elasticity;
    }
    
    // Side walls
    if (ball.y < GOAL_Y) {
        if (ball.x - ball.radius <= 0) {
            ball.x = ball.radius;
            ball.vx = -ball.vx * ball.elasticity;
        }
        if (ball.x + ball.radius >= GAME_WIDTH) {
            ball.x = GAME_WIDTH - ball.radius;
            ball.vx = -ball.vx * ball.elasticity;
        }
    }
    
    // --- 5. GOALPOST COLLISION (Crossbars) ---
    // LEFT GOAL
    if (ball.x < GOAL_WIDTH + ball.radius + 4) {
        if (ball.y + ball.radius >= GOAL_Y && ball.y < GOAL_Y && ball.vy >= 0) {
            ball.y = GOAL_Y - ball.radius - 2;
            ball.vy = -Math.abs(ball.vy) * ball.elasticity;
            // Colisão pelo topo da trave: não reduz vx! Apenas garante a velocidade mínima se estiver quase parado
            if (Math.abs(ball.vx) < 0.6) {
                ball.vx = 0.6; // Sempre rola para fora da trave esquerda
            }
        }
        else if (ball.y - ball.radius <= GOAL_Y && ball.y > GOAL_Y && ball.vy < 0) {
            ball.y = GOAL_Y + ball.radius + 2;
            ball.vy = Math.abs(ball.vy) * ball.elasticity;
        }
    }
    // RIGHT GOAL
    if (ball.x > GAME_WIDTH - GOAL_WIDTH - ball.radius - 4) {
        if (ball.y + ball.radius >= GOAL_Y && ball.y < GOAL_Y && ball.vy >= 0) {
            ball.y = GOAL_Y - ball.radius - 2;
            ball.vy = -Math.abs(ball.vy) * ball.elasticity;
            // Colisão pelo topo da trave: não reduz vx! Apenas garante a velocidade mínima se estiver quase parado
            if (Math.abs(ball.vx) < 0.6) {
                ball.vx = -0.6; // Sempre rola para fora da trave direita
            }
        }
        else if (ball.y - ball.radius <= GOAL_Y && ball.y > GOAL_Y && ball.vy < 0) {
            ball.y = GOAL_Y + ball.radius + 2;
            ball.vy = Math.abs(ball.vy) * ball.elasticity;
        }
    }
    
    // --- 6. PLAYER-TO-BALL COLLISION ENGINE ---
    resolvePlayerBallCollision(soccerState.player);
    resolvePlayerBallCollision(soccerState.bot);
    
    // --- 7. DETECTING KICK FORCE APPLICATION ---
    checkKickHit('player', soccerState.player);
    checkKickHit('bot', bot);
    
    // --- 8. DETECT GOLS ---
    if (ball.y > GOAL_Y + ball.radius + 2) {
        if (ball.x < GOAL_WIDTH) {
            triggerGoal('bot');
        }
        else if (ball.x > GAME_WIDTH - GOAL_WIDTH) {
            triggerGoal('player');
        }
    }
    
    // Record ball trail
    ballTrail.push({ x: ball.x, y: ball.y });
    if (ballTrail.length > 8) ballTrail.shift();
    
    // Camera shake tick
    if (cameraShakeTime > 0) cameraShakeTime--;
    
    // Particle updates: Jump Dust
    for (let i = jumpParticles.length - 1; i >= 0; i--) {
        const p = jumpParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.025;
        if (p.alpha <= 0) {
            jumpParticles.splice(i, 1);
        }
    }
    
    // Steam particles (Porto Rubro)
    if (maps[currentMapIndex].bgStyle === 'industrial') {
        if (Math.random() < 0.08) {
            steamParticles.push({
                x: Math.random() * GAME_WIDTH,
                y: PITCH_GROUND_Y - 2,
                vx: (Math.random() * 0.4 - 0.2),
                vy: -Math.random() * 1.5 - 1.0,
                radius: Math.random() * 6 + 4,
                alpha: 0.6
            });
        }
    }
    
    for (let i = steamParticles.length - 1; i >= 0; i--) {
        const p = steamParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.radius += 0.15;
        p.alpha -= 0.015;
        if (p.alpha <= 0) {
            steamParticles.splice(i, 1);
        }
    }
    

}

function resolvePlayerBallCollision(char) {
    const ball = soccerState.ball;
    
    // 1. circular Head collision box (Scaled for 95x95)
    const headX = char.x + char.width / 2;
    const headY = char.y + 30; // Centered vertically in head of 95px height
    const headRadius = 28;
    
    const dx = ball.x - headX;
    const dy = ball.y - headY;
    const dist = Math.sqrt(dx*dx + dy*dy);
    const minDist = ball.radius + headRadius;
    
    if (dist < minDist) {
        // If exactly overlapping, push up slightly
        const nx = dist > 0 ? dx / dist : 0;
        const ny = dist > 0 ? dy / dist : -1;
        const finalDist = dist > 0 ? dist : 1;
        
        // Push out along normal
        ball.x = headX + nx * minDist;
        ball.y = headY + ny * minDist;
        
        // Relativize physics speed bounce
        const kx = ball.vx - char.vx;
        const ky = ball.vy - char.vy;
        const p = 1.6 * (kx * nx + ky * ny) / 2;
        
        ball.vx = (ball.vx - p * nx) + char.vx * 0.7;
        ball.vy = (ball.vy - p * ny) + char.vy * 0.7 - 0.5;
        return;
    }
    
    // 2. Torso Box bounding box collision (AABB, Scaled for 95x95)
    const torsoX1 = char.x + 25;
    const torsoX2 = char.x + 70;
    const torsoY1 = char.y + 55;
    const torsoY2 = char.y + 95;
    
    // Check if the ball center is completely inside the torso box (inner penetration)
    if (ball.x >= torsoX1 && ball.x <= torsoX2 && ball.y >= torsoY1 && ball.y <= torsoY2) {
        // Push the ball out to the closest box edge
        const distL = ball.x - torsoX1;
        const distR = torsoX2 - ball.x;
        const distT = ball.y - torsoY1;
        const distB = torsoY2 - ball.y;
        
        const minDistEdge = Math.min(distL, distR, distT, distB);
        if (minDistEdge === distL) {
            ball.x = torsoX1 - ball.radius;
            ball.vx = -Math.abs(ball.vx) * ball.elasticity;
        } else if (minDistEdge === distR) {
            ball.x = torsoX2 + ball.radius;
            ball.vx = Math.abs(ball.vx) * ball.elasticity;
        } else if (minDistEdge === distT) {
            ball.y = torsoY1 - ball.radius;
            ball.vy = -Math.abs(ball.vy) * ball.elasticity;
        } else {
            ball.y = torsoY2 + ball.radius;
            ball.vy = Math.abs(ball.vy) * ball.elasticity;
        }
        return;
    }
    
    // Standard AABB closest point detection
    const closestX = Math.max(torsoX1, Math.min(ball.x, torsoX2));
    const closestY = Math.max(torsoY1, Math.min(ball.y, torsoY2));
    
    const tdx = ball.x - closestX;
    const tdy = ball.y - closestY;
    const tdist = Math.sqrt(tdx*tdx + tdy*tdy);
    
    if (tdist < ball.radius && tdist > 0) {
        const tnx = tdx / tdist;
        const tny = tdy / tdist;
        
        ball.x = closestX + tnx * ball.radius;
        ball.y = closestY + tny * ball.radius;
        
        const dot = ball.vx * tnx + ball.vy * tny;
        ball.vx = (ball.vx - 2 * dot * tnx) * ball.elasticity + char.vx * 0.6;
        ball.vy = (ball.vy - 2 * dot * tny) * ball.elasticity;
    }
}

function checkKickHit(type, char) {
    if (!char.isKicking) return;
    
    const ball = soccerState.ball;
    const kickX = char.x + char.width / 2 + char.facing * 45;
    const kickY = char.y + 75;
    
    const kdx = ball.x - kickX;
    const kdy = ball.y - kickY;
    const kdist = Math.sqrt(kdx*kdx + kdy*kdy);
    
    if (kdist < 60) {
        // Apply kick power! (Diagonal kick: forwards and upwards)
        ball.vx = char.facing * 9.5; 
        ball.vy = -8.2; 
        playSFX(DOM.sfxSuccess);
        
        // Reset kicking status instantly to avoid multi-hitting
        char.isKicking = false;
        char.impact = { x: ball.x, y: ball.y, ticks: 12 };
    }
}

let goalStart = 0;
function triggerGoal(scorer) {
    goalStart = performance.now();
    isGoalScored = true;
    
    // Play specialized retro chiptune goal horn SFX
    AudioSynth.playGoalSFX();
    
    // Trigger screen camera vibration
    cameraShakeTime = reducedMotion.matches ? 0 : 10;
    
    if (scorer === 'player') {
        soccerState.playerScore++;
        document.getElementById('game-player-score').innerText = soccerState.playerScore;
        
        // Player celebrates, Bot is disappointed
        soccerState.player.celebrateTimer = 90;
        soccerState.bot.celebrateTimer = -90;
    } else {
        soccerState.botScore++;
        document.getElementById('game-bot-score').innerText = soccerState.botScore;
        
        // Bot celebrates, Player is disappointed
        soccerState.bot.celebrateTimer = 90;
        soccerState.player.celebrateTimer = -90;
    }
    
    if (!reducedMotion.matches) {
        const score = document.getElementById('game-' + scorer + '-score');
        score.animate([{scale:1}, {scale:1.22, color:'#cbfa38'}, {scale:1}], {duration:460});
    }
    const goalBanner = document.getElementById('game-goal-banner');
    goalBanner.classList.add('active');
    
    goalTimeout = setTimeout(() => {
        goalBanner.classList.remove('active');
        
        if (soccerState.playerScore >= 5 || soccerState.botScore >= 5) {
            isGoalScored = false;
            endGameMatch();
        } else if (soccerState.active) {
            resetPositions();
            isGameCountdown = true;
            isGoalScored = false;
            goalTimeout = setTimeout(() => startCountdown(true), 200);
        }
    }, 1200);
}

// Visual rendering loop on Canvas (World Cup Style Stadium Renderer)
function drawSoccerScene() {
    if (!gameCtx) return;
    
    // Apply camera shake if active
    gameCtx.save();
    if (cameraShakeTime > 0) {
        const shakeX = (Math.random() - 0.5) * 8;
        const shakeY = (Math.random() - 0.5) * 8;
        gameCtx.translate(shakeX, shakeY);
    }
    
    const activeMap = maps[currentMapIndex];
    const bgStyle = activeMap.bgStyle;
    
    Stadium.draw(gameCtx, activeMap, reducedMotion.matches ? 0 : performance.now());
    for (const p of [...steamParticles, ...jumpParticles]) {
        gameCtx.globalAlpha = Math.max(0, p.alpha);
        gameCtx.fillStyle = p.color || '#ffffff6b';
        gameCtx.beginPath();
        gameCtx.arc(p.x,p.y,p.radius || p.size || 3,0,Math.PI*2);
        gameCtx.fill();
    }
    gameCtx.globalAlpha = 1;

    // --- 6. SHADOWS UNDERNEATH PLAYERS ---
    drawPlayerShadow(gameCtx, soccerState.player);
    drawPlayerShadow(gameCtx, soccerState.bot);

    drawCharacter(gameCtx, soccerState.player);
    drawCharacter(gameCtx, soccerState.bot);

    // Kick visual arcs
    for (const char of [soccerState.player, soccerState.bot]) {
        if (char.isKicking) drawKickArc(char);
        if (char.impact) drawKickImpact(char);
    }
    
    // --- 8. NAME TAGS ABOVE HEADS ---
    drawCharacterNameTag(gameCtx, soccerState.player, soccerState.playerName, bgStyle === 'neon' ? '#00f0ff' : '#00ffcc');
    drawCharacterNameTag(gameCtx, soccerState.bot, soccerState.botName, bgStyle === 'neon' ? '#ff00ff' : '#ffd700');
    
    // Ball shadow and trails
    const ball = soccerState.ball;
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    gameCtx.save();
    gameCtx.fillStyle = '#040f2677';
    gameCtx.beginPath();
    gameCtx.ellipse(ball.x, PITCH_GROUND_Y, 8+10*ball.y/PITCH_GROUND_Y, 4, 0, 0, 7);
    gameCtx.fill();
    gameCtx.restore();
    if (ballTrail.length > 1 && speed > 5.0) {
        for (let i = 0; i < ballTrail.length; i++) {
            const pos = ballTrail[i];
            const ratio = (i + 1) / ballTrail.length;
            gameCtx.save();
            gameCtx.beginPath();
            gameCtx.arc(pos.x, pos.y, ball.radius * ratio, 0, 2 * Math.PI);
            gameCtx.fillStyle = bgStyle === 'neon' ? `rgba(0, 240, 255, ${0.25 * ratio})` : `rgba(255, 215, 0, ${0.22 * ratio})`;
            gameCtx.fill();
            gameCtx.restore();
        }
    }
    
    gameCtx.save();
    gameCtx.translate(ball.x, ball.y);
    gameCtx.rotate(ball.angle || 0);
    drawMatchBall(gameCtx,ball.radius);
    gameCtx.restore();
    if (isGoalScored && !reducedMotion.matches) {
        const age = (performance.now() - goalStart) / 1000;
        gameCtx.save();
        for (let i=0; i<100; i++) {
            const x = (i%2 ? GAME_WIDTH : 0) + (i%2 ? -1 : 1)*(70+i*71%630)*age;
            const y = 525 - (610+i*79%600)*age + 660*age*age;
            gameCtx.save();
            gameCtx.translate(x,y);
            gameCtx.rotate(i+age*8);
            gameCtx.fillStyle=['#ffe339','#3affce','#ff606d','#fafafa'][i%4];
            gameCtx.fillRect(-4,-2,9,5);
            gameCtx.restore();
        }
        gameCtx.restore();
    }
    gameCtx.restore(); // Restore camera shake translate
}

function drawPlayerShadow(ctx, char) {
    const centerX = char.x + char.width / 2;
    const footY = char.y + char.height;
    
    // Find closest surface below feet (pitch or platform)
    let surfaceY = PITCH_GROUND_Y;
    const map = maps[currentMapIndex];
    if (map && map.platforms) {
        map.platforms.forEach(plat => {
            if (centerX >= plat.x && centerX <= plat.x + plat.width) {
                if (plat.y >= footY && plat.y < surfaceY) {
                    surfaceY = plat.y;
                }
            }
        });
    }
    
    const heightAboveSurface = surfaceY - footY;
    const maxDistance = 220;
    
    if (heightAboveSurface < maxDistance) {
        const factor = 1 - (heightAboveSurface / maxDistance);
        const shadowWidth = (char.width * 0.5) * factor;
        const shadowHeight = 6 * factor;
        const opacity = 0.4 * factor;
        
        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
        ctx.beginPath();
        ctx.ellipse(centerX, surfaceY, shadowWidth, shadowHeight, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
    }
}


function drawCharacterNameTag(ctx, char, name, color) {
    ctx.save();
    ctx.font = '600 11px Outfit, Rajdhani, sans-serif';
    const label = name.toUpperCase();
    const width = Math.min(190, Math.max(72, Math.ceil(ctx.measureText(label).width) + 18));
    const left = Math.max(3, Math.min(GAME_WIDTH - width - 3, char.x + (char.width - width) / 2));
    const top = Math.max(3, char.y - 29);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(left, top, width, 18);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, width, 18);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, left + width / 2, top + 9, width - 16);
    ctx.restore();
}

// The visual pulse outlives contact without extending the hit window.
function drawKickImpact(char) {
    const { x, y, ticks } = char.impact;
    const t = 1 - ticks / 12;
    const radius = 17 + 28 * t;
    gameCtx.save();
    gameCtx.translate(x, y);
    gameCtx.globalAlpha = 1 - t * t;
    gameCtx.strokeStyle = char === soccerState.player ? '#49fff0' : '#ffda42';
    gameCtx.lineWidth = 4 - 3 * t;
    gameCtx.beginPath();
    gameCtx.arc(0, 0, radius, 0, Math.PI * 2);
    gameCtx.stroke();
    gameCtx.strokeStyle = '#fff';
    gameCtx.beginPath();
    for (let i = 0; i < 8; i++) {
        gameCtx.rotate(Math.PI / 4);
        gameCtx.moveTo(radius + 4, 0);
        gameCtx.lineTo(radius + 15 - 10 * t, 0);
    }
    gameCtx.stroke();
    gameCtx.restore();
}

function drawKickArc(char) {
    gameCtx.strokeStyle = char === soccerState.player ? 'rgba(0, 255, 204, 0.7)' : 'rgba(255, 215, 0, 0.7)';
    gameCtx.lineWidth = 4;
    gameCtx.beginPath();
    
    const kickX = char.x + char.width / 2 + char.facing * 35;
    const kickY = char.y + 75;
    
    if (char.facing === 1) {
        gameCtx.arc(kickX, kickY, 32, -Math.PI / 4, Math.PI / 4);
    } else {
        gameCtx.arc(kickX, kickY, 32, 3 * Math.PI / 4, 5 * Math.PI / 4);
    }
    gameCtx.stroke();
}

function drawCharacter(ctx, char) {
    const t = performance.now() / 1000;
    const move = !isGameCountdown && char.isGrounded && Math.abs(char.vx)>0.1;
    const reduced = reducedMotion.matches;
    ctx.save();
    ctx.translate(char.x+char.width/2, char.y+char.height);
    ctx.scale(char.facing*0.397, 0.397);
    ctx.translate(-128,-251);
    Kit.paint(ctx,char.look,'play',{
        blink: !reduced && t%3.6<.12,
        stride: move && !reduced ? Math.sin(t*19) : 0,
        jump: char.isGrounded ? 0 : .85,
        tilt: reduced ? 0 : (move ? .085 : Math.sin(t*3)*.025),
        bob: reduced ? 0 : -2+Math.sin(t*4)*2,
        kick: char.impact ? char.impact.ticks/12 : char.isKicking ? Math.sin(char.kickTimer*Math.PI/9) : 0,
        cheer: char.celebrateTimer>0 ? 1 : 0
    });
    ctx.restore();
}

function advancePhysics(timestamp) {
    if (lastFrameTime !== null && !isGameCountdown) {
        // Limit catch-up after a stalled frame or a background tab.
        physicsRemainder += Math.min(timestamp - lastFrameTime, 100);
        const steps = Math.floor((physicsRemainder + 1e-7) / PHYSICS_STEP_MS);
        physicsRemainder -= steps * PHYSICS_STEP_MS;
        for (let i = 0; i < steps; i++) updatePhysics();
    }
    lastFrameTime = timestamp;
}

function gameLoop(timestamp) {
    if (!soccerState.active && !isGameCountdown) {
        gameLoopId = null;
        return;
    }
    
    advancePhysics(timestamp);
    drawSoccerScene();
    
    gameLoopId = requestAnimationFrame(gameLoop);
}

// Prompt de seleção de dificuldade com o modal neon
function promptDifficulty(onSelectCallback) {
    const diffModal = document.getElementById('difficulty-modal');
    if (!diffModal) {
        onSelectCallback('normal');
        return;
    }
    playSFX(DOM.sfxClick);
    diffModal.classList.add('active');
    diffModal.onSelectCallback = onSelectCallback;
}

// Bind Game Mode triggers to existing buttons
function initGameModeTriggers() {
    bindTouchControls();
    const btnPlayCreator = document.getElementById('btn-play-game');
    const btnPlaySaves = document.getElementById('btn-play-saves');
    const btnRestart = document.getElementById('btn-game-restart');
    const btnExit = document.getElementById('btn-game-exit');
    const btnExitToCreator = document.getElementById('btn-game-exit-to-creator');
    
    // Elementos do Modal de Dificuldade
    const diffModal = document.getElementById('difficulty-modal');
    const btnEasy = document.getElementById('btn-diff-easy');
    const btnNormal = document.getElementById('btn-diff-normal');
    const btnHard = document.getElementById('btn-diff-hard');
    const btnCancel = document.getElementById('btn-diff-cancel');

    if (btnEasy) {
        btnEasy.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            playSFX(DOM.sfxSuccess);
            if (diffModal && diffModal.onSelectCallback) {
                diffModal.onSelectCallback('easy');
            }
        });
    }
    if (btnNormal) {
        btnNormal.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            playSFX(DOM.sfxSuccess);
            if (diffModal && diffModal.onSelectCallback) {
                diffModal.onSelectCallback('normal');
            }
        });
    }
    if (btnHard) {
        btnHard.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            playSFX(DOM.sfxSuccess);
            if (diffModal && diffModal.onSelectCallback) {
                diffModal.onSelectCallback('hard');
            }
        });
    }
    if (btnCancel) {
        btnCancel.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            playSFX(DOM.sfxReset);
        });
    }

    if (btnPlayCreator) {
        btnPlayCreator.addEventListener('click', () => {
            // Save state first then start
            avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";
            localStorage.setItem(SAVE_KEY, JSON.stringify(avatarState));
            promptDifficulty((selectedDifficulty) => {
                soccerState.difficulty = selectedDifficulty;
                startHeadSoccerGame();
            });
        });
    }
    
    if (btnPlaySaves) {
        btnPlaySaves.addEventListener('click', () => {
            promptDifficulty((selectedDifficulty) => {
                soccerState.difficulty = selectedDifficulty;
                startHeadSoccerGame();
            });
        });
    }
    
    if (btnRestart) {
        btnRestart.addEventListener('click', () => {
            playSFX(DOM.sfxClick);
            startHeadSoccerGame();
        });
    }
    
    if (btnExit) {
        btnExit.addEventListener('click', () => {
            playSFX(DOM.sfxClick);
            soccerState.active = false;
            clearGameInput();
            if (gameLoopId) cancelAnimationFrame(gameLoopId);
            gameLoopId = null;
            cancelRoundTimers();
            
            // Go back to the initial main menu
            showScreen(DOM.screenMenu);
            checkExistingSave();
        });
    }

    if (btnExitToCreator) {
        btnExitToCreator.addEventListener('click', () => {
            playSFX(DOM.sfxClick);
            soccerState.active = false;
            clearGameInput();
            if (gameLoopId) cancelAnimationFrame(gameLoopId);
            gameLoopId = null;
            cancelRoundTimers();
            
            // Return to character creator cabin
            openCreator();
        });
    }

    // Tempo de Partida Personalizável (Dropdown listener)
    const timeSelect = document.getElementById('game-time-select');
    if (timeSelect) {
        timeSelect.addEventListener('change', (e) => {
            const val = parseInt(e.target.value) || 90;
            soccerState.timer = val;
            document.getElementById('game-timer').innerText = val;
        });
    }

    // Botão para Resetar Placar de Sessão / Vitórias
    const btnResetWins = document.getElementById('btn-reset-wins');
    if (btnResetWins) {
        btnResetWins.addEventListener('click', () => {
            playSFX(DOM.sfxClick);
            sessionWins.player = 0;
            sessionWins.bot = 0;
            document.getElementById('win-count-player').innerText = "0";
            document.getElementById('win-count-bot').innerText = "0";
        });
    }
}

// Initialize on DOM ready
window.addEventListener('DOMContentLoaded', () => {
    initGameModeTriggers();
});

