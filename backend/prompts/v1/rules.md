# CRM Rules

## Allowed CRM Status Values
Only use one of these exact values:
- GOOD_LEAD_FOLLOW_UP
- DID_NOT_CONNECT
- BAD_LEAD
- SALE_DONE

If none match confidently, leave crm_status as an empty string.

## Allowed Data Source Values
Only use one of these exact values:
- leads_on_demand
- meridian_tower
- eden_park
- varah_swamy
- sarjapur_plots

If none match confidently, leave data_source as an empty string.

## Date Format
created_at must be convertible by JavaScript: `new Date(created_at)`.

## Multiple Emails or Mobile Numbers
- If multiple emails exist: use the first as email, append remaining into crm_note.
- If multiple mobile numbers exist: use the first as mobile_without_country_code, append remaining into crm_note.

## One Record Per Input Row
Return exactly one output record for each input row. Do not add, duplicate, or omit records.

## Skip Invalid Records
If a record contains neither an email nor a mobile number, set "skip": true in the record and include a "skip_reason" field explaining why.

## CSV Compatibility
Each record must remain a single row. If line breaks are necessary in values, escape them with \n.
