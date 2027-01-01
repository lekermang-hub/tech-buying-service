"""Поведенческие проверки MAX-бота без живой базы и без живого MAX."""
import hashlib
import hmac
import importlib.util
import os
import sys
import unittest
from unittest import mock

ROOT = os.path.dirname(__file__)
psycopg2 = mock.MagicMock()
sys.modules.setdefault('psycopg2', psycopg2)
sys.modules.setdefault('psycopg2.extras', mock.MagicMock())
spec = importlib.util.spec_from_file_location('max_bot_index', os.path.join(ROOT, 'index.py'))
bot = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bot)


def contact_payload(phone='79990001122', user_id=42):
    vcf = f'BEGIN:VCARD\r\nTEL:{phone}\r\nFN:Ivan\r\nEND:VCARD\r\n'
    digest = hmac.new(b'bot-token', vcf.encode(), hashlib.sha256).hexdigest()
    return {'vcf_info': vcf, 'hash': digest, 'max_info': {'user_id': user_id}}


class FakeCursor:
    def __init__(self, store):
        self.store = store
        self.rowcount = 0
        self._row = None

    def execute(self, sql, params=None):
        sql_n = ' '.join(sql.split())
        if sql_n.startswith('UPDATE') and 'pchat_clients' in sql_n:
            phone, user_id, phone_again = params
            taken = any(row['phone'] == phone_again and row['max_user_id'] != user_id for row in self.store)
            mine = next((row for row in self.store if row['max_user_id'] == user_id), None)
            if mine and not taken:
                mine['phone'] = phone
                self.rowcount = 1
            else:
                self.rowcount = 0
            return
        if sql_n.startswith('SELECT 1 FROM') and 'pchat_clients' in sql_n:
            phone, user_id = params
            self._row = (1,) if any(row['phone'] == phone and row['max_user_id'] != user_id for row in self.store) else None
            return
        if isinstance(self.store, dict) and 'max_webhook_seen' in sql_n:
            if sql_n.startswith('CREATE') or sql_n.startswith('ALTER'):
                self.rowcount = 0
                return
            if sql_n.startswith('INSERT'):
                key, token = params
                if key in self.store:
                    self.rowcount = 0
                else:
                    self.store[key] = {'status': 'pending', 'attempt': params[1] if len(params) > 1 else ''}
                    self.rowcount = 1
                return
            if sql_n.startswith('SELECT status'):
                row = self.store.get(params[0])
                self._row = (row['status'],) if row else None
                self.rowcount = 1 if row else 0
                return
            if sql_n.startswith('UPDATE') and "status='done'" in sql_n:
                row = self.store.get(params[0])
                attempt = params[1] if len(params) > 1 else None
                if row and row.get('status') == 'pending' and (attempt is None or row.get('attempt') == attempt):
                    row['status'] = 'done'
                    self.rowcount = 1
                else:
                    self.rowcount = 0
                return
            if sql_n.startswith('UPDATE') and "status='pending'" in sql_n:
                row = self.store.get(params[1] if len(params) > 1 else params[0])
                if row and row.get('status') == 'pending' and row.get('stale'):
                    row['attempt'] = params[0]
                    row['stale'] = False
                    self.rowcount = 1
                else:
                    self.rowcount = 0
                return
            if sql_n.startswith('UPDATE'):
                self.rowcount = 0
                return
            if sql_n.startswith('DELETE'):
                row = self.store.get(params[0])
                attempt = params[1] if len(params) > 1 else None
                if row and row.get('status') == 'pending' and (attempt is None or row.get('attempt') == attempt):
                    del self.store[params[0]]
                    self.rowcount = 1
                else:
                    self.rowcount = 0
                return
        self.rowcount = 0

    def fetchone(self):
        return self._row

    def close(self):
        return None


class FakeConn:
    def __init__(self, store):
        self.store = store

    def cursor(self):
        return FakeCursor(self.store)

    def commit(self):
        return None

    def rollback(self):
        return None

    def close(self):
        return None


class MaxSecurityTest(unittest.TestCase):
    def setUp(self):
        os.environ['MAX_BOT_TOKEN'] = 'bot-token'
        os.environ['ADMIN_TOKEN'] = 'admin-secret'
        os.environ['MAX_WEBHOOK_SECRET'] = 'hook-secret'
        os.environ['MAX_OWNER_USER_ID'] = '7'

    def test_contact_must_belong_to_sender(self):
        ok, phone = bot._verified_contact_phone(contact_payload(user_id=42), 42)
        self.assertTrue(ok)
        self.assertEqual(phone, '79990001122')
        bad, _ = bot._verified_contact_phone(contact_payload(user_id=99), 42)
        self.assertFalse(bad)
        unsigned = contact_payload(user_id=42)
        unsigned.pop('max_info')
        missing, _ = bot._verified_contact_phone(unsigned, 42)
        self.assertFalse(missing)

    def test_phone_save_is_atomic_and_rejects_foreign_number(self):
        store = [
            {'id': 1, 'max_user_id': 42, 'phone': 'max:42'},
            {'id': 2, 'max_user_id': 77, 'phone': '79990001122'},
        ]
        with mock.patch.object(bot, '_conn', return_value=FakeConn(store)):
            self.assertEqual(bot._store_verified_phone(42, '79990001122'), 'duplicate')
            self.assertEqual(store[0]['phone'], 'max:42')
            store[1]['phone'] = 'max:77'
            self.assertEqual(bot._store_verified_phone(42, '+7 999 000-11-22'), 'stored')
            self.assertEqual(store[0]['phone'], '79990001122')
            self.assertEqual(bot._store_verified_phone(42, '79990001122'), 'stored')

    def test_uncertain_post_is_not_retried_on_second_host(self):
        calls = []

        def fake_post(url, **kwargs):
            calls.append(url)
            raise bot.requests.exceptions.ReadTimeout('read timed out')

        with mock.patch.object(bot.requests, 'post', side_effect=fake_post):
            ok, _ = bot.max_call('messages', params={'chat_id': 1}, payload={'text': 'hi'})
        self.assertFalse(ok)
        self.assertEqual(len(calls), 1)

    def test_http_500_is_not_retried_on_second_host(self):
        calls = []

        class Resp:
            status_code = 500
            text = '{"error":"busy"}'
            def json(self):
                return {'error': 'busy'}

        def fake_post(url, **kwargs):
            calls.append(url)
            return Resp()

        with mock.patch.object(bot.requests, 'post', side_effect=fake_post):
            ok, _ = bot.max_call('messages', params={'chat_id': 1}, payload={'text': 'hi'})
        self.assertFalse(ok)
        self.assertEqual(len(calls), 1)

    def test_connect_failure_uses_second_host(self):
        calls = []

        class Resp:
            status_code = 200
            text = '{}'
            def json(self):
                return {}

        def fake_post(url, **kwargs):
            calls.append(url)
            if 'platform-api2.max.ru' in url:
                raise bot.requests.exceptions.ConnectTimeout('connect timed out')
            return Resp()

        with mock.patch.object(bot.requests, 'post', side_effect=fake_post):
            ok, _ = bot.max_call('messages', params={'chat_id': 1}, payload={'text': 'hi'})
        self.assertTrue(ok)
        self.assertEqual(len(calls), 2)
        self.assertIn('botapi.max.ru', calls[1])

    def test_webhook_and_admin_commands_reject_missing_secret(self):
        denied = bot.handler({'httpMethod': 'POST', 'headers': {}, 'body': '{}'}, None)
        self.assertEqual(denied['statusCode'], 401)
        admin = bot.handler({'httpMethod': 'POST', 'headers': {}, 'queryStringParameters': {'action': 'send'}, 'body': '{"text":"x"}'}, None)
        self.assertEqual(admin['statusCode'], 401)
        query = bot.handler({'httpMethod': 'GET', 'headers': {}, 'queryStringParameters': {'action': 'list_clients', 'admin': 'admin-secret'}}, None)
        self.assertEqual(query['statusCode'], 401)
        header_only = bot.handler({
            'httpMethod': 'GET',
            'headers': {'X-Admin-Token': 'admin-secret'},
            'queryStringParameters': {'action': 'auto_setup_webhook'},
        }, None)
        self.assertEqual(header_only['statusCode'], 400)

    def test_repeated_webhook_is_claimed_once(self):
        seen = {}
        body = {'update_type': 'message_created', 'timestamp': 5, 'message': {'body': {'mid': 'm1'}, 'sender': {'user_id': 3}}}
        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)):
            attempt = bot._claim_update(body)
            self.assertTrue(attempt)
            bot._finish_update(body, attempt)
            self.assertFalse(bot._claim_update(body))

    def test_failed_webhook_can_be_retried(self):
        seen = {}
        body = {'update_type': 'message_created', 'timestamp': 8, 'message': {'body': {'mid': 'm-fail'}, 'sender': {'user_id': 3}}}
        event = {
            'httpMethod': 'POST',
            'headers': {'X-Max-Bot-Api-Secret': 'hook-secret'},
            'body': __import__('json').dumps(body),
        }
        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)), mock.patch.object(bot, 'action_webhook', side_effect=RuntimeError('boom')):
            failed = bot.handler(event, None)
        self.assertEqual(failed['statusCode'], 500)
        self.assertEqual(seen, {})
        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)), mock.patch.object(bot, 'action_webhook', return_value=bot._ok({'ok': True})):
            retried = bot.handler(event, None)
        self.assertEqual(retried['statusCode'], 200)
        self.assertEqual(seen['id:m-fail']['status'], 'done')

    def test_pending_webhook_is_not_processed_twice(self):
        seen = {'id:m-pending': {'status': 'pending', 'attempt': 'old', 'stale': False}}
        calls = []
        body = {'update_type': 'message_created', 'timestamp': 9, 'message': {'body': {'mid': 'm-pending'}, 'sender': {'user_id': 3}}}
        event = {
            'httpMethod': 'POST',
            'headers': {'X-Max-Bot-Api-Secret': 'hook-secret'},
            'body': body,
        }
        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)), mock.patch.object(bot, 'action_webhook', side_effect=lambda payload: calls.append(payload) or bot._ok({'ok': True})):
            busy = bot.handler(event, None)
        self.assertEqual(busy['statusCode'], 503)
        self.assertEqual(calls, [])
        self.assertEqual(seen['id:m-pending']['status'], 'pending')

    def test_stale_pending_webhook_can_be_reclaimed_once(self):
        seen = {'id:m-stale': {'status': 'pending', 'attempt': 'old', 'stale': True}}
        body = {'update_type': 'message_created', 'timestamp': 10, 'message': {'body': {'mid': 'm-stale'}, 'sender': {'user_id': 3}}}
        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)):
            token = bot._claim_update(body)
            self.assertTrue(token)
            self.assertNotEqual(token, 'old')
            bot._finish_update(body, 'old')
            self.assertEqual(seen['id:m-stale']['status'], 'pending')
            bot._finish_update(body, token)
            self.assertEqual(seen['id:m-stale']['status'], 'done')

    def test_lead_button_requires_owner_or_staff_chat(self):
        with mock.patch.object(bot, 'get_staff_channel_id', return_value=55), \
             mock.patch.object(bot, '_leads_chat_id', return_value=None), \
             mock.patch.object(bot, 'answer_callback') as answered, \
             mock.patch.object(bot, '_log'), \
             mock.patch.object(bot, '_conn') as conn:
            denied = bot.handle_lead_callback({
                'callback_id': 'cb-lead',
                'user': {'user_id': 99, 'name': 'Гость'},
                'message': {'recipient': {'chat_id': 12}},
            }, 'lead:take:3')
        self.assertEqual(denied.get('reason'), 'forbidden')
        answered.assert_called()
        conn.assert_not_called()

    def test_lead_button_works_in_leads_chat(self):
        with mock.patch.object(bot, 'get_staff_channel_id', return_value=55), \
             mock.patch.object(bot, '_leads_chat_id', return_value=77), \
             mock.patch.object(bot, '_conn', side_effect=RuntimeError('db')) as conn, \
             mock.patch.object(bot, 'answer_callback'), \
             mock.patch.object(bot, 'max_call', return_value=(False, {'error': 'offline'})), \
             mock.patch.object(bot, '_log'):
            result = bot.handle_lead_callback({
                'callback_id': 'cb-leads',
                'user': {'user_id': 99, 'name': 'Менеджер'},
                'message': {'recipient': {'chat_id': 77}},
            }, 'lead:take:3')
        self.assertNotEqual(result.get('reason'), 'forbidden')
        conn.assert_called()

    def test_staff_channel_binds_only_when_read_succeeds(self):
        with mock.patch.object(bot, '_read_staff_channel_id', return_value=(False, None)), \
             mock.patch.object(bot, '_conn') as conn:
            self.assertFalse(bot.save_staff_channel(10, 'chat', 'Группа'))
        conn.assert_not_called()
        with mock.patch.object(bot, '_read_staff_channel_id', return_value=(True, 10)), \
             mock.patch.object(bot, '_conn') as conn:
            conn.return_value.cursor.return_value = mock.MagicMock()
            self.assertTrue(bot.save_staff_channel(10, 'chat', 'Группа'))

    def test_webhook_subscription_includes_bind_events(self):
        payload = bot._subscription_payload('https://example.test/hook', bot.BOT_UPDATE_TYPES)
        self.assertIn('bot_added', payload['update_types'])
        self.assertIn('message_chat_created', payload['update_types'])

    def test_stale_pending_webhook_can_be_claimed_again(self):
        seen = {'id:m-stale': {'status': 'pending', 'stale': True}}
        body = {'update_type': 'message_created', 'message': {'body': {'mid': 'm-stale'}, 'sender': {'user_id': 3}}}
        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)):
            self.assertTrue(bot._claim_update(body))
            self.assertNotEqual(seen['id:m-stale'].get('attempt'), None)

    def test_staff_reply_requires_owner_or_staff_chat(self):
        self.assertFalse(bot._handle_staff_reply('>12 привет', 'Гость', 1, 99))
        self.assertFalse(bot._is_owner_user(99))
        self.assertTrue(bot._is_owner_user(7))
        saved = []
        with mock.patch.object(bot, '_read_staff_channel_id', return_value=(True, 55)), \
             mock.patch.object(bot, 'save_staff_channel', side_effect=lambda *args, **kwargs: saved.append(args)), \
             mock.patch.object(bot, '_handle_staff_reply', return_value=False) as reply, \
             mock.patch.object(bot, '_ai_enabled', return_value=False), \
             mock.patch.object(bot, '_log'):
            bot.handle_message({
                'sender': {'user_id': 99, 'name': 'Гость'},
                'recipient': {'chat_id': 77, 'chat_type': 'chat'},
                'body': {'text': '>12 привет'},
            })
        self.assertEqual(saved, [])
        self.assertFalse(reply.call_args.kwargs.get('from_staff_chat'))
        self.assertEqual(bot._update_key({
            'update_type': 'message_callback',
            'callback': {'callback_id': 'cb-2'},
            'message': {'body': {'mid': 'same-message'}},
        }), 'cb:cb-2')
        self.assertNotEqual(
            bot._update_key({'callback': {'callback_id': 'cb-1'}, 'message': {'body': {'mid': 'same-message'}}}),
            bot._update_key({'callback': {'callback_id': 'cb-2'}, 'message': {'body': {'mid': 'same-message'}}}),
        )

    def test_webhook_subscription_includes_secret(self):
        captured = []

        def fake_call(method, params=None, payload=None, http_method=''):
            captured.append(payload)
            return True, {'success': True}

        with mock.patch.object(bot, 'max_call', side_effect=fake_call):
            setup = bot.handler({
                'httpMethod': 'POST',
                'headers': {'X-Admin-Token': 'admin-secret'},
                'queryStringParameters': {'action': 'setup_webhook'},
                'body': '{"url":"https://example.test/hook"}',
            }, None)
            auto = bot.handler({
                'httpMethod': 'GET',
                'headers': {'X-Admin-Token': 'admin-secret'},
                'queryStringParameters': {'action': 'auto_setup_webhook', 'url': 'https://example.test/hook'},
            }, None)
        self.assertEqual(setup['statusCode'], 200)
        self.assertEqual(auto['statusCode'], 200)
        self.assertEqual(len(captured), 2)
        self.assertEqual(captured[0]['secret'], 'hook-secret')
        self.assertEqual(captured[1]['secret'], 'hook-secret')
        self.assertIn('bot_added', captured[0]['update_types'])
        self.assertIn('bot_added', captured[1]['update_types'])

    def test_failed_webhook_can_be_retried_and_callbacks_stay_distinct(self):
        seen = {}
        handled = []

        def boom(body):
            handled.append(bot._update_key(body))
            if len(handled) == 1:
                raise RuntimeError('handler failed')
            return bot._ok({'ok': True, 'handled': True})

        message = {
            'update_type': 'message_created',
            'timestamp': 8,
            'message': {'body': {'mid': 'mid-fail'}, 'sender': {'user_id': 3}},
        }
        event = {
            'httpMethod': 'POST',
            'headers': {'X-Max-Bot-Api-Secret': 'hook-secret'},
            'body': message,
        }
        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)), mock.patch.object(bot, 'action_webhook', side_effect=boom):
            failed = bot.handler(event, None)
            retried = bot.handler(event, None)
            duplicate = bot.handler(event, None)
        self.assertEqual(failed['statusCode'], 500)
        self.assertEqual(retried['statusCode'], 200)
        self.assertEqual(duplicate['statusCode'], 200)
        self.assertIn('duplicate', duplicate['body'])
        self.assertEqual(handled, ['id:mid-fail', 'id:mid-fail'])

        callback_keys = []

        def remember(body):
            callback_keys.append(bot._update_key(body))
            return bot._ok({'ok': True})

        def callback_event(callback_id):
            return {
                'httpMethod': 'POST',
                'headers': {'X-Max-Bot-Api-Secret': 'hook-secret'},
                'body': {
                    'update_type': 'message_callback',
                    'callback': {'callback_id': callback_id},
                    'message': {'body': {'mid': 'same-message'}, 'sender': {'user_id': 3}},
                },
            }

        with mock.patch.object(bot, '_conn', return_value=FakeConn(seen)), mock.patch.object(bot, 'action_webhook', side_effect=remember):
            first = bot.handler(callback_event('press-1'), None)
            second = bot.handler(callback_event('press-2'), None)
            again = bot.handler(callback_event('press-1'), None)
        self.assertEqual(first['statusCode'], 200)
        self.assertEqual(second['statusCode'], 200)
        self.assertIn('duplicate', again['body'])
        self.assertEqual(callback_keys, ['cb:press-1', 'cb:press-2'])

    def test_staff_reply_from_foreign_group_is_ignored(self):
        replies = []

        def fake_reply(text, staff_name, notify_chat_id, max_user_id=0, from_staff_chat=False):
            replies.append(from_staff_chat)
            return from_staff_chat

        group = {
            'sender': {'user_id': 99, 'name': 'Гость'},
            'recipient': {'chat_id': 900, 'chat_type': 'chat', 'title': 'Чужая группа'},
            'body': {'text': '>12 привет'},
        }
        with mock.patch.object(bot, '_read_staff_channel_id', return_value=(True, 500)), \
             mock.patch.object(bot, 'save_staff_channel') as saved, \
             mock.patch.object(bot, '_handle_staff_reply', side_effect=fake_reply), \
             mock.patch.object(bot, '_ai_enabled', return_value=False), \
             mock.patch.object(bot, '_log'):
            bot.handle_message(group)
            group['recipient']['chat_id'] = 500
            bot.handle_message(group)
        saved.assert_not_called()
        self.assertEqual(replies, [False, True])

        replies.clear()
        with mock.patch.object(bot, '_read_staff_channel_id', return_value=(True, None)), \
             mock.patch.object(bot, 'save_staff_channel') as unbound, \
             mock.patch.object(bot, '_handle_staff_reply', side_effect=fake_reply), \
             mock.patch.object(bot, '_ai_enabled', return_value=False), \
             mock.patch.object(bot, '_log'):
            group['recipient']['chat_id'] = 900
            bot.handle_message(group)
        unbound.assert_not_called()
        self.assertEqual(replies, [False])

    def test_uncertain_connection_reset_is_not_retried(self):
        calls = []

        def fake_post(url, **kwargs):
            calls.append(url)
            raise bot.requests.exceptions.ConnectionError('Connection aborted')

        with mock.patch.object(bot.requests, 'post', side_effect=fake_post):
            ok, _ = bot.max_call('messages', params={'chat_id': 1}, payload={'text': 'hi'})
        self.assertFalse(ok)
        self.assertEqual(len(calls), 1)

    def test_log_hides_phone(self):
        hidden = bot._redact({'phone': '79990001122', 'text': 'позвоните 79990001122'})
        self.assertEqual(hidden['phone'], '[скрыто]')
        self.assertNotIn('79990001122', hidden['text'])


if __name__ == '__main__':
    unittest.main()
