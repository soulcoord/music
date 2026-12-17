import html as htmlmod
import json
import ipaddress
import socket
import sys
import os
import re
import threading
import time
import webbrowser
import argparse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse, urljoin

import requests

MUSIC_API = "https://flac.music.hi.cn/ajax.php"
PORT = 8765
VERSION = 15
BUILD = 'listening-room-1.0'
ROOT = Path(os.environ.get("PLAYER_ROOT", Path.cwd())).resolve()
SEARCH_RETRY_DELAYS = (0, .35, .65)
SEARCH_UNAVAILABLE = '線上音樂搜尋暫時不穩，請稍後再試'

session = requests.Session()
session.headers.update({
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/154.0.0.0 Safari/537.36",
    "Accept-Language": "zh-TW,zh;q=0.9,zh-CN;q=0.8,en;q=0.7",
})

def _art_norm(value):
    value = htmlmod.unescape(value or "").lower().strip()
    # Remove common edition/remix decorations for safer catalogue matching.
    value = re.sub(r"[\(\[（【][^\)\]）】]*(?:remix|mix|version|live|伴奏|翻唱|cover|feat\.?|ft\.?)[^\)\]）】]*[\)\]）】]", " ", value, flags=re.I)
    value = re.sub(r"[^0-9a-z\u3400-\u9fff]+", "", value, flags=re.I)
    return value


def _art_score(title, author, item):
    target_title = _art_norm(title)
    target_artist = _art_norm(author)
    cand_title = _art_norm(item.get("trackName") or "")
    cand_artist = _art_norm(item.get("artistName") or "")
    if not target_title or not cand_title:
        return -999

    score = 0
    if target_title == cand_title:
        score += 16
    elif target_title in cand_title or cand_title in target_title:
        score += 9
    else:
        # Conservative fuzzy-ish overlap without external dependencies.
        common = len(set(target_title) & set(cand_title))
        denom = max(1, len(set(target_title)))
        ratio = common / denom
        if ratio >= .75:
            score += 5
        elif ratio >= .55:
            score += 2
        else:
            score -= 5

    if target_artist and cand_artist:
        if target_artist == cand_artist:
            score += 8
        elif target_artist in cand_artist or cand_artist in target_artist:
            score += 5
        else:
            artist_common = len(set(target_artist) & set(cand_artist)) / max(1, len(set(target_artist)))
            if artist_common >= .6:
                score += 2
            else:
                score -= 8

    if item.get("artworkUrl100"):
        score += 1
    return score


def _apple_art_to_hd(url):
    if not url:
        return None
    # Apple artwork URLs usually end in /100x100bb.jpg. 1200 keeps large poster walls crisp.
    url = re.sub(r"/\d+x\d+bb(?:-[^./]+)?\.(jpg|jpeg|png|webp)$", r"/1200x1200bb.\1", url, flags=re.I)
    url = re.sub(r"/\d+x\d+bb\.", "/1200x1200bb.", url, flags=re.I)
    url = url.replace("100x100bb", "1200x1200bb")
    return url


def find_hd_artwork(title, author):
    title = (title or "").strip()
    author = (author or "").strip()
    if not title:
        return None
    term = " ".join(x for x in (title, author) if x)
    best = None
    best_score = -999
    # TW/HK covers Chinese catalogue well; US is a useful fallback for international tracks.
    for country in ("TW", "HK", "US"):
        try:
            r = session.get(
                "https://itunes.apple.com/search",
                params={"term": term, "country": country, "media": "music", "entity": "song", "limit": 18},
                timeout=10,
            )
            if not r.ok:
                continue
            for item in (r.json().get("results") or []):
                score = _art_score(title, author, item)
                if score > best_score:
                    best_score = score
                    best = item
            # Exact/near-exact result is good enough; avoid unnecessary regions.
            if best_score >= 20:
                break
        except Exception as e:
            print("[artwork lookup]", country, repr(e))

    if best_score < 12 or not best:
        return None
    return _apple_art_to_hd(best.get("artworkUrl100"))

# Browser aborted the request (tab closed, fetch cancelled): not an error.
CLIENT_GONE = (BrokenPipeError, ConnectionAbortedError, ConnectionResetError)


def request_music(action, data, timeout=10):
    response = requests.post(MUSIC_API, params={'act': action}, data=data, timeout=timeout)
    response.raise_for_status()
    result = response.json()
    if not isinstance(result, dict) or 'code' not in result:
        raise ValueError('Malformed upstream response')
    return result


def search_music(data):
    for delay in SEARCH_RETRY_DELAYS:
        if delay:
            time.sleep(delay)
        try:
            result = request_music('search', data, timeout=(3, 7))
            if result['code'] != 0:
                raise ValueError(f"Upstream search code: {result['code']}")
            payload = result.get('data')
            if not isinstance(payload, dict) or not isinstance(payload.get('list'), list):
                raise ValueError('Malformed upstream search results')
            if not payload['list'] and float(payload.get('total') or 0) > 0:
                raise ValueError('Upstream search returned an empty list with a positive total')
            return result
        except requests.HTTPError as error:
            print('[music search]', error)
            if error.response is None or not 500 <= error.response.status_code < 600:
                break
        except (requests.RequestException, TypeError, ValueError) as error:
            print('[music search]', type(error).__name__, str(error))
    return None


class Handler(SimpleHTTPRequestHandler):
    def stream_audio(self, url):
        """Same-origin analysis transport. Preserve Range and validate redirects."""
        upstream = None
        started = False
        try:
            headers = {'User-Agent': session.headers['User-Agent'], 'Accept-Encoding': 'identity'}
            byte_range = self.headers.get('Range', '')
            if re.fullmatch(r'bytes=(?:\d+-\d*|-\d+)', byte_range):
                headers['Range'] = byte_range
            for _ in range(6):
                parsed = urlparse(url)
                if parsed.scheme not in ('http', 'https') or not parsed.hostname or parsed.username or parsed.password:
                    raise ValueError('invalid audio URL')
                addresses = socket.getaddrinfo(parsed.hostname, parsed.port or (443 if parsed.scheme == 'https' else 80))
                if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
                    raise ValueError('audio host must be public')
                upstream = requests.get(url, headers=headers, stream=True, timeout=(12, 30), allow_redirects=False)
                if upstream.is_redirect:
                    url = urljoin(url, upstream.headers['Location'])
                    upstream.close()
                    continue
                break
            else:
                raise ValueError('too many audio redirects')
            if upstream.status_code == 416:
                self.send_response(416)
                if 'Content-Range' in upstream.headers:
                    self.send_header('Content-Range', upstream.headers['Content-Range'])
                self.send_header('Content-Length', '0')
                self.end_headers()
                return
            upstream.raise_for_status()
            self.send_response(upstream.status_code)
            for name in ('Content-Type', 'Content-Length', 'Content-Encoding', 'Content-Range', 'Accept-Ranges'):
                value = upstream.headers.get(name)
                if value:
                    self.send_header(name, value)
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            started = True
            for chunk in upstream.raw.stream(65536, decode_content=False):
                if chunk:
                    self.wfile.write(chunk)
        except Exception as e:
            if not started:
                self.jsonout({'ok': False, 'error': str(e)}, 502)
            else:
                self.close_connection = True
        finally:
            if upstream is not None:
                upstream.close()

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def jsonout(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except CLIENT_GONE:
            self.close_connection = True

    def handle(self):
        try:
            super().handle()
        except CLIENT_GONE:
            self.close_connection = True

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == '/api/audio':
            self.stream_audio(parse_qs(u.query).get('url', [''])[0])
            return
        if u.path == "/api/artwork":
            try:
                qs = parse_qs(u.query)
                title = qs.get("title", [""])[0]
                artist = qs.get("artist", [""])[0]
                cover = find_hd_artwork(title, artist)
                self.jsonout({"ok": True, "cover": cover})
            except Exception as e:
                print("[artwork ERROR]", type(e).__name__, str(e))
                self.jsonout({"ok": False, "error": str(e)}, 500)
            return

        if u.path in ("/health", "/api/health"):
            self.jsonout({"ok": True, "app": "folia", "version": VERSION, "build": BUILD, "audioProxy": True, "artwork": True, "search": True, "root": str(ROOT)})
            return

        super().do_GET()

    def do_POST(self):
        action = urlparse(self.path).path.removeprefix('/api/music/')
        if action not in ('search', 'album', 'getUrl', 'getLyric') or urlparse(self.path).path != '/api/music/' + action:
            self.send_error(404)
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 16384:
                self.close_connection = True
                self.jsonout({'code': -1, 'msg': 'Invalid body length'}, 413 if length > 16384 else 400)
                return
            self.connection.settimeout(12)
            raw = self.rfile.read(length)
            if len(raw) != length:
                raise ValueError('Incomplete request')
            values = parse_qs(raw.decode('utf-8'), keep_blank_values=True)
        except (ValueError, TimeoutError):
            self.close_connection = True
            self.jsonout({'code': -1, 'msg': 'Invalid request'}, 400)
            return
        allowed = ('keyword', 'page', 'size') if action == 'search' else (('id',) if action == 'album' else (('songid', 'time', 'sign') if action == 'getLyric' else ('songid', 'format', 'bitrate', 'time', 'sign')))
        data = {key: values.get(key, [''])[0] for key in allowed}
        data['platform'] = 'kuwo'
        if action == 'search':
            result = search_music(data)
            if result is None:
                self.jsonout({'code': -1, 'msg': SEARCH_UNAVAILABLE}, 503)
            else:
                self.jsonout(result)
            return
        try:
            result = request_music(action, data)
        except Exception as error:
            print('[music bridge]', type(error).__name__, str(error))
            self.jsonout({'code': -1, 'msg': 'Music service unavailable'}, 502)
            return
        self.jsonout(result)

class FoliaServer(ThreadingHTTPServer):
    allow_reuse_address = False
    daemon_threads = True
    def handle_error(self, request, client_address):
        if isinstance(sys.exc_info()[1], CLIENT_GONE):
            return
        super().handle_error(request, client_address)
    def server_bind(self):
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

def run(port=PORT, open_browser=True):
    os.chdir(ROOT)
    base = f'http://127.0.0.1:{port}'
    try:
        existing = requests.get(base + '/api/health', timeout=1).json()
    except (requests.RequestException, ValueError):
        existing = None
    if existing:
        if (isinstance(existing, dict) and existing.get('app') == 'folia'
                and existing.get('version') == VERSION and existing.get('build') == BUILD
                and existing.get('root') == str(ROOT)):
            print('Folia Bridge is already ready:', base)
            if open_browser:
                webbrowser.open((ROOT / 'player.html').as_uri())
            return 0
        print('A different or older Bridge is using this port. Close its window, then run start_player.bat again.')
        return 1
    try:
        server = FoliaServer(('127.0.0.1', port), Handler)
    except OSError as error:
        print('Cannot start Folia Bridge:', error)
        print('Close the old Bridge window before restarting start_player.bat.')
        return 1
    worker = threading.Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        for _ in range(30):
            try:
                health = requests.get(base + '/api/health', timeout=.5).json()
                if isinstance(health, dict) and health.get('build') == BUILD and health.get('version') == VERSION and health.get('audioProxy'):
                    break
            except (requests.RequestException, ValueError):
                pass
            time.sleep(.1)
        else:
            raise RuntimeError('Bridge health check failed')
        print('Folia Bridge ready:', base)
        print('Keep this window open for online music and audio analysis.')
        if open_browser:
            webbrowser.open((ROOT / 'player.html').as_uri())
        while worker.is_alive():
            worker.join(.5)
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        server.server_close()
    return 0

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Folia local music bridge')
    parser.add_argument('--port', type=int, default=PORT)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    raise SystemExit(run(args.port, not args.no_browser))
