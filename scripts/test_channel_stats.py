#!/usr/bin/env python3
"""Offline regression tests for YouTube channel-wide statistics."""
import json, unittest
from test_live_stats import load_funcs

CID = 'UCT3ciRCc8ouYTix5_Heyrhg'

class ChannelStats(unittest.TestCase):
    def setUp(self):
        self.ns = load_funcs()

    def page(self, **fields):
        about = {'channelId': CID, **fields}
        other = {'channelId': 'UCCo7JOIyE3W--C9ANfWdObA', 'subscriberCountText': '999 subscribers', 'viewCountText': '999 views'}
        return 'var ytInitialData = ' + json.dumps({'other': {'aboutChannelViewModel': other}, 'contents': [{'aboutChannelViewModel': about}]}) + ';'

    def test_reads_matching_channel(self):
        h = self.page(subscriberCountText='64 subscribers', viewCountText='79,034 views', joinedDateText={'content': 'Joined Jun 17, 2025'})
        self.assertEqual(self.ns['parse_channel_about'](CID, h), {'subs': 64, 'views': 79034, 'joined': '2025-06-17'})

    def test_zero_and_public_rounded_counts(self):
        p = self.ns['parse_channel_count']
        self.assertEqual(p('0 subscribers', 'subs'), 0)
        self.assertEqual(p('No subscribers', 'subs'), 0)
        self.assertEqual(p('1 subscriber', 'subs'), 1)
        self.assertEqual(p('1.23K subscribers', 'subs'), 1230)
        self.assertEqual(p('2.5M subscribers', 'subs'), 2500000)
        self.assertEqual(p('0 views', 'views'), 0)

    def test_hidden_count_is_not_zero(self):
        h = self.page(viewCountText='12 views')
        self.assertEqual(self.ns['parse_channel_about'](CID, h), {'views': 12})

    def test_wrong_channel_or_missing_page_fails(self):
        with self.assertRaises(ValueError):
            self.ns['parse_channel_about']('UCUnknown', self.page(subscriberCountText='1 subscriber'))
        with self.assertRaises(ValueError):
            self.ns['parse_channel_about'](CID, '<html>unavailable</html>')

if __name__ == '__main__':
    unittest.main()
