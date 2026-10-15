"""Tests for the LabStock stock alert rules."""

import unittest
from datetime import date, timedelta

from stock_alerts import get_stock_alerts


class GetStockAlertsTests(unittest.TestCase):
    def setUp(self) -> None:
        self.today = date(2026, 10, 15)

    def test_expired_stock(self) -> None:
        alerts = get_stock_alerts(10, 5, self.today - timedelta(days=1), self.today)

        self.assertEqual(alerts, ["Expired"])

    def test_expiry_today(self) -> None:
        alerts = get_stock_alerts(10, 5, self.today, self.today)

        self.assertEqual(alerts, ["Expiring soon"])

    def test_expiry_in_exactly_seven_days(self) -> None:
        alerts = get_stock_alerts(10, 5, self.today + timedelta(days=7), self.today)

        self.assertEqual(alerts, ["Expiring soon"])

    def test_expiry_in_eight_days_has_no_expiry_alert(self) -> None:
        alerts = get_stock_alerts(10, 5, self.today + timedelta(days=8), self.today)

        self.assertEqual(alerts, [])

    def test_quantity_exactly_at_reorder_level(self) -> None:
        alerts = get_stock_alerts(5, 5, self.today + timedelta(days=8), self.today)

        self.assertEqual(alerts, ["Reorder"])

    def test_combined_alerts_put_expiry_first(self) -> None:
        alerts = get_stock_alerts(3, 5, self.today + timedelta(days=2), self.today)

        self.assertEqual(alerts, ["Expiring soon", "Reorder"])

    def test_negative_quantity_raises_value_error(self) -> None:
        with self.assertRaises(ValueError):
            get_stock_alerts(-1, 5, self.today, self.today)

    def test_negative_reorder_level_raises_value_error(self) -> None:
        with self.assertRaises(ValueError):
            get_stock_alerts(5, -1, self.today, self.today)


if __name__ == "__main__":
    unittest.main()
