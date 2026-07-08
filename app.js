// Default values from user's URL for initial setup
const DEFAULTS = {
    pIdSessao: "",
    pCodigoVendedor: "295000",
    pNome: "Corretora Parceira",
    pNoCache: "0830452639",
    corretorUsuario: "105",
    corretorSenha: "202020"
};

// Plan categorization sets
const ODONTO_PLANS = new Set(['2099', '2114', '2363', '2705', '2707', '2708', '2709', '2721', '2728', '2729', '2731', '2737', '2738', '2741', '2751', '3520', '3603', '3604', '3605', '3608', '3701', '7735', '7938', '8339', '8764', '8773', '8857', '8860', '8861', '8864', '8867', '8880', '8961', '9539', '9540', '9614', '9667', '9732', '9767', '9905', '9919', '9922', '9924', '9967', '9982', '9984']);
const EMPRESA_PLANS = new Set(['11791', '11849', '2117', '2306', '4202', '4263', '5110', '5123', '5127', '5228', '5242', '5249', '5252', '5259', '5265', '5266', '5268', '5287', '5305', '5313', '5314', '5319', '5324', '5386', '5390', '5391', '5394', '5403', '5404', '5406', '5440', '5444', '5452', '5456', '5457', '5463', '6881', '8264', '8292', '8385', '850', '8587', '8754', '8787', '8829', '8830', '8882', '8953', '8965', '8969', '8971', '8999', '9528', '9542', '9585', '9616', '9671', '9697', '9712', '9714', '9909', '9915']);
const FREELIFE_PLANS = new Set(['5231', '5254', '5255', '5266', '5267', '5308', '5311', '5410', '5436', '5438', '5452', '5453', '5458', '5462', '6879', '8191', '8339', '8385', '8589', '8592', '8773', '8829', '8977', '8979', '8984', '9017', '9540', '9586', '9618', '9700', '9714', '9717', '9916']);
const INDIVIDUAL_PLANS = new Set(['1056', '1060', '1069', '1071', '11327', '11859', '1722', '1736', '1738', '1739', '1740', '1741', '1742', '1743', '1747', '603', '612', '8807', '8808', '8812', '9151', '9565', '9587', '9651', '9971']);
const ADMINISTRADORA_PLANS = new Set(['1057', '1164', '11862', '7800', '8381', '8592', '8727', '8729', '8733', '8736', '9518', '9971']);
const RESP_SEM_DIREITO_PLANS = new Set(['1099']);

const CATEGORY_LABELS = {
    'PJ': 'PJ',
    'PF': 'PF',
    'ODONTO': 'Odonto',
    'ADMINISTRADORA': 'Coletivo Adesão',
    'RESP_SEM_DIREITO': 'Tit. Sem Direito'
};

function classifyPlan(planoCode) {
    const code = String(planoCode).trim();
    if (ODONTO_PLANS.has(code)) return 'ODONTO';
    if (EMPRESA_PLANS.has(code)) return 'PJ';
    if (FREELIFE_PLANS.has(code)) return 'PF';
    if (INDIVIDUAL_PLANS.has(code)) return 'PF';
    if (ADMINISTRADORA_PLANS.has(code)) return 'ADMINISTRADORA';
    if (RESP_SEM_DIREITO_PLANS.has(code)) return 'RESP_SEM_DIREITO';
    return 'PJ'; // Default fallback to PJ for health safety
}

// State
let sessionConfig = { ...DEFAULTS };
let currentCpfReportData = null;

// DOM Elements
const authOverlay = document.getElementById('auth-overlay');
const authForm = document.getElementById('auth-form');
const authPassword = document.getElementById('auth-password');

// Tab toggles
const tabCnpjBtn = document.getElementById('tab-cnpj-btn');
const tabCpfBtn = document.getElementById('tab-cpf-btn');
const cnpjView = document.getElementById('cnpj-view');
const cpfView = document.getElementById('cpf-view');

// CNPJ Checker DOM Elements
const checkForm = document.getElementById('check-form');
const vendedorNomeInput = document.getElementById('vendedor-nome-input');
const cnpjInput = document.getElementById('cnpj-input');
const submitBtn = document.getElementById('submit-btn');
const btnText = submitBtn.querySelector('.btn-text');
const spinner = submitBtn.querySelector('.spinner');

const resultCard = document.getElementById('result-card');
const resultBadge = document.getElementById('result-badge');
const resultTitle = document.getElementById('result-title');
const resultMessageBox = document.getElementById('result-message-box');
const detailRazao = document.getElementById('detail-razao');
const detailFantasia = document.getElementById('detail-fantasia');
const detailCnpj = document.getElementById('detail-cnpj');

const iconSuccess = document.getElementById('icon-success');
const iconWarning = document.getElementById('icon-warning');
const iconExpired = document.getElementById('icon-expired');
const whatsappBtnWrapper = document.getElementById('whatsapp-btn-wrapper');
const whatsappBtn = document.getElementById('whatsapp-btn');

// CPF Checker DOM Elements
const cpfCheckForm = document.getElementById('cpf-check-form');
const cpfVendedorNomeInput = document.getElementById('cpf-vendedor-nome-input');
const cpfInput = document.getElementById('cpf-input');
const cpfSubmitBtn = document.getElementById('cpf-submit-btn');
const btnGeneratePdf = document.getElementById('btn-generate-pdf');

const cpfResultCard = document.getElementById('cpf-result-card');
const cpfResultBadge = document.getElementById('cpf-result-badge');
const cpfResultTitle = document.getElementById('cpf-result-title');
const cpfResultMessage = document.getElementById('cpf-result-message-box');
const contractsTableBody = document.querySelector('#contracts-table tbody');
const cpfPlanoAlvoSelect = document.getElementById('cpf-plano-alvo-select');
const cpfIdadeInput = document.getElementById('cpf-idade-input');

// Config panel Elements
const toggleConfigBtn = document.getElementById('toggle-config-btn');
const configPanel = document.getElementById('config-panel');
const configForm = document.getElementById('config-form');
const urlPaster = document.getElementById('url-paster');
const btnParseUrl = document.getElementById('btn-parse-url');

const cfgSessao = document.getElementById('cfg-sessao');
const cfgVendedor = document.getElementById('cfg-vendedor');
const cfgNocache = document.getElementById('cfg-nocache');
const cfgNome = document.getElementById('cfg-nome');
const cfgCorretorUsuario = document.getElementById('cfg-corretor-usuario');
const cfgCorretorSenha = document.getElementById('cfg-corretor-senha');
const cfgCodigosOdonto = document.getElementById('cfg-codigos-odonto');
const cfgCodigosResp = document.getElementById('cfg-codigos-resp');


// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    setupEventListeners();
    checkAppAuth();
    checkAdminAccess();
    restoreLastQueries();
});


function checkAdminAccess() {
    const urlParams = new URLSearchParams(window.location.search);
    const isAdmin = urlParams.get('admin') === 'true';
    const mainLayout = document.querySelector('.main-layout');
    
    if (isAdmin) {
        toggleConfigBtn.classList.remove('hidden');
        if (mainLayout) mainLayout.classList.remove('layout-centered');
    } else {
        toggleConfigBtn.classList.add('hidden');
        if (mainLayout) mainLayout.classList.add('layout-centered');
        configPanel.classList.add('collapsed');
    }
}

function checkAppAuth() {
    const savedUser = localStorage.getItem('app_access_username');
    const savedPassword = localStorage.getItem('app_access_password');
    if (!savedUser || !savedPassword) {
        authOverlay.classList.remove('hidden');
    } else {
        authOverlay.classList.add('hidden');
        
        // Autofill and lock names
        const registeredName = localStorage.getItem('app_user_fullname');
        if (registeredName) {
            vendedorNomeInput.value = registeredName;
            vendedorNomeInput.readOnly = true;
            cpfVendedorNomeInput.value = registeredName;
            cpfVendedorNomeInput.readOnly = true;
        }
    }
}

// Load Config from localStorage
function loadSettings() {
    const saved = localStorage.getItem('hapvida_session_config');
    if (saved) {
        try {
            sessionConfig = JSON.parse(saved);
        } catch (e) {
            sessionConfig = { ...DEFAULTS };
        }
    }
    
    // Fill inputs
    cfgSessao.value = sessionConfig.pIdSessao || '';
    cfgVendedor.value = sessionConfig.pCodigoVendedor || '295000';
    cfgNocache.value = sessionConfig.pNoCache || '0830452639';
    cfgNome.value = sessionConfig.pNome || 'Corretora Parceira';
    cfgCorretorUsuario.value = sessionConfig.corretorUsuario || '105';
    cfgCorretorSenha.value = sessionConfig.corretorSenha || '202020';
    
    // Load vendedor name
    const savedVendedor = localStorage.getItem('vendedor_nome');
    if (savedVendedor) {
        vendedorNomeInput.value = savedVendedor;
        cpfVendedorNomeInput.value = savedVendedor;
    }
    
    // Load custom plan codes from localStorage (or defaults)
    const defaultOdonto = Array.from(ODONTO_PLANS).join(', ');
    const defaultResp = Array.from(RESP_SEM_DIREITO_PLANS).join(', ');
    
    if (cfgCodigosOdonto) {
        cfgCodigosOdonto.value = localStorage.getItem('hapvida_codigos_odonto') || defaultOdonto;
    }
    if (cfgCodigosResp) {
        cfgCodigosResp.value = localStorage.getItem('hapvida_codigos_resp') || defaultResp;
    }
    
    updateCodesSets();
}

function updateCodesSets() {
    const odontoStr = cfgCodigosOdonto ? cfgCodigosOdonto.value : "";
    const respStr = cfgCodigosResp ? cfgCodigosResp.value : "";
    
    const odontoArr = odontoStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
    const respArr = respStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
    
    ODONTO_PLANS.clear();
    odontoArr.forEach(c => ODONTO_PLANS.add(c));
    
    RESP_SEM_DIREITO_PLANS.clear();
    respArr.forEach(c => RESP_SEM_DIREITO_PLANS.add(c));
    
    console.log("Plan classification tables updated:", {
        odontoCount: ODONTO_PLANS.size,
        respCount: RESP_SEM_DIREITO_PLANS.size
    });
}

// Save Config to localStorage
function saveSettings(config) {
    sessionConfig = { ...config };
    localStorage.setItem('hapvida_session_config', JSON.stringify(sessionConfig));
    
    // Update fields in UI just in case
    cfgSessao.value = sessionConfig.pIdSessao || '';
    cfgVendedor.value = sessionConfig.pCodigoVendedor || '';
    cfgNocache.value = sessionConfig.pNoCache || '';
    cfgNome.value = sessionConfig.pNome || '';
    cfgCorretorUsuario.value = sessionConfig.corretorUsuario || '';
    cfgCorretorSenha.value = sessionConfig.corretorSenha || '';
}

// Event Listeners Setup
function setupEventListeners() {
    // Tab toggles
    tabCnpjBtn.addEventListener('click', () => {
        tabCnpjBtn.classList.add('active');
        tabCpfBtn.classList.remove('active');
        cnpjView.classList.remove('hidden');
        cpfView.classList.add('hidden');
        localStorage.setItem('active_tab', 'cnpj');
    });

    tabCpfBtn.addEventListener('click', () => {
        tabCpfBtn.classList.add('active');
        tabCnpjBtn.classList.remove('active');
        cpfView.classList.remove('hidden');
        cnpjView.classList.add('hidden');
        localStorage.setItem('active_tab', 'cpf');
    });

    // Re-evaluate rules automatically on target plan or age change
    cpfPlanoAlvoSelect.addEventListener('change', () => {
        if (currentCpfReportData) {
            const targetPlan = cpfPlanoAlvoSelect.value;
            const clientAge = cpfIdadeInput.value ? parseInt(cpfIdadeInput.value) : null;
            evaluateCpfRules(targetPlan, clientAge);
            renderCpfTableRows(targetPlan, clientAge);
            saveCurrentCpfQueryState();
        }
    });

    cpfIdadeInput.addEventListener('input', () => {
        if (currentCpfReportData) {
            const targetPlan = cpfPlanoAlvoSelect.value;
            const clientAge = cpfIdadeInput.value ? parseInt(cpfIdadeInput.value) : null;
            evaluateCpfRules(targetPlan, clientAge);
            renderCpfTableRows(targetPlan, clientAge);
            saveCurrentCpfQueryState();
        }
    });

    // CNPJ auto formatting
    cnpjInput.addEventListener('input', (e) => {
        cnpjInput.value = formatCNPJ(e.target.value);
    });

    // CPF auto formatting
    cpfInput.addEventListener('input', (e) => {
        cpfInput.value = formatCPF(e.target.value);
    });

    // Save vendedor name to localStorage on change
    vendedorNomeInput.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        localStorage.setItem('vendedor_nome', val);
        cpfVendedorNomeInput.value = val;
    });

    cpfVendedorNomeInput.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        localStorage.setItem('vendedor_nome', val);
        vendedorNomeInput.value = val;
    });
    
    // Toggle Config Panel
    toggleConfigBtn.addEventListener('click', () => {
        configPanel.classList.toggle('collapsed');
    });
    
    // Parse URL pasted
    btnParseUrl.addEventListener('click', () => {
        const urlStr = urlPaster.value.trim();
        if (!urlStr) {
            alert('Por favor, insira uma URL válida.');
            return;
        }
        
        const parsed = parseHapvidaUrl(urlStr);
        if (parsed) {
            saveSettings(parsed);
            urlPaster.value = '';
            alert('Configurações de sessão importadas com sucesso do link!');
            configPanel.classList.remove('collapsed');
        } else {
            alert('Não foi possível extrair os parâmetros. Certifique-se de colar o link completo do portal.');
        }
    });
    
    // Config Form Submit
    configForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const config = {
            pIdSessao: cfgSessao.value.trim(),
            pCodigoVendedor: cfgVendedor.value.trim(),
            pNoCache: cfgNocache.value.trim(),
            pNome: cfgNome.value.trim(),
            corretorUsuario: cfgCorretorUsuario.value.trim(),
            corretorSenha: cfgCorretorSenha.value.trim()
        };
        saveSettings(config);
        
        // Save custom plan codes
        if (cfgCodigosOdonto) localStorage.setItem('hapvida_codigos_odonto', cfgCodigosOdonto.value.trim());
        if (cfgCodigosResp) localStorage.setItem('hapvida_codigos_resp', cfgCodigosResp.value.trim());
        updateCodesSets();
        
        alert('Configurações salvas!');
        configPanel.classList.add('collapsed');
    });
    

    
    // Check CNPJ Form Submit
    checkForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const cnpj = cnpjInput.value.trim();
        triggerConsultation(cnpj);
    });

    // Check CPF Form Submit
    cpfCheckForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const cpf = cpfInput.value.trim();
        triggerCpfConsultation(cpf);
    });

    // Generate PDF click
    btnGeneratePdf.addEventListener('click', () => {
        generatePDFReport();
    });

    // Auth Form Submit
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userEl = document.getElementById('auth-username');
        const username = userEl.value.trim().toLowerCase();
        const password = authPassword.value.trim();
        
        const submitBtn = authForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Autenticando...';
        
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            if (response.ok && data.success) {
                localStorage.setItem('app_access_username', username);
                localStorage.setItem('app_access_password', password);
                localStorage.setItem('app_user_fullname', data.name);
                
                authOverlay.classList.add('hidden');
                authPassword.value = '';
                userEl.value = '';
                
                // Fill and lock names
                vendedorNomeInput.value = data.name;
                vendedorNomeInput.readOnly = true;
                cpfVendedorNomeInput.value = data.name;
                cpfVendedorNomeInput.readOnly = true;
                
                // Trigger pending searches if any
                if (cnpjInput.value.trim() && !cnpjView.classList.contains('hidden')) {
                    triggerConsultation(cnpjInput.value.trim());
                } else if (cpfInput.value.trim() && !cpfView.classList.contains('hidden')) {
                    triggerCpfConsultation(cpfInput.value.trim());
                }
            } else {
                alert(data.message || 'Usuário ou senha incorretos.');
            }
        } catch (err) {
            alert('Erro de conexão ao validar login.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    });
}

// Trigger CNPJ query
async function triggerConsultation(cnpjStr) {
    const clean = cleanCNPJ(cnpjStr);
    if (clean.length !== 14) {
        alert('Por favor, informe um CNPJ válido com 14 dígitos.');
        return;
    }
    
    // CNPJ has no rate limit restrictions.
    
    submitBtn.disabled = true;
    btnText.textContent = 'Consultando Portal...';
    spinner.classList.remove('hidden');
    resultCard.classList.add('hidden');
    
    try {
        const response = await fetch('/api/consultar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cnpj: clean,
                username: localStorage.getItem('app_access_username') || '',
                password: localStorage.getItem('app_access_password') || '',
                ...sessionConfig
            })
        });
        
        if (response.status === 401) {
            const data = await response.json();
            if (data.status === 'AUTH_ERROR') {
                localStorage.removeItem('app_access_username');
                localStorage.removeItem('app_access_password');
                localStorage.removeItem('app_user_fullname');
                alert(data.message);
                checkAppAuth();
                return;
            }
        }
        
        if (!response.ok) {
            throw new Error(`Erro no servidor: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            displayResult(data);
        } else {
            alert(`Falha na consulta: ${data.message}`);
        }
    } catch (e) {
        console.error(e);
        alert(`Ocorreu um erro ao consultar o servidor: ${e.message}`);
    } finally {
        submitBtn.disabled = false;
        btnText.textContent = 'Consultar Portal Hapvida';
        spinner.classList.add('hidden');
    }
}

// Display CNPJ result card
function displayResult(data) {
    if (data.new_session) {
        saveSettings({
            ...sessionConfig,
            ...data.new_session
        });
        console.log("Sessão Hapvida renovada automaticamente pelo servidor!");
    }

    resultCard.className = 'card result-card';
    iconSuccess.classList.add('hidden');
    iconWarning.classList.add('hidden');
    iconExpired.classList.add('hidden');
    whatsappBtnWrapper.classList.add('hidden');
    
    if (data.status === 'APTO_PARA_VENDA') {
        resultCard.classList.add('status-apto');
        iconSuccess.classList.remove('hidden');
        resultBadge.textContent = 'Apto para Venda';
        resultTitle.textContent = 'Liberação Confirmada';
        resultMessageBox.textContent = data.message;
        
    } else if (data.status === 'VERIFICAR_COMERCIAL') {
        resultCard.classList.add('status-comercial');
        iconWarning.classList.remove('hidden');
        resultBadge.textContent = 'Restrição Encontrada';
        resultTitle.textContent = 'Verificar com Comercial';
        resultMessageBox.textContent = data.message;
        
        const cleanCnpjVal = formatCNPJ(data.cnpj || cleanCNPJ(cnpjInput.value));
        const empresaVal = data.razao_social || 'NÃO IDENTIFICADA';
        const vendedorNome = vendedorNomeInput.value.trim() || 'Não identificado';
        const waMessage = `Olá, tudo bem? Por gentileza, verificar junto ao comercial o CNPJ com restrição no portal Hapvida.\n\n` +
                          `📌 *CNPJ:* ${cleanCnpjVal}\n` +
                          `🏢 *Empresa:* ${empresaVal}\n` +
                          `👤 *Vendedor:* ${vendedorNome}`;
        
        whatsappBtn.href = `https://wa.me/5585996685192?text=${encodeURIComponent(waMessage)}`;
        whatsappBtnWrapper.classList.remove('hidden');
        
    } else if (data.status === 'SESSAO_EXPIRADA') {
        resultCard.classList.add('status-expirado');
        iconExpired.classList.remove('hidden');
        resultBadge.textContent = 'Sessão Expirada';
        resultTitle.textContent = 'Portal Desconectado';
        resultMessageBox.innerHTML = `${data.message}<br><br><strong>Como corrigir:</strong> Entre no seu portal Hapvida, copie o link completo da página de cadastro e cole no painel de configurações acima.`;
        
        configPanel.classList.remove('collapsed');
        configPanel.scrollIntoView({ behavior: 'smooth' });
    }
    
    detailRazao.textContent = data.razao_social || 'NÃO PREENCHIDO';
    detailFantasia.textContent = data.nome_fantasia || 'NÃO PREENCHIDO';
    detailCnpj.textContent = formatCNPJ(data.cnpj || cleanCNPJ(cnpjInput.value));
    
    resultCard.classList.remove('hidden');
    resultCard.scrollIntoView({ behavior: 'smooth' });
    saveCurrentCnpjQueryState(data);
}

// Trigger CPF Query
async function triggerCpfConsultation(cpfStr) {
    const clean = cleanCPF(cpfStr);
    if (clean.length !== 11) {
        alert('Por favor, informe um CPF válido com 11 dígitos.');
        return;
    }
    
    const cooldown = checkRateLimit();
    if (cooldown > 0) {
        alert(`Aguarde mais ${cooldown} segundos antes de realizar uma nova consulta neste navegador.`);
        return;
    }
    
    updateRateLimitTimestamp();
    
    const cpfSubmitBtnText = cpfSubmitBtn.querySelector('.btn-text');
    const cpfSubmitBtnSpinner = cpfSubmitBtn.querySelector('.spinner');
    
    cpfSubmitBtn.disabled = true;
    cpfSubmitBtnText.textContent = 'Buscando histórico...';
    cpfSubmitBtnSpinner.classList.remove('hidden');
    cpfResultCard.classList.add('hidden');
    btnGeneratePdf.disabled = true;
    currentCpfReportData = null;
    
    try {
        const response = await fetch('/api/consultar_cpf', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cpf: clean,
                username: localStorage.getItem('app_access_username') || '',
                password: localStorage.getItem('app_access_password') || '',
                sessionCookies: localStorage.getItem('hapvida_corretor_cookies') || '',
                pCodigoVendedor: sessionConfig.corretorUsuario || '105',
                pSenha: sessionConfig.corretorSenha || '202020'
            })
        });
        
        if (response.status === 401) {
            const data = await response.json();
            if (data.status === 'AUTH_ERROR') {
                localStorage.removeItem('app_access_username');
                localStorage.removeItem('app_access_password');
                localStorage.removeItem('app_user_fullname');
                alert(data.message);
                checkAppAuth();
                return;
            }
        }
        
        if (!response.ok) {
            throw new Error(`Erro no servidor: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            if (data.new_session_cookies) {
                localStorage.setItem('hapvida_corretor_cookies', data.new_session_cookies);
            }
            
            // Auto-calculate client age if data_nascimento is returned
            if (data.data_nascimento) {
                const birthDate = parseDate(data.data_nascimento);
                if (birthDate) {
                    const today = new Date();
                    let age = today.getFullYear() - birthDate.getFullYear();
                    const m = today.getMonth() - birthDate.getMonth();
                    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
                        age--;
                    }
                    cpfIdadeInput.value = age;
                    console.log(`Auto-calculated age: ${age} from birthdate: ${data.data_nascimento}`);
                }
            }
            
            const targetPlan = cpfPlanoAlvoSelect.value;
            const clientAge = cpfIdadeInput.value ? parseInt(cpfIdadeInput.value) : null;
            displayCpfResult(data.contracts, clean, targetPlan, clientAge);
        } else {
            alert(`Falha na consulta do CPF: ${data.message}`);
        }
    } catch (e) {
        console.error(e);
        alert(`Ocorreu um erro ao consultar o servidor para o CPF: ${e.message}`);
    } finally {
        cpfSubmitBtn.disabled = false;
        cpfSubmitBtnText.textContent = 'Pesquisar';
        cpfSubmitBtnSpinner.classList.add('hidden');
    }
}

function displayCpfResult(contracts, cpfVal, targetPlan, clientAge) {
    contractsTableBody.innerHTML = '';
    
    // Parse and classify ALL contracts
    const allContracts = [];
    (contracts || []).forEach(c => {
        const cat = classifyPlan(c.plano);
        const start = parseDate(c.inicio);
        const end = parseDate(c.cancelamento);
        const activeMonths = getMonthsBetween(start, end || new Date());
        
        const isCancelled = !!c.cancelamento.trim();
        const motif = c.motivo_cancelamento.trim().toUpperCase();
        
        const isDebtCancellation = isCancelled && (
            motif.includes('PARCELA') || 
            motif.includes('PAGAMENTO') || 
            motif.includes('INADIMP') ||
            motif.includes('COBRAN')
        );
        
        // Initial estimate of paid monthly invoices
        let estPagas = 0;
        if (isCancelled) {
            if (isDebtCancellation) {
                estPagas = Math.max(0, Math.floor(activeMonths) - 2);
            } else {
                estPagas = Math.ceil(activeMonths);
            }
        } else {
            estPagas = Math.ceil(activeMonths);
        }
        
        allContracts.push({
            ...c,
            start,
            end,
            activeMonths,
            isCancelled,
            isDebtCancellation,
            motif,
            category: cat,
            pagas: estPagas
        });
    });
    
    // Sort all contracts chronologically by start date
    allContracts.sort((a, b) => {
        if (!a.start) return -1;
        if (!b.start) return 1;
        return a.start - b.start;
    });
    
    if (allContracts.length === 0) {
        contractsTableBody.innerHTML = '<tr><td colspan="8" class="empty-history" style="text-align: center;">Nenhum contrato encontrado no histórico.</td></tr>';
        currentCpfReportData = {
            cpf: formatCPF(cpfVal),
            clientName: 'Nenhum plano cadastrado',
            hasRepique: false,
            contracts: [],
            rules: {
                rule1: { triggered: false, reasons: [] },
                rule2: { triggered: false, reasons: [] },
                rule3: { triggered: false, reasons: [] },
                rule4: { triggered: false, reasons: [] }
            }
        };
        
        document.querySelectorAll('.checklist-item').forEach(item => {
            item.className = 'checklist-item passed';
            item.querySelector('.checklist-status-indicator').textContent = '✓';
            item.querySelector('.checklist-result-detail').textContent = 'Sem contratos no histórico. Aprovado.';
        });
        
        cpfResultCard.classList.remove('hidden');
        btnGeneratePdf.disabled = false;
        return;
    }
    
    currentCpfReportData = {
        cpf: formatCPF(cpfVal),
        clientName: allContracts[0].nome,
        hasRepique: false,
        contracts: allContracts
    };
    
    evaluateCpfRules(targetPlan, clientAge);
    renderCpfTableRows(targetPlan, clientAge);
    saveCurrentCpfQueryState();
    
    btnGeneratePdf.disabled = false;
    cpfResultCard.classList.remove('hidden');
    cpfResultCard.scrollIntoView({ behavior: 'smooth' });
}

function evaluateCpfRules(targetPlan, clientAge) {
    if (!currentCpfReportData) return;
    
    const healthContracts = currentCpfReportData.contracts
        .filter(c => c.category !== 'ODONTO' && c.category !== 'RESP_SEM_DIREITO')
        .sort((a, b) => {
            if (!a.start) return -1;
            if (!b.start) return 1;
            return a.start - b.start;
        });
    
    let hasRepique = false;
    let rule1Triggered = false; // Repique Comercial (Sem Débito)
    let rule2Triggered = false; // Cancelamento por Débito (120 dias)
    let rule3Triggered = false; // Aproveitamento de Carência
    let rule4Triggered = false; // Limites de Idade e Anomalias
    
    const rule1Reason = [];
    const rule2Reason = [];
    const rule3Reason = [];
    const rule4Reason = [];
    
    const today = new Date();
    
    if (healthContracts.length > 0) {
        // FOCUS ONLY ON THE LAST CONTRACT (OR THE LAST TWO)
        const lastPlan = healthContracts[healthContracts.length - 1];
        
        // 1. Rule 1: Repique Comercial
        if (lastPlan.isCancelled) {
            if (lastPlan.end) {
                const diffTime = today - lastPlan.end;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                if (diffDays > 90) {
                    // Above 90 days cancellation is absolutely NOT repique
                    rule1Triggered = false;
                    hasRepique = false;
                } else {
                    // Within 90 days cancellation
                    if (lastPlan.isDebtCancellation) {
                        rule1Triggered = true;
                        hasRepique = true;
                        rule1Reason.push(`Restrição: Cancelado com débito há ${diffDays} dias.`);
                    } else {
                        // Sem débito
                        if (lastPlan.pagas < 12) {
                            rule1Triggered = true;
                            hasRepique = true;
                            rule1Reason.push(`Restrição: Cancelado sem débito há ${diffDays} dias com menos de 12 parcelas pagas (${lastPlan.pagas} pagas).`);
                        }
                    }
                }
            }
        } else {
            // Se o último estiver ativo, verifique se foi implantado recentemente como repique do anterior
            if (healthContracts.length > 1) {
                const prevPlan = healthContracts[healthContracts.length - 2];
                if (prevPlan.end && lastPlan.start) {
                    const gapTime = lastPlan.start - prevPlan.end;
                    const gapDays = Math.ceil(gapTime / (1000 * 60 * 60 * 24));
                    
                    if (gapDays <= 90) {
                        // Implantado dentro de 90 dias do anterior
                        if (prevPlan.isDebtCancellation) {
                            rule1Triggered = true;
                            hasRepique = true;
                            rule1Reason.push(`Restrição: Implantado ${gapDays} dias após cancelamento com débito do anterior.`);
                        } else {
                            if (prevPlan.pagas < 12) {
                                rule1Triggered = true;
                                hasRepique = true;
                                rule1Reason.push(`Restrição: Implantado ${gapDays} dias após cancelamento do anterior (anterior com apenas ${prevPlan.pagas} parcelas pagas).`);
                            }
                        }
                    }
                }
            }
        }
        
        // 2. Rule 2: Estorno de Comissão (Mínimo 6 Pagas)
        if (lastPlan.isCancelled) {
            if (lastPlan.pagas < 6) {
                rule2Triggered = true;
                rule2Reason.push(`Alerta: Contrato anterior ${lastPlan.contrato} cancelado com apenas ${lastPlan.pagas} parcelas pagas.`);
            }
        }
        
        // 3. Rule 3: Aproveitamento de Carência (from lastPlan to targetPlan)
        if (healthContracts.length > 0) {
            const lastPlan = healthContracts[healthContracts.length - 1];
            const fromCat = lastPlan.category;
            const toCat = targetPlan;
            
            // Calculate active days of the last plan
            let diasAtivoPrev = 0;
            if (lastPlan.isCancelled && lastPlan.end && lastPlan.start) {
                diasAtivoPrev = Math.ceil((lastPlan.end - lastPlan.start) / (1000 * 60 * 60 * 24));
            } else if (lastPlan.start) {
                diasAtivoPrev = Math.ceil((today - lastPlan.start) / (1000 * 60 * 60 * 24));
            }
            
            // Calculate days since cancellation
            let diasCanceladoPrev = 0;
            if (lastPlan.isCancelled && lastPlan.end) {
                diasCanceladoPrev = Math.ceil((today - lastPlan.end) / (1000 * 60 * 60 * 24));
            }
            
            let carenciaPermitida = false;
            let transitionMsg = "";
            
            if (fromCat === 'PF' && toCat === 'PF') {
                carenciaPermitida = false;
                transitionMsg = "PF ➡️ PF não aproveita carência comercial.";
            } else if (fromCat === 'PJ' && toCat === 'PJ') {
                carenciaPermitida = true;
                transitionMsg = "Transição PJ ➡️ PJ permite aproveitamento.";
            } else if (fromCat === 'PJ' && toCat === 'PF') {
                carenciaPermitida = true;
                transitionMsg = "Transição PJ ➡️ PF permite aproveitamento.";
            } else if (fromCat === 'PF' && toCat === 'PJ') {
                carenciaPermitida = true;
                transitionMsg = "Transição PF ➡️ PJ permite aproveitamento.";
            } else if (fromCat === 'ADMINISTRADORA') {
                carenciaPermitida = true;
                transitionMsg = `Transição Administradora ➡️ ${toCat} permite aproveitamento.`;
            } else {
                carenciaPermitida = false;
                transitionMsg = `Transição ${fromCat} ➡️ ${toCat} não aproveita carência.`;
            }
            
            let timeframeAllowed = true;
            if (lastPlan.isCancelled) {
                if (diasCanceladoPrev > 30) {
                    timeframeAllowed = false;
                }
            }
            
            const isAdimplente = !lastPlan.isDebtCancellation;
            const aproveita = carenciaPermitida && timeframeAllowed && isAdimplente;
            rule3Triggered = !aproveita;
            
            let explanation = "";
            if (aproveita) {
                explanation = `${transitionMsg} (Plano anterior ${lastPlan.isCancelled ? 'cancelado há ' + diasCanceladoPrev + ' dias' : 'ativo'}).`;
            } else {
                if (!isAdimplente) {
                    explanation = `Bloqueado. O contrato anterior ${lastPlan.contrato} possui pendências financeiras / cancelamento por débito.`;
                } else if (!carenciaPermitida) {
                    explanation = `Bloqueado. ${transitionMsg}`;
                } else if (!timeframeAllowed) {
                    explanation = `Bloqueado. Excedeu o prazo de 30 dias do cancelamento (Cancelado há ${diasCanceladoPrev} dias).`;
                }
            }
            
            rule3Reason.push(explanation);
            
            // Save info for the summary card
            currentCpfReportData.carenciaInfo = {
                aproveita: aproveita ? "SIM" : "NÃO",
                transicao: `${fromCat} ➡️ ${toCat}`,
                diasAtivo: diasAtivoPrev,
                diasCancelado: lastPlan.isCancelled ? diasCanceladoPrev : 0,
                isCancelled: lastPlan.isCancelled,
                msg: explanation
            };
        } else {
            rule3Reason.push("Sem histórico anterior de saúde para aproveitar carência.");
            currentCpfReportData.carenciaInfo = null;
        }
        
        // 4. Rule 4: Limites de Idade e Anomalias
        if (targetPlan === 'PJ' && clientAge !== null && clientAge >= 75) {
            rule4Triggered = true;
            rule4Reason.push(`Idade limite excedida para PJ: Cliente com ${clientAge} anos.`);
        }
        
        // Pré-cancelamento check
        const hasCancellationMotiveButNoDate = lastPlan.motif && !lastPlan.end;
        if (hasCancellationMotiveButNoDate) {
            rule4Triggered = true;
            rule4Reason.push(`Contrato ${lastPlan.contrato} está em PRÉ-CANCELAMENTO (possui motivo de cancelamento "${lastPlan.motif}" mas sem data).`);
        }
        
        // Prefeitura active plan with debt check
        healthContracts.forEach(c => {
            if (!c.isCancelled) {
                const motifUpper = c.motif.toUpperCase();
                if (motifUpper.includes('DEBITO') || motifUpper.includes('PARCELA') || motifUpper.includes('ATRASO') || motifUpper.includes('PENDEN')) {
                    rule4Triggered = true;
                    rule4Reason.push(`Plano ativo ${c.contrato} possui indício de débito longo (verificar se é prefeitura/licitação).`);
                }
            }
        });
    }
    
    currentCpfReportData.hasRepique = hasRepique;
    currentCpfReportData.rules = {
        rule1: { triggered: rule1Triggered, reasons: rule1Reason },
        rule2: { triggered: rule2Triggered, reasons: rule2Reason },
        rule3: { triggered: rule3Triggered, reasons: rule3Reason },
        rule4: { triggered: rule4Triggered, reasons: rule4Reason }
    };
    
    updateCpfResultUI();
}

function renderCpfTableRows(targetPlan, clientAge) {
    contractsTableBody.innerHTML = '';
    
    currentCpfReportData.contracts.forEach((c, index) => {
        const row = document.createElement('tr');
        
        const statusBadge = c.isCancelled 
            ? '<span class="status-badge cancelled-plan">Cancelado</span>' 
            : '<span class="status-badge active-plan">Ativo</span>';
            
        const estornoText = c.pagas < 6 && c.isCancelled ? 'SIM' : 'NÃO';
        const estornoClass = c.pagas < 6 && c.isCancelled ? 'estorno-yes' : 'estorno-no';
        const estornoBadge = `<span class="status-badge ${estornoClass}">${estornoText}</span>`;
        
        const editableInput = c.isCancelled
            ? `<input type="number" class="editable-parcels-input" min="0" max="120" value="${c.pagas}" data-index="${index}">`
            : `<span style="font-weight: 600;">${c.pagas} (Ativo)</span>`;
            
        row.innerHTML = `
            <td><strong>${c.contrato}</strong></td>
            <td>${c.plano} (${CATEGORY_LABELS[c.category] || c.category})</td>
            <td>${c.inicio}</td>
            <td>${c.cancelamento || '-'}</td>
            <td>${c.motif || '-'}</td>
            <td>${c.activeMonths.toFixed(1)} meses</td>
            <td>${editableInput}</td>
            <td>${statusBadge}</td>
        `;
        
        contractsTableBody.appendChild(row);
    });
    
    // Add event listeners to input edits
    document.querySelectorAll('.editable-parcels-input').forEach(input => {
        input.addEventListener('change', (e) => {
            const idx = parseInt(e.target.getAttribute('data-index'));
            const newVal = parseInt(e.target.value);
            if (!isNaN(newVal) && newVal >= 0) {
                currentCpfReportData.contracts[idx].pagas = newVal;
                e.target.setAttribute('value', newVal);
                evaluateCpfRules(targetPlan, clientAge);
                renderCpfTableRows(targetPlan, clientAge);
                saveCurrentCpfQueryState();
            }
        });
    });
}

function updateCpfResultUI() {
    const data = currentCpfReportData;
    const rules = data.rules;
    
    cpfResultCard.className = 'card result-card';
    document.getElementById('cpf-icon-success').classList.add('hidden');
    document.getElementById('cpf-icon-warning').classList.add('hidden');
    
    // Build visual summary box
    let summaryHtml = "";
    if (data.contracts.length > 0) {
        const lastPlan = data.contracts[data.contracts.length - 1];
        const statusText = lastPlan.isCancelled ? "Cancelado" : "Ativo";
        const motifText = lastPlan.motif ? lastPlan.motif : "Sem pendências";
        
        // Read pre-calculated carenciaInfo
        const carenciaInfo = data.carenciaInfo;
        const carenciaAproveitada = carenciaInfo ? carenciaInfo.aproveita : "NÃO";
        
        const activePlansCount = data.contracts.filter(c => !c.isCancelled).length;
        const clientStatusText = activePlansCount > 0 ? "Plano Ativo" : "Plano Cancelado";
        
        // Calculate financial history
        const debtContracts = data.contracts.filter(c => 
            c.isDebtCancellation || 
            (c.motif && (
                c.motif.includes('DEBITO') || 
                c.motif.includes('PARCELA') || 
                c.motif.includes('ATRASO') || 
                c.motif.includes('PENDEN') ||
                c.motif.includes('INADIMP') ||
                c.motif.includes('COBRAN')
            ))
        );
        const debtContractCodes = debtContracts.map(c => c.contrato);
        let financeHtml = "";
        if (debtContractCodes.length > 0) {
            financeHtml = `<span style="color: #dc3545; font-weight: bold;">⚠️ Débito nos contratos: ${debtContractCodes.join(', ')}</span>`;
        } else {
            financeHtml = `<span style="color: #28a745; font-weight: bold;">✅ Sem histórico de débitos.</span>`;
        }
        
        const resultLabel = data.hasRepique 
            ? '<span class="status-badge estorno-yes" style="padding: 4px 8px; font-weight: bold; border-radius: 4px;">CLIENTE REPIQUE</span>' 
            : '<span class="status-badge estorno-no" style="padding: 4px 8px; font-weight: bold; border-radius: 4px;">CLIENTE LIBERADO</span>';
            
        // Render content dynamically based on current status (Cancelled vs Active)
        if (lastPlan.isCancelled) {
            // Cancelado template
            const diasCanceladoPrev = carenciaInfo ? carenciaInfo.diasCancelado : 0;
            const comDebitoText = lastPlan.isDebtCancellation 
                ? '<span style="color: #dc3545; font-weight: bold;">⚠️ SIM</span>' 
                : '✅ NÃO';
                
            summaryHtml = `
                <div class="summary-box">
                    <h4>
                        <span>Resumo do Cliente</span>
                        ${resultLabel}
                    </h4>
                    <div class="summary-grid">
                        <div class="summary-item">
                            <span class="summary-item-label">Status do plano atual</span>
                            <span class="summary-item-value"><span class="status-badge cancelled-plan" style="font-weight: bold; border-radius: 4px; padding: 2px 6px;">Cancelado</span></span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-item-label">Cancelado com débito?</span>
                            <span class="summary-item-value">${comDebitoText}</span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-item-label">Dias desde o cancelamento</span>
                            <span class="summary-item-value">${diasCanceladoPrev} dias</span>
                        </div>
                        <div class="summary-item" style="grid-column: 1 / -1;">
                            <span class="summary-item-label">Histórico Financeiro</span>
                            <span class="summary-item-value">${financeHtml}</span>
                        </div>
                        
                        <div style="grid-column: 1 / -1; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 16px; margin-top: 8px; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
                            <div class="summary-item">
                                <span class="summary-item-label">Último Contrato</span>
                                <span class="summary-item-value">${lastPlan.contrato}</span>
                            </div>
                            <div class="summary-item">
                                <span class="summary-item-label">Plano</span>
                                <span class="summary-item-value">${lastPlan.plano} (${CATEGORY_LABELS[lastPlan.category] || lastPlan.category})</span>
                            </div>
                            <div class="summary-item">
                                <span class="summary-item-label">Tempo de Atividade</span>
                                <span class="summary-item-value">${lastPlan.activeMonths.toFixed(1)} meses</span>
                            </div>
                            <div class="summary-item">
                                <span class="summary-item-label">Parcelas Pagas</span>
                                <span class="summary-item-value">${lastPlan.pagas}</span>
                            </div>
                            <div class="summary-item">
                                <span class="summary-item-label">Aproveita Carência</span>
                                <span class="summary-item-value"><span class="status-badge ${carenciaAproveitada === 'SIM' ? 'estorno-no' : 'estorno-yes'}" style="padding: 2px 6px; font-weight: bold; border-radius: 4px;">${carenciaAproveitada}</span></span>
                            </div>
                            <div class="summary-item" style="grid-column: 1 / -1;">
                                <span class="summary-item-label">Motivo do Cancelamento</span>
                                <span class="summary-item-value">${motifText}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            // Ativo template
            const activePlans = data.contracts.filter(c => !c.isCancelled);
            const activePlansCount = activePlans.length;
            
            const activePlansHtml = activePlans.map(c => {
                const isDebt = c.motif && (
                    c.motif.includes('DEBITO') || 
                    c.motif.includes('PARCELA') || 
                    c.motif.includes('ATRASO') || 
                    c.motif.includes('PENDEN') ||
                    c.motif.includes('INADIMP') ||
                    c.motif.includes('COBRAN')
                );
                const emDiaText = isDebt 
                    ? '<span style="color: #dc3545; font-weight: bold;">⚠️ NÃO (Restrição)</span>' 
                    : '<span style="color: #28a745; font-weight: bold;">✅ SIM (Em dia)</span>';
                const maisDe12Text = c.pagas >= 12 
                    ? '<span style="color: #28a745; font-weight: bold;">✅ SIM</span>' 
                    : '<span style="color: #dc3545; font-weight: bold;">❌ NÃO</span>';
                
                return `
                    <div style="border: 1px solid rgba(255,255,255,0.06); padding: 12px; border-radius: 6px; background: rgba(8, 12, 20, 0.4); margin-bottom: 8px;">
                        <div style="margin-bottom: 8px; font-weight: bold; color: var(--color-primary); font-size: 14px;">Contrato: ${c.contrato} (${CATEGORY_LABELS[c.category] || c.category})</div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; font-size: 13px;">
                            <div><strong>Parcelas pagas:</strong> ${c.pagas}</div>
                            <div><strong>Está em dia?</strong> ${emDiaText}</div>
                            <div><strong>Mais de 12 parcelas?</strong> ${maisDe12Text}</div>
                            <div><strong>Meses ativos:</strong> ${c.activeMonths.toFixed(1)} meses</div>
                        </div>
                    </div>
                `;
            }).join('');
            
            summaryHtml = `
                <div class="summary-box">
                    <h4>
                        <span>Resumo do Cliente</span>
                        ${resultLabel}
                    </h4>
                    <div class="summary-grid">
                        <div class="summary-item">
                            <span class="summary-item-label">Status do plano atual</span>
                            <span class="summary-item-value"><span class="status-badge active-plan" style="font-weight: bold; border-radius: 4px; padding: 2px 6px;">Ativo</span></span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-item-label">Planos ativos</span>
                            <span class="summary-item-value">${activePlansCount}</span>
                        </div>
                        <div class="summary-item" style="grid-column: 1 / -1;">
                            <span class="summary-item-label">Histórico Financeiro</span>
                            <span class="summary-item-value">${financeHtml}</span>
                        </div>
                        <div style="grid-column: 1 / -1; margin-top: 12px;">
                            <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 8px; font-weight: 600;">DETALHES DO(S) PLANO(S) ATIVO(S)</div>
                            ${activePlansHtml}
                        </div>
                    </div>
                </div>
            `;
        }
    }
    
    if (data.hasRepique || rules.rule4.triggered) {
        cpfResultCard.classList.add('status-comercial');
        document.getElementById('cpf-icon-warning').classList.remove('hidden');
        cpfResultBadge.textContent = data.hasRepique ? 'Repique Detectado' : 'Alerta Comercial';
        cpfResultBadge.style.background = 'var(--color-danger-bg)';
        cpfResultBadge.style.color = 'var(--color-danger)';
        cpfResultTitle.textContent = 'Restrições Identificadas';
        
        let msg = summaryHtml;
        cpfResultMessage.innerHTML = msg;
    } else {
        cpfResultCard.classList.add('status-apto');
        document.getElementById('cpf-icon-success').classList.remove('hidden');
        cpfResultBadge.textContent = 'Liberado';
        cpfResultBadge.style.background = 'var(--color-success-bg)';
        cpfResultBadge.style.color = 'var(--color-success)';
        cpfResultTitle.textContent = 'Sem Repique';
        
        let msg = summaryHtml;
        cpfResultMessage.innerHTML = msg;
    }
    
    // Populate Checklist UI
    const rule1Text = rules.rule1.triggered 
        ? rules.rule1.reasons.join(' | ') 
        : 'Aprovado. Nenhum cancelamento recente nos últimos 90/120 dias.';
        
    const rule2Text = rules.rule2.triggered 
        ? rules.rule2.reasons.join(' | ') 
        : 'Aprovado. Último contrato com 6 ou mais parcelas pagas.';
        
    const rule3Text = rules.rule3.reasons.length > 0 
        ? rules.rule3.reasons.join(' | ') 
        : 'Aprovado. Sem impeditivos para aproveitamento de carência.';
        
    const rule4Text = rules.rule4.reasons.length > 0 
        ? rules.rule4.reasons.join(' | ') 
        : 'Aprovado. Dentro dos limites e sem indício de débitos persistentes.';
        
    updateChecklistItem('rule-item-1', rules.rule1.triggered, rule1Text);
    updateChecklistItem('rule-item-2', rules.rule2.triggered, rule2Text);
    updateChecklistItem('rule-item-3', rules.rule3.triggered, rule3Text);
    updateChecklistItem('rule-item-4', rules.rule4.triggered, rule4Text);
}


function updateChecklistItem(itemId, isTriggered, detailsText) {
    const item = document.getElementById(itemId);
    const indicator = item.querySelector('.checklist-status-indicator');
    const statusText = item.querySelector('.checklist-result-detail');
    
    if (isTriggered) {
        item.className = 'checklist-item failed';
        indicator.textContent = '✕';
        statusText.textContent = `Resultado: ${detailsText}`;
    } else {
        item.className = 'checklist-item passed';
        indicator.textContent = '✓';
        statusText.textContent = `Resultado: ${detailsText}`;
    }
}

// Generate PDF using html2pdf
async function generatePDFReport() {
    if (!currentCpfReportData) {
        alert("Nenhum relatório carregado para gerar PDF.");
        return;
    }
    
    const element = document.getElementById('pdf-report-content');
    
    // Fill PDF Header info
    const vendedor = localStorage.getItem('vendedor_nome') || 'Não Identificado';
    document.getElementById('pdf-meta-vendedor').textContent = vendedor;
    document.getElementById('pdf-meta-data').textContent = new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'});
    
    element.classList.add('pdf-mode');
    
    // Temporarily replace editable inputs with spans for perfect PDF rendering
    const tempSpans = [];
    element.querySelectorAll('.editable-parcels-input').forEach(input => {
        const val = input.value;
        const span = document.createElement('span');
        span.className = 'pdf-temp-val';
        span.textContent = val;
        span.style.fontWeight = 'bold';
        
        input.style.display = 'none';
        input.parentNode.insertBefore(span, input);
        tempSpans.push({ input, span });
    });
    
    const opt = {
        margin:       10,
        filename:     `qualificacao_repique_${currentCpfReportData.cpf.replace(/\D/g, '')}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    try {
        await html2pdf().set(opt).from(element).save();
    } catch (e) {
        console.error(e);
        alert("Ocorreu um erro ao exportar o PDF: " + e.message);
    } finally {
        element.classList.remove('pdf-mode');
        // Restore original input fields
        tempSpans.forEach(item => {
            item.input.style.display = '';
            if (item.span.parentNode) {
                item.span.parentNode.removeChild(item.span);
            }
        });
    }
}


// Helpers
function formatCNPJ(val) {
    let v = val.replace(/\D/g, '');
    if (v.length <= 14) {
        v = v.replace(/^(\d{2})(\d)/g, '$1.$2');
        v = v.replace(/^(\d{2})\.(\d{3})(\d)/g, '$1.$2.$3');
        v = v.replace(/\.(\d{3})(\d)/g, '.$1/$2');
        v = v.replace(/(\d{4})(\d)/g, '$1-$2');
    }
    return v.substring(0, 18);
}

function cleanCNPJ(val) {
    return val.replace(/\D/g, '').substring(0, 14);
}

function formatCPF(val) {
    let v = val.replace(/\D/g, '');
    if (v.length <= 11) {
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    }
    return v.substring(0, 14);
}

function cleanCPF(val) {
    return val.replace(/\D/g, '').substring(0, 11);
}

function parseDate(dateStr) {
    if (!dateStr || !dateStr.trim()) return null;
    const parts = dateStr.trim().split('/');
    if (parts.length === 3) {
        return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
    }
    return null;
}

function getMonthsBetween(d1, d2) {
    if (!d1 || !d2) return 0;
    let months = (d2.getFullYear() - d1.getFullYear()) * 12;
    months -= d1.getMonth();
    months += d2.getMonth();
    
    const diffDays = d2.getDate() - d1.getDate();
    months += diffDays / 30.0;
    return Math.max(0, months);
}

function parseHapvidaUrl(urlStr) {
    try {
        let url;
        if (!urlStr.startsWith('http://') && !urlStr.startsWith('https://')) {
            url = new URL('https://dummy.com?' + urlStr);
        } else {
            url = new URL(urlStr);
        }
        
        const params = url.searchParams;
        const pIdSessao = params.get('pIdSessao');
        const pCodigoVendedor = params.get('pCodigoVendedor');
        const pNome = params.get('pNome');
        const pNoCache = params.get('pNoCache');
        
        if (pIdSessao || pCodigoVendedor) {
            return {
                pIdSessao: pIdSessao || '',
                pCodigoVendedor: pCodigoVendedor || '105',
                pNome: pNome || 'Corretora Parceira',
                pNoCache: pNoCache || '0830452639'
            };
        }
        return null;
    } catch (e) {
        return null;
    }
}

// 16 seconds rate-limiting check
function checkRateLimit() {
    const lastQueryTime = parseInt(localStorage.getItem('last_query_timestamp') || '0');
    const elapsed = Date.now() - lastQueryTime;
    if (elapsed < 16000) {
        return Math.ceil((16000 - elapsed) / 1000);
    }
    return 0;
}

function updateRateLimitTimestamp() {
    localStorage.setItem('last_query_timestamp', Date.now().toString());
}

function saveCurrentCpfQueryState() {
    if (currentCpfReportData) {
        const targetPlan = cpfPlanoAlvoSelect.value;
        const clientAge = cpfIdadeInput.value ? parseInt(cpfIdadeInput.value) : null;
        localStorage.setItem('last_cpf_query', JSON.stringify({
            cpfInputVal: cpfInput.value.trim(),
            planoAlvo: targetPlan,
            idade: clientAge,
            reportData: currentCpfReportData
        }));
    }
}

function saveCurrentCnpjQueryState(data) {
    if (data) {
        localStorage.setItem('last_cnpj_query', JSON.stringify({
            cnpjInputVal: cnpjInput.value.trim(),
            reportData: data
        }));
    }
}

function restoreLastQueries() {
    // Restore tab
    const activeTab = localStorage.getItem('active_tab');
    if (activeTab === 'cpf') {
        tabCpfBtn.click();
    } else if (activeTab === 'cnpj') {
        tabCnpjBtn.click();
    }
    
    // Restore CPF Query
    const lastCpf = localStorage.getItem('last_cpf_query');
    if (lastCpf) {
        try {
            const data = JSON.parse(lastCpf);
            cpfInput.value = data.cpfInputVal || "";
            cpfPlanoAlvoSelect.value = data.planoAlvo || "PJ";
            cpfIdadeInput.value = data.idade || "";
            
            currentCpfReportData = data.reportData;
            
            updateCpfResultUI();
            renderCpfTableRows(data.planoAlvo, data.idade ? parseInt(data.idade) : null);
            cpfResultCard.classList.remove('hidden');
            btnGeneratePdf.disabled = false;
        } catch(e) {
            console.error("Error restoring last CPF query:", e);
        }
    }
    
    // Restore CNPJ Query
    const lastCnpj = localStorage.getItem('last_cnpj_query');
    if (lastCnpj) {
        try {
            const data = JSON.parse(lastCnpj);
            cnpjInput.value = data.cnpjInputVal || "";
            displayResult(data.reportData);
        } catch(e) {
            console.error("Error restoring last CNPJ query:", e);
        }
    }
}
