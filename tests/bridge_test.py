import http.client
import json
import sys
import threading
import unittest
from pathlib import Path
from unittest.mock import Mock, call, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src import bridge


class BridgeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = bridge.FoliaServer(('127.0.0.1', 0), bridge.Handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, path, length=None):
        conn = http.client.HTTPConnection(*self.server.server_address, timeout=3)
        try:
            if length is None:
                conn.request('GET', path, headers={'Range': 'bytes=2-4'})
            else:
                conn.request('POST', path, b'a=b', {'Content-Length': str(length)})
            response = conn.getresponse()
            return response.status, response.getheader('Content-Range'), response.read()
        finally:
            conn.close()

    @patch.object(bridge.requests, 'post')
    def test_invalid_length(self, post):
        for size, status in [(-1, 400), ('NaN', 400), (16385, 413)]:
            self.assertEqual(self.request('/api/music/search', size)[0], status)
        post.assert_not_called()

    @patch.object(bridge.requests, 'post')
    def test_upstream_failure_then_recovery_for_album(self, post):
        post.side_effect = [bridge.requests.Timeout(), Mock(json=lambda: []), Mock(json=lambda: {'code': 0})]
        for status in (502, 502, 200):
            self.assertEqual(self.request('/api/music/album', 3)[0], status)

    @patch.object(bridge.time, 'sleep')
    @patch.object(bridge.requests, 'post')
    def test_search_recovers_from_upstream_error_or_false_empty(self, post, sleep):
        success = {'code': 0, 'data': {'total': 1, 'list': [{'id': '123'}]}}
        for failure in (
            {'code': -1, 'msg': '搜索失败,请重试'},
            {'code': 0, 'data': {'total': 3287, 'list': []}},
        ):
            with self.subTest(failure=failure):
                post.reset_mock()
                sleep.reset_mock()
                post.side_effect = [Mock(json=lambda: failure), Mock(json=lambda: success)]
                status, _, body = self.request('/api/music/search', 3)
                self.assertEqual(status, 200)
                self.assertEqual(json.loads(body), success)
                self.assertEqual(post.call_count, 2)
                self.assertEqual(post.call_args_list[0], post.call_args_list[1])
                sleep.assert_called_once_with(.35)

    @patch.object(bridge.time, 'sleep')
    @patch.object(bridge.requests, 'post')
    def test_search_returns_clear_error_after_three_attempts(self, post, sleep):
        for failures in (
            [bridge.requests.Timeout(), bridge.requests.ConnectionError(), bridge.requests.Timeout()],
            [Mock(json=lambda: {'code': 0, 'data': {'total': 3287, 'list': []}})] * 3,
        ):
            with self.subTest(failures=failures):
                post.reset_mock()
                sleep.reset_mock()
                post.side_effect = failures
                status, _, body = self.request('/api/music/search', 3)
                self.assertEqual(status, 503)
                self.assertEqual(json.loads(body), {
                    'code': -1, 'msg': '線上音樂搜尋暫時不穩，請稍後再試',
                })
                self.assertEqual(post.call_count, 3)
                self.assertEqual(sleep.call_args_list, [call(.35), call(.65)])

    @patch.object(bridge.time, 'sleep')
    @patch.object(bridge.requests, 'post')
    def test_search_accepts_genuine_empty_results(self, post, sleep):
        result = {'code': 0, 'data': {'total': 0, 'list': []}}
        post.return_value.json.return_value = result
        status, _, body = self.request('/api/music/search', 3)
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), result)
        post.assert_called_once()
        sleep.assert_not_called()

    @patch.object(bridge.requests, 'get')
    def test_audio_ranges(self, get):
        path = '/api/audio?url=https://8.8.8.8/audio'
        source = Mock(status_code=206, is_redirect=False, headers={'Content-Range': 'bytes 2-4/6', 'Content-Length': '3'})
        source.raw.stream.return_value = iter([b'cde'])
        get.return_value = source
        self.assertEqual(self.request(path), (206, 'bytes 2-4/6', b'cde'))
        headers = get.call_args.kwargs['headers']
        self.assertEqual(headers['Range'], 'bytes=2-4')
        self.assertEqual(headers['Accept-Encoding'], 'identity')
        source.raw.stream.assert_called_once_with(65536, decode_content=False)
        source.close.assert_called_once()
        source.status_code = 416
        source.headers = {'Content-Range': 'bytes */6'}
        self.assertEqual(self.request(path), (416, 'bytes */6', b''))
        get.side_effect = ConnectionResetError()
        self.assertEqual(self.request(path)[0], 502)
        self.assertEqual(self.request('/api/health')[0], 200)

    def test_client_abort_is_silent(self):
        for exc in (ConnectionAbortedError, BrokenPipeError, ConnectionResetError):
            handler = bridge.Handler.__new__(bridge.Handler)
            handler.wfile = Mock()
            handler.wfile.write.side_effect = exc()
            handler.send_response = handler.send_header = handler.end_headers = Mock()
            handler.jsonout({'ok': True})
            self.assertTrue(handler.close_connection)
        with patch('http.server.SimpleHTTPRequestHandler.handle', side_effect=ConnectionAbortedError()):
            handler = bridge.Handler.__new__(bridge.Handler)
            handler.handle()
        try:
            raise ConnectionAbortedError()
        except ConnectionAbortedError:
            self.server.handle_error(None, ('127.0.0.1', 0))


if __name__ == '__main__':
    unittest.main()
