"""web-build 폴더를 이 컴퓨터에서만 열리는 주소로 띄운다. 사용법: serve-web.py [포트]"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Server(ThreadingHTTPServer):
    # 기본값 5로는 글꼴과 이미지를 동시에 요청할 때 연결이 끊길 수 있다.
    request_queue_size = 128


port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
root = Path(__file__).resolve().parent.parent / 'web-build'
print(f'http://127.0.0.1:{port}', flush=True)
try:
    Server(('127.0.0.1', port), partial(SimpleHTTPRequestHandler, directory=root)).serve_forever()
except KeyboardInterrupt:
    pass
