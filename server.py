import http.server
import socketserver
import json
import urllib.request
import urllib.parse
import ssl
import re
import os

# Read PORT from environment variable (required by Google Cloud Run)
PORT = int(os.environ.get('PORT', 8080))
PUBLIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public')

# Disable SSL verification for querying external portal
ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify_mode = ssl.CERT_NONE

DEFAULT_VENDEDOR = "295000"
DEFAULT_SENHA = "202020"

# Database files path
USERS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'users.json')

def load_users():
    if not os.path.exists(USERS_FILE):
        default_users = {
            "users": [
                { "username": "ernan", "password": "123", "name": "Ernan Alves", "status": "active" },
                { "username": "vendas", "password": "2026", "name": "Vendas Hapvida", "status": "active" },
                { "username": "admin", "password": "adminpassword2026", "name": "Administrador", "status": "active" }
            ]
        }
        with open(USERS_FILE, 'w', encoding='utf-8') as f:
            json.dump(default_users, f, indent=4, ensure_ascii=False)
        return default_users
    try:
        with open(USERS_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error loading users: {e}")
        return {"users": []}

def authenticate_user(username, password):
    db = load_users()
    for u in db.get("users", []):
        if u.get("username") == username and u.get("password") == password:
            if u.get("status") == "active":
                return True, u.get("name")
            else:
                return False, "BLOCKED"
    return False, "INVALID"

# Initialize users database on load
load_users()

# Global session cache to make consecutive queries fast (< 15 seconds)
CACHED_CORRETOR_COOKIES = None

def extract_input_value(html, input_name):
    pattern = r'<input[^>]+name=["\']?' + re.escape(input_name) + r'["\']?[^>]*>'
    tag_match = re.search(pattern, html, re.IGNORECASE)
    if tag_match:
        tag_content = tag_match.group(0)
        val_match = re.search(r'value=["\']?([^"\']*)["\']?', tag_content, re.IGNORECASE)
        if val_match:
            return val_match.group(1).strip()
    return ""

def analyze_hapvida_html(html):
    # Extract alert/error messages in red font
    alert_message = ""
    font_matches = re.findall(r'<font[^>]*color=["\']?#FF0000["\']?[^>]*>(.*?)</font>', html, re.DOTALL | re.IGNORECASE)
    
    for match in font_matches:
        clean_text = re.sub(r'<[^>]+>', ' ', match)
        clean_text = ' '.join(clean_text.split()).strip()
        if clean_text:
            alert_message = clean_text
            break
            
    if not alert_message:
        raw_text_match = re.search(r'ATEN[ÇC][ÃA]O:[^<]+', html, re.IGNORECASE)
        if raw_text_match:
            alert_message = ' '.join(raw_text_match.group(0).split()).strip()

    if "1.DADOS EMPRESA" not in html:
        if alert_message:
            return {
                "success": True,
                "status": "VERIFICAR_COMERCIAL",
                "message": alert_message,
                "razao_social": "",
                "nome_fantasia": "",
                "cnpj": ""
            }
        return {
            "success": True,
            "status": "SESSAO_EXPIRADA",
            "message": "A sessão do portal Hapvida expirou ou é inválida.",
            "razao_social": "",
            "nome_fantasia": "",
            "cnpj": ""
        }
    
    razao_social = extract_input_value(html, "pRAZAO_SOCIAL")
    nome_fantasia = extract_input_value(html, "pNM_FANTASIA")
    cnpj = extract_input_value(html, "pCGC")
    
    if alert_message:
        return {
            "success": True,
            "status": "VERIFICAR_COMERCIAL",
            "message": alert_message,
            "razao_social": razao_social,
            "nome_fantasia": nome_fantasia,
            "cnpj": cnpj
        }
    else:
        return {
            "success": True,
            "status": "APTO_PARA_VENDA",
            "message": "Empresa apta para venda. Sem restrições cadastrais no sistema.",
            "razao_social": razao_social,
            "nome_fantasia": nome_fantasia,
            "cnpj": cnpj
        }

def perform_login(vendedor, senha):
    print(f"[Autologin] Tentando login automático para vendedor: {vendedor}...")
    login_url = "https://webhap.hapvida.com.br/pls/webhap/webNewCadastroEmpresa.loginValidacao"
    data = {
        "pCodigoVendedor": vendedor,
        "pSenha": senha
    }
    encoded_data = urllib.parse.urlencode(data).encode('utf-8')
    req = urllib.request.Request(
        login_url,
        data=encoded_data,
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    )
    
    try:
        with urllib.request.urlopen(req, context=ssl_context, timeout=10) as response:
            final_url = response.url
            url_parsed = urllib.parse.urlparse(final_url)
            params = urllib.parse.parse_qs(url_parsed.query)
            
            pIdSessao = params.get('pIdSessao', [''])[0]
            pNoCache = params.get('pNoCache', [''])[0]
            pNome = params.get('pNome', [''])[0]
            pCodigoVendedor = params.get('pCodigoVendedor', [''])[0]
            
            if pIdSessao:
                print(f"[Autologin] Sucesso! Nova sessão: {pIdSessao[:10]}...")
                return {
                    "pIdSessao": pIdSessao,
                    "pNoCache": pNoCache,
                    "pNome": pNome,
                    "pCodigoVendedor": pCodigoVendedor
                }
    except Exception as e:
        print(f"[Autologin] Erro durante o login: {e}")
    return None

def query_hapvida(cnpj, pIdSessao, pCodigoVendedor, pNome, pNoCache):
    encoded_name = urllib.parse.quote_plus(pNome)
    url = (
        f"https://webhap.hapvida.com.br/pls/webhap/webNewCadastroEmpresa.InclusaoEmpresaFicha"
        f"?pIdSessao={pIdSessao}&pNoCache={pNoCache}&pCodigoVendedor={pCodigoVendedor}"
        f"&pNome={encoded_name}&pCGC={cnpj}"
    )
    
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
    )
    
    with urllib.request.urlopen(req, context=ssl_context, timeout=15) as response:
        html_content = response.read().decode('latin-1')
        return html_content

def perform_corretor_login(username, password):
    url = "https://www.hapvida.com.br/corretor/"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,pt-BR;q=0.8,pt;q=0.7',
    }
    try:
        # GET main page
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, context=ssl_context, timeout=6) as response:
            body = response.read().decode('utf-8', errors='replace')
            page_url = response.url
            action_match = re.search(r'<form[^>]+action=["\']([^"\']+)["\']', body, re.IGNORECASE)
            if not action_match:
                return None
            action_url = urllib.parse.urljoin(page_url, action_match.group(1))
            viewstate_match = re.search(r'name=["\']javax\.faces\.ViewState["\'][^>]*value=["\']([^"\']+)["\']', body)
            if not viewstate_match:
                return None
            viewstate = viewstate_match.group(1)
            set_cookies = response.info().get_all('Set-Cookie')

            cookies = {}
            for sc in set_cookies or []:
                parts = sc.split(';')
                if parts:
                    name_val = parts[0].split('=', 1)
                    if len(name_val) == 2:
                        cookies[name_val[0].strip()] = name_val[1].strip()
            cookie_header = "; ".join([f"{k}={v}" for k, v in cookies.items()])

        # POST login credentials
        post_data = {
            'login_form': 'login_form',
            'login_form:username': username,
            'login_form:password': password,
            'login_form:j_idt11': 'Entrar',
            'javax.faces.ViewState': viewstate
        }
        encoded_data = urllib.parse.urlencode(post_data).encode('utf-8')
        post_headers = {
            'User-Agent': headers['User-Agent'],
            'Accept': headers['Accept'],
            'Accept-Language': headers['Accept-Language'],
            'Content-Type': 'application/x-www-form-urlencoded',
            'Origin': 'https://www.hapvida.com.br',
            'Referer': page_url,
            'Cookie': cookie_header
        }
        post_req = urllib.request.Request(action_url, data=encoded_data, headers=post_headers)
        with urllib.request.urlopen(post_req, context=ssl_context, timeout=6) as response:
            post_set_cookies = response.info().get_all('Set-Cookie')
            for sc in post_set_cookies or []:
                parts = sc.split(';')
                if parts:
                    name_val = parts[0].split('=', 1)
                    if len(name_val) == 2:
                        cookies[name_val[0].strip()] = name_val[1].strip()
            cookie_header = "; ".join([f"{k}={v}" for k, v in cookies.items()])
            return cookie_header
    except Exception as e:
        print(f"[CorretorLogin] Erro durante o login: {e}")
        return None

def query_corretor_cpf(cpf, cookie_header):
    client_url = "https://www.hapvida.com.br/corretor/pages/consulta/consulta_cliente.faces"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,pt-BR;q=0.8,pt;q=0.7',
        'Cookie': cookie_header
    }
    try:
        # GET page to obtain ViewState
        get_req = urllib.request.Request(client_url, headers=headers)
        with urllib.request.urlopen(get_req, context=ssl_context, timeout=6) as response:
            client_body = response.read().decode('utf-8', errors='replace')
            viewstate_match = re.search(r'name=["\']javax\.faces\.ViewState["\'][^>]*value=["\']([^"\']+)["\']', client_body)
            if not viewstate_match:
                return "SESSAO_EXPIRADA", ""
            viewstate = viewstate_match.group(1)

        # POST Search with CPF
        # Use current date as dataInicio default if needed (Hapvida default is current date)
        search_data = {
            'formulario_busca': 'formulario_busca',
            'formulario_busca:j_idt26': cpf,
            'formulario_busca:j_idt29': '',
            'formulario_busca:dataInicio': '30/06/2026',
            'formulario_busca:btnPesquisa': 'Pesquisar',
            'javax.faces.ViewState': viewstate
        }
        encoded_search = urllib.parse.urlencode(search_data).encode('utf-8')
        search_headers = {
            **headers,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Origin': 'https://www.hapvida.com.br',
            'Referer': client_url
        }
        search_req = urllib.request.Request(client_url, data=encoded_search, headers=search_headers)
        with urllib.request.urlopen(search_req, context=ssl_context, timeout=6) as response:
            search_body = response.read().decode('utf-8', errors='replace')
            return "SUCCESS", search_body
    except Exception as e:
        return f"ERROR: {e}", ""

def parse_client_contracts(html):
    if "dialogoConfirmacaoSair" not in html and "Pesquisa de Clientes" not in html:
        return None  # Session expired
    
    tbody_match = re.search(r'<tbody[^>]*>(.*?)</tbody>', html, re.DOTALL | re.IGNORECASE)
    if not tbody_match:
        return []
    
    tbody_content = tbody_match.group(1)
    rows = re.findall(r'<tr[^>]*>(.*?)</tr>', tbody_content, re.DOTALL | re.IGNORECASE)
    contracts = []
    
    for row in rows:
        cols = re.findall(r'<td[^>]*>(.*?)</td>', row, re.DOTALL | re.IGNORECASE)
        if len(cols) >= 8:
            cleaned_cols = []
            for col in cols:
                val = re.sub(r'<[^>]+>', ' ', col)
                val = ' '.join(val.split()).strip()
                cleaned_cols.append(val)
                
            contracts.append({
                "nome": cleaned_cols[0],
                "cpf": cleaned_cols[1],
                "contrato": cleaned_cols[2],
                "codigo_usuario": cleaned_cols[3],
                "plano": cleaned_cols[4],
                "inicio": cleaned_cols[5],
                "cancelamento": cleaned_cols[6],
                "motivo_cancelamento": cleaned_cols[7]
            })
            
    return contracts

def extract_birthdate_from_pdf(pdf_bytes):
    try:
        import zlib
        # PDF streams are enclosed between 'stream' and 'endstream'
        stream_pattern = re.compile(b'stream\r?\n(.*?)\r?\nendstream', re.DOTALL)
        streams = stream_pattern.findall(pdf_bytes)
        
        text_blocks = []
        for s in streams:
            try:
                decompressed = zlib.decompress(s)
                stream_text = decompressed.decode('latin-1', errors='replace')
            except Exception:
                try:
                    stream_text = s.decode('latin-1', errors='replace')
                except Exception:
                    stream_text = ""
                    
            blocks = re.findall(r'\((.*?)\)Tj', stream_text)
            text_blocks.extend(blocks)
            
        cleaned_text = "\n".join(text_blocks)
        
        # Search for: beneficiary_code birth_date gender
        # e.g., 08SCA000367001 \n 04/05/1981 \n F
        nasc_match = re.search(
            r'([A-Z0-9]{11,15})\s*\n\s*(\d{2}/\d{2}/\d{4})\s*\n\s*([F|M])\b', 
            cleaned_text, 
            re.IGNORECASE
        )
        if nasc_match:
            return nasc_match.group(2)
    except Exception as e:
        print(f"[PDF Scraper] Error extracting birthdate: {e}")
    return ""


class HapvidaProxyHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = super().translate_path(path)
        rel_path = os.path.relpath(path, os.getcwd())
        return os.path.join(PUBLIC_DIR, rel_path)

    def do_POST(self):
        if self.path == '/api/login':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            try:
                params = json.loads(post_data.decode('utf-8'))
                username = params.get('username', '').strip().lower()
                password = params.get('password', '').strip()
                
                success, result = authenticate_user(username, password)
                if success:
                    self.send_json_response(200, {
                        "success": True,
                        "username": username,
                        "name": result
                    })
                else:
                    message = "Usuário ou senha incorretos."
                    if result == "BLOCKED":
                        message = "Seu acesso está bloqueado pelo administrador."
                    self.send_json_response(401, {
                        "success": False,
                        "message": message
                    })
            except Exception as e:
                self.send_json_response(500, {
                    "success": False,
                    "message": f"Erro interno ao realizar login: {str(e)}"
                })
            return

        elif self.path == '/api/consultar':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                params = json.loads(post_data.decode('utf-8'))
                username = params.get('username', '').strip().lower()
                password = params.get('password', '').strip()
                
                # Check application authorization
                success, auth_msg = authenticate_user(username, password)
                if not success:
                    self.send_json_response(401, {
                        "success": False, 
                        "status": "AUTH_ERROR", 
                        "message": "Acesso negado. Usuário bloqueado." if auth_msg == "BLOCKED" else "Sessão expirada. Faça login novamente."
                    })
                    return
                
                cnpj = params.get('cnpj', '').strip()
                pIdSessao = params.get('pIdSessao', '').strip()
                pCodigoVendedor = params.get('pCodigoVendedor', '').strip()
                pNome = params.get('pNome', '').strip()
                pNoCache = params.get('pNoCache', '').strip()
                pSenha = params.get('pSenha', '').strip()
                
                if not pSenha and pCodigoVendedor == DEFAULT_VENDEDOR:
                    pSenha = DEFAULT_SENHA
                elif not pSenha:
                    pSenha = DEFAULT_SENHA
                
                if not cnpj:
                    self.send_json_response(400, {"success": False, "message": "CNPJ é obrigatório."})
                    return
                
                print(f"Consultando CNPJ: {cnpj} (Usuário: {username})...")
                
                # 1. First attempt
                html = query_hapvida(cnpj, pIdSessao, pCodigoVendedor, pNome, pNoCache)
                result = analyze_hapvida_html(html)
                
                # 2. Re-login if session expired
                if result["status"] == "SESSAO_EXPIRADA" and pSenha:
                    new_session = perform_login(pCodigoVendedor or DEFAULT_VENDEDOR, pSenha)
                    if new_session:
                        print(f"Reconsultando CNPJ {cnpj} com nova sessão...")
                        html = query_hapvida(
                            cnpj, 
                            new_session["pIdSessao"], 
                            new_session["pCodigoVendedor"], 
                            new_session["pNome"], 
                            new_session["pNoCache"]
                        )
                        result = analyze_hapvida_html(html)
                        result["new_session"] = new_session
                        result["message"] = result["message"] + " (Sessão renovada automaticamente)"
                
                self.send_json_response(200, result)
                
            except Exception as e:
                self.send_json_response(500, {
                    "success": False, 
                    "message": f"Erro interno ao consultar o portal Hapvida: {str(e)}"
                })
        
        elif self.path == '/api/consultar_cpf':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                params = json.loads(post_data.decode('utf-8'))
                username = params.get('username', '').strip().lower()
                password = params.get('password', '').strip()
                
                # Check application authorization
                success, auth_msg = authenticate_user(username, password)
                if not success:
                    self.send_json_response(401, {
                        "success": False, 
                        "status": "AUTH_ERROR", 
                        "message": "Acesso negado. Usuário bloqueado." if auth_msg == "BLOCKED" else "Sessão expirada. Faça login novamente."
                    })
                    return
                
                cpf = params.get('cpf', '').strip()
                session_cookies = params.get('sessionCookies', '').strip()
                pCodigoVendedor = params.get('pCodigoVendedor', '').strip()
                pSenha = params.get('pSenha', '').strip()
                
                if not pCodigoVendedor:
                    pCodigoVendedor = DEFAULT_VENDEDOR
                if not pSenha:
                    pSenha = DEFAULT_SENHA
                
                if not cpf:
                    self.send_json_response(400, {"success": False, "message": "CPF é obrigatório."})
                    return
                
                print(f"Consultando CPF: {cpf} (Usuário: {username})...")
                
                global CACHED_CORRETOR_COOKIES
                cookie_header = session_cookies or CACHED_CORRETOR_COOKIES
                login_performed = False
                new_cookie_header = None
                
                # If no session cookies provided or cached, perform login first
                if not cookie_header:
                    cookie_header = perform_corretor_login(pCodigoVendedor, pSenha)
                    login_performed = True
                    if cookie_header:
                        CACHED_CORRETOR_COOKIES = cookie_header
                        new_cookie_header = cookie_header
                    
                if not cookie_header:
                    self.send_json_response(500, {
                        "success": False,
                        "message": "Não foi possível autenticar no portal Hapvida."
                    })
                    return
                
                # Query the CPF
                status, html = query_corretor_cpf(cpf, cookie_header)
                
                # Debug save HTML to file
                try:
                    with open(r"C:\Users\NEW\.gemini\antigravity\scratch\cnpj_checker_hapvida\scratch\last_cpf_response.html", "w", encoding="utf-8") as f:
                        f.write(html)
                except Exception as e:
                    print(f"[Debug] Failed to save HTML: {e}")
                
                # If session is expired, perform login and try again
                if status == "SESSAO_EXPIRADA" and not login_performed:
                    print(f"Sessão expirada para CPF {cpf}. Renovando sessão...")
                    cookie_header = perform_corretor_login(pCodigoVendedor, pSenha)
                    if cookie_header:
                        CACHED_CORRETOR_COOKIES = cookie_header
                        new_cookie_header = cookie_header
                        status, html = query_corretor_cpf(cpf, cookie_header)
                
                if status != "SUCCESS":
                    self.send_json_response(500, {
                        "success": False,
                        "message": f"Erro ao consultar CPF no Hapvida: {status}"
                    })
                    return
                
                contracts = parse_client_contracts(html)
                if contracts is None: # Double check expiration
                    # Try login once more
                    cookie_header = perform_corretor_login(pCodigoVendedor, pSenha)
                    if cookie_header:
                        CACHED_CORRETOR_COOKIES = cookie_header
                        new_cookie_header = cookie_header
                        status, html = query_corretor_cpf(cpf, cookie_header)
                        contracts = parse_client_contracts(html)
                
                if contracts is None:
                    self.send_json_response(401, {
                        "success": False,
                        "status": "SESSAO_EXPIRADA",
                        "message": "A sessão do portal Hapvida expirou ou é inválida."
                    })
                    return
                
                # Try to extract date of birth from the PDF report (Primary)
                data_nascimento = ""
                try:
                    viewstate_match = re.search(r'name=["\']javax\.faces\.ViewState["\'][^>]*value=["\']([^"\']+)["\']', html)
                    if viewstate_match:
                        viewstate = viewstate_match.group(1)
                        from datetime import datetime
                        current_date_str = datetime.now().strftime("%d/%m/%Y")
                        
                        pdf_data = {
                            'formulario_busca': 'formulario_busca',
                            'formulario_busca:j_idt26': cpf,
                            'formulario_busca:j_idt29': '',
                            'formulario_busca:dataInicio': current_date_str,
                            'formulario_busca:j_idt35': 'formulario_busca:j_idt35',
                            'javax.faces.ViewState': viewstate
                        }
                        encoded_pdf = urllib.parse.urlencode(pdf_data).encode('utf-8')
                        
                        client_url = "https://www.hapvida.com.br/corretor/pages/consulta/consulta_cliente.faces"
                        pdf_headers = {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                            'Cookie': cookie_header,
                            'Content-Type': 'application/x-www-form-urlencoded',
                            'Referer': client_url
                        }
                        
                        pdf_req = urllib.request.Request(client_url, data=encoded_pdf, headers=pdf_headers)
                        with urllib.request.urlopen(pdf_req, context=ssl_context, timeout=8) as pdf_response:
                            pdf_bytes = pdf_response.read()
                            if 'pdf' in pdf_response.headers.get('Content-Type', '').lower():
                                data_nascimento = extract_birthdate_from_pdf(pdf_bytes)
                except Exception as pdf_ex:
                    print(f"[PDF Scraper] Failed to fetch/parse PDF: {pdf_ex}")
                
                # Fallback to HTML scraping if PDF failed or was empty
                if not data_nascimento:
                    plain_text = re.sub(r'<[^>]+>', ' ', html)
                    plain_text = ' '.join(plain_text.split())
                    nasc_match = re.search(r'(?:nascimento|nasc\w*|data\s*de\s*nasc\w*|dt\s*\.?\s*nasc\w*)\s*:?\s*(\d{2}/\d{2}/\d{4})', plain_text, re.IGNORECASE)
                    if nasc_match:
                        data_nascimento = nasc_match.group(1)

                self.send_json_response(200, {
                    "success": True,
                    "contracts": contracts,
                    "data_nascimento": data_nascimento,
                    "new_session_cookies": new_cookie_header or CACHED_CORRETOR_COOKIES
                })

                
            except Exception as e:
                self.send_json_response(500, {
                    "success": False, 
                    "message": f"Erro interno ao consultar CPF no portal Hapvida: {str(e)}"
                })
        else:
            self.send_error(404, "Not Found")

    def send_json_response(self, status_code, data):
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True

if __name__ == '__main__':
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    handler = HapvidaProxyHandler
    
    # Allow binding to all interfaces and custom port (important for Docker/Cloud Run)
    with ThreadedTCPServer(("0.0.0.0", PORT), handler) as httpd:
        print(f"Servidor rodando concorrentemente na porta {PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nEncerrando o servidor...")
