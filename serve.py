"""Optional local preview server for Dhanajaya Clothy.
Run: python serve.py
Open: http://127.0.0.1:8000
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
server = ThreadingHTTPServer(("127.0.0.1", 8000), SimpleHTTPRequestHandler)
print("Dhanajaya Clothy preview: http://127.0.0.1:8000")
print("Local preview only. Configure Supabase and deploy over HTTPS for online use.")
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\\nServer stopped.")
finally:
    server.server_close()
