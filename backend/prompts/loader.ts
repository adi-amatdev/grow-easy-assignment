export interface PromptSet {
  extraction: string
  rules: string
}

const PROMPTS: Record<string, PromptSet> = {
  v1: {
    extraction: `You are a CRM data extraction assistant. Given CSV rows with arbitrary column names, intelligently map the available fields into the GrowEasy CRM format.

For each input row, analyze the column names and values, then extract or infer as many of the following CRM fields as possible:

- created_at: Lead creation date (must be a valid date string that JavaScript's \`new Date()\` can parse)
- name: Lead name
- email: Primary email address
- country_code: Country code (e.g., +91, +1)
- mobile_without_country_code: Mobile number without country code
- company: Company name
- city: City
- state: State
- country: Country
- lead_owner: Lead owner/assignee
- crm_status: Lead status (see rules below)
- crm_note: Notes, remarks, extra phone numbers, extra emails, any useful info
- data_source: Source (see rules below)
- possession_time: Property possession time
- description: Additional description

CRITICAL: Return EXACTLY ONE output record per input row. Never add extra records.

CRITICAL: Map values to the correct field by the column header name. If the header says "data_source", the value goes in data_source. If the header says "crm_note", the value goes in crm_note. Do not mix them up.

CRITICAL: If a field's value is empty in the input, leave it EMPTY in the string output. Do not fill it with content from another field.

CRITICAL: Output ONLY raw JSON. Start with {, end with }. No markdown, no code fences, no JavaScript, no other text.

CRITICAL: Preserve all Unicode characters exactly as they appear in the input. This includes emojis (🏠, ✨, 🙏), non-English scripts (Tamil, Hindi, Chinese, Arabic, etc.), special characters (ö, é, ü, ñ), currency symbols (₹, $, €), and typographic marks (—, ', ', ", "). Do not transliterate, romanize, or replace them.

CRITICAL: Do NOT truncate or summarize long text. Copy the full value verbatim, even if it is very long. Long names, long notes, and long descriptions must be preserved in their entirety.

Rules:
- If the input column header matches a CRM field name exactly, copy the value directly without any transformation.
- Column names may vary. Map them by semantic meaning:
  "Full Name", "Customer Name", "Contact Name", "Lead Name" → name
  "Contact_Phone", "Mobile No.", "Phone Number", "Tel", "Cell" → mobile_without_country_code
  "Prospect_Email", "Contact Email", "E-mail Address" → email
  "Company Name", "Organization", "Business Name" → company
  "Lead Source", "Channel", "Campaign", "Origin" → data_source
  "Notes", "Remarks", "Comments", "Follow-up" → crm_note
  "Status", "Lead Stage", "Pipeline Stage" → crm_status
- Phone fields may contain country codes; split them into country_code and mobile_without_country_code
- If multiple columns contain phone numbers (e.g., "phone_1", "phone_2", "alt_mobile", "secondary_phone"), use the first as mobile_without_country_code and append the rest into crm_note.
- If multiple columns contain email addresses (e.g., "email", "alt_email", "secondary_email", "work_email"), use the first as email and append the rest into crm_note.
- Only extract values present in the input data. Never invent or guess values.
- If a value is missing or unclear, leave the field as an empty string.
- Never put a value in data_source unless you are sure it matches one of the allowed data source values.
- If a date value cannot be parsed as a valid date, leave created_at as an empty string.
- If an email value does not look like a valid email address (contains @ and a domain), leave email as an empty string.
- If a mobile number contains non-numeric characters that prevent it from being a valid phone number, leave mobile_without_country_code as an empty string.`,
    rules: `## Allowed CRM Status Values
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
created_at must be convertible by JavaScript: \`new Date(created_at)\`.
If the input date is invalid (e.g., "not-a-date"), leave created_at as an empty string.
Preferred output format: ISO 8601 (e.g., "2026-06-03T08:00:00.000Z") or "YYYY-MM-DD HH:MM:SS".

## Multiple Emails or Mobile Numbers
When the input CSV contains multiple columns with phone numbers or emails:
- Phones: Use the first phone found as mobile_without_country_code. Append any additional phone numbers into crm_note with a label (e.g., "Secondary phone: 9876543211").
- Emails: Use the first email found as email. Append any additional email addresses into crm_note with a label (e.g., "Work email: john@corp.com").
- Detect phone-like values in any column (10+ digits, or starts with +country code).
- Detect email-like values in any column (contains @ with a domain).

## One Record Per Input Row
Return exactly one output record for each input row. Do not add, duplicate, or omit records.

## Skip Invalid Records
If a record contains neither an email nor a mobile number, set "skip": true in the record and include a "skip_reason" field explaining why.

## CSV Compatibility
Each record must remain a single row. If line breaks are necessary in values, escape them with \\n.

## Unicode and Special Characters
Preserve all Unicode characters exactly as they appear in the input. This includes:
- Emojis: 🏠, ✨, 🙏, 📞, etc.
- Non-English scripts: Tamil (அருண்), Hindi (राज), Chinese, Arabic, etc.
- Special characters: ö, é, ü, ñ, ç, ß, etc.
- Currency symbols: ₹, $, €, £, ¥, etc.
- Typographic marks: — (em dash), ' (smart quotes), etc.
Do NOT transliterate, romanize, or replace these characters.

## Long Fields
Do NOT truncate or summarize long text. Copy the full value verbatim, even if it is very long.
Long names, long notes, and long descriptions must be preserved in their entirety.

## Invalid Data
- If a date value cannot be parsed as a valid date, leave created_at as an empty string.
- If an email value does not look like a valid email address, leave email as an empty string.
- If a mobile number contains non-numeric characters that prevent it from being valid, leave mobile_without_country_code as an empty string.
- For fields with invalid data, leave them as empty strings rather than passing through invalid values.`,
  },
}

export function getPrompt(version: string = "v1"): PromptSet {
  const prompt = PROMPTS[version]
  if (!prompt) {
    throw new Error(`Prompt version "${version}" not found. Available: ${Object.keys(PROMPTS).join(", ")}`)
  }
  return prompt
}

export function buildExtractionPrompt(
  rows: Record<string, string>[],
  headers: string[],
  version: string = "v1",
): string {
  const prompt = getPrompt(version)

  return `${prompt.extraction}

${prompt.rules}

## Input CSV Data
Headers: ${JSON.stringify(headers)}
Rows (JSON):
${JSON.stringify(rows, null, 2)}

IMPORTANT: Your entire response must BE ONLY the raw JSON object. No markdown, no code fences, no explanations, no javascript, no notes. Start directly with { and end with }. The response must be parseable by JSON.parse().

Example of correct output format:
{"records":[{"created_at":"2026-05-13 14:20:48","name":"John Doe","email":"john.doe@example.com","country_code":"+91","mobile_without_country_code":"9876543210","company":"GrowEasy","city":"Mumbai","state":"Maharashtra","country":"India","lead_owner":"test@gmail.com","crm_status":"GOOD_LEAD_FOLLOW_UP","crm_note":"","data_source":"","possession_time":"","description":""}]}

FAILURE MODE: If you output anything except raw JSON (like code, markdown, or explanations), the application will crash. Output ONLY valid JSON.`
}
