/* LOGIC SYSTEM - FINTA 26 CHARACTER CREATOR */

// 1. CONFIGURAÇÕES E ESTADO DO AVATAR


let avatarState = {
    nome: "HERO",
    skin: 0, gaze: 0, shorts: 0,
    body: 1,
    hair: 1,
    hairColor: "#ffd700",
    eyes: 0,
    mouth: 1,
    clothes: 1,
    shoes: 1,
    hat: 0,
    createdAt: "",
    updatedAt: ""
};

let activeCategoryIndex = 0;
let isEditMode = false;
let activeView = "quarter"; // Vista do avatar: 'front', 'side', 'back'

// 2. ELEMENTOS DO DOM
const DOM = {
    // Telas
    screenLoading: document.getElementById('screen-loading'),
    screenMenu: document.getElementById('screen-menu'),
    screenCreator: document.getElementById('screen-creator'),
    screenSaves: document.getElementById('screen-saves'),
    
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
try { Progress.adopt(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch {}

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
    AudioSynth.play('tap');
    isEditMode = false;
    resetAvatarState();
    openCreator();
});

DOM.btnContinue.addEventListener('click', () => {
    if (checkExistingSave()) {
        AudioSynth.play('tap');
        openSaveGallery();
    }
});

DOM.btnSavesBack.addEventListener('click', () => {
    AudioSynth.play('tap');
    showScreen(DOM.screenMenu);
    checkExistingSave();
});

DOM.btnCreateFirst.addEventListener('click', () => {
    AudioSynth.play('tap');
    isEditMode = false;
    resetAvatarState();
    openCreator();
});

// 7. ABERTURA E CONFIGURAÇÃO DA CABINE DE CUSTOMIZAÇÃO
function openCreator() {
    fitLook(avatarState);
    deusTrial = false;
    refreshDeusButton();
    updateViewSelectorUI();
    activeCategoryIndex = 0;
    DOM.charNameInput.value = avatarState.nome;
    renderCategoriesTabs();
    selectCategory(0);
    updateAvatarPreview();
    showScreen(DOM.screenCreator);
    setTimeout(()=>{if(DOM.screenCreator.classList.contains("active"))updateAvatarPreview()},80);
    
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
        skin: 0, gaze: 0, shorts: 0,
        body: 1,
        hair: 1,
        hairColor: "#ffd700",
        eyes: 0,
        mouth: 1,
        clothes: 1,
        shoes: 1,
        hat: 0,
        createdAt: new Date().toISOString().split('T')[0],
        updatedAt: new Date().toISOString().split('T')[0]
    };
    activeView = "quarter";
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
            AudioSynth.play('tap');
            selectCategory(index);
        });
        DOM.categoriesTabs.appendChild(btn);
    });
}

function selectCategory(index) {
    activeCategoryIndex = index;
    DOM.itemsGrid.parentElement.scrollTop = DOM.itemsGrid.scrollTop = 0;
    
    // Atualiza classes ativas nas abas
    document.querySelectorAll('.tab-btn').forEach((btn, idx) => {
        if (idx === index) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    DOM.categoriesTabs.children[index].scrollIntoView({block:"nearest",inline:"nearest"});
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
        AudioSynth.play('tap');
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
        label.innerText = category.names[i-1];
        const tier=grade(category.id,i);
        card.style.setProperty('--gem',gems[tier]);
        const badge=document.createElement('small');
        badge.textContent=grades[tier];
        badge.dataset.tier=tier;
        card.appendChild(badge);
        card.appendChild(label);
        
        // Locked items show what opens them and cannot be equipped.
        const open=Progress.unlocked(category.id,i)||avatarState[category.id]===i;
        if(!open){
            card.classList.add('locked');
            card.setAttribute('aria-disabled','true');
            label.innerText=Progress.requirement(category.id,i);
        }
        card.addEventListener('click', () => {
            if(!open){AudioSynth.play('back');card.animate?.([{translate:'0'},{translate:'-4px'},{translate:'4px'},{translate:'0'}],{duration:220});return}
            AudioSynth.play('tap');
            equipItem(category.id, i);
        });

        card.setAttribute('aria-pressed', equippedIndex === i);
        DOM.itemsGrid.appendChild(card);
    }
}

function equipItem(categoryId, index) {
    if (deusTrial) { deusTrial = false; refreshDeusButton(); }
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
let previewFrame, previewStart=-1000;
function animateLook(now){
    const canvas=DOM.charPreview.firstElementChild;
    if(!canvas||!DOM.screenCreator.classList.contains('active'))return;
    // RAF can report the beginning of the frame that delivered the click.
    const frame=Math.max(0,Math.floor((now-previewStart)*.037));
    const c=canvas.getContext('2d');
    c.save();c.resetTransform();c.clearRect(0,0,512,512);c.scale(2,2);
    Kit.paint(c,shownLook(),activeView,{frame:frame<17?frame:0,blink:!reducedMotion.matches&&now%3700<100,bob:reducedMotion.matches?0:Math.sin(now*.004)*1.5});
    c.restore();
    if(!reducedMotion.matches||frame<17)previewFrame=requestAnimationFrame(animateLook);
}
document.getElementById('try-kick').addEventListener('click',()=>{
    activeView='side';updateViewSelectorUI();previewStart=performance.now();
    AudioSynth.playKick();updateAvatarPreview();
});
// DEUS fitting: the preview shows the full set, the profile never receives it.
let deusTrial = false;
const shownLook = () => deusTrial ? {...avatarState, ...DEUS, hairColor: '#45ffe1'} : avatarState;
function refreshDeusButton() {
    const btn = document.getElementById('try-deus');
    if (!btn) return;
    const open = Progress.open(7);
    btn.textContent = open ? 'VESTIR DEUS' : deusTrial ? 'SAIR DA PROVA' : 'PROVAR DEUS';
    btn.setAttribute('aria-pressed', String(deusTrial));
    btn.title = open ? 'Equipa as seis peças da coleção Eclipse Solar' : 'Prova sem salvar. Vença o PROFISSIONAL para desbloquear.';
}
document.getElementById('try-deus')?.addEventListener('click', () => {
    if (Progress.open(7)) {
        deusTrial = false;
        Object.assign(avatarState, DEUS, {hairColor: '#45ffe1'});
        AudioSynth.play('save');
        selectCategory(activeCategoryIndex);
    } else {
        deusTrial = !deusTrial;
        AudioSynth.play(deusTrial ? 'save' : 'back');
        if (deusTrial) { activeView = 'side'; updateViewSelectorUI(); previewStart = performance.now(); AudioSynth.playKick(); }
    }
    refreshDeusButton();
    updateAvatarPreview();
});
function updateAvatarPreview() {
    cancelAnimationFrame(previewFrame);
    previewFrame=requestAnimationFrame(animateLook);
    // Nome do Avatar
    avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";

    DOM.charPreview.replaceChildren(Kit.canvas(shownLook(), activeView));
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
        AudioSynth.play('tap');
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
    AudioSynth.play('tap');
    const {id, count} = CATEGORIES[activeCategoryIndex];
    let n = avatarState[id];
    do n = (n + step + count + 1) % (count + 1); while (!Progress.unlocked(id, n));
    equipItem(id, n);
}

DOM.btnPrevItem.addEventListener('click', () => cycleItem(-1));
DOM.btnNextItem.addEventListener('click', () => cycleItem(1));

// 12. AÇÕES RÁPIDAS: RANDOMIZAR, RESETAR, SCREENSHOT
DOM.btnRandomize.addEventListener('click', () => {
    AudioSynth.play('random');
    
    // Cores neon harmônicas para sorteio
    const neonColors = ['#ffd700', '#00ffcc', '#0055ff', '#00ff00', '#ff3366', '#ff007f', '#ffffff'];
    
    for(const {id,count} of CATEGORIES){
        const open=[...Array(count+1).keys()].filter(n=>Progress.unlocked(id,n));
        avatarState[id]=open[Math.floor(Math.random()*open.length)];
    }
    avatarState.hairColor = neonColors[Math.floor(Math.random() * neonColors.length)];
    
    updateAvatarPreview();
    if (CATEGORIES[activeCategoryIndex].id === 'hair') {
        updateColorPickerUI();
    }
    selectCategory(activeCategoryIndex); // Recarrega tab ativa
});

DOM.btnReset.addEventListener('click', () => {
    AudioSynth.play('back');
    resetAvatarState();
    updateAvatarPreview();
    selectCategory(activeCategoryIndex);
});

// SCREENSHOT DA CABINE USANDO HTML5 CANVAS
DOM.btnScreenshot.addEventListener('click', () => {
    AudioSynth.play('save');
    
    const link = document.createElement('a');
    link.download = avatarState.nome + '_avatar.png';
    link.href = Kit.canvas(avatarState, activeView, 'all', 1024).toDataURL();
    link.click();
});

// 13. SALVAMENTO E EXCLUSÃO DO LOCALSTORAGE
DOM.btnSaveCharacter.addEventListener('click', () => {
    AudioSynth.play('save');
    
    avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";
    avatarState.updatedAt = new Date().toISOString().split('T')[0];
    
    if (!isEditMode) {
        avatarState.createdAt = new Date().toISOString().split('T')[0];
    }
    
    avatarState = Progress.wearable(avatarState);
    deusTrial = false;
    localStorage.setItem(SAVE_KEY, JSON.stringify(avatarState));
    
    openSaveGallery();
});

function openSaveGallery() {
    const savedData = localStorage.getItem(SAVE_KEY);
    if (savedData) {
        avatarState = fitLook(JSON.parse(savedData));
        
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
    AudioSynth.play('tap');
    isEditMode = true;
    openCreator();
});

DOM.btnDeleteSave.addEventListener('click', () => {
    if (confirm("ATENÇÃO: Deseja realmente excluir este registro de avatar permanentemente dos servidores?")) {
        AudioSynth.play('back');
        localStorage.removeItem(SAVE_KEY);
        openSaveGallery();
    }
});

DOM.btnBackToMenu.addEventListener('click', () => {
    AudioSynth.play('tap');
    showScreen(DOM.screenMenu);
    checkExistingSave();
});

// 14. IMPORTAÇÃO E EXPORTAÇÃO JSON
DOM.btnExportJson.addEventListener('click', () => {
    AudioSynth.play('tap');
    
    avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";
    avatarState.updatedAt = new Date().toISOString().split('T')[0];
    
    const jsonStr = JSON.stringify(Progress.wearable(avatarState), null, 2);
    DOM.jsonTextarea.value = jsonStr;
    
    DOM.modalTitle.innerText = "EXPORTAR DADOS DO AVATAR";
    DOM.modalDesc.innerText = "Copie o código JSON abaixo para compartilhar ou salvar externamente:";
    DOM.btnModalAction.innerText = "COPIAR CÓDIGO";
    
    DOM.modalAlert.style.display = 'none';
    DOM.jsonModal.classList.add('active');
});

DOM.btnImportJson.addEventListener('click', () => {
    AudioSynth.play('tap');
    
    DOM.jsonTextarea.value = '';
    DOM.modalTitle.innerText = "IMPORTAR DADOS DO AVATAR";
    DOM.modalDesc.innerText = "Cole o código JSON do personagem abaixo e clique em 'CARREGAR DADOS':";
    DOM.btnModalAction.innerText = "CARREGAR DADOS";
    
    DOM.modalAlert.style.display = 'none';
    DOM.jsonModal.classList.add('active');
});

DOM.btnModalClose.addEventListener('click', () => {
    AudioSynth.play('tap');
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
                AudioSynth.play('save');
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
                ...fitLook(Object.fromEntries(CATEGORIES.map(({id})=>[id,imported[id]]))),
                hairColor: /^#[0-9a-f]{6}$/i.test(imported.hairColor)?imported.hairColor:'#161d27',
                createdAt: imported.createdAt || new Date().toISOString().split('T')[0],
                updatedAt: new Date().toISOString().split('T')[0]
            };
            
            DOM.charNameInput.value = avatarState.nome;
            updateAvatarPreview();
            
            DOM.modalAlert.innerText = "AVATAR IMPORTADO COM SUCESSO!";
            DOM.modalAlert.style.display = 'block';
            AudioSynth.play('save');
            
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
        AudioSynth.play('tap');
        activeView = e.currentTarget.getAttribute('data-view');
        updateViewSelectorUI();
        updateAvatarPreview();
    });
});

DOM.btnSlideLeft.addEventListener('click', () => {
    AudioSynth.play('tap');
    DOM.categoriesTabs.scrollBy({ left: -120, behavior: 'smooth' });
});

DOM.btnSlideRight.addEventListener('click', () => {
    AudioSynth.play('tap');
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

let gameCanvas = document.getElementById('game-canvas');
let gameCtx = gameCanvas ? gameCanvas.getContext('2d') : null;
let gameLoopId = null;
const PHYSICS_STEP_MS = 1000 / 60;
// Match timers. In the slice they stop and go on with the pause.
const Timers = SLICE ? Pause : { every: (run, ms) => setInterval(run, ms), after: (run, ms) => setTimeout(run, ms), clear: id => clearInterval(id) };
let lastFrameTime = null;
let physicsRemainder = 0;
let gameCountdownInterval = null;
let matchTimerInterval = null;
let isGameCountdown = false;
let isGoalScored = false;
let goalTimeout;
// Athletes ~80 px tall; CHAR_SCALE maps the 256 px kit drawing onto them.
const CHAR_SCALE = BODY.scale;
const BALL_GROUND_BOUNCE = 0.68;

let keys = {};

// Game Constants
const GAME_WIDTH = 1120;
const GAME_HEIGHT = 630;
const PITCH_GROUND_Y = 540;
const GOAL_WIDTH = 70;
const GOAL_HEIGHT = 175;
const GOALS_TO_WIN = 5; // the match ends at once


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
        radius: BODY.ball,
        elasticity: 0.84, // Quique altíssimo
        gravity: 0.165,   // Bola leve
        angle: 0
    },
    charGravity: 0.65,    // Gravidade dos personagens (pulo mais firme)
    player: {
        x: 150,
        y: PITCH_GROUND_Y - BODY.height,
        vx: 0,
        vy: 0,
        width: 89,
        height: BODY.height,
        scale: CHAR_SCALE,
        isGrounded: false,
        facing: 1, // 1 = right, -1 = left
        isKicking: false,
        frame: 0,
        celebrateTimer: 0
    },
    bot: {
        x: GAME_WIDTH - 150 - 89,
        y: PITCH_GROUND_Y - BODY.height,
        vx: 0,
        vy: 0,
        width: 89,
        height: BODY.height,
        scale: CHAR_SCALE,
        isGrounded: false,
        facing: -1,
        isKicking: false,
        frame: 0,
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
    soccerState.player.jumpBuffer = soccerState.player.kickBuffer = 0;
    touchInput.left = touchInput.right = false;
}

window.addEventListener('blur', clearGameInput);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearGameInput();
});

// Keyboard inputs binding
window.addEventListener('keydown', (e) => {
    if (soccerState.active) {
        if (SLICE && Pause.key(e)) return;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
            e.preventDefault();
        }
        if (e.repeat) return;
        if (['KeyW','ArrowUp','KeyI'].includes(e.code)) bufferJump();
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
            bufferJump();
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
        skin: Math.floor(Math.random()*8), gaze: Math.floor(Math.random()*13), shorts: 0,
        body: Math.floor(Math.random() * 10) + 1,
        hair: Math.floor(Math.random() * 19),
        hairColor: ['#ffd700', '#00ffcc', '#0055ff', '#00ff00', '#ff3366', '#ffffff'][Math.floor(Math.random() * 6)],
        eyes: 0,
        mouth: 1,
        clothes: Math.random() < 0.1 ? 0 : Math.floor(Math.random() * 10) + 1,
        shoes: Math.random() < 0.1 ? 0 : Math.floor(Math.random() * 10) + 1,
        hat: Math.floor(Math.random()*13)
    };
}

// Init Game Mode
async function startHeadSoccerGame() {
    AudioSynth.play('tap');
    
    // Sorteio aleatório de mapas antes da partida
    const venueChoice=document.getElementById('map-choice').value;
    currentMapIndex=venueChoice==='random'?Math.floor(Math.random()*maps.length):Number(venueChoice);
    
    // UI Screen Reset
    const screenGame = document.getElementById('screen-game');
    showScreen(screenGame);
    window.scrollTo(0, 0);
    
    // Load state
    soccerState.playerName = avatarState.nome || "HERO";
    
    // Setup Bot
    const cup = soccerState.cup = SLICE ? Cup.take() : null;
    if (cup) soccerState.difficulty = cup.level;
    soccerState.rival = cup ? cup.rival : SLICE ? Rivals.choose(soccerState.difficulty) : null;
    const botSetup = soccerState.rival ? Rivals.dress(soccerState.rival, avatarState) : generateRandomBotState();
    if (soccerState.rival) currentMapIndex = soccerState.rival.arena;
    soccerState.botName = botSetup.nome || "RIVAL";
    
    const diffLabel = (BOT_LEVELS[soccerState.difficulty] || BOT_LEVELS.normal).label;
    seedBot(Date.now());
    
    document.getElementById('game-player-name').innerText = soccerState.playerName.toUpperCase();
    document.getElementById('game-bot-name').innerText = `${soccerState.botName.toUpperCase()} [${diffLabel}]`;
    
    soccerState.player.look = Progress.wearable(avatarState);
    // The PROFISSIONAL rival wears the full DEUS set: the prize is on the pitch.
    if (soccerState.difficulty === 'pro') Object.assign(botSetup, DEUS, {hairColor: '#fff4c4'});
    if (botSetup.clothes === avatarState.clothes) botSetup.clothes = avatarState.clothes === 3 ? 1 : 3;
    soccerState.bot.look = botSetup;
    document.getElementById('venue').textContent = maps[currentMapIndex].name;

    // Tempo da partida personalizável
    const timeSelect = document.getElementById('game-time-select');
    const selectedTimer = cup ? cup.time : timeSelect ? parseInt(timeSelect.value) : 90;
    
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
    
    Powers.reset(true);
    resetPositions();
    clearGameInput();
    soccerState.active = true;
    
    startCountdown();
    if (SLICE) { Show.start(); Rivals.intro(soccerState.rival, cup?.note); }
}

function cancelRoundTimers() {
    Powers.reset();
    if (SLICE) Training.stop();
    if (SLICE) Rivals.hide();
    if (SLICE) Pause.reset();
    Timers.clear(goalTimeout);
    cameraShakeTime = 0;
    Timers.clear(gameCountdownInterval);
    Timers.clear(matchTimerInterval);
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
    
    if (gameCountdownInterval) Timers.clear(gameCountdownInterval);
    gameCountdownInterval = Timers.every(() => {
        soccerState.countdown--;
        if(soccerState.countdown>=0)AudioSynth.play(soccerState.countdown?'count':'start');
        
        if (soccerState.countdown === 0) {
            countDiv.innerText = "GO!";
        } else if (soccerState.countdown < 0) {
            Timers.clear(gameCountdownInterval);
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
    if (matchTimerInterval) Timers.clear(matchTimerInterval);
    matchTimerInterval = Timers.every(() => {
        if (!isGameCountdown && !isGoalScored && soccerState.active) {
            soccerState.timer--;
            document.getElementById('game-timer').innerText = soccerState.timer;
            if (SLICE) Show.clock(soccerState.timer);
            
            if (soccerState.timer <= 0) {
                endGameMatch();
            }
        }
    }, 1000);
}

function endGameMatch() {
    Powers.stats();
    const result = soccerState.playerScore > soccerState.botScore ? 'win' : soccerState.playerScore < soccerState.botScore ? 'loss' : 'tie';
    const summary = {result, goals: soccerState.playerScore, conceded: soccerState.botScore, powers: Powers.state.stats.player[2], difficulty: soccerState.difficulty};
    const cup = soccerState.cup;
    showReward(Progress.finish({...summary, bonus: !SLICE ? 0 : cup ? Cup.settle(summary) : Career.settle(summary)}));
    if (cup) Cup.result();
    else if (SLICE) Rivals.result(result, soccerState.rival);
    Powers.reset();
    soccerState.active = false;
    clearGameInput();
    Timers.clear(matchTimerInterval);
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
        AudioSynth.play(SLICE ? 'win' : 'save');
        
        // Adiciona vitória ao jogador
        sessionWins.player++;
        document.getElementById('win-count-player').innerText = sessionWins.player;
    } else if (soccerState.playerScore < soccerState.botScore) {
        resultTitle.innerText = "DERROTA";
        resultTitle.className = "lose";
        AudioSynth.play(SLICE ? 'loss' : 'back');
        
        // Adiciona vitória ao bot
        sessionWins.bot++;
        document.getElementById('win-count-bot').innerText = sessionWins.bot;
    } else {
        resultTitle.innerText = "EMPATE!";
        resultTitle.className = "";
        AudioSynth.play(SLICE ? 'draw' : 'random');
    }
    if (SLICE) Show.result();
}

// Career panel shared by the menu and the result screen.
function renderCareer(){
    const el=document.getElementById('career');
    if(!el)return;
    const p=Progress.level(),d=Progress.data;
    el.replaceChildren();
    const lvl=document.createElement('b');lvl.textContent='NÍVEL '+p.level;
    const bar=document.createElement('i');bar.style.setProperty('--fill',(100*p.into/p.next).toFixed(1)+'%');
    const info=document.createElement('span');
    info.textContent=p.into+' / '+p.next+' XP'+(d.streak>1?'  ·  '+d.streak+' vitórias seguidas':'');
    el.append(lvl,bar,info);
}
function showReward(r){
    const el=document.getElementById('reward');
    if(!el)return;
    el.replaceChildren();
    const gain=document.createElement('strong');gain.textContent='+'+r.gain+' XP';
    const bar=document.createElement('i');bar.style.setProperty('--fill',(100*r.into/r.next).toFixed(1)+'%');
    const line=document.createElement('span');
    line.textContent=(r.level>r.from?'SUBIU PARA O NÍVEL '+r.level:'NÍVEL '+r.level+' · faltam '+(r.next-r.into)+' XP')+(r.streak>1?'  ·  '+r.streak+' vitórias seguidas':'');
    el.append(gain,bar,line);
    for(const tier of r.opened){
        const tag=document.createElement('em');
        tag.textContent='Raridade '+tier+' desbloqueada';
        if(tier==='DEUS')tag.className='deus';
        el.append(tag);
    }
    if(r.level>r.from||r.opened.length)AudioSynth.play(SLICE?'level':'save');
    renderCareer();
}

function resetPositions() {
    ballTrail = [];
    soccerState.ball.angle = 0;
    soccerState.ball.comet = 0;
    for (const character of [soccerState.player, soccerState.bot]) {
        character.isKicking = false;
        Object.assign(character,{frame:0,kickBuffer:0,jumpBuffer:0,grace:0,hit:false});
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
    BotAI.reset();
}

function bufferJump(){
    if (SLICE && Pause.frozen) return;
    if (soccerState.active && !isGoalScored && !isGameCountdown) soccerState.player.jumpBuffer=6;
}

function jump(side) {
    const char=soccerState[side];
    char.vy=-BODY.jump*(Powers.state.buffs[side]?.type==='jump'?Math.sqrt(1.35):1);
    char.grace=char.jumpBuffer=0;
    AudioSynth.play("jump");
    char.isGrounded=false;
    triggerJumpDust(char);
}

function triggerKick(side) {
    if (SLICE && Pause.frozen) return;
    if(soccerState.active && !isGoalScored && !isGameCountdown) soccerState[side].kickBuffer=6;
}

function stepKick(char){
    if(char.isKicking && ++char.frame>=18) {
        char.isKicking=false;
        char.frame=0;
    }
    if(char.kickBuffer>0){
        char.kickBuffer--;
        if(!char.isKicking){
            Object.assign(char,{frame:1,hit:false,kickBuffer:0,isKicking:true});
            AudioSynth.playKick();
        }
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
        if (!onAnyPlatform && char.isGrounded) {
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
        let closestY = Math.max(platform.y, Math.min(ball.y, platform.y + platform.height));
        
        const dx = ball.x - closestX;
        let dy = ball.y - closestY;
        let dist = Math.sqrt(dx*dx + dy*dy);
        if (SLICE && !dist) {
            // A body squeezed the centre into the platform: it leaves by the nearest face.
            const under = ball.y > platform.y + platform.height / 2;
            closestY = platform.y + (under ? platform.height : 0);
            dist = 1e-9;
            dy = under ? dist : -dist;
        }
        
        if (dist < ball.radius && dist > 0) {
            Powers.contact();
            if (SLICE && Math.hypot(ball.vx, ball.vy) > 1.5) AudioSynth.play('deck', Math.hypot(ball.vx, ball.vy) / 12);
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
    const pMinX = p.x + BODY.side;
    const pMaxX = p.x + p.width - BODY.side;
    const pMinY = p.y;
    const pMaxY = p.y + p.height;
    
    const bMinX = b.x + BODY.side;
    const bMaxX = b.x + b.width - BODY.side;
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
    
    if(Powers.state.freeze>0){Powers.state.freeze--;return}
    if (!isGoalScored) Powers.tick();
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
    const player=soccerState.player;
    player.vx=moveVx*(player.isGrounded?1:.85);
    if(player.isGrounded)player.grace=6;
    if(player.jumpBuffer>0 && player.grace>0 && !isGoalScored)jump('player');
    if(!player.isGrounded && player.grace>0)player.grace--;
    if(player.jumpBuffer>0)player.jumpBuffer--;

    // --- 2. TACTICAL BOT (ai.js) ---
    const bot = soccerState.bot;
    const ball = soccerState.ball;
    BotAI.think(bot);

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
    if (!soccerState.training) resolvePlayerBotCollision();
    
    stepKick(player);
    stepKick(bot);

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
    const {x:oldX,y:oldY}=ball;
    const flight=Powers.state.flight;
    ball.elasticity=Powers.bounce(.84);
    Powers.travel(ball,flight,flight?Powers.state.tick-flight.start:0,resolveBallPlatformCollision);
    if(!SLICE)resolveBallPlatformCollision(ball);
    if(ball.y+ball.radius>=PITCH_GROUND_Y){
        Powers.contact();
        if(ball.vy>2)AudioSynth.play("bounce",Math.min(1,ball.vy/10));
        ball.y=PITCH_GROUND_Y-ball.radius;
        ball.vy=Math.abs(ball.vy)<.35?0:-Math.abs(ball.vy)*Powers.bounce(BALL_GROUND_BOUNCE);
        ball.vx*=.97;
    }
    if(ball.y<=ball.radius){
        Powers.contact();
        ball.y=ball.radius;
        ball.vy=Math.abs(ball.vy)*ball.elasticity;
    }
    Powers.arena(ball);
    const a=kickContact(player,ball), b=kickContact(bot,ball);
    if(a||b){
        if(a&&b){
            player.hit=bot.hit=true;
            Powers.contact();
            Powers.state.last=null;
            Powers.state.flight=null;
            ball.vx=0;ball.vy=-7;
        }else strike(a?'player':'bot',ball);
    }else{
        const first=resolvePlayerBallCollision(player);
        const second=!soccerState.training&&resolvePlayerBallCollision(bot);
        if(first&&second){
            // Separate a trapped ball above the shoulders instead of ping-ponging inside both bodies.
            ball.y=Math.max(ball.radius,Math.min(player.y,bot.y)-ball.radius-1);
            ball.vy=-4;
            Powers.state.owner=null;
        }
        if(SLICE)resolveBallPlatformCollision(ball); // A head cannot push the ball through a platform.
        ball.y=Math.min(PITCH_GROUND_Y-ball.radius,Math.max(ball.radius,ball.y));
        ball.x=Math.max(ball.radius,Math.min(GAME_WIDTH-ball.radius,ball.x));
        Powers.collect(oldX,oldY,ball);
    }
    const speed=Math.hypot(ball.vx,ball.vy);
    if(speed>22){ball.vx*=22/speed;ball.vy*=22/speed}
    if(ball.x<GOAL_WIDTH && ball.y>PITCH_GROUND_Y-Powers.state.bars.player+ball.radius+2)triggerGoal('bot');
    else if(ball.x>GAME_WIDTH-GOAL_WIDTH && ball.y>PITCH_GROUND_Y-Powers.state.bars.bot+ball.radius+2)triggerGoal('player');

    if (soccerState.training) Training.step();

    if (ball.comet > 0) ball.comet--;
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
    
    const side=char===soccerState.player?'player':'bot';
    const hr=BODY.headR, half=BODY.torsoHalf;
    const cx=char.x+char.width/2;
    const cy=char.y+BODY.headY;
    const dx=ball.x-cx,dy=ball.y-cy;
    const distance=Math.hypot(dx,dy);
    const head=distance<ball.radius+hr;
    const x=Math.max(cx-half,Math.min(cx+half,ball.x));
    const y=Math.max(char.y+BODY.torsoTop,Math.min(char.y+char.height-1,ball.y));
    const torso=Math.hypot(ball.x-x,ball.y-y);
    if(!head&&torso>=ball.radius)return false;
    Powers.contact(side);
    if(soccerState.training)Training.touch(head?'head':'body');
    const nx=head?(distance?dx/distance:0):(torso?(ball.x-x)/torso:Math.sign(ball.x-cx)||char.facing);
    const ny=head?(distance?dy/distance:-1):(torso?(ball.y-y)/torso:0);
    ball.x=head?cx+nx*(ball.radius+hr):(torso?x:cx+half*nx)+nx*ball.radius;
    ball.y=head?cy+ny*(ball.radius+hr):y+ny*ball.radius;
    const dot=Math.min(0,ball.vx*nx+ball.vy*ny);
    if (SLICE && dot < -1.2) AudioSynth.play(head ? 'header' : 'body', -dot / 11);
    ball.vx-=1.65*dot*nx;
    ball.vy-=1.65*dot*ny;
    const transfer=head ? .5 : .4;
    ball.vx+=char.vx*transfer;
    ball.vy+=char.vy*transfer;
    return true;
}

function kickContact(char,ball){
    if(!char.isKicking||char.hit||char.frame<4||char.frame>7)return false;
    const foot=Kit.foot(char,char.frame);
    return Math.hypot(ball.x-foot.x,ball.y-foot.y)<=ball.radius+10;
}

function strike(side,ball){
    const char=soccerState[side],foot=Kit.foot(char,char.frame),prev=Kit.foot(char,char.frame-1);
    char.hit=true;
    if(soccerState.training)Training.touch('kick');
    const lift=Math.max(0,Math.min(1,(prev.y-foot.y)/12));
    const forward=Math.max(0,Math.min(1,(foot.x-prev.x)*char.facing/25));
    ball.vx=char.facing*(9.5+forward*1.3);
    ball.vy=-7.5-lift*1.4;
    Powers.shoot(side,ball);
    // DEUS crown: the struck ball leaves a turquoise comet trail. Visual only.
    ball.comet = char.look?.hat === DEUS.hat ? 45 : 0;
    const gap=Math.hypot(foot.x-ball.x,foot.y-ball.y);
    char.impact={frame:char.frame+Math.max(0,Math.min(.75,(gap-15)/11)),ticks:9};
    Powers.state.freeze=3;
    if(!reducedMotion.matches){
        triggerJumpDust(char);
    }
    AudioSynth.play("hit");
}

let goalStart = 0;
function triggerGoal(scorer) {
    if (soccerState.training) return Training.goal(scorer);
    Powers.reset();
    goalStart = performance.now();
    isGoalScored = true;
    
    AudioSynth.playGoalSFX(scorer);
    if (SLICE) Show.goal(scorer);
    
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
    
    goalTimeout = Timers.after(() => {
        goalBanner.classList.remove('active');
        
        if (soccerState.playerScore >= GOALS_TO_WIN || soccerState.botScore >= GOALS_TO_WIN) {
            isGoalScored = false;
            endGameMatch();
        } else if (soccerState.active) {
            resetPositions();
            isGameCountdown = true;
            isGoalScored = false;
            goalTimeout = Timers.after(() => startCountdown(true), 200);
        }
    }, 1200);
}

// Visual rendering loop on Canvas (World Cup Style Stadium Renderer)
function drawSoccerScene() {
    if (!gameCtx) return;
    
    // Apply camera shake if active
    if (SLICE) Camera.fit(gameCanvas);
    gameCtx.save();
    if (SLICE) gameCtx.scale(gameCanvas.width / GAME_WIDTH, gameCanvas.width / GAME_WIDTH);
    if (cameraShakeTime > 0) {
        const shakeX = (Math.random() - 0.5) * 8;
        const shakeY = (Math.random() - 0.5) * 8;
        gameCtx.translate(shakeX, shakeY);
    }
    
    if (SLICE) Camera.apply(gameCtx, soccerState, performance.now(), reducedMotion.matches);

    const activeMap = maps[currentMapIndex];
    const bgStyle = activeMap.bgStyle;
    
    Stadium.draw(gameCtx, activeMap, reducedMotion.matches ? 0 : performance.now());
    for (const p of [...steamParticles, ...jumpParticles]) {
        gameCtx.globalAlpha = Math.max(0, p.alpha);
        gameCtx.fillStyle = SLICE ? '#dfe9e06b' : p.color || '#ffffff6b';
        gameCtx.beginPath();
        gameCtx.arc(p.x,p.y,p.radius || p.size || 3,0,Math.PI*2);
        gameCtx.fill();
    }
    gameCtx.globalAlpha = 1;
    Powers.draw(gameCtx);

    if (!soccerState.active) {
        gameCtx.fillStyle='#02091394';
        gameCtx.fillRect(0,0,GAME_WIDTH,GAME_HEIGHT);
        gameCtx.restore();
        return;
    }

    // --- 6. SHADOWS UNDERNEATH PLAYERS ---
    if (soccerState.training) Training.draw(gameCtx);
    drawPlayerShadow(gameCtx, soccerState.player);
    if (!soccerState.training) drawPlayerShadow(gameCtx, soccerState.bot);

    // Full DEUS set scoring: a short solar eclipse over the stadium behind the scorer.
    for (const char of [soccerState.player, soccerState.bot]) {
        if (char.celebrateTimer > 0 && deusPieces(char.look) === 6) {
            const k = Math.min(1, (90 - char.celebrateTimer) / 15, char.celebrateTimer / 20);
            const cx = char.x + char.width / 2, cy = char.y - 40;
            gameCtx.save();
            gameCtx.globalAlpha = .55 * k;
            gameCtx.fillStyle = '#02030a';
            gameCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
            gameCtx.globalAlpha = k;
            const corona = gameCtx.createRadialGradient(cx, cy, 30, cx, cy, 120);
            corona.addColorStop(0, '#fff4c4');
            corona.addColorStop(.35, '#f2c55c88');
            corona.addColorStop(1, '#45ffe100');
            gameCtx.fillStyle = corona;
            gameCtx.beginPath(); gameCtx.arc(cx, cy, 120, 0, Math.PI * 2); gameCtx.fill();
            gameCtx.fillStyle = '#02030a';
            gameCtx.beginPath(); gameCtx.arc(cx, cy, 34, 0, Math.PI * 2); gameCtx.fill();
            gameCtx.restore();
        }
    }
    drawCharacter(gameCtx, soccerState.player);
    if (!soccerState.training) drawCharacter(gameCtx, soccerState.bot);

    // --- 8. NAME TAGS ABOVE HEADS ---
    drawCharacterNameTag(gameCtx, soccerState.player, soccerState.playerName, bgStyle === 'neon' ? '#00f0ff' : '#00ffcc');
    if (!soccerState.training) drawCharacterNameTag(gameCtx, soccerState.bot, soccerState.botName, bgStyle === 'neon' ? '#ff00ff' : '#ffd700');
    
    // Ball shadow and trails
    const ball = soccerState.ball;
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    gameCtx.save();
    gameCtx.fillStyle = '#040f2677';
    gameCtx.beginPath();
    gameCtx.ellipse(ball.x, PITCH_GROUND_Y, 8+10*ball.y/PITCH_GROUND_Y, 4, 0, 0, 7);
    gameCtx.fill();
    gameCtx.restore();
    if (ballTrail.length > 1 && ball.comet > 0) {
        gameCtx.save();
        gameCtx.lineCap = 'round';
        gameCtx.shadowColor = '#45ffe1';
        gameCtx.shadowBlur = 14;
        for (let i = 1; i < ballTrail.length; i++) {
            const ratio = i / ballTrail.length, fade = Math.min(1, ball.comet / 20);
            gameCtx.strokeStyle = `rgba(69, 255, 225, ${0.75 * ratio * fade})`;
            gameCtx.lineWidth = ball.radius * 1.6 * ratio;
            gameCtx.beginPath();
            gameCtx.moveTo(ballTrail[i - 1].x, ballTrail[i - 1].y);
            gameCtx.lineTo(ballTrail[i].x, ballTrail[i].y);
            gameCtx.stroke();
        }
        gameCtx.restore();
    } else if (ballTrail.length > 1 && speed > 5.0) {
        for (let i = 0; i < ballTrail.length; i++) {
            const pos = ballTrail[i];
            const ratio = (i + 1) / ballTrail.length;
            gameCtx.save();
            gameCtx.beginPath();
            gameCtx.arc(pos.x, pos.y, ball.radius * ratio, 0, 2 * Math.PI);
            gameCtx.fillStyle = SLICE ? `rgba(219, 232, 250, ${0.2 * ratio})` : bgStyle === 'neon' ? `rgba(0, 240, 255, ${0.25 * ratio})` : `rgba(255, 215, 0, ${0.22 * ratio})`;
            gameCtx.fill();
            gameCtx.restore();
        }
    }
    
    gameCtx.save();
    gameCtx.translate(ball.x, ball.y);
    if(!reducedMotion.matches&&Powers.state.freeze)gameCtx.scale(.89,1.12);
    if (SLICE) drawLitBall(gameCtx, ball.radius, ball.angle || 0, ball.comet > 0);
    else {
        gameCtx.rotate(ball.angle || 0);
        drawMatchBall(gameCtx,ball.radius);
    }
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
            gameCtx.fillStyle=(SLICE?Show.confetti:['#ffe339','#3affce','#ff606d','#fafafa'])[i%4];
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
        const shadowWidth = (char.width * BODY.shadow) * factor;
        const shadowHeight = 6 * factor;
        const opacity = 0.4 * factor;
        
        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
        ctx.beginPath();
        ctx.ellipse(centerX, surfaceY, shadowWidth, shadowHeight, 0, 0, 2 * Math.PI);
        ctx.fill();
        // DEUS: the shadow becomes an eclipse, a dark disc with a turning gold corona.
        if (deusPieces(char.look)) {
            const spin = reducedMotion.matches ? 0 : performance.now() / 900;
            ctx.globalAlpha = factor;
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#f2c55c';
            ctx.shadowColor = '#f2c55c';
            ctx.shadowBlur = 8;
            ctx.setLineDash([10, 6]);
            ctx.lineDashOffset = -spin * 16;
            ctx.beginPath();
            ctx.ellipse(centerX, surfaceY, shadowWidth + 9, shadowHeight + 3, 0, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.restore();
    }
}


function drawCharacterNameTag(ctx, char, name, color) {
    if (SLICE) return Show.tag(ctx, char, name);
    ctx.save();
    ctx.font = '600 11px Outfit, Rajdhani, sans-serif';
    const label = name.toUpperCase();
    const width = Math.min(190, Math.max(72, Math.ceil(ctx.measureText(label).width) + 18));
    const left = Math.max(3, Math.min(GAME_WIDTH - width - 3, char.x + (char.width - width) / 2));
    const top = Math.max(3, char.y - BODY.tag);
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

// Play the full follow-through after a single valid hit.
function drawCharacter(ctx, char) {
    if (SLICE) return Athlete.match(ctx, char);
    const t = performance.now() / 1000;
    const move = !isGameCountdown && char.isGrounded && Math.abs(char.vx)>0.1;
    const reduced = reducedMotion.matches;
    ctx.save();
    ctx.translate(char.x+char.width/2, char.y+char.height);
    ctx.scale(char.facing*char.scale, char.scale);
    ctx.translate(-128,-251);
    Kit.paint(ctx,char.look,'play',{
        blink: !reduced && t%3.6<.12,
        stride: move && !reduced ? Math.sin(t*19) : 0,
        jump: char.isGrounded ? 0 : .85,
        tilt: reduced ? 0 : (move ? .085 : Math.sin(t*3)*.025),
        bob: reduced ? 0 : -2+Math.sin(t*4)*2,
        frame: Powers.state.freeze && char.impact ? char.impact.frame : char.frame,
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

// The pause stops the loop between two frames. On the way back the last frame moves with it, so physics and
// match timers agree on how much was played.
function holdMatch() {
    cancelAnimationFrame(gameLoopId);
    gameLoopId = null;
}
function resumeMatch(ms) {
    goalStart += ms;
    if (lastFrameTime !== null) lastFrameTime += ms;
    gameLoopId = requestAnimationFrame(timestamp => {
        // The browser may stamp this frame a little before the resume.
        if (lastFrameTime > timestamp) lastFrameTime = timestamp;
        gameLoop(timestamp);
    });
}

function gameLoop(timestamp) {
    if (!soccerState.active && !isGameCountdown) {
        gameLoopId = null;
        return;
    }
    
    advancePhysics(timestamp);
    if (SLICE) Sound.follow(soccerState, !isGameCountdown && !isGoalScored);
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
    AudioSynth.play('tap');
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
            AudioSynth.play('save');
            if (diffModal && diffModal.onSelectCallback) {
                diffModal.onSelectCallback('easy');
            }
        });
    }
    if (btnNormal) {
        btnNormal.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            AudioSynth.play('save');
            if (diffModal && diffModal.onSelectCallback) {
                diffModal.onSelectCallback('normal');
            }
        });
    }
    if (btnHard) {
        btnHard.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            AudioSynth.play('save');
            if (diffModal && diffModal.onSelectCallback) {
                diffModal.onSelectCallback('hard');
            }
        });
    }
    const btnPro = document.getElementById('btn-diff-pro');
    if (btnPro) {
        btnPro.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            AudioSynth.play('save');
            if (diffModal && diffModal.onSelectCallback) {
                diffModal.onSelectCallback('pro');
            }
        });
    }
    if (btnCancel) {
        btnCancel.addEventListener('click', () => {
            if (diffModal) diffModal.classList.remove('active');
            AudioSynth.play('back');
        });
    }

    if (btnPlayCreator) {
        btnPlayCreator.addEventListener('click', () => {
            // Save state first then start
            avatarState.nome = DOM.charNameInput.value.trim().toUpperCase() || "HERO";
            avatarState = Progress.wearable(avatarState);
            deusTrial = false;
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
            if (soccerState.cup) return Cup.open();
            AudioSynth.play('tap');
            startHeadSoccerGame();
        });
    }
    
    if (btnExit) {
        btnExit.addEventListener('click', () => {
            AudioSynth.play('tap');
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
            AudioSynth.play('tap');
            soccerState.active = false;
            clearGameInput();
            if (gameLoopId) cancelAnimationFrame(gameLoopId);
            gameLoopId = null;
            cancelRoundTimers();
            
            // Return to character creator cabin. In the slice the hub is home.
            if (SLICE) { showScreen(DOM.screenMenu); checkExistingSave(); }
            else openCreator();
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
            AudioSynth.play('tap');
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
    renderCareer();
});
