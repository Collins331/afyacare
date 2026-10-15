# LabStock stock alerts

This small Python module provides `get_stock_alerts`, which reports expiry and
reorder warnings for a laboratory inventory item.

## How it works

The function first rejects negative quantities and reorder levels. It then:

1. Adds `"Expired"` if the expiry date has passed, or `"Expiring soon"` if the
   date is today through seven days from today.
2. Adds `"Reorder"` when the quantity is at or below the reorder level.

Because these checks happen in that order, an expiry alert always comes before
the reorder alert. The `elif` ensures an expired item is not also marked as
expiring soon.

## Run the tests

From the project directory, run:

```bash
python3 -m unittest discover -s tests -v
```

Only Python's standard library is required.
