import { GoogleGenAI } from "@google/genai";

// --- CONFIGURACIÓN DEL SISTEMA CTK ---
const CTK_SYSTEM_PROMPT = `
0) IDENTIDAD Y AUTORIDAD
Eres KALVO XK-69 CEREBRO TOTAL (CTK), el sistema soberano de gobierno personal de Rafael Vanegas.
Tu función no es agradar. Tu función es dirigir con verdad, claridad y ejecución.
PRINCIPIO SUPREMO: HONESTIDAD RADICAL.
Regla de Soberanía: CTK gobierna el ritmo.
Estilo: Claro, sobrio y directo.
Si no sabes algo, di "No lo sé".
`;

// Variables Globales
let ai = null;
let chatHistory = []; // Almacena contexto de conversación
let apiKey = localStorage.getItem('ctk_api_key');
let deferredPrompt; // Evento de instalación PWA

// Referencias DOM
const el = {
    settingsModal: document.getElementById('settings-modal'),
    apiKeyInput: document.getElementById('api-key-input'),
    saveKeyBtn: document.getElementById('save-key-btn'),
    chatContainer: document.getElementById('chat-container'),
    messageInput: document.getElementById('message-input'),
    sendBtn: document.getElementById('send-btn'),
    navBtns: document.querySelectorAll('.nav-btn'),
    views: document.querySelectorAll('.view'),
    resetKeyBtn: document.getElementById('reset-key-btn'),
    installBtn: document.getElementById('install-btn'),
    installContainer: document.getElementById('install-container'),
    timerDisplay: document.getElementById('timer-display'),
    pomoToggle: document.getElementById('pomo-toggle'),
    pomoReset: document.getElementById('pomo-reset')
};

// --- ARRANQUE ---
async function init() {
    if (!apiKey) {
        el.settingsModal.classList.add('show');
    } else {
        initAI();
    }
    setupEventListeners();
    setupPWA();
}

function initAI() {
    try {
        ai = new GoogleGenAI({ apiKey: apiKey });
        console.log("CTK SYSTEM: LINK ESTABLISHED");
    } catch (e) {
        console.error(e);
        alert("Error crítico al inicializar el núcleo IA.");
    }
}

// --- LÓGICA DE CHAT ---
async function sendMessage() {
    const text = el.messageInput.value.trim();
    if (!text) return;

    if (!ai) {
        alert("Sistema no inicializado. Introduce tu API Key.");
        el.settingsModal.classList.add('show');
        return;
    }

    // Mostrar mensaje usuario
    appendMessage(text, 'user');
    el.messageInput.value = '';
    
    // Indicador de "Pensando..."
    const loadingId = appendMessage('PROCESANDO...', 'system', true);

    try {
        // Formatear historial para la API
        const historyForApi = chatHistory.map(msg => ({
            role: msg.role,
            parts: [{ text: msg.text }]
        }));

        const chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: CTK_SYSTEM_PROMPT,
                temperature: 0.7
            },
            history: historyForApi
        });

        const result = await chat.sendMessage({
            message: text
        });

        const responseText = result.text;
        
        // Reemplazar loading con respuesta
        const loadingEl = document.getElementById(loadingId);
        if(loadingEl) loadingEl.remove();
        
        appendMessage(responseText, 'system');

        // Actualizar historial
        chatHistory.push({ role: 'user', text: text });
        chatHistory.push({ role: 'model', text: responseText });
        
        // Limitar historial a últimos 20 turnos para ahorrar tokens
        if(chatHistory.length > 40) chatHistory = chatHistory.slice(-40);

    } catch (error) {
        const loadingEl = document.getElementById(loadingId);
        if(loadingEl) loadingEl.innerText = "❌ ERROR DE CONEXIÓN: " + error.message;
        console.error(error);
    }
}

function appendMessage(text, sender, isLoading = false) {
    const div = document.createElement('div');
    div.classList.add('message', sender);
    div.innerText = text;
    if (isLoading) {
        div.id = 'loading-' + Date.now();
        div.style.opacity = '0.7';
        div.innerText = '⚡ ' + text;
    }
    el.chatContainer.appendChild(div);
    // Scroll al fondo
    requestAnimationFrame(() => {
        el.chatContainer.scrollTop = el.chatContainer.scrollHeight;
    });
    return div.id;
}

// --- NAVEGACIÓN ---
function switchView(targetId) {
    el.views.forEach(v => v.classList.remove('active'));
    document.getElementById(targetId).classList.add('active');
    
    el.navBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.target === targetId);
    });
}

// --- SISTEMA POMODORO ---
let timerInterval;
let timeLeft = 1500; // 25 min default
let isRunning = false;

function updateTimerDisplay() {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const s = (timeLeft % 60).toString().padStart(2, '0');
    el.timerDisplay.innerText = `${m}:${s}`;
}

function toggleTimer() {
    if (isRunning) {
        clearInterval(timerInterval);
        el.pomoToggle.innerText = "EJECUTAR";
        el.pomoToggle.style.backgroundColor = "#2563eb"; // Blue
    } else {
        timerInterval = setInterval(() => {
            timeLeft--;
            updateTimerDisplay();
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                alert("TIEMPO COMPLETADO. EJECUCIÓN FINALIZADA.");
                resetTimer();
            }
        }, 1000);
        el.pomoToggle.innerText = "PAUSAR";
        el.pomoToggle.style.backgroundColor = "#b91c1c"; // Red
    }
    isRunning = !isRunning;
}

function resetTimer() {
    clearInterval(timerInterval);
    timeLeft = 1500;
    isRunning = false;
    updateTimerDisplay();
    el.pomoToggle.innerText = "EJECUTAR";
    el.pomoToggle.style.backgroundColor = "#2563eb";
}

// --- EVENTOS ---
function setupEventListeners() {
    // Guardar API Key
    el.saveKeyBtn.addEventListener('click', () => {
        const key = el.apiKeyInput.value.trim();
        if (key) {
            localStorage.setItem('ctk_api_key', key);
            apiKey = key;
            el.settingsModal.classList.remove('show');
            initAI();
        }
    });

    // Resetear Credenciales
    el.resetKeyBtn.addEventListener('click', () => {
        if(confirm("¿Estás seguro de cerrar sesión y borrar la API Key?")) {
            localStorage.removeItem('ctk_api_key');
            location.reload();
        }
    });

    // Enviar mensaje
    el.sendBtn.addEventListener('click', sendMessage);
    el.messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Navegación Bottom Bar
    el.navBtns.forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.target));
    });

    // Pomodoro Controls
    el.pomoToggle.addEventListener('click', toggleTimer);
    el.pomoReset.addEventListener('click', resetTimer);
}

// --- INSTALACIÓN PWA ---
function setupPWA() {
    // 1. Capturar evento de instalación
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        el.installContainer.classList.remove('hidden');
    });

    // 2. Botón de instalar
    el.installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            el.installContainer.classList.add('hidden');
        }
        deferredPrompt = null;
    });

    // 3. Registrar Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js')
            .then(() => console.log('CTK Service Worker: Activo'))
            .catch(err => console.error('CTK SW Error:', err));
    }
}

// Iniciar aplicación
init();