"""Stock alert rules for LabStock."""

from datetime import date, timedelta


def get_stock_alerts(
    quantity: int,
    reorder_level: int,
    expiry_date: date,
    today: date,
) -> list[str]:
    """Return the alerts that apply to one inventory item.

    Expiry alerts are added first, followed by the reorder alert.

    Raises:
        ValueError: If quantity or reorder_level is negative.
    """
    if quantity < 0 or reorder_level < 0:
        raise ValueError("quantity and reorder_level must not be negative")

    alerts: list[str] = []

    if expiry_date < today:
        alerts.append("Expired")
    elif expiry_date <= today + timedelta(days=7):
        alerts.append("Expiring soon")

    if quantity <= reorder_level:
        alerts.append("Reorder")

    return alerts
