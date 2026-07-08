import threading
import time
import urllib.request
import json

# Target local server
URL = "http://localhost:8080/api/login"
NUM_THREADS = 5

def make_request(thread_id):
    payload = {
        "username": "ernan",
        "password": "123"
    }
    data_bytes = json.dumps(payload).encode('utf-8')
    
    start_time = time.time()
    print(f"[Thread-{thread_id}] Enviando requisição de login às {time.strftime('%H:%M:%S', time.localtime(start_time))}")
    
    req = urllib.request.Request(
        URL, 
        data=data_bytes, 
        headers={'Content-Type': 'application/json'}
    )
    
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            res_data = response.read().decode('utf-8')
            end_time = time.time()
            duration = end_time - start_time
            
            data = json.loads(res_data)
            print(f"[Thread-{thread_id}] OK (Resposta em {duration:.3f}s): Logado como {data.get('name')}")
    except Exception as e:
        end_time = time.time()
        duration = end_time - start_time
        print(f"[Thread-{thread_id}] ERRO após {duration:.3f}s: {e}")

if __name__ == "__main__":
    print(f"Iniciando simulação de {NUM_THREADS} acessos simultâneos ao servidor local...")
    threads = []
    
    for i in range(NUM_THREADS):
        t = threading.Thread(target=make_request, args=(i+1,))
        threads.append(t)
        
    start_all = time.time()
    
    # Start all threads immediately
    for t in threads:
        t.start()
        
    # Wait for all threads to finish
    for t in threads:
        t.join()
        
    end_all = time.time()
    print(f"\nSimulação concluída! Tempo total para processar todos os acessos paralelos: {end_all - start_all:.3f} segundos.")
