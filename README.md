# AfyaFile

AfyaFile is a working prototype of a household health file. One sample family in Nairobi keeps visits, medicines, home readings, and paper slips in one place, then shares a short-lived code a clinician can open.

The sample file has two people:

- **Amina Otieno**, 42, with hypertension, type 2 diabetes, a penicillin allergy, and current medicines.
- **Brian Otieno**, 6, her son, with a KEPI-style immunization history and a school-entry booster still due.

## Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3847](http://localhost:3847).

The first request creates the sample household in `data/records.json`. Uploaded files go in `data/uploads/`. Both stay on this machine. Use **Restore sample** in the banner to put the original household back.

## Try the loop

1. Read Amina's timeline, or switch to Brian.
2. On **Today**, mark a dose taken. Reminders stay in the app. Nothing is sent by SMS.
3. On **Medications**, add ibuprofen. AfyaFile warns that it can blunt blood pressure control with amlodipine, and you can still save it.
4. On **Vitals**, log a blood pressure, glucose, or weight. Readings at or above 140/90, or glucose at or above 11 mmol/L, are marked high.
5. On **Documents**, file a photo or PDF up to 2 MB.
6. Open the emergency card and share either the card or the full visit record for 2 hours, 24 hours, or 7 days.
7. Open **Clinician desk**, enter the code, and save a visit. Refresh Amina's timeline to see it.

An emergency share hides visit notes and documents. A full visit share includes them. The code is the only lock.

## What this prototype does not do

There are no accounts, no hospital or insurance connections, and no medical advice. Do not enter real patient information. A share can be opened by anyone who has the link until it expires.

`stock_alerts.py` is a separate lab-inventory exercise and is not part of AfyaFile. Run it with:

```bash
python3 -m unittest discover -s tests -v
```
